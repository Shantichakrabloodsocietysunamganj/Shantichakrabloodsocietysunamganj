import assert from 'node:assert/strict';
import { compareInventories } from '../schema-diff.mjs';
import { importReviewTests } from './import-review.mjs';
import { alertStubs, requestAlertTests } from './request-alerts.mjs';
import { securityTests } from './security.mjs';
import { coldArchiveRestore, recoveryFingerprint } from './recovery.mjs';
import EmbeddedPostgres from 'embedded-postgres';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const dir = await mkdtemp(join(tmpdir(), 'scbs-phase1-'));
const pg = new EmbeddedPostgres({ databaseDir: join(dir, 'data'), user: 'postgres', password: 'disposable-test-only', port: 55439, persistent: true, initdbFlags: ['--encoding=UTF8', '--locale=C'], postgresFlags: ['-h', '127.0.0.1'], onLog: () => {}, onError: () => {} });
let client;
try {
  await pg.initialise();
  await pg.start();
  client = pg.getPgClient();
  await client.connect();
  await client.query(await readFile(join(root, 'scripts/db-tests/bootstrap.sql'), 'utf8'));
  const files = ['schema.sql','donor-privacy.sql','requester-followup.sql','phase2-privacy.sql','phase2-consent-retention.sql','phase3-roles-finance.sql','phase4-public-ledger-permissions.sql','phase5-privilege-hardening.sql','phase6-donor-visibility-and-profile.sql','phase6-1-consent-campaign.sql','phase6-2-partner-organizations.sql','phase6-6-invitations-and-grants.sql','phase6-8-dues-billing-start-and-receipts.sql','phase6-11-invitation-seat-parity.sql','phase6-12-suspended-partner-write.sql','phase7-founder-decisions.sql','phase8-form-privileges.sql','phase9-contact-privacy.sql','phase10-content-permission.sql','phase11-campaigns-and-reveals.sql','phase6-13-campaigns-and-rosters.sql','phase6-14-public-directory-and-anonymous-phone-requests.sql','phase13-owner-decisions-2026-12-14.sql','phase12-member-dues-year.sql','phase14-dual-approval-amounts.sql','phase15-release-security.sql','phase16-import-review.sql','phase17-request-alerts.sql'];
  for (const file of files) {
    console.log('apply', file);
    let sql = await readFile(join(root, 'supabase', file), 'utf8');
    // Local binary has no pg_cron. Exclude only the hosted scheduler DDL;
    // the actual pruning functions are still installed and tested.
    if (file === 'phase6-14-public-directory-and-anonymous-phone-requests.sql') {
      sql = sql.replace(/create extension if not exists pg_cron;[\s\S]*?\$schedule\$;/, '');
    }
    if (file === 'phase17-request-alerts.sql') {
      // pg_net and Vault are stubbed; only the hosted scheduler DDL is left out.
      sql = sql.replace(/create extension if not exists pg_net[^;]*;/, '').replace(/create extension if not exists pg_cron;[\s\S]*?\$schedule\$;/, '');
      await client.query(alertStubs);
      await client.query(sql); // applied twice in total: must be rerunnable
    }
    if (file === 'phase15-release-security.sql') {
      await client.query(await readFile(join(root,'supabase/tests/phase15-preflight.sql'),'utf8'));
      console.log('PASS phase15 read-only preflight');
      // Include every object class phase15 changes, not only function bodies.
      const snapshot = async () => (await client.query(`select jsonb_build_object(
        'functions',(select jsonb_agg(jsonb_build_array(p.proname,pg_get_function_identity_arguments(p.oid),md5(pg_get_functiondef(p.oid)),p.proacl) order by p.proname,p.oid) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'),
        'relations',(select jsonb_agg(jsonb_build_array(c.relname,c.relacl,c.relrowsecurity) order by c.relname) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','v','S')),
        'triggers',(select jsonb_agg(jsonb_build_array(c.relname,t.tgname,pg_get_triggerdef(t.oid)) order by c.relname,t.tgname) from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and not t.tgisinternal)
      ) as metadata`)).rows[0].metadata;
      const before = await snapshot();
      const body = sql.replace('\nbegin;', '\n').replace(/\ncommit;\s*$/, '');
      await client.query('begin');
      await client.query(body);
      const once = await snapshot();
      await client.query(body);
      assert.deepEqual(await snapshot(),once,'migration must preserve functions, grants and triggers on reapplication');
      await client.query('rollback');
      assert.deepEqual(await snapshot(),before,'transactional rollback must restore functions, relation ACLs and triggers');
      console.log('PASS migration idempotence and transactional rollback');
    }
    await client.query(sql);
  }
  console.log('BASELINE PASS');
  const inventorySql = await readFile(join(root,'supabase/tests/phase15-schema-inventory.sql'),'utf8');
  const inventoryResults = await client.query(inventorySql);
  const inventory = inventoryResults.find(result => result.rows?.[0]?.inventory)?.rows[0].inventory;
  assert.ok(inventory?.objects.length > 100,'metadata inventory must enumerate the full baseline');
  assert.equal(compareInventories(inventory,inventory).equal,true);
  // Simulate schema drift without touching fixtures or persisting a mutation.
  await client.query('begin');
  await client.query('alter table public.donors add column local_drift_probe text');
  await client.query('alter table public.donors disable row level security');
  await client.query('commit');
  try {
    const changedResults = await client.query(inventorySql);
    const changed = changedResults.find(result => result.rows?.[0]?.inventory)?.rows[0].inventory;
    assert.deepEqual(compareInventories(inventory,changed).unexpected_in_target,[{ kind:'column',key:'public.donors.local_drift_probe' }]);
    assert.deepEqual(compareInventories(inventory,changed).changed,[{ kind:'relation',key:'public.donors',fields:['rls'] }]);
  } finally { await client.query('alter table public.donors drop column local_drift_probe'); await client.query('alter table public.donors enable row level security'); }
  console.log('PASS read-only schema inventory and actual PostgreSQL drift detection');
  // Some historical suites expect an existing member. This is synthetic local
  // seed data, not a production export, and is outside their rolled-back scope.
  await client.query(`insert into auth.users(id,email) values ('10000000-0000-4000-8000-000000000001','local-member@example.invalid'); update public.profiles set role='member' where id='10000000-0000-4000-8000-000000000001'`);
  await client.query(`insert into public.donors(full_name,phone,blood_group,district,upazila,approved) values ('Local Aggregate Donor','01700000001','B+','Sunamganj','Sadar',true)`);
  await client.query(`select set_config('request.jwt.claims','{"aal":"aal2","role":"authenticated"}',false)`);
  for (const suite of ['audit-privileges.sql','phase8-form-privileges.sql']) {
    console.log('test', suite);
    await client.query(await readFile(join(root, 'supabase/tests', suite), 'utf8'));
    console.log('PASS', suite);
  }
  const securityContext = await securityTests(client, () => pg.getPgClient());
  await importReviewTests(client, securityContext);
  await requestAlertTests(client, securityContext);
  // A local database clone/restore exercise, not a hosted PITR attestation.
  const digestSql = `select jsonb_build_object(
    'profiles',(select md5(coalesce(string_agg(row_to_json(p)::text,'' order by id),'')) from public.profiles p),
    'ledger',(select md5(coalesce(string_agg(row_to_json(f)::text,'' order by id),'')) from public.finance_transactions f),
    'functions',(select md5(string_agg(pg_get_functiondef(p.oid),'' order by p.oid)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public')
  ) as digest`;
  const original = (await client.query(digestSql)).rows[0].digest;
  await client.query('create database phase1_backup template postgres');
  await client.query(`update public.profiles set full_name='LOCAL CORRUPTION PROBE' where role='member'`);
  assert.notDeepEqual((await client.query(digestSql)).rows[0].digest,original);
  await client.query('create database phase1_restored template phase1_backup');
  const restored = pg.getPgClient('phase1_restored');
  await restored.connect();
  try { assert.deepEqual((await restored.query(digestSql)).rows[0].digest,original); }
  finally { await restored.end(); }
  console.log('PASS local full-database clone/restore: profile + ledger + function digests match');
  const fingerprint = await recoveryFingerprint(client);
  await client.end();
  client = undefined;
  await coldArchiveRestore(dir, () => pg.stop(), fingerprint);
} catch (e) { console.error(e.message, e.where ?? '', e.position ?? ''); process.exitCode = 1; }
finally {
  try { await client?.end(); }
  finally { try { await pg.stop(); } finally { await rm(dir, { recursive: true, force: true }); } }
}
