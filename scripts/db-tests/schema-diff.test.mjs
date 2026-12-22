import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareInventories } from '../schema-diff.mjs';
const object = (kind,key,signature = { definition_md5:'local-test-hash' }) => ({ kind,key,signature });
const inventory = (...objects) => ({ format_version:1,scope:'public-metadata',objects });
test('identical metadata matches despite object/key ordering', () => {
  const a = object('relation','public.donors',{ rls:true,acl:[['anon','SELECT',false]] });
  const b = object('column','public.donors.phone');
  assert.equal(compareInventories(inventory(a,b),inventory(b,{ ...a,signature:{ acl:a.signature.acl,rls:true } })).equal,true);
});
test('separates missing, unexpected and changed object identities', () => {
  const report = compareInventories(inventory(object('column','public.donors.phone'),object('relation','public.donors',{ rls:true })),inventory(object('column','public.donors.test_only'),object('relation','public.donors',{ rls:false })));
  assert.equal(report.equal,false);
  assert.deepEqual(report.missing_in_target,[{ kind:'column',key:'public.donors.phone' }]);
  assert.deepEqual(report.unexpected_in_target,[{ kind:'column',key:'public.donors.test_only' }]);
  assert.deepEqual(report.changed,[{ kind:'relation',key:'public.donors',fields:['rls'] }]);
});
test('does not confuse overloaded function signatures', () => {
  const a = object('function','public.f(text)'), b = object('function','public.f(uuid)');
  assert.deepEqual(compareInventories(inventory(a,b),inventory(a)).missing_in_target,[{ kind:'function',key:b.key }]);
});
test('distinguishes absent fields from explicit null', () => {
  assert.equal(compareInventories(inventory(object('column','c',{})),inventory(object('column','c',{ default_md5:null }))).equal,false);
});
test('rejects invalid formats, scope, shape and duplicate identities', () => {
  const a = object('column','c');
  for (const bad of [null,{}, { ...inventory(),format_version:2 },{ ...inventory(),scope:'business-data' },inventory(null),inventory({ kind:'column',key:'c',signature:[] }),inventory(a,a)]) {
    assert.throws(() => compareInventories(inventory(),bad));
  }
});
test('report never echoes signatures, source bodies or row data', () => {
  const report = compareInventories(inventory(object('function','f',{ definition_md5:'SECRET' })),inventory(object('function','f',{ definition_md5:'OTHER' })));
  assert.ok(!JSON.stringify(report).includes('SECRET'));
  assert.ok(!JSON.stringify(report).includes('OTHER'));
});

test('CLI exit codes distinguish equality, drift, and malformed input', async () => {
  const { mkdtemp,writeFile,rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { spawnSync } = await import('node:child_process');
  const dir = await mkdtemp(join(tmpdir(),'schema-diff-test-'));
  const expected = join(dir,'expected.json'), target = join(dir,'target.json');
  const cli = fileURLToPath(new URL('../schema-diff.mjs',import.meta.url));
  const run = (...args) => spawnSync(process.execPath,[cli,...args],{ encoding:'utf8' });
  try {
    await writeFile(expected,JSON.stringify(inventory(object('relation','public.donors'))));
    await writeFile(target,await (await import('node:fs/promises')).readFile(expected));
    assert.equal(run(expected,target).status,0);
    await writeFile(target,JSON.stringify(inventory()));
    const drift = run(expected,target);
    assert.equal(drift.status,1);
    assert.equal(JSON.parse(drift.stdout).missing_in_target[0].key,'public.donors');
    await writeFile(target,'{INVALID JSON');
    assert.equal(run(expected,target).status,2);
    assert.equal(run().status,2);
  } finally { await rm(dir,{ recursive:true,force:true }); }
});
