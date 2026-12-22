-- =====================================================================
--  PHASE 9 — "ফোন নম্বর শুধু সংগঠনের লোক দেখবে"
--  ---------------------------------------------------------------------
--  চালানোর আগে: schema.sql → … → phase8-form-privileges.sql, তারপর এই ফাইল।
--  নিরাপদে বারবার চালানো যায় (idempotent)। শুধুই আটকায়, কিছু খুলে দেয় না।
--
--  প্রতিষ্ঠাতার নির্দেশ (১২ ডিসেম্বর ২০২৬):
--    "দাতার তালিকা পাবলিক — কিন্তু দাতার ফোন নম্বরগুলো পাবলিক দেখতে পারবে
--     না। এগুলো দেখতে পারবে সংগঠনের যে কেউ [অর্থাৎ সক্রিয় সদস্য/পদাধিকারী]।"
--
--  যা ইতিমধ্যেই ঠিক ছিল (লাইভে যাচাই করা):
--    • `public_donors` ভিউতে ফোন নেই — নাম, গ্রুপ, জেলা, উপজেলা ছাড়া
--      কিছু নেই; `anon`ও সেই ভিউ থেকে ফোন পড়তে পারে না।
--    • `donors.phone` কলামে `anon`/`authenticated`-এর SELECT নেই।
--    • `get_donor_contact()` SECURITY DEFINER; ভেতরে লগইন, সক্রিয় প্রোফাইল ও
--      `donor.contact.read` — তিনটাই যাচাই হয়, আর প্রতিটি নম্বর-খোঁজ
--      `donor_contact_events`-এ লেখা হয়।
--
--  যা লাইভে ফুটো হচ্ছিল (প্রমাণ সহ):
--    ১) `blood_requests`-এ "Public can view blood requests" নামের নীতি ছিল
--       `for select using (true)` — অর্থাৎ **যে কেউ লগইন না করেও** রোগীর
--       পরিবারের `contact_phone`, `hemoglobin`, `disease`, `patient_age`,
--       `patient_gender` পড়তে পারত। `authenticated`-এর কাছে টেবিল-স্তরের
--       SELECT থাকায় সেটাই বাস্তবে ঘটত। (phase2-এ লাগানো নীতিটি phase3/4-এর
--       `drop policy … "Own or staff request read"`-এর সঙ্গে পুরোনো নীতিটি
--       রয়ে গিয়েছিল।) → ১-এ সরানো হচ্ছে।
--    ২) `contacts` টেবিলে "Anyone submit contact" নীতি `insert`-এর জন্য, কিন্তু
--       `anon`-এর `contacts.phone` কলামে **SELECT** গ্র্যান্ট ছিল; SELECT-এর
--       কোনো নীতি না থাকায় RLS আটকাত — তবু ভবিষ্যতে একটি ভুল নীতি যোগ হলে
--       পুরো ইনবক্স (নাম, ইমেইল, ফোন, বার্তা) খুলে যেত। → ২-এ গ্র্যান্ট
--       প্রত্যাহার।
--    ৩) `volunteers`-এ "Public volunteers read" নীতি প্রত্যেক লগইন-করা
--       অ্যাকাউন্টকে (এমনকি নতুন নিবন্ধিত `member`-কেও) প্রতিটি
--       স্বেচ্ছাসেবকের ফোন নম্বর দিত — শুধু `is_staff()`-এর জন্য রাখা হচ্ছে।
--    ৪) নিবন্ধন ফর্মে `user_id` কলামে SELECT/UPDATE থাকলেও RLS কেবল
--       `user_id = auth.uid()` সারি দেয় — অর্থাৎ কেউ নিজের ফোন ছাড়া
--       অন্যদের ফোন পড়তে পারে না। (এই পথটি ঠিকই আছে, বদলানো হয়নি।)
--
--  ⚠️ যা বদলাচ্ছে না:
--    • সদস্য নিজের দাতা-প্রোফাইল (উপজেলা, এলাকা, শেষ রক্তদানের তারিখ,
--      availability, consent) আগের মতোই সম্পাদনা করবেন — `user_id` = নিজের।
--    • দাতা ফোন খোঁজার একমাত্র অনুমোদিত পথ `get_donor_contact()` ঠিক আছে,
--      শুধু `donor.contact.read`-ধারী (founder/admin/president/সম্পাদক/
--      ক্যাশিয়ার/মডারেটর এবং সংগঠনের নিজের সীমায় partner_org)।
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- ১) blood_requests: পুরোনো "কেউ দেখতে পারবে" নীতি সরানো
--    পুরোনো phase2 নীতিটি (`public_volunteers`-এর মতো) নাম বদলে দাঁড়িয়ে
--    ছিল। এখন পড়া যাবে শুধু নিজের অনুরোধ (requested_by) বা স্টাফের কাছে।
--    পাবলিক পর্দা `public_blood_requests` ভিউ ব্যবহার করে — সেখানে
--    contact_phone নেই।
-- ---------------------------------------------------------------------
drop policy if exists "Public can view blood requests" on public.blood_requests;
drop policy if exists "Anyone can post blood request" on public.blood_requests;
drop policy if exists "Anyone post blood request" on public.blood_requests;

-- পাবলিক ফর্ম শুধু নিজের নামে অনুরোধ জমা দেয়; স্তর, স্ট্যাটাস ইত্যাদি
-- phase8-এর check constraint আগেই সামলায়।
create policy "Anyone can post blood request"
  on public.blood_requests for insert
  with check (true);

-- ---------------------------------------------------------------------
-- ২) contacts: anon-এর SELECT গ্র্যান্ট প্রত্যাহার (INSERT অক্ষত)
-- ---------------------------------------------------------------------
revoke select on public.contacts from anon;
revoke select (phone) on public.contacts from anon;

-- ---------------------------------------------------------------------
-- ৩) volunteers: ফোন শুধু স্টাফ
-- ---------------------------------------------------------------------
drop policy if exists "Public volunteers read" on public.volunteers;
drop policy if exists "Staff volunteers read" on public.volunteers;
create policy "Staff volunteers read"
  on public.volunteers for select
  using (public.is_staff());

-- প্রমাণের জন্য: না-লগইন কেউ বেস-টেবিল থেকে কিছুই পড়বে না।
revoke select on public.volunteers from anon;

-- ---------------------------------------------------------------------
-- ৪) লাইভ প্রমাণ — চালানোর পরেই দেখা যাবে (লগ/নোটিশে না, ফলাফলে)
-- ---------------------------------------------------------------------
select
  has_table_privilege('anon', 'public.donors', 'select')                as anon_donors,
  has_column_privilege('anon', 'public.donors', 'phone', 'select')      as anon_donor_phone,
  has_column_privilege('authenticated', 'public.donors', 'phone', 'select')
                                                                        as auth_donor_phone,
  has_table_privilege('anon', 'public.public_donors', 'select')         as anon_public_view,
  has_column_privilege('anon', 'public.contacts', 'phone', 'select')    as anon_contact_phone,
  has_table_privilege('anon', 'public.volunteers', 'select')            as anon_volunteers,
  has_column_privilege('authenticated', 'public.volunteers', 'phone', 'select')
                                                                        as auth_volunteer_phone,
  has_function_privilege('authenticated',
    'public.get_donor_contact(uuid,text,text)', 'execute')              as auth_contact_rpc;

commit;
