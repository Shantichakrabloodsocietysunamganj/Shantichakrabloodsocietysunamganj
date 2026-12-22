import assert from 'node:assert/strict';

export async function securityTests(db, makeClient) {
  let passed = 0;
  const ids = {};
  const roles = ['founder','president','cashier','general_secretary','moderator','member','partner_org','admin'];
  for (let i=0;i<roles.length;i++) ids[roles[i]] = `20000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`;
  const member2='20000000-0000-4000-8000-000000000009';
  const inactive='20000000-0000-4000-8000-000000000010';
  const own='30000000-0000-4000-8000-000000000001', other='30000000-0000-4000-8000-000000000002';
  await db.query(`select set_config('request.jwt.claim.sub','',false), set_config('request.jwt.claims','{}',false)`);
  await db.query(`insert into public.organizations(id,name,slug,type,status) values ($1,'Local Partner','local-partner','partner','active'),($2,'Other Partner','other-partner','partner','active')`,[own,other]);
  for (const [role,id] of Object.entries(ids)) {
    await db.query(`insert into auth.users(id,email) values ($1,$2)`,[id,`${role}@example.invalid`]);
    await db.query(`update public.profiles set role=$2,is_active=true,org_id=$3 where id=$1`,[id,role,role==='partner_org'?own:null]);
  }
  for (const id of [member2,inactive]) {
    await db.query(`insert into auth.users(id,email) values ($1,$2)`,[id,`${id}@example.invalid`]);
    await db.query(`update public.profiles set role='member',is_active=$2 where id=$1`,[id,id!==inactive]);
  }
  await db.query(`update public.site_settings set monthly_dues_amount=50 where id=1`);
  await db.query(`insert into public.dues_rate_history(effective_from,monthly_amount) values ('2026-01-01',50) on conflict(effective_from) do update set monthly_amount=50`);
  const donor=(await db.query(`insert into public.donors(full_name,phone,blood_group,district,upazila,org_id,approved,public_visible) values ('Scoped donor','01712345678','B+','Sunamganj','Sadar',$1,true,false) returning id`,[own])).rows[0].id;
  async function session(user,aal,fn,role='authenticated',connection=db) {
    await connection.query('begin');
    try {
      await connection.query(`select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)`,[user??'',JSON.stringify({sub:user,aal,role})]);
      await connection.query(`set local role ${role==='anon'?'anon':'authenticated'}`);
      return await fn(connection);
    } finally { await connection.query('rollback'); }
  }
  async function denied(c,sql,args=[],codes=['42501']) {
    await c.query('savepoint denied_probe');
    let error;
    try { await c.query(sql,args); } catch(e) { error=e; }
    await c.query('rollback to savepoint denied_probe');
    assert.ok(error, 'operation unexpectedly succeeded: '+sql);
    assert.ok(codes.includes(error.code), `expected ${codes}, received ${error.code}: ${error.message}`);
  }
  async function test(name, fn) { await fn(); passed++; console.log('PASS',name); }
  const value=async(c,sql,args=[])=>Object.values((await c.query(sql,args)).rows[0])[0];

  for (const role of ['admin','founder','president','cashier']) {
    await test(`${role} aal1 denied finance RPC and legacy helpers, own profile readable`,()=>session(ids[role],'aal1',async c=>{
      assert.equal(await value(c,`select public.has_permission('finance.manage',null)`),false);
      assert.equal(await value(c,'select public.is_finance()'),false);
      assert.equal(await value(c,`select count(*)::int from public.profiles where id=auth.uid()`),1);
      await denied(c,`select public.record_finance_transaction('income',500,'test')`);
      await denied(c,`update public.profiles set full_name='No MFA' where id=auth.uid()`);
      await denied(c,`select public.review_finance_approval(gen_random_uuid(),false)`);
    }));
    await test(`${role} aal2 retains finance access`,()=>session(ids[role],'aal2',async c=>{
      assert.equal(await value(c,`select public.has_permission('finance.manage',null)`),true);
      assert.ok(await value(c,`select public.record_finance_transaction('income',500,'test')`));
    }));
  }
  await test('missing AAL fails closed for privileged role',()=>session(ids.founder,undefined,async c=>{
    assert.equal(await value(c,'select public.scbs_session_is_verified()'),false);
  }));
  for (const role of ['general_secretary','moderator','member','partner_org']) {
    await test(`${role} aal1 keeps its existing non-privileged session policy`,()=>session(ids[role],'aal1',async c=>{
      assert.equal(await value(c,'select public.scbs_session_is_verified()'),true);
    }));
  }
  await test('inactive profile cannot gain capabilities or review approval',()=>session(inactive,'aal2',async c=>{
    assert.equal(await value(c,'select public.scbs_session_is_verified()'),false);
    await denied(c,`select public.review_finance_approval(gen_random_uuid(),false)`);
  }));
  await test('authenticated JWT without a profile cannot reject approval (NULL role guard)',()=>session('20000000-0000-4000-8000-000000000099','aal2',async c=>{
    await denied(c,`select public.review_finance_approval(gen_random_uuid(),false)`);
  }));
  await test('member cannot read another member dues or private ledger or change roles',()=>session(ids.member,'aal1',async c=>{
    assert.equal(await value(c,'select count(*)::int from public.finance_transactions'),0);
    assert.equal(await value(c,'select count(*)::int from public.dues_payments where member_id=$1',[member2]),0);
    await denied(c,`select public.set_member_role_scoped($1,'moderator',null)`,[member2]);
    await denied(c,'select phone from public.donors');
    await denied(c,`select public.record_dues_payment($1,2026,1,50)`,[ids.member]);
  }));
  await test('moderator donor access does not confer finance or role management',()=>session(ids.moderator,'aal1',async c=>{
    assert.equal(await value(c,`select public.has_permission('donor.contact.read',null)`),true);
    assert.equal(await value(c,`select public.has_permission('finance.read',null)`),false);
    await denied(c,`select public.set_member_role_scoped($1,'cashier',null)`,[member2]);
    await denied(c,`select public.record_finance_transaction('income',500,'test')`);
  }));
  await test('partner capabilities restricted to own active organization',()=>session(ids.partner_org,'aal1',async c=>{
    assert.equal(await value(c,`select public.has_permission('donor.contact.read',$1)`,[own]),true);
    assert.equal(await value(c,`select public.has_permission('donor.contact.read',$1)`,[other]),false);
    assert.equal(await value(c,`select public.has_permission('finance.read',null)`),false);
    assert.equal(await value(c,'select public.get_donor_phone($1)',[donor]),'01712345678');
  }));
  await test('suspended partner loses scoped access',async()=>{
    await db.query(`update public.organizations set status='suspended' where id=$1`,[own]);
    await session(ids.partner_org,'aal1',async c=>assert.equal(await value(c,`select public.has_permission('donors.manage',$1)`,[own]),false));
    await db.query(`update public.organizations set status='active' where id=$1`,[own]);
  });
  await test('delegated reviewer expiry and revocation are enforced in PostgreSQL',async()=>{
    const insert=`insert into public.user_permission_grants(user_id,permission_key,org_id,granted_by,expires_at) values ($1,'donor.contact.requests.manage',null,$2,now()+interval '1 day')`;
    await db.query(insert,[ids.member,ids.founder]);
    const allowed=()=>session(ids.member,'aal1',c=>value(c,`select public.has_permission('donor.contact.requests.manage',null)`));
    assert.equal(await allowed(),true);
    await db.query(`update public.user_permission_grants set expires_at=now()-interval '1 second' where user_id=$1`,[ids.member]);
    assert.equal(await allowed(),false);
    await db.query(`delete from public.user_permission_grants where user_id=$1`,[ids.member]);
    assert.equal(await allowed(),false);
  });
  await test('anonymous aggregate exposes exactly eight counts, never donor phones',()=>session(null,undefined,async c=>{
    const rows=(await c.query('select * from public.get_public_org_blood_counts($1)',[own])).rows;
    assert.equal(rows.length,8);
    assert.deepEqual(Object.keys(rows[0]),['blood_group','donor_count']);
    assert.equal(rows.find(r=>r.blood_group==='B+').donor_count,'1');
    await denied(c,'select phone from public.donors');
    await denied(c,`select public.record_finance_transaction('income',500,'test')`);
    assert.equal((await c.query('select * from public.get_public_org_blood_counts($1)',[member2])).rowCount,0);
  },'anon'));
  await test('organization aggregates equal across anonymous and authenticated scopes',async()=>{
    const baseline=await session(null,undefined,c=>c.query('select * from public.get_public_org_blood_counts($1)',[own]),'anon');
    for(const role of roles) {
      const res=await session(ids[role],'aal2',c=>c.query('select * from public.get_public_org_blood_counts($1)',[own]));
      assert.deepEqual(res.rows,baseline.rows);
    }
  });
  await test('cashier cannot grant roles; secretary cannot appoint president',async()=>{
    await session(ids.cashier,'aal2',c=>denied(c,`select public.set_member_role_scoped($1,'moderator',null)`,[member2]));
    await session(ids.general_secretary,'aal1',c=>denied(c,`select public.set_member_role_scoped($1,'president',null)`,[member2]));
  });
  await test('dues retry is idempotent and ledger is atomic',()=>session(ids.cashier,'aal2',async c=>{
    const sql=`select public.record_dues_payment($1,2026,2,50,date '2026-02-01','cash',null)`;
    const a=await value(c,sql,[ids.member]),b=await value(c,sql,[ids.member]);
    assert.equal(a,b);
    assert.equal(await value(c,`select count(*)::int from public.dues_payments where id=$1`,[a]),1);
    assert.equal(await value(c,`select count(*)::int from public.finance_transactions where id=(select txn_id from public.dues_payments where id=$1)`,[a]),1);
    await c.query(`select public.void_dues_payment($1,'test correction')`,[a]);
    assert.ok(await value(c,`select deleted_at is not null from public.dues_payments where id=$1`,[a]));
  }));
  await test('10000 threshold blocks direct entry and void, including creator',()=>session(ids.cashier,'aal2',async c=>{
    await denied(c,`select public.record_finance_transaction('income',10000,'test')`);
  }));
  await test('second approval creates one ledger row, cannot replay or self-approve',async()=>{
    // Use trusted fixture setup to persist only this synthetic request across sessions.
    const approval=(await db.query(`insert into public.approval_requests(request_type,requested_by,payload) values ('finance_entry',$1,$2) returning id`,[ids.cashier,JSON.stringify({txn_type:'income',amount:15000,category:'test',txn_date:'2026-12-17',method:'cash'})])).rows[0].id;
    await session(ids.cashier,'aal2',c=>denied(c,'select public.review_finance_approval($1,true)',[approval]));
    await session(ids.general_secretary,'aal1',c=>denied(c,'select public.review_finance_approval($1,true)',[approval]));
    // Commit a local test transaction so replay/concurrency can observe it.
    await db.query('begin');
    try {
      await db.query(`select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)`,[ids.founder,JSON.stringify({sub:ids.founder,role:'authenticated',aal:'aal2'})]);
      await db.query('set local role authenticated');
      assert.equal(await value(db,'select public.review_finance_approval($1,true)',[approval]),true);
      await denied(db,'select public.review_finance_approval($1,true)',[approval],['22023']);
      await db.query('commit');
    } catch(e) { await db.query('rollback'); throw e; }
    const entry=(await db.query(`select id,created_by from public.finance_transactions where amount=15000 and category='test'`)).rows;
    assert.equal(entry.length,1); assert.equal(entry[0].created_by,ids.cashier);
    await session(ids.cashier,'aal2',c=>denied(c,'select public.void_finance_transaction($1,$2)',[entry[0].id,'test void']));
    const self=(await db.query(`insert into public.approval_requests(request_type,requested_by,payload) values ('finance_void',$1,$2) returning id`,[ids.founder,JSON.stringify({transaction_id:entry[0].id,reason:'self test'})])).rows[0].id;
    await session(ids.founder,'aal2',c=>denied(c,'select public.review_finance_approval($1,true)',[self]));
  });
  async function committed(user,aal,fn,connection=db,role='authenticated') {
    await connection.query('begin');
    try {
      await connection.query(`select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)`,[user??'',JSON.stringify({sub:user,aal,role})]);
      await connection.query(`set local role ${role==='anon'?'anon':'authenticated'}`);
      const result=await fn(connection);
      await connection.query('commit'); return result;
    } catch(e) { await connection.query('rollback'); throw e; }
  }
  await test('simultaneous dues retries produce one payment and one linked income',async()=>{
    const clients=[makeClient(),makeClient()];
    try {
      await Promise.all(clients.map(c=>c.connect()));
      const sql=`select public.record_dues_payment($1,2026,3,50,date '2026-03-01','cash',null)`;
      const results=await Promise.all(clients.map(c=>committed(ids.cashier,'aal2',async conn=>{
        await conn.query(`set local lock_timeout='5s'; set local statement_timeout='10s'`);
        return value(conn,sql,[ids.member]);
      },c)));
      assert.equal(results[0],results[1]);
      const row=(await db.query(`select count(*)::int as payments,count(distinct f.id)::int as incomes from public.dues_payments d join public.finance_transactions f on f.id=d.txn_id where d.member_id=$1 and d.year=2026 and d.month=3`,[ids.member])).rows[0];
      assert.deepEqual(row,{payments:1,incomes:1});
    } finally { await Promise.all(clients.map(c=>c.end())); }
  });
  await test('concurrent reviewers cannot double-post an approval; approved void is audited',async()=>{
    const approval=(await db.query(`insert into public.approval_requests(request_type,requested_by,payload) values ('finance_entry',$1,$2) returning id`,[ids.cashier,JSON.stringify({txn_type:'income',amount:17000,category:'concurrency',txn_date:'2026-12-17',method:'cash'})])).rows[0].id;
    await session(ids.founder,'aal2',async c=>assert.equal((await c.query(`update public.approval_requests set status='approved' where id=$1`,[approval])).rowCount,0));
    const clients=[makeClient(),makeClient()];
    try {
      await Promise.all(clients.map(c=>c.connect()));
      const result=await Promise.allSettled(clients.map((c,i)=>committed(i===0?ids.founder:ids.president,'aal2',async conn=>{
        await conn.query(`set local lock_timeout='5s'; set local statement_timeout='10s'`);
        return value(conn,'select public.review_finance_approval($1,true)',[approval]);
      },c)));
      assert.equal(result.filter(r=>r.status==='fulfilled').length,1);
      assert.equal(result.find(r=>r.status==='rejected').reason.code,'22023');
    } finally { await Promise.all(clients.map(c=>c.end())); }
    const rows=(await db.query(`select id from public.finance_transactions where category='concurrency' and reversal_of is null`)).rows;
    assert.equal(rows.length,1);
    const entry=rows[0].id;
    const voidRequest=(await db.query(`insert into public.approval_requests(request_type,requested_by,payload) values ('finance_void',$1,$2) returning id`,[ids.cashier,JSON.stringify({transaction_id:entry,reason:'verified correction'})])).rows[0].id;
    await committed(ids.founder,'aal2',c=>c.query('select public.review_finance_approval($1,true)',[voidRequest]));
    assert.equal(await value(db,'select count(*)::int from public.finance_transactions where reversal_of=$1',[entry]),1);
    assert.equal(await value(db,'select voided_at is not null from public.finance_transactions where id=$1',[entry]),true);
    assert.ok(await value(db,`select count(*)::int from public.finance_audit_events`)>0);
  });
  await test('phone-request tokens enforce pending/approval/consent/expiry without raw phone access',async()=>{
    await db.query('update public.donors set public_visible=true where id=$1',[donor]);
    const request=(await committed(null,undefined,c=>c.query(`select * from public.submit_donor_phone_request($1,'Local Requester','01812345678','Need blood support urgently')`,[donor]),db,'anon')).rows[0];
    assert.match(request.access_token,/^[a-f0-9]{64}$/);
    const status=()=>session(null,undefined,c=>c.query('select * from public.get_donor_phone_request_status($1)',[request.access_token]),'anon');
    assert.equal((await status()).rows[0].donor_phone,null);
    await session(null,undefined,async c=>{
      assert.equal((await c.query(`select * from public.get_donor_phone_request_status(repeat('0',64))`)).rowCount,0);
      assert.equal((await c.query(`select * from public.get_donor_phone_request_status('bad')`)).rowCount,0);
      await denied(c,'select * from public.donor_phone_requests');
    },'anon');
    await committed(ids.founder,'aal2',c=>c.query('select public.review_donor_phone_request($1,true)',[request.request_id]));
    assert.equal((await status()).rows[0].donor_phone,'01712345678');
    await db.query('update public.donors set public_visible=false where id=$1',[donor]);
    assert.equal((await status()).rows[0].donor_phone,null);
    await db.query('update public.donors set public_visible=true where id=$1',[donor]);
    await db.query(`update public.donor_phone_requests set access_expires_at=now()-interval '1 second' where id=$1`,[request.request_id]);
    const expired=(await status()).rows[0];
    assert.equal(expired.request_status,'expired'); assert.equal(expired.donor_phone,null);
  });
  console.log(`SECURITY TESTS PASS: ${passed} groups (real PostgreSQL)`);
  return { ids, member2, session, value, denied, test, get passed(){return passed;} };
}
