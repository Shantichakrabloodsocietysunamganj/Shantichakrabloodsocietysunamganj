// Local-only design probe, NOT a hosted migration or exact staging schema clone.
import assert from 'node:assert/strict';
import EmbeddedPostgres from 'embedded-postgres';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// No connection URL or target argument is accepted. This always starts its own
// disposable PostgreSQL cluster; no actual staging records are used.
assert.equal(process.argv.length, 2, 'This local-only rehearsal accepts no arguments');
const dir = await mkdtemp(join(tmpdir(), 'scbs-preservation-'));
const pg = new EmbeddedPostgres({ databaseDir: join(dir, 'data'), user: 'postgres', password: 'disposable-test-only', port: 55440, persistent: true, postgresFlags: ['-h', '127.0.0.1'], onLog: () => {}, onError: () => {} });
let client;
try {
  await pg.initialise();
  await pg.start();
  client = pg.getPgClient();
  await client.connect();
  await client.query(`
    create role preservation_reader nologin;
    create table public.profiles(id integer, label text);
    create table public.donors(id integer, phone text);
    insert into public.profiles values (1, 'synthetic orphan'), (1, 'synthetic orphan'), (2, null);
    insert into public.donors values (1, null), (2, '');
    create view public.legacy_profile_view as select * from public.profiles;
    create function public.legacy_profile_count() returns bigint language plpgsql as
      $$ begin return (select count(*) from public.profiles); end $$;
    grant usage on schema public to preservation_reader;
    grant select on public.profiles, public.donors, public.legacy_profile_view to preservation_reader;
  `);
  const snapshot = async (schema) => (await client.query(`
    select jsonb_build_object(
      'profiles', (select jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text) from ${schema}.profiles t),
      'donors', (select jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text) from ${schema}.donors t),
      'objects', (select jsonb_agg(jsonb_build_array(c.relname,c.oid,c.relacl,c.relrowsecurity) order by c.relname)
        from pg_class c join pg_namespace n on n.oid=c.relnamespace
        where n.nspname='${schema}' and c.relname in ('profiles','donors'))
    ) as state`)).rows[0].state;
  const before = await snapshot('public');
  const move = `
    create schema preservation_archive;
    revoke all on schema preservation_archive from public, preservation_reader;
    alter table public.profiles set schema preservation_archive;
    alter table public.donors set schema preservation_archive;
    create table public.profiles(id integer, label text);
    create table public.donors(id integer, phone text);
  `;
  await client.query('begin');
  await client.query(move);
  assert.deepEqual(await snapshot('preservation_archive'), before, 'moving preserves duplicate/null rows, OIDs and original table ACLs');
  assert.equal((await client.query('select count(*)::int n from public.legacy_profile_view')).rows[0].n, 3,
    'OID-bound view still exposes archived rows: schema relocation alone is unsafe');
  assert.equal((await client.query('select public.legacy_profile_count()::int n')).rows[0].n, 0,
    'textual function reference resolves to new public table, not archived table');
  await client.query('set local role preservation_reader');
  assert.equal((await client.query('select count(*)::int n from public.legacy_profile_view')).rows[0].n, 3,
    'owner-rights view can leak archive despite schema usage revocation');
  await client.query('reset role');
  await client.query('savepoint intentional_failure');
  await assert.rejects(client.query(`select 1/0`), { code: '22012' });
  await client.query('rollback');
  assert.deepEqual(await snapshot('public'), before, 'failure rollback restores rows, original OIDs and ACLs');
  assert.equal((await client.query(`select to_regnamespace('preservation_archive') as n`)).rows[0].n, null);
  console.log('PASS local injected-failure rollback and dependency-leak probes');

  // Rehearse a *synthetic* reviewed dependency mitigation, not a general mover.
  await client.query('begin');
  await client.query(move);
  await client.query(`
    alter view public.legacy_profile_view set schema preservation_archive;
    alter function public.legacy_profile_count() set schema preservation_archive;
    revoke all on preservation_archive.profiles, preservation_archive.donors,
      preservation_archive.legacy_profile_view from public, preservation_reader;
    revoke all on function preservation_archive.legacy_profile_count() from public, preservation_reader;
  `);
  await client.query('commit');
  const archived = await snapshot('preservation_archive');
  assert.deepEqual(archived.profiles, before.profiles);
  assert.deepEqual(archived.donors, before.donors);
  for (const query of ['select * from preservation_archive.profiles', 'select * from preservation_archive.legacy_profile_view', 'select preservation_archive.legacy_profile_count()']) {
    await client.query('begin');
    await client.query('set local role preservation_reader');
    await assert.rejects(client.query(query), { code: '42501' });
    await client.query('rollback');
  }
  // Preserve new validation writes rather than dropping the rebuilt objects.
  await client.query(`insert into public.profiles values (99, 'synthetic post-build validation write')`);
  await client.query('begin');
  await client.query(`
    create schema preservation_new_hold;
    revoke all on schema preservation_new_hold from public, preservation_reader;
    alter table public.profiles set schema preservation_new_hold;
    alter table public.donors set schema preservation_new_hold;
    alter table preservation_archive.profiles set schema public;
    alter table preservation_archive.donors set schema public;
    alter view preservation_archive.legacy_profile_view set schema public;
    alter function preservation_archive.legacy_profile_count() set schema public;
    grant select on public.profiles, public.donors, public.legacy_profile_view to preservation_reader;
    grant execute on function public.legacy_profile_count() to public;
  `);
  assert.deepEqual(await snapshot('public'), before);
  assert.equal((await client.query('select count(*)::int n from preservation_new_hold.profiles')).rows[0].n, 1);
  assert.equal((await client.query('select public.legacy_profile_count()::int n')).rows[0].n, 3);
  await client.query('commit');
  console.log('PASS local synthetic committed reverse: originals restored; new row retained privately');
  console.log('LIMITATION: two synthetic tables only; no hosted backup, Auth, cron, Realtime, REST or full baseline rebuild tested');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  try { await client?.end(); }
  finally { try { await pg.stop(); } finally { await rm(dir, { recursive: true, force: true }); } }
}
