// ডেভেলপার পরিচিতি — রাহাত আহমেদের প্রোফাইল কার্ড। about/page.tsx থেকে আলাদা।
import Link from "next/link";
import {
  Briefcase,
  Code,
  Droplets,
  Globe,
  GraduationCap,
  Images,
  MapPin,
  Star,
} from "lucide-react";
import Reveal from "@/components/Reveal";
import { SmartImage } from "@/components/ui/SmartImage";
import { t, tr, type Lang } from "@/lib/i18n";

export default function DeveloperSection({ lang }: { lang: Lang }) {
  const tx = (text: string) => tr(text, lang);
  return (
  <section className="relative overflow-hidden bg-brand-950 py-20">
    <div className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-brand-600/20 blur-3xl" />
    <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-blood-600/20 blur-3xl" />
    <div className="pointer-events-none absolute right-1/4 top-8 h-40 w-40 rounded-full bg-success-500/10 blur-3xl" />
    <div className="container-page relative">
      <Reveal>
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold text-brand-100 ring-1 ring-white/15">
            <Code className="h-3.5 w-3.5" />{" "}
            {tx("ওয়েবসাইট ডেভেলপার")}
          </span>
          <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {lang === "en"
              ? "Designed & Developed by"
              : "ডিজাইন ও ডেভেলপ করেছেন"}
          </h2>
          <a
            href="https://www.rahatahmed.site/en"
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-block font-display text-3xl font-bold tracking-tight text-white transition hover:text-brand-200 sm:text-4xl"
          >
            Rahat Ahmed
          </a>
          <p className="mt-3 text-sm text-brand-200/70">
            {lang === "en"
              ? "Student · Web Developer · Teacher · Blood Donor — creator of RahatVerse"
              : "শিক্ষার্থী · ওয়েব ডেভেলপার · শিক্ষক · রক্তদাতা — RahatVerse-এর স্রষ্টা"}
          </p>
        </div>
      </Reveal>

      <Reveal delay={120}>
        <div className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
          <div className="grid gap-10 p-8 md:p-10 lg:grid-cols-[260px_1fr]">
            {/* Left: Profile */}
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="relative">
                <div className="absolute -inset-2 rounded-full bg-white/10" />
                <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-full ring-4 ring-white/15">
                  <SmartImage
                    src="https://res.cloudinary.com/kbc3dfnj/image/upload/v1786125213/rahatverse/profile/1786125213546.jpg"
                    alt={tx("Rahat Ahmed — ওয়েব ডেভেলপার")}
                    sizes="128px"
                    className="h-full w-full object-cover"
                    priority
                  />
                </div>
                <span
                  className="absolute bottom-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-success-500 ring-4 ring-brand-950"
                  title={
                    lang === "en"
                      ? "Blood donor and volunteer"
                      : "রক্তদাতা ও স্বেচ্ছাসেবক"
                  }
                >
                  <span className="h-2 w-2 rounded-full bg-brand-950" />
                </span>
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  Rahat Ahmed
                </h3>
                <p className="text-sm text-brand-200">
                  {tx("রাহাত আহমেদ")}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {(lang === "en"
                  ? [
                      "Web Developer",
                      "Blood Donor",
                      "BNCC Cadet",
                      "Teacher",
                    ]
                  : ["ওয়েব ডেভেলপার", "রক্তদাতা", "BNCC ক্যাডেট", "শিক্ষক"]
                ).map((r) => (
                  <span
                    key={r}
                    className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-white/20"
                  >
                    {r}
                  </span>
                ))}
              </div>
              <a
                href="https://www.rahatahmed.site/en"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/15 px-3.5 py-1.5 text-xs font-bold text-brand-200 ring-1 ring-brand-400/25 transition hover:bg-brand-500/25"
              >
                <Globe className="h-3.5 w-3.5" /> rahatahmed.site
              </a>
            </div>

            {/* Right: Info */}
            <div>
              <p className="text-sm leading-relaxed text-brand-100/80">
                {lang === "en"
                  ? "A student and web developer from Sunamganj, Sylhet — and a blood donor himself. He designed and built this website for the society, from the interface to the database, so that anyone facing a blood emergency in Sunamganj can find help."
                  : "সুনামগঞ্জ, সিলেটের একজন শিক্ষার্থী ও ওয়েব ডেভেলপার — নিজেও একজন রক্তদাতা। সমিতির জন্য এই ওয়েবসাইটটি তিনি ডিজাইন ও তৈরি করেছেন — ইন্টারফেস থেকে ডেটাবেস পর্যন্ত, যাতে সুনামগঞ্জে রক্তের প্রয়োজনে কেউ সহায়তা খুঁজে পায়।"}
              </p>
              <blockquote className="mt-4 border-l-2 border-blood-400/60 pl-4 text-sm italic leading-relaxed text-brand-100/70">
                {lang === "en"
                  ? "“Standing by people, learning, and teaching — these three things drive me forward.”"
                  : "“মানুষের পাশে দাঁড়ানো, শেখা এবং শেখানো — এই তিনটি জিনিস আমাকে এগিয়ে নিয়ে যায়।”"}
              </blockquote>

              {/* Quick facts */}
              <div className="mt-4 space-y-1.5 text-sm text-brand-100/70">
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0" />{" "}
                  {lang === "en"
                    ? "Sunamganj, Sylhet, Bangladesh"
                    : "সুনামগঞ্জ, সিলেট, বাংলাদেশ"}
                </p>
                <p className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 shrink-0" />{" "}
                  {lang === "en"
                    ? "HSC 2nd Year (Science), Sunamganj Govt. College"
                    : "এইচএসসি ২য় বর্ষ (বিজ্ঞান), সুনামগঞ্জ সরকারি কলেজ"}
                </p>
                <p className="flex items-center gap-2">
                  <Droplets className="h-4 w-4 shrink-0" />{" "}
                  {lang === "en"
                    ? "Blood Group: A+ — has donated blood 4 times"
                    : "রক্তের গ্রুপ: A+ — ৪ বার রক্তদান করেছেন"}
                </p>
              </div>

              {/* Stats */}
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-xl bg-white/5 p-3 text-center ring-1 ring-white/10">
                  <p className="font-display text-xl font-bold text-white">
                    9
                  </p>
                  <p className="mt-0.5 text-xs text-brand-200">
                    {tx("টি অর্জন")}
                  </p>
                </div>
                <div className="rounded-xl bg-white/5 p-3 text-center ring-1 ring-white/10">
                  <p className="font-display text-xl font-bold text-white">
                    5×
                  </p>
                  <p className="mt-0.5 text-xs text-brand-200">
                    {tx("বার প্রথম স্থান")}
                  </p>
                </div>
                <div className="rounded-xl bg-blood-500/10 p-3 text-center ring-1 ring-blood-400/20">
                  <p className="font-display text-xl font-bold text-blood-300">
                    4×
                  </p>
                  <p className="mt-0.5 text-xs text-blood-200">
                    {tx("বার রক্তদান")}
                  </p>
                </div>
                <div className="rounded-xl bg-white/5 p-3 text-center ring-1 ring-white/10">
                  <p className="font-display text-xl font-bold text-white">
                    2×
                  </p>
                  <p className="mt-0.5 text-xs text-brand-200">
                    {tx("বার জিপিএ ৫.০০")}
                  </p>
                </div>
              </div>

              {/* CTAs */}
              <div className="mt-5 flex flex-wrap gap-2">
                <a
                  href="https://www.rahatahmed.site/en"
                  target="_blank"
                  rel="noreferrer"
                  className="btn inline-flex items-center gap-1.5 bg-white text-brand-700 hover:bg-brand-50"
                >
                  <Globe className="h-4 w-4" />{" "}
                  {tx("ওয়েবসাইট দেখুন")}
                </a>
                {/* এখানে আগে "ওয়েবসাইট অর্ডার করুন" বোতাম ছিল — রক্তদান
                    সংগঠনের পাতা থেকে ওয়েবসাইট বিক্রির আহ্বান পাঠকের কাছে
                    বিজ্ঞাপনের মতো লাগে। তাই সরিয়ে শুধু যোগাযোগের পথ রাখা। */}
                <a
                  href="https://www.rahatahmed.site/en/contact"
                  target="_blank"
                  rel="noreferrer"
                  className="btn inline-flex items-center gap-1.5 border border-white/25 text-white hover:bg-white/15"
                >
                  <Briefcase className="h-4 w-4" />{" "}
                  {lang === "en" ? "Get in touch" : "যোগাযোগ করুন"}
                </a>
                <a
                  href="https://www.rahatahmed.site/en/portfolio"
                  target="_blank"
                  rel="noreferrer"
                  className="btn inline-flex items-center gap-1.5 border border-white/25 text-white hover:bg-white/15"
                >
                  <Images className="h-4 w-4" />{" "}
                  {tx("পোর্টফোলিও")}
                </a>
              </div>
            </div>
          </div>

          {/* Bottom CTA bar */}
          <div className="relative border-t border-white/10 bg-gradient-to-r from-brand-700/50 via-brand-600/30 to-blood-700/50 px-6 py-5 sm:px-10">
            <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10">
                  <Droplets className="h-5 w-5" />
                </span>
                <p className="text-sm font-medium text-white">
                  {lang === "en"
                    ? "This website was built and given to the society free of charge."
                    : "এই ওয়েবসাইটটি সমিতির জন্য বিনামূল্যে তৈরি ও হস্তান্তর করা হয়েছে।"}
                </p>
              </div>
              <a
                href="https://www.rahatahmed.site/en"
                target="_blank"
                rel="noreferrer"
                className="btn shrink-0 bg-white text-brand-700 hover:bg-brand-50 py-2 text-sm"
              >
                {lang === "en" ? "About the developer →" : "ডেভেলপার সম্পর্কে →"}
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  </section>
  );
}
