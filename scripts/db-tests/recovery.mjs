import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

const exec = promisify(execFile);

// Never accepts an existing cluster path/URL. The caller supplies only the
// disposable runner's private temporary directory and its local connection.
export async function recoveryFingerprint(client) {
  const tables = (await client.query(`select n.nspname,c.relname,c.relacl,c.relrowsecurity
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname in ('public','auth') and c.relkind='r'
    order by n.nspname,c.relname`)).rows;
  const quote = value => '"' + value.replaceAll('"','""') + '"';
  const rows = [];
  for (const t of tables) {
    const relation = `${quote(t.nspname)}.${quote(t.relname)}`;
    // Hash every synthetic row, independent of physical row order.
    const result = await client.query(`select count(*)::int as count,
      md5(coalesce(string_agg(j,'' order by j),'')) as digest
      from (select row_to_json(t)::text as j from ${relation} t) s`);
    rows.push({ ...t, ...result.rows[0] });
  }
  const metadata = (await client.query(`select jsonb_build_object(
    'functions',(select jsonb_agg(jsonb_build_array(n.nspname,p.proname,pg_get_function_identity_arguments(p.oid),md5(pg_get_functiondef(p.oid)),p.proacl) order by n.nspname,p.proname,pg_get_function_identity_arguments(p.oid)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','auth')),
    'triggers',(select jsonb_agg(jsonb_build_array(c.relname,t.tgname,pg_get_triggerdef(t.oid)) order by c.relname,t.tgname) from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','auth') and not t.tgisinternal),
    'policies',(select jsonb_agg(to_jsonb(p) order by schemaname,tablename,policyname) from pg_policies p where schemaname in ('public','auth')),
    'sequences',(select jsonb_agg(to_jsonb(s) order by schemaname,sequencename) from pg_sequences s where schemaname in ('public','auth')),
    'constraints',(select jsonb_agg(jsonb_build_array(n.nspname,c.relname,k.conname,pg_get_constraintdef(k.oid)) order by n.nspname,c.relname,k.conname) from pg_constraint k join pg_class c on c.oid=k.conrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','auth')),
    'indexes',(select jsonb_agg(to_jsonb(i) order by schemaname,tablename,indexname) from pg_indexes i where schemaname in ('public','auth')),
    'roles',(select jsonb_agg(jsonb_build_array(rolname,rolsuper,rolcanlogin,rolbypassrls) order by rolname) from pg_roles)
  ) as metadata`)).rows[0].metadata;
  return { rows, metadata };
}

export async function coldArchiveRestore(dir, stopSource, fingerprint) {
  // The source must already have committed/closed all clients. The runner uses
  // persistent:true solely so clean shutdown retains files for this cold copy.
  await stopSource();
  const archive = join(dir, 'cold-cluster.tar');
  const restoredData = join(dir, 'restored-data');
  await exec('tar', ['-cf', archive, '-C', join(dir,'data'), '.'], { timeout: 60_000 });
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(archive)) hash.update(chunk);
  const sha256 = hash.digest('hex');
  assert.ok((await stat(archive)).size > 0);
  // Prove independence from the original cluster and same-cluster clones.
  await rm(join(dir,'data'), { recursive: true });
  await mkdir(restoredData, { mode: 0o700 });
  await exec('tar', ['-xf', archive, '-C', restoredData], { timeout: 60_000 });
  const restored = new EmbeddedPostgres({
    databaseDir: restoredData, user: 'postgres', password: 'disposable-test-only',
    port: 55440, persistent: false, postgresFlags: ['-h','127.0.0.1'],
    onLog: () => {}, onError: () => {},
  });
  let client;
  try {
    // Do not initialise: the archive must provide the entire runnable cluster.
    await restored.start();
    client = restored.getPgClient();
    await client.connect();
    assert.deepEqual(await recoveryFingerprint(client), fingerprint,
      'restored table data, roles, RLS, ACLs, policies, triggers, functions, sequences, constraints and indexes must match');
    for (const aal of ['aal1','aal2']) {
      await client.query('begin');
      try {
        const id = '20000000-0000-4000-8000-000000000001'; // synthetic founder
        await client.query(`select set_config('request.jwt.claim.sub',$1,true),
          set_config('request.jwt.claims',$2,true)`, [id, JSON.stringify({ sub:id,role:'authenticated',aal })]);
        await client.query('set local role authenticated');
        const verified = (await client.query(`select public.has_permission('finance.manage',null) as allowed`)).rows[0].allowed;
        assert.equal(verified,aal==='aal2');
        if (aal==='aal1') {
          await assert.rejects(client.query(`update public.profiles set full_name='RESTORE DENIAL PROBE' where id=auth.uid()`), { code:'42501' });
        }
      } finally { await client.query('rollback'); }
    }
    await client.query('begin');
    try {
      await client.query('set local role anon');
      await assert.rejects(client.query('select phone from public.donors'), { code:'42501' });
    } finally { await client.query('rollback'); }
    console.log(`PASS cold archive restore after source deletion: ${fingerprint.rows.length} tables, metadata + MFA/raw-phone denial; archive SHA256 ${sha256}`);
  } finally {
    try { await client?.end(); } finally { await restored.stop(); }
  }
}
