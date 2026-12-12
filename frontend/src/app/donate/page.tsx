import type { Metadata } from "next";
import Link from "next/link";
import {
  CreditCard,
  Droplets,
  FlaskConical,
  Megaphone,
  Phone,
  ShieldCheck,
  Truck,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import SectionHeading from "@/components/ui/SectionHeading";
import CopyButton from "@/components/CopyButton";
import Reveal from "@/components/Reveal";
import { site } from "@/data/site";
import { telHref } from "@/lib/format";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Financial Support & Donate" : "আর্থিক সহযোগিতা (Financial Support & Donate)",
    description: lang === "en"
      ? "Review financial-support methods and possible uses listed by Shantichakra Blood Society Sunamganj. Verify recipient and payment details independently before sending money."
      : "শান্তিচক্র ব্লাড সোসাইটির তালিকাভুক্ত আর্থিক সহযোগিতার পদ্ধতি ও সম্ভাব্য ব্যবহার দেখুন। অর্থ পাঠানোর আগে প্রাপক ও পেমেন্টের তথ্য স্বাধীনভাবে যাচাই করুন.",
    alternates: { canonical: "/donate" },
    openGraph: {
      title:
        lang === "en" ? "Financial Support & Donate | Shantichakra Blood Society Sunamganj" : "আর্থিক সহযোগিতা (Financial Support & Donate) | Shantichakra Blood Society Sunamganj",
      description: lang === "en"
        ? "Review financial-support methods and possible uses listed by Shantichakra Blood Society Sunamganj. Verify recipient and payment details independently before sending money."
        : "শান্তিচক্র ব্লাড সোসাইটির তালিকাভুক্ত আর্থিক সহযোগিতার পদ্ধতি ও সম্ভাব্য ব্যবহার দেখুন। অর্থ পাঠানোর আগে প্রাপক ও পেমেন্টের তথ্য স্বাধীনভাবে যাচাই করুন।",
      url: absoluteUrl("/donate"),
      type: "website",
    },
  };
}

export const revalidate = 60;

type DonationMethod = {
  id: string;
  method_name: string;
  account_number: string;
  account_type: string | null;
  logo_url: string | null;
  qr_url: string | null;
  instructions: string | null;
  is_active: boolean;
  order: number;
};

const supports = [
  {
    icon: Droplets,
    title: "রক্তদান শিবির",
    desc: "সম্ভাব্য সহায়তার ক্ষেত্র: শিবির আয়োজন ও সংশ্লিষ্ট উপকরণ।",
  },
  {
    icon: FlaskConical,
    title: "রক্তের গ্রুপ নির্ধারণ",
    desc: "সম্ভাব্য সহায়তার ক্ষেত্র: রক্তের গ্রুপ নির্ধারণের কিট।",
  },
  {
    icon: Truck,
    title: "দূরবর্তী এলাকায় সমন্বয়",
    desc: "সম্ভাব্য সহায়তার ক্ষেত্র: দূরবর্তী এলাকায় সমন্বয়ের যাতায়াত।",
  },
  {
    icon: Megaphone,
    title: "সচেতনতা",
    desc: "সম্ভাব্য সহায়তার ক্ষেত্র: স্বেচ্ছায় রক্তদান নিয়ে সচেতনতা কার্যক্রম।",
  },
];

export default async function DonatePage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const supabase = await createClient();
  let methods: DonationMethod[] = [];
  try {
    const { data } = await supabase
      .from("donation_methods")
      .select("*")
      .eq("is_active", true)
      .is("deleted_at", null)
      .order("order", { ascending: true });
    methods = (data as DonationMethod[]) ?? [];
  } catch {
    methods = [];
  }

  return (
    <div className="container-page py-12">
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("আর্থিক সহযোগিতা"), href: "/donate" },
        ]}
      />
      <SectionHeading
        as="h1"
        eyebrow={tx("সহযোগিতা")}
        title={tx("আপনার সহযোগিতায় এগিয়ে যাক এই উদ্যোগ")}
        subtitle={lang === "en"
          ? "The support methods and possible uses shown here are site-provided, not independently verified. Confirm the recipient and payment details independently before sending money."
          : "এখানে দেখানো সহযোগিতার পদ্ধতি ও সম্ভাব্য ব্যবহার সাইটে দেওয়া তথ্য; স্বাধীনভাবে যাচাই করা হয়নি। অর্থ পাঠানোর আগে প্রাপক ও পেমেন্টের তথ্য স্বাধীনভাবে নিশ্চিত করুন।"}
      />

      {/* কোন কাজে ব্যয় হয় */}
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {supports.map((s, i) => (
          <Reveal key={s.title} delay={i * 60}>
            <div className="card h-full p-5 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-tint text-brand">
                <s.icon className="h-6 w-6" strokeWidth={1.8} />
              </span>
              <p className="mt-2.5 font-semibold text-ink">{tx(s.title)}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-2">
                {tx(s.desc)}
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      {/* অনুদানের মাধ্যম */}
      <div className="mt-14">
        <p role="note" className="mx-auto mb-5 max-w-3xl rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm leading-relaxed text-ink-2 dark:border-warning-500/30 dark:bg-warning-500/10">
          {lang === "en"
            ? "Payment details and recipient identity have not been independently verified. Confirm the recipient, account number, and purpose through a separately verified channel before sending money. This page does not confirm payment receipt or use of funds."
            : "পেমেন্টের তথ্য ও প্রাপকের পরিচয় স্বাধীনভাবে যাচাই করা হয়নি। অর্থ পাঠানোর আগে অন্য কোনো নির্ভরযোগ্য মাধ্যমে প্রাপক, অ্যাকাউন্ট নম্বর ও উদ্দেশ্য নিশ্চিত করুন। এই পৃষ্ঠা পেমেন্ট পাওয়া বা অর্থের ব্যবহার নিশ্চিত করে না।"}
        </p>
        <h2 className="flex items-center justify-center gap-2 text-center font-display text-xl font-bold text-ink">
          <CreditCard className="h-5 w-5 text-brand" />{" "}
          {tx("অনুদান পাঠানোর মাধ্যম")}
        </h2>

        {methods.length > 0 ? (
          <div className="mx-auto mt-8 grid max-w-4xl gap-5 sm:grid-cols-2">
            {methods.map((m, i) => (
              <Reveal key={m.id} delay={i * 60}>
                <div className="card h-full p-6">
                  <div className="flex items-center gap-3">
                    {m.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={m.logo_url}
                        alt={m.method_name}
                        className="h-11 w-11 rounded-xl object-cover ring-1 ring-black/5"
                      />
                    ) : (
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-tint text-brand">
                        <CreditCard className="h-5 w-5" />
                      </span>
                    )}
                    <div>
                      <p className="font-display font-bold text-ink">
                        {m.method_name}
                      </p>
                      {m.account_type && (
                        <span className="mt-0.5 inline-block rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-ink-2">
                          {m.account_type}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-4 py-3">
                    <span className="select-all font-mono text-lg font-bold tracking-wide text-ink">
                      {m.account_number}
                    </span>
                    <CopyButton text={m.account_number} />
                  </div>

                  {m.instructions && (
                    <p className="mt-3 text-sm leading-relaxed text-ink-2">
                      {m.instructions}
                    </p>
                  )}

                  {m.qr_url && (
                    <div className="mt-4 flex justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={m.qr_url}
                        alt={`${m.method_name} QR`}
                        className="h-36 w-36 rounded-xl object-contain ring-1 ring-black/5"
                      />
                    </div>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="card mx-auto mt-8 max-w-xl p-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blood-500/10 text-blood">
              <Wallet className="h-6 w-6" strokeWidth={1.8} />
            </span>
            <p className="mt-3 font-semibold text-ink">
              {tx("সরাসরি সহযোগিতা করতে চান?")}
            </p>
            <p className="mt-1 text-sm text-ink-2">
              {tx(
                "সাইটে দেওয়া যোগাযোগের তথ্য স্বাধীনভাবে যাচাই করা হয়নি; সাড়া বা পেমেন্ট নির্দেশনা নিশ্চিত নয়। অর্থ পাঠানোর আগে প্রাপক ও অ্যাকাউন্ট আলাদাভাবে যাচাই করুন —",
              )}{" "}
              <a
                href={`tel:${site.phone}`}
                className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
              >
                <Phone className="h-3.5 w-3.5" /> {site.phone}
              </a>
            </p>
          </div>
        )}
      </div>

      {/* স্বচ্ছতা + বিকল্প */}
      <div className="mx-auto mt-12 grid max-w-4xl gap-5 md:grid-cols-2">
        <div className="card p-6">
          <p className="flex items-center gap-2 font-display font-bold text-ink">
            <ShieldCheck className="h-5 w-5 text-brand" />{" "}
            {lang === "en" ? "Verify before sending money" : "অর্থ পাঠানোর আগে যাচাই করুন"}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">
            {lang === "en"
              ? "The possible uses and payment methods on this page are published by the organization and have not been independently verified. This page does not establish where any particular payment went or confirm that a payment was received. Verify the recipient and account through a separately verified channel before sending money."
              : "এই পৃষ্ঠার সম্ভাব্য ব্যবহার ও পেমেন্ট পদ্ধতি সংগঠন-প্রদত্ত তথ্য; স্বাধীনভাবে যাচাই করা হয়নি। কোনো নির্দিষ্ট অর্থ কোথায় ব্যয় হয়েছে বা পেমেন্ট পাওয়া গেছে কি না—এই পৃষ্ঠা তা নিশ্চিত করে না। অর্থ পাঠানোর আগে অন্য কোনো নির্ভরযোগ্য মাধ্যমে প্রাপক ও অ্যাকাউন্ট যাচাই করুন।"}
          </p>
        </div>
        <div className="card bg-gradient-to-br from-blood-500 to-blood-600 p-6 text-white">
          <p className="flex items-center gap-2 font-display font-bold">
            <Droplets className="h-5 w-5" /> {tx("সবচেয়ে বড় দান: আপনার রক্ত")}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-white/85">
            {tx(
              "স্বেচ্ছায় রক্তদান রোগীর চিকিৎসায় সহায়তা করতে পারে; রক্তের উপযুক্ততা ও চিকিৎসার ফল হাসপাতাল বা blood bank নির্ধারণ করে।",
            )}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/become-donor"
              className="btn-primary btn-sm bg-surface text-blood text-sm"
            >
              {tx("রক্তদাতা হোন")}
            </Link>
            <Link
              href="/eligibility"
              className="btn-outline btn-sm border-white/40 text-white text-sm hover:!bg-white/15"
            >
              {tx("যোগ্যতা যাচাই করুন")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
