import assert from 'node:assert/strict';

// Stand-ins for the hosted pg_net and Vault extensions. Nothing leaves this
// process: http_post only records what would have been sent.
export const alertStubs = `
create schema net; create schema vault;
create table net.sent(id bigint generated always as identity primary key, url text, body jsonb);
create table net._http_response(id bigint, status_code integer, content text, error_msg text);
create table vault.decrypted_secrets(name text primary key, decrypted_secret text);
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds integer default 5000)
returns bigint language sql as $$ insert into net.sent(url,body) values ($1,$2) returning id $$;`;

export async function requestAlertTests(db, { ids, session, denied }) {
  const rows = async (sql, args) => (await db.query(sql, args)).rows;
  const add = async (over = {}) => {
    const r = { group: 'O+', upazila: 'সুনামগঞ্জ সদর', days: 0, status: 'approved', ...over };
    return (await rows(`insert into public.blood_requests(patient_name,blood_group,units_needed,hospital,district,upazila,needed_date,contact_name,contact_phone,message,disease,hemoglobin,status)
      values ('Secret Patient',$1,2,'Secret Hospital','সুনামগঞ্জ',$2,(now() at time zone 'Asia/Dhaka')::date+$3::int,'Secret Contact','01712345678','Secret note','Secret illness','7.5',$4) returning id`,
      [r.group, r.upazila, r.days, r.status]))[0].id;
  };
  const alert = async id => (await rows('select * from public.request_alerts where request_id=$1', [id]))[0];
  const sent = async () => rows('select * from net.sent order by id');

  // Not configured: the request is saved, nothing is sent, nothing leaks later.
  const early = await add();
  assert.equal((await sent()).length, 0);
  assert.equal((await alert(early)).last_error, 'not configured');
  await db.query(`update public.request_alerts set created_at=now()-interval '7 hours' where request_id=$1`, [early]);
  await db.query(`insert into vault.decrypted_secrets values ('telegram_bot_token','TEST-TOKEN'),('telegram_chat_id','-100')`);
  await db.query('select public.dispatch_request_alerts()');
  assert.equal((await sent()).length, 0, 'an old backlog must not be released');

  // Exactly one message, with only the agreed fields.
  const first = await add();
  let out = await sent();
  assert.equal(out.length, 1);
  assert.equal(out[0].url, 'https://api.telegram.org/botTEST-TOKEN/sendMessage');
  assert.equal(out[0].body.chat_id, '-100');
  for (const part of ['O+', 'সুনামগঞ্জ সদর', '(আজ)', `/requests/${first}`, '/dashboard']) assert.ok(out[0].body.text.includes(part), part);
  assert.doesNotMatch(out[0].body.text, /Secret|1712345678|7\.5/);
  assert.equal(await add({ status: 'completed' }).then(alert), undefined, 'a closed request raises no alert');

  // Failure is recorded and retried; success stops the retries.
  await db.query(`insert into net._http_response values ($1,400,'{"description":"chat not found"}',null)`, [(await alert(first)).net_id]);
  await db.query('select public.dispatch_request_alerts()');
  assert.equal((await alert(first)).attempts, 2);
  await db.query(`insert into net._http_response values ($1,200,'{"ok":true}',null)`, [(await alert(first)).net_id]);
  await db.query('select public.dispatch_request_alerts()');
  await db.query('select public.dispatch_request_alerts()');
  assert.ok((await alert(first)).sent_at);
  assert.equal((await sent()).length, 2);

  // Five attempts at most, and none for a request that has been closed.
  const failing = await add({ days: 1 });
  await db.query('update public.request_alerts set attempts=5, net_id=null where request_id=$1', [failing]);
  const closed = await add();
  await db.query('update public.request_alerts set net_id=null where request_id=$1', [closed]);
  await db.query(`update public.blood_requests set status='cancelled' where id=$1`, [closed]);
  const before = (await sent()).length;
  await db.query('select public.dispatch_request_alerts()');
  assert.equal((await sent()).length, before);

  // Optional details: off by default, switched on only by an administrator.
  await db.query('update public.request_alerts set last_attempt_at=null');
// session() always rolls back, so a saved setting needs its own committed transaction.
  const saveSettings = (vals) => db.query('begin')
    .then(() => db.query(`select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)`, [ids.founder, JSON.stringify({ sub: ids.founder, aal: 'aal2', role: 'authenticated' })]))
    .then(() => db.query('set local role authenticated'))
    .then(() => db.query('select public.set_alert_settings($1,$2,$3,$4)', vals))
    .then(() => db.query('commit'), async e => { await db.query('rollback'); throw e; });
  const sendNew = async (over = {}) => { const id = await add(over); return (await sent()).at(-1).body.text; };
  assert.doesNotMatch(await sendNew(), /ইউনিট|হাসপাতাল|ফোন|যোগাযোগ/);
  await session(ids.moderator, 'aal1', async c => {
    await denied(c, 'select * from public.get_alert_settings()');
    await denied(c, 'select public.set_alert_settings(true,true,true,true)');
  });
  await session(ids.general_secretary, 'aal1', async c => {
    await denied(c, 'select public.set_alert_settings(true,true,true,true)');
  });
  await saveSettings([true, true, false, false]);
  let txt = await sendNew();
  assert.match(txt, /ইউনিট: 2/);
  assert.match(txt, /হাসপাতাল: Secret Hospital/);
  assert.doesNotMatch(txt, /Secret Contact|01712345678/);
  assert.equal(txt.split('\n').length, 10);
  await saveSettings([false, false, true, true]);
  txt = await sendNew();
  assert.match(txt, /যোগাযোগ: Secret Contact/);
  assert.match(txt, /ফোন: 01712345678/);
  assert.doesNotMatch(txt, /Secret Hospital|ইউনিট/);
  await saveSettings([false, false, false, false]);
  assert.doesNotMatch(await sendNew(), /ইউনিট|হাসপাতাল|ফোন|যোগাযোগ/);
  console.log('PASS alert settings: off by default, admin only, optional lines only when switched on');

  // Visitor-supplied text cannot add a link, a mention or another line.
  await add({ upazila: 'https://evil.example/@all\nগ্রুপ: AB-' });
  const text = (await sent()).at(-1).body.text;
  assert.doesNotMatch(text, /evil\.example|@|https:\/\/evil/);
  assert.equal(text.split('\n').length, 8);

  // A flood of requests is all saved but does not flood the group.
  const total = (await rows('select count(*)::int n from public.blood_requests'))[0].n;
  for (let i = 0; i < 15; i++) await add();
  assert.equal((await rows('select count(*)::int n from public.blood_requests'))[0].n, total + 15);
  assert.equal((await rows(`select count(*)::int n from public.request_alerts where last_attempt_at > now()-interval '10 minutes'`))[0].n, 10);

  // A broken sender must never lose the request.
  await db.query('alter function net.http_post(text,jsonb,jsonb,jsonb,integer) rename to http_post_off');
  await db.query('update public.request_alerts set last_attempt_at=null');
  assert.ok(await add());
  await db.query('alter table public.request_alerts rename to request_alerts_off');
  assert.ok(await add());
  await db.query('alter table public.request_alerts_off rename to request_alerts');
  await db.query('alter function net.http_post_off(text,jsonb,jsonb,jsonb,integer) rename to http_post');
  // The public form itself, as an anonymous visitor.
  await session(null, undefined, async c => {
    await c.query(`insert into public.blood_requests(patient_name,blood_group,units_needed,hospital,district,upazila,needed_date,contact_name,contact_phone) values ('Anon Patient','A+',1,'Hospital','সুনামগঞ্জ','ছাতক',(now() at time zone 'Asia/Dhaka')::date,'Anon Contact','01712345678')`);
  }, 'anon');
  console.log('PASS request alerts: minimal message, retry, cap, flood, unconfigured and broken-sender behaviour');

  // Claims: staff only, first press wins, only the owner or an admin releases.
  const list = async c => (await c.query('select * from public.list_active_requests_for_staff()')).rows;
  await session(ids.moderator, 'aal1', async c => {
    const mine = (await list(c)).find(r => r.id === first);
    assert.equal(mine.claimed_by_name, null);
    assert.deepEqual(Object.keys(mine).sort(), ['blood_component','blood_group','claimed_by_me','claimed_by_name','created_at','district','hospital','id','needed_date','units_needed','upazila']);
    await c.query('select public.claim_blood_request($1)', [first]);
    await c.query('select public.claim_blood_request($1)', [first]);
    assert.equal((await list(c)).find(r => r.id === first).claimed_by_me, true);
    await denied(c, 'select public.claim_blood_request($1)', [closed], ['P0002']);
    await denied(c, 'select * from public.request_claims');
    await denied(c, 'select * from public.request_alerts');
    await denied(c, `select public.scbs_post_telegram('x')`);
    await denied(c, 'select public.dispatch_request_alerts()');
  });
  const setClaim = () => db.query('insert into public.request_claims(request_id,claimed_by) values ($1,$2) on conflict do nothing', [first, ids.moderator]);
  await setClaim();
  await session(ids.general_secretary, 'aal1', async c => {
    assert.equal((await list(c)).find(r => r.id === first).claimed_by_me, false);
    await denied(c, 'select public.claim_blood_request($1)', [first], ['23505']);
    await denied(c, 'select public.release_blood_request($1)', [first]);
  });
  await session(ids.founder, 'aal2', c => c.query('select public.release_blood_request($1)', [first]));
  await setClaim();
  await session(ids.moderator, 'aal1', c => c.query('select public.release_blood_request($1)', [first]));
  for (const role of ['member', 'partner_org']) await session(ids[role], 'aal1', async c => {
    await denied(c, 'select * from public.list_active_requests_for_staff()');
    await denied(c, 'select public.claim_blood_request($1)', [first]);
    await denied(c, 'select public.release_blood_request($1)', [first]);
  });
  await session(null, undefined, async c => {
    await denied(c, 'select * from public.list_active_requests_for_staff()');
    await denied(c, 'select public.claim_blood_request($1)', [first]);
  }, 'anon');
  await db.query(`delete from public.blood_requests where patient_name in ('Secret Patient','Anon Patient')`);
  console.log('PASS request claims: staff only, first press wins, owner/admin release, no private fields');
}
