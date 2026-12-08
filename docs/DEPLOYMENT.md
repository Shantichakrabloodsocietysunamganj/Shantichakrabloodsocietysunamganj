# ডিপ্লয়মেন্ট রানবুক — শান্তিচক্র ব্লাড সোসাইটি

এই নথিটি deployment ও database rollout-এর ছোট অপারেশনাল চেকলিস্ট। গোপন credential/ধাপে-ধাপে Vercel নির্দেশনার জন্য repository root-এর [`DEPLOYMENT.md`](../DEPLOYMENT.md) দেখুন। CI/workflow সম্পর্কে [`ci/README.md`](ci/README.md)।

## বর্তমান production অবস্থা (২০২৬-১২-০৭)

- Frontend: Vercel, Next.js 15, root directory `frontend`।
- Supabase: `phase4_public_ledger_permissions` version `20261207100316` live; migration-পরবর্তী read-only role/privacy checks পাস করেছে।
- Production code deploy-এর আগে build/test ফলাফল ও Vercel deployment-এ `READY`/`PROMOTED` অবস্থা যাচাই করুন।
- Phase 4-এর জন্য Supabase staging branch তৈরি করতে গেলে বর্তমান plan-এ entitlement error এসেছিল। PGlite regression checks staging PostgreSQL-এর বিকল্প নয়—পরবর্তী live migration-এর আগে সম্ভব হলে প্রকৃত staging/backup/rollback plan ব্যবহার করুন।

## Environment configuration

Vercel-এর Environment Variables-এ মানগুলো সংরক্ষণ করুন; কোনো value নথিতে বা source control-এ লিখবেন না। সাধারণ variable-এর নাম:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (public/anon key; RLS-ই authorization boundary)
- `CONTACT_RATE_LIMIT_SALT`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- AI provider ব্যবহার করলে `GEMINI_API_KEY` বা `OPENAI_API_KEY`

`service_role` key কখনো browser bundle বা `NEXT_PUBLIC_*` variable-এ দেবেন না। Cloudinary secret server-side only। আগের deployment guide-এ প্রকাশিত Cloudinary secret-টি compromised ধরে rotate করতে হবে; বর্তমান কপি মুছে দিলেও Git history থেকে পুরোনো value যায় না।

## Database rollout

1. প্রথমে `supabase/MIGRATIONS.md` পড়ে target project-এর migration history ও schema যাচাই করুন।
2. বিদ্যমান production-এ `schema.sql` থেকে শুরু করে পুরো migration list অন্ধভাবে rerun করবেন না। কেবল review করা, অনুপস্থিত additive migration apply করুন।
3. Backup/rollback plan, role/RLS boundary test এবং post-migration read-only verification লিখে রাখুন।
4. SQL application code থেকে auto-run করবেন না। অনুমোদিত Supabase SQL Editor/CLI ব্যবহার করুন।
5. `supabase/enable-realtime.sql` deprecated/no-op; raw `blood_requests` বা `donors` table-এ Realtime publication চালু করবেন না। Public feed নিরাপদ view polling ব্যবহার করে।

## Privileged access

প্রথম founder বা অন্য কোনো privileged role তৈরির জন্য raw `UPDATE public.profiles SET role = ...` ব্যবহার করবেন না। Role changes protected RPC/capability rules এবং audit trail দিয়ে করতে হবে। Bootstrap flow না জানা থাকলে অনুমোদিত database owner-কে দিয়ে পদ্ধতিটি যাচাই করুন; role নিজে assign করে privilege escalation করবেন না।

## Production release checklist

- [ ] `npm ci`, `npm test -- --run`, `npm run typecheck`, `npm run lint`, `npm run build` সফল
- [ ] Vercel build logs-এ কোনো fatal error নেই; deployment `READY` এবং production `PROMOTED`
- [ ] Homepage, donor directory, requests, blood-seekers, login/dashboard smoke test
- [ ] Anonymous API/view response-এ phone, medical, member-dues বা private finance field নেই
- [ ] Member/partner/staff permission checks test accounts দিয়ে যাচাই
- [ ] Migration ID/version, যাচাই, পরিচিত warning এবং rollback note নথিভুক্ত
