"use client";

import { useState } from "react";
import Link from "next/link";
import { BLOOD_GROUPS, DISTRICTS } from "@/data/constants";
import { useTr } from "@/lib/useLang";
import ServiceIcon from "@/components/ui/ServiceIcon";
import { ProgressSteps } from "@/components/ui/ProgressSteps";
import { FormField } from "@/components/ui/FormField";
import { Ambulance } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import Reveal from "@/components/Reveal";

type Intent = "need" | "donate" | "volunteer" | "numbers" | "";

export default function MatchClient() {
  const { t: tx, en } = useTr();
  const [step, setStep] = useState(1);
  const [intent, setIntent] = useState<Intent>("");
  const [group, setGroup] = useState("");
  const [district, setDistrict] = useState("");
  const [urgent, setUrgent] = useState<"now" | "soon" | "">("");

  const needsDetails = intent === "need" || intent === "donate";

  const pickIntent = (value: Intent) => {
    setIntent(value);
    setStep(value === "volunteer" || value === "numbers" ? 3 : 2);
  };

  const donorHref = `/donors?${new URLSearchParams({
    ...(group ? { group } : {}),
    ...(district ? { district } : {}),
  }).toString()}`;
  const requestHref = `/request-blood?${new URLSearchParams({
    ...(group ? { group } : {}),
    ...(district ? { district } : {}),
  }).toString()}`;
  const sosHref = `/sos`;

  return (
    <div className="container-page py-12">
      <header className="mx-auto max-w-2xl text-center">
        <span className="eyebrow">{tx("দ্রুত সহায়তা")}</span>
        <h1 className="page-title mt-3">{tx("আপনি কী করতে চান?")}</h1>
        <p className="mx-auto mt-4 max-w-xl text-ink-2">
          {tx("৩ ধাপে সঠিক জায়গায় পৌঁছে যান — কোনো অ্যাকাউন্ট লাগবে না।")}
        </p>
        <div className="mt-5">
          <ProgressSteps
            current={step - 1}
            label={en ? "Wizard progress" : "উইজার্ডের অগ্রগতি"}
            steps={[
              { label: tx("কী দরকার"), description: tx("একটি বাছাই") },
              { label: tx("বিস্তারিত"), description: tx("গ্রুপ ও এলাকা") },
              { label: tx("পরবর্তী ধাপ"), description: tx("সরাসরি লিংক") },
            ]}
          />
        </div>
      </header>

      <div className="mx-auto mt-10 max-w-2xl">
        {step === 1 && (
          <div className="grid gap-3">
            <Reveal>
            <IntentCard
              icon="Siren"
              title={tx("আমার রক্ত লাগবে")}
              desc={tx("রোগীর জন্য দাতা খুঁজুন বা অনুরোধ পোস্ট করুন")}
              onClick={() => pickIntent("need")}
            />
            <IntentCard
              icon="Droplet"
              title={tx("আমি রক্ত দিতে চাই")}
              desc={tx("যোগ্যতা দেখে নিবন্ধন করুন")}
              onClick={() => pickIntent("donate")}
            />
            <IntentCard
              icon="HeartHandshake"
              title={tx("স্বেচ্ছাসেবক হতে চাই")}
              desc={tx("শিবির ও সমন্বয়ে হাত লাগান")}
              onClick={() => pickIntent("volunteer")}
            />
            <IntentCard
              icon="Phone"
              title={tx("জরুরি নম্বর লাগবে")}
              desc={tx("হাসপাতাল, ব্লাড ব্যাংক, ৯৯৯")}
              onClick={() => pickIntent("numbers")}
            />
            </Reveal>
          </div>
        )}

        {step === 2 && needsDetails && (
          <Reveal variant="scale">
          <Card>
            <CardHeader title={tx("রক্তের গ্রুপ ও এলাকা")} />
            <CardBody className="space-y-5">
            <div>
              <p className="label">{tx("রক্তের গ্রুপ বেছে নিন")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {BLOOD_GROUPS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGroup(g)}
                    className={`min-h-12 min-w-12 rounded-xl px-3.5 text-base font-bold ${
                      group === g
                        ? "bg-brand-600 text-white"
                        : "bg-surface-2 text-ink "
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <FormField label={tx("জেলা (ঐচ্ছিক)")} htmlFor="match-102">
              <select
                id="match-102"
                className="input"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
              >
                <option value="">{tx("Any district")}</option>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {tx(d)}
                  </option>
                ))}
              </select>
            </FormField>
            {intent === "need" && (
              <div>
                <p className="label">{tx("কত জরুরি?")}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Choice
                    active={urgent === "now"}
                    onClick={() => setUrgent("now")}
                  >
                    {tx("এখনই / আজ")}
                  </Choice>
                  <Choice
                    active={urgent === "soon"}
                    onClick={() => setUrgent("soon")}
                  >
                    {tx("আগামী কয়েকদিন")}
                  </Choice>
                </div>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setStep(1)}
              >
                {tx("আগের ধাপ")}
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setStep(3)}
              >
                {tx("পরবর্তী")}
              </button>
            </div>
            </CardBody>
          </Card>
          </Reveal>
        )}

        {step === 3 && (
          <Reveal variant="scale">
          <Card>
            <CardHeader title={tx("আপনার জন্য প্রস্তুত পথ")} />
            <CardBody>
            <div className="mt-1 grid gap-3">
              {intent === "need" && (
                <>
                  <Link href={requestHref} className="btn-blood">
                    {tx("অনুরোধ পোস্ট করুন")}
                  </Link>
                  <Link href={donorHref} className="btn-primary">
                    {tx("এই গ্রুপের দাতা খুঁজুন")}
                  </Link>
                  <Link href={sosHref} className="btn-outline">
                    {tx("SOS বার্তা তৈরি করুন")}
                  </Link>
                  {urgent === "now" && (
                    <Link href="/emergency" className="btn-outline">
                      {tx("জরুরি ডিরেক্টরি খুলুন")}
                    </Link>
                  )}
                </>
              )}
              {intent === "donate" && (
                <>
                  <Link href="/eligibility" className="btn-primary">
                    {tx("যোগ্যতা যাচাই করুন")}
                  </Link>
                  <Link href="/guide" className="btn-outline">
                    {tx("দানের আগে গাইড পড়ুন")}
                  </Link>
                  <Link href="/become-donor" className="btn-outline">
                    {tx("নিবন্ধন করুন")}
                  </Link>
                  <Link href="/compatibility" className="btn-ghost">
                    {tx("রক্ত সামঞ্জস্যতা")}
                  </Link>
                </>
              )}
              {intent === "volunteer" && (
                <>
                  <Link href="/volunteer" className="btn-primary">
                    {tx("স্বেচ্ছাসেবক আবেদন")}
                  </Link>
                  <Link href="/events" className="btn-outline">
                    {tx("রক্তদান কর্মসূচি")}
                  </Link>
                  <Link href="/about" className="btn-ghost">
                    {tx("আমাদের সম্পর্কে")}
                  </Link>
                </>
              )}
              {intent === "numbers" && (
                <>
                  <Link href="/emergency" className="btn-blood">
                    {tx("জরুরি ডিরেক্টরি খুলুন")}
                  </Link>
                  <Link href="/contact" className="btn-outline">
                    {tx("যোগাযোগ")}
                  </Link>
                  <a href="tel:999" className="btn-outline">
                    <Ambulance className="h-4 w-4" aria-hidden /> 999
                  </a>
                </>
              )}
            </div>
            <button
              type="button"
              className="btn-ghost mt-5"
              onClick={() => {
                setStep(1);
                setIntent("");
                setGroup("");
                setUrgent("");
              }}
            >
              {tx("আগের ধাপ")}
            </button>
            </CardBody>
          </Card>
          </Reveal>
        )}
      </div>
    </div>
  );
}

function IntentCard({
  icon,
  title,
  desc,
  onClick,
}: {
  icon: string;
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <Card
      as="button"
      type="button"
      variant="interactive"
      onClick={onClick}
      className="flex w-full items-start gap-4 p-5 text-left"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-tint text-brand">
        <ServiceIcon name={icon} className="h-5 w-5" />
      </span>
      <span>
        <span className="block font-display text-lg font-bold text-ink">
          {title}
        </span>
        <span className="mt-1 block text-sm text-ink-2">{desc}</span>
      </span>
    </Card>
  );
}

function Choice({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 rounded-xl px-4 py-2 text-sm font-semibold ${
        active ? "bg-brand-600 text-white" : "bg-surface-2 text-ink "
      }`}
    >
      {children}
    </button>
  );
}
