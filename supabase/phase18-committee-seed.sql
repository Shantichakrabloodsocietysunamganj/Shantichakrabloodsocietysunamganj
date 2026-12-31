-- =====================================================================
--  phase18-এর সাথে — কমিটির প্রাথমিক তালিকা (seeding)
--  চালানো হয়েছে: ২০২৬-১২-৩০, প্রোডাকশনে (migration `20261230120243`-এর পরে)
--
--  কেন দরকার: `committee_members` টেবিলটা **খালি** ছিল — লাইভ সাইট তখন
--  `src/data/site.ts`-এর স্ট্যাটিক তালিকা দেখাত, যা অ্যাডমিন থেকে বদলানো
--  যেত না। এই সিড সেই নামগুলো ডেটাবেসে তোলে, যাতে `/admin/committee`
--  থেকে ছবি, পদ, মেয়াদ, পরিচিতি — সব সম্পাদনা করা যায়।
--
--  নোট:
--   • `রাহাত আহমেদ` (প্রতিষ্ঠাতা তালিকায়) আর `রাহাত আহমদ` (সাধারণ সম্পাদক)
--     একই মানুষ — তাই **একবারই** রাখা হয়েছে, পদ: "সহ-প্রতিষ্ঠাতা ও সাধারণ
--     সম্পাদক", স্তর `secretary`। ফলে মোট ২২ জন (৫ প্রতিষ্ঠাতার বদলে ৪)।
--   • ছবি শুধু যাঁদের ডেটায় ঠিকানা ছিল (সালমান আহমেদ, রাহাত আহমদ)।
--   • `where not exists` — টেবিলে আগে থেকে ডেটা থাকলে কিছুই ঢোকে না।
--
--  সিদ্ধান্ত বদলালে: অ্যাডমিন প্যানেল থেকেই সম্পাদনা/মুছে ফেলা যাবে।
--  পুরো সিড ফেরাতে:  delete from public.committee_members where term = '২০২৬–২০২৭';
-- =====================================================================

insert into public.committee_members (name, role, category, tier, "order", photo_url, term, is_active)
select v.name, v.role, v.category, v.tier, v.ord, v.photo_url, v.term, v.is_active
from (values
  ('সালমান আহমেদ', 'প্রতিষ্ঠাতা সদস্য', 'founder', 'founder', 0, 'https://res.cloudinary.com/easd4c4k/image/upload/v1785333426/IMG_20260710_181427963_jzig7z.jpg', '২০২৬–২০২৭', true),
  ('জুবায়ের আহমেদ', 'প্রতিষ্ঠাতা সদস্য', 'founder', 'founder', 1, null, '২০২৬–২০২৭', true),
  ('আশরাফুল আলম', 'প্রতিষ্ঠাতা সদস্য', 'founder', 'founder', 2, null, '২০২৬–২০২৭', true),
  ('হিরণ', 'প্রতিষ্ঠাতা সদস্য', 'founder', 'founder', 3, null, '২০২৬–২০২৭', true),
  ('আবু সালেহ', 'সভাপতি', 'member', 'president', 0, null, '২০২৬–২০২৭', true),
  ('রাহাত আহমদ', 'সহ-প্রতিষ্ঠাতা ও সাধারণ সম্পাদক', 'member', 'secretary', 0, 'https://res.cloudinary.com/easd4c4k/image/upload/v1785333427/IMG_20260520_122929449_lqtjjm.jpg', '২০২৬–২০২৭', true),
  ('আলী আহমদ দুলাল', 'সিনিয়র সহ-সভাপতি', 'member', 'executive', 0, null, '২০২৬–২০২৭', true),
  ('ইয়াহিয়া', 'সহ-সভাপতি', 'member', 'executive', 1, null, '২০২৬–২০২৭', true),
  ('সুলতান আহমদ', 'সহ-সভাপতি', 'member', 'executive', 2, null, '২০২৬–২০২৭', true),
  ('মিজানুর রহমান', 'সহ-সভাপতি', 'member', 'executive', 3, null, '২০২৬–২০২৭', true),
  ('তোফায়েল আহমদ', 'সহ-সাধারণ সম্পাদক', 'member', 'executive', 4, null, '২০২৬–২০২৭', true),
  ('দিলোয়ার হোসেন', 'সহ-সাধারণ সম্পাদক', 'member', 'executive', 5, null, '২০২৬–২০২৭', true),
  ('ওয়ালীদ আহমদ', 'সহ-সাধারণ সম্পাদক', 'member', 'executive', 6, null, '২০২৬–২০২৭', true),
  ('সুলাইমান হানাফী', 'ক্যাম্পেইন বিষয়ক সম্পাদক', 'member', 'executive', 7, null, '২০২৬–২০২৭', true),
  ('কামরুজ্জামান', 'সাংগঠনিক সম্পাদক', 'member', 'executive', 8, null, '২০২৬–২০২৭', true),
  ('হৃদয়', 'সহ-সাংগঠনিক সম্পাদক', 'member', 'executive', 9, null, '২০২৬–২০২৭', true),
  ('হাম্মাদ আহমদ', 'অর্থ সম্পাদক', 'member', 'executive', 10, null, '২০২৬–২০২৭', true),
  ('সালমান আহমদ', 'প্রচার সম্পাদক', 'member', 'executive', 11, null, '২০২৬–২০২৭', true),
  ('রুমেল আহমদ', 'দপ্তর বিষয়ক সম্পাদক', 'member', 'executive', 12, null, '২০২৬–২০২৭', true),
  ('হাসান আহমদ', 'কার্যকরী সদস্য', 'member', 'executive', 13, null, '২০২৬–২০২৭', true),
  ('সাকিব আহমদ', 'কার্যকরী সদস্য', 'member', 'executive', 14, null, '২০২৬–২০২৭', true),
  ('মুহিবুর রহমান', 'কার্যকরী সদস্য', 'member', 'executive', 15, null, '২০২৬–২০২৭', true)
) as v(name, role, category, tier, ord, photo_url, term, is_active)
where not exists (select 1 from public.committee_members);

-- ---------------------------------------------------------------------
--  সাধারণ সম্পাদকের সোশ্যাল লিংক
--
--  প্রতিষ্ঠাতা (রাহাত আহমদ) নিজের সাইট rahatahmed.site-এর JSON-LD
--  `sameAs` থেকে ঠিকানাগুলো দিয়েছেন — বানানো কিছু নয় (ফেসবুক,
--  ইনস্টাগ্রাম, ইউটিউব, টিকটক, গিটহাব)। লাইভেও বসানো
--  হয়েছে; এখানে রাখা হলো যাতে নতুন এনভায়রনমেন্টেও একই ফল আসে।
--  (অ্যাডমিন → কমিটি → সম্পাদনা থেকেও বদলানো যাবে।)
-- ---------------------------------------------------------------------
update public.committee_members
set socials = coalesce(socials, '{}'::jsonb) || jsonb_build_object(
  'facebook', 'https://www.facebook.com/rahat.ahmed.948943',
  'instagram', 'https://www.instagram.com/rahatahm6d/',
  'youtube', 'https://www.youtube.com/@RahatAhmedOfficial0',
  'tiktok', 'https://www.tiktok.com/@rahatvives',
  'github', 'https://github.com/rahatahmedbd'
)
where name = 'রাহাত আহমদ' and tier = 'secretary' and deleted_at is null;
