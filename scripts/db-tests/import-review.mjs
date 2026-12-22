import assert from 'node:assert/strict';
export async function importReviewTests(db, context) {
  const {ids,session,denied}=context;
  await session(ids.founder,'aal2',async c=>{
    const result=await c.query(`select * from public.review_donor_import_phones(array['+8801712345678','01999999999'])`);
    assert.deepEqual(result.rows,[{row_number:1,already_exists:true},{row_number:2,already_exists:false}]);
    assert.deepEqual(result.fields.map(f=>f.name),['row_number','already_exists']);
    for(const sql of [
      `select * from public.review_donor_import_phones(null)`,
      `select * from public.review_donor_import_phones(array[]::text[])`,
      `select * from public.review_donor_import_phones(array['bad'])`,
      `select * from public.review_donor_import_phones(array[null]::text[])`,
      `select * from public.review_donor_import_phones(array_fill('01712345678'::text,array[501]))`,
      `select * from public.review_donor_import_phones(array[['01712345678']])`,
    ])await denied(c,sql,[],['22023']);
  });
  for(const role of ['member','partner_org'])await session(ids[role],'aal2',c=>denied(c,`select * from public.review_donor_import_phones(array['01712345678'])`));
  await session(ids.cashier,'aal2',async c=>assert.equal((await c.query(`select * from public.review_donor_import_phones(array['01712345678'])`)).rows[0].already_exists,true));
  await session(ids.founder,'aal1',c=>denied(c,`select * from public.review_donor_import_phones(array['01712345678'])`));
  await session(null,undefined,c=>denied(c,`select * from public.review_donor_import_phones(array['01712345678'])`),'anon');
  console.log('PASS import-review RPC: normalized matches, minimal response, bounded/invalid arrays, role/MFA/anonymous denials');
}
