import type { Metadata } from "next";
import Link from "next/link";
import CampaignsClient from "./CampaignsClient";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: lang === "en" ? "Blood campaigns & donor directory | Shantichakra Blood Society" : "রক্তদান ক্যাম্পেইন ও দাতা তালিকা | শান্তিচক্র ব্লাড সোসাইটি",
    description: lang === "en" ? "View blood donation campaigns in Sunamganj and donors who consented to directory listing. Request permission to access a phone number." : "সুনামগঞ্জের চলমান রক্তদান ক্যাম্পেইন এবং সম্মতিপ্রাপ্ত দাতাদের তালিকা দেখুন। ফোন নম্বরের জন্য অনুমতি অনুরোধ করুন।",
    robots: { index: true, follow: true },
  };
}

export default async function CampaignsPage() {
  const supabase = await createClient();
  const [{ data: campaigns }, { data: donors }] = await Promise.all([
    supabase.from("public_blood_campaigns").select("id,title,description:details,location:venue,starts_at,ends_at,status,is_live").order("starts_at", { ascending: true }),
    supabase.from("public_campaign_roster").select("id,campaign_id,campaign_title,organization_id,organization_name,full_name,blood_group,district,upazila,created_at").order("full_name", { ascending: true }),
  ]);
  return <main className="container-page py-8 sm:py-12">
    <header className="max-w-3xl"><span className="eyebrow">রক্তদান কর্মসূচি</span><h1 className="page-title mt-3">ক্যাম্পেইন ও দাতা তালিকা</h1><p className="mt-3 text-base leading-7 text-ink-2">সময় নির্ধারিত ক্যাম্পেইন এখানে স্বয়ংক্রিয়ভাবে চলমান হিসেবে দেখাবে। দাতাদের ফোন নম্বর গোপন থাকে; যোগাযোগের জন্য অনুমতি অনুরোধ করুন।</p></header>
    <CampaignsClient campaigns={campaigns ?? []} donors={donors ?? []}/>
    <p className="mt-8 text-xs leading-6 text-ink-3">রক্তদানের উপযুক্ততা ও দাতার বর্তমান প্রাপ্যতা সরাসরি নিশ্চিত করুন। কোনো জরুরি অবস্থায় নিকটস্থ হাসপাতাল বা ব্লাড ব্যাংকের সঙ্গে যোগাযোগ করুন।</p>
  </main>;
}
