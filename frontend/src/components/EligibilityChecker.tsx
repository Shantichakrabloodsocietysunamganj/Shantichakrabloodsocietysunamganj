"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { scrollToPageTop } from "@/lib/motion";
import { useTr } from "@/lib/useLang";
import VerdictView from "@/components/eligibility/VerdictView";
import Reveal from "@/components/Reveal";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";

/* ----------------------------------------------------------
 This is a non-clinically-reviewed screening heuristic, not a medical assessment.
 Its thresholds and health prompts must be verified by a qualified reviewer.
---------------------------------------------------------- */

type Gender = "" | "পুরুষ" | "নারী" | "অন্যান্য";
type Tri = "yes" | "no" | null;

type Verdict = {
  status: "eligible" | "wait" | "doctor" | "ineligible";
  title: string;
  reasons: string[];
  notes: string[];
  eligibleFrom?: Date | null;
  daysLeft?: number;
};

const DAY = 24 * 60 * 60 * 1000;

function addDays(d: Date, days: number) {
  return new Date(d.getTime() + days * DAY);
}

export default function EligibilityChecker() {
  const { t: tx, lang } = useTr();
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [gender, setGender] = useState<Gender>("");
  const [donatedBefore, setDonatedBefore] = useState<"" | "yes" | "no">("");
  const [lastDate, setLastDate] = useState("");
  const [ans, setAns] = useState<Record<string, Tri>>({});
  const [verdict, setVerdict] = useState<Verdict | null>(null);

  // স্বাস্থ্য প্রশ্নসমূহ — "হ্যাঁ" উত্তরের ফলাফল বাম দিকে
  const healthQuestions = useMemo(
    () =>
      [
        {
          id: "fever",
          q: tx("এই মুহূর্তে কি জ্বর, সর্দি-কাশি বা কোনো সংক্রমণ আছে?"),
          onYes: {
            kind: "temp" as const,
            msg: tx("এই উত্তরটি রক্তকেন্দ্র বা স্বাস্থ্যকর্মীর সঙ্গে যাচাই করুন; এই পরীক্ষা চিকিৎসা নির্দেশনা দেয় না।"),
          },
        },
        {
          id: "dental",
          q: tx("গত ৭২ ঘণ্টায় কি দাঁত তোলা বা কোনো ডেন্টাল সার্জারি হয়েছে?"),
          onYes: {
            kind: "temp" as const,
            msg: tx("ডেন্টাল চিকিৎসার পর কবে রক্তদান করা যাবে তা রক্তকেন্দ্র বা স্বাস্থ্যকর্মীর কাছে যাচাই করুন।"),
          },
        },
        ...(gender === "নারী"
          ? [
              {
                id: "pregnant",
                q: "আপনি কি গর্ভবতী অথবা বুকের দুধ পান করছেন?",
                onYes: {
                  kind: "temp" as const,
                  msg: "এই পরীক্ষা গর্ভাবস্থা বা স্তন্যদানের ক্ষেত্রে যোগ্যতা নির্ধারণ করতে পারে না; রক্তকেন্দ্র বা চিকিৎসকের সঙ্গে কথা বলুন।",
                },
              },
            ]
          : []),
        {
          id: "surgery",
          q: tx(
            "গত ৬ মাসে কি বড় শল্যচিকিৎসা হয়েছে বা রক্ত/রক্তের উপাদান গ্রহণ করেছেন?",
          ),
          onYes: {
            kind: "temp" as const,
            msg: tx("শল্যচিকিৎসা বা রক্ত গ্রহণের পরের যোগ্যতা এই পরীক্ষা নির্ধারণ করতে পারে না; রক্তকেন্দ্র বা চিকিৎসকের সঙ্গে যাচাই করুন।"),
          },
        },
        {
          id: "tattoo",
          q: tx(
            "গত ৬ মাসে কি ট্যাটু, বডি পিয়ার্সিং করেছেন বা ব্যবহৃত সুই/সিরিঞ্জ শরীরে লেগেছে?",
          ),
          onYes: {
            kind: "temp" as const,
            msg: tx("ট্যাটু, পিয়ার্সিং বা ব্যবহৃত সূঁচের ঘটনার পরের যোগ্যতা এই পরীক্ষা নির্ধারণ করতে পারে না; রক্তকেন্দ্রের সঙ্গে যাচাই করুন।"),
          },
        },
        {
          id: "chronic",
          q: tx(
            "হৃদরোগ, চিকিৎসাধীন উচ্চ রক্তচাপ, ডায়াবেটিস, কিডনি-লিভারের দীর্ঘস্থায়ী রোগ, হেপাটাইটিস বি/সি, এইচআইভি বা ক্যান্সারের ইতিহাস আছে কি?",
          ),
          onYes: {
            kind: "permanent" as const,
            msg: tx(
              "এই স্বাস্থ্য-অবস্থা থাকলে পরীক্ষা যোগ্যতা নির্ধারণ করতে পারে না; আপনার অবস্থা ও ওষুধ রক্তকেন্দ্র বা চিকিৎসকের সঙ্গে আলোচনা করুন।",
            ),
          },
        },
        {
          id: "meds",
          q: tx(
            "এই মুহূর্তে কি নিয়মিত কোনো ঔষধ (অ্যান্টিবায়োটিকসহ) সেবন করছেন?",
          ),
          onYes: {
            kind: "info" as const,
            msg: tx(
              "রক্তদানের দিন ঔষধের নাম টেকনিশিয়ান/চিকিৎসককে অবশ্যই জানাবেন।",
            ),
          },
        },
      ] as const,
    [gender, tx],
  );

  const allHealthAnswered = healthQuestions.every((q) => ans[q.id]);
  const basicOk = age.trim() !== "" && weight.trim() !== "" && gender !== "";
  const donationOk =
    donatedBefore === "no" ||
    (donatedBefore === "yes" && lastDate.trim() !== "");
  const formComplete =
    basicOk && donatedBefore !== "" && donationOk && allHealthAnswered;

  function evaluate() {
    const reasons: string[] = [];
    const notes: string[] = [];
    let status: Verdict["status"] = "eligible";
    let eligibleFrom: Date | null = null;
    let daysLeft: number | undefined;

    const ageNum = parseInt(age, 10);
    const weightNum = parseFloat(weight);

    // ১) Legacy age categories are retained as preliminary flags, not verified rules.
    if (isNaN(ageNum) || ageNum < 18) {
      status = "ineligible";
      reasons.push(
        tx("এই পরীক্ষা বয়সের ভিত্তিতে যোগ্যতা নিশ্চিত করতে পারে না; বয়সের নিয়ম রক্তকেন্দ্র বা স্বাস্থ্যকর্মীর কাছে যাচাই করুন।"),
      );
    } else if (ageNum > 65) {
      status = "doctor";
      reasons.push(
        tx("এই পরীক্ষা বয়সের ভিত্তিতে যোগ্যতা নিশ্চিত করতে পারে না; বয়সের নিয়ম রক্তকেন্দ্র বা স্বাস্থ্যকর্মীর কাছে যাচাই করুন।"),
      );
    }

    // ২) Legacy weight category retained as a preliminary flag, not a verified rule.
    if (!isNaN(weightNum) && weightNum < 50 && status === "eligible") {
      status = "wait";
      reasons.push(
        tx("এই পরীক্ষার ৫০ কেজি সীমা চিকিৎসাগতভাবে যাচাই করা নয়; আপনার যোগ্যতা রক্তকেন্দ্র বা স্বাস্থ্যকর্মীর কাছে নিশ্চিত করুন।"),
      );
    }

    // ৩) স্বাস্থ্য প্রশ্ন
    let hasTemp = false;
    for (const q of healthQuestions) {
      if (ans[q.id] !== "yes") continue;
      if (q.onYes.kind === "permanent") {
        if (status === "eligible" || status === "wait") status = "doctor";
        reasons.push(q.onYes.msg);
      } else if (q.onYes.kind === "temp") {
        if (status === "eligible") status = "wait";
        hasTemp = true;
        reasons.push(q.onYes.msg);
      } else {
        notes.push(q.onYes.msg);
      }
    }
    if (hasTemp && status === "wait" && reasons.length === 0) {
      reasons.push(tx("এই পরীক্ষা স্বাস্থ্য-উত্তরের ভিত্তিতে যোগ্যতা নির্ধারণ করতে পারে না; রক্তকেন্দ্র বা স্বাস্থ্যকর্মীর সঙ্গে যাচাই করুন।"));
    }

    // ৪) Keep the legacy interval calculation, but label it as unverified.
    if (donatedBefore === "yes" && lastDate) {
      const last = new Date(`${lastDate}T00:00:00`);
      if (!isNaN(last.getTime())) {
        const interval = gender === "নারী" ? 120 : 90;
        const next = addDays(last, interval);
        const today = new Date(new Date().toDateString());
        if (
          next.getTime() > today.getTime() &&
          (status === "eligible" || status === "wait")
        ) {
          status = status === "eligible" ? "wait" : status;
          eligibleFrom = next;
          daysLeft = Math.max(
            1,
            Math.ceil((next.getTime() - today.getTime()) / DAY),
          );
          reasons.push(
            tx("শেষ রক্তদানের ব্যবধানের ৯০/১২০ দিনের হিসাবটি কেবল প্রাথমিক অনুমান; রক্তকেন্দ্রের সঙ্গে নিশ্চিত করুন।"),
          );
        } else {
          notes.push(tx("শেষ রক্তদানের ব্যবধানের প্রাথমিক হিসাব পূর্ণ হয়েছে; রক্তকেন্দ্রে যাচাই করুন।"));
        }
      }
    }

    const title =
      status === "eligible"
        ? tx("প্রাথমিক পরীক্ষা অনুযায়ী আপনি সম্ভাব্যভাবে উপযুক্ত হতে পারেন")
        : status === "wait"
          ? eligibleFrom
            ? tx("⏳ এই তারিখটি কেবল প্রাথমিক অনুমান")
            : tx("⏳ আপনার উত্তরগুলো রক্তকেন্দ্রে যাচাই করুন")
          : status === "doctor"
            ? tx("👨‍⚕️ আগে চিকিৎসকের পরামর্শ নিন")
            : tx("এই পরীক্ষা চূড়ান্ত যোগ্যতা নির্ধারণ করে না");

    setVerdict({
      status,
      title,
      reasons,
      notes: eligibleFrom ? [] : notes,
      eligibleFrom,
      daysLeft,
    });
    scrollToPageTop();
  }

  function reset() {
    setVerdict(null);
    setAge("");
    setWeight("");
    setGender("");
    setDonatedBefore("");
    setLastDate("");
    setAns({});
    scrollToPageTop();
  }

  const setA = (id: string, v: Tri) => setAns((s) => ({ ...s, [id]: v }));

  /* ---------- ফলাফল ভিউ ---------- */
  if (verdict) {
    return (
      <VerdictView
        verdict={verdict}
        lang={lang}
        tx={tx}
        onReset={reset}
      />
    );
  }

  /* ---------- ফর্ম ভিউ ---------- */
  return (
    <div className="mx-auto max-w-2xl">
      <Reveal>
      <Card className="space-y-8 p-6 sm:p-8">
        <CardBody>
        {/* ধাপ ১: মৌলিক তথ্য */}
        <section>
          <SectionLabel num={tx("১")} title={tx("মৌলিক তথ্য")} />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="elig-age" className="label">{tx("আপনার বয়স (বছর) *")}</label>
              <input
              id="elig-age"
                type="number"
                min={10}
                max={100}
                className="input"
                placeholder={tx("যেমন: ২৫")}
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="elig-weight" className="label">{tx("ওজন (কেজি) *")}</label>
              <input
              id="elig-weight"
                type="number"
                min={20}
                max={250}
                step="0.5"
                className="input"
                placeholder={tx("যেমন: ৫২")}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </div>
            {/* লিঙ্গ ইনপুট নয়, বাটনের গ্রুপ — তাই htmlFor নয়, group হিসেবে ঘোষণা */}
            <div
              className="sm:col-span-2"
              role="group"
              aria-labelledby="elig-gender-label"
            >
              <span id="elig-gender-label" className="label">
                {tx("লিঙ্গ *")}{" "}
                <span className="font-normal text-ink-3">
                  {tx("(রক্তদানের নিরাপদ ব্যবধান নির্ভর করে)")}
                </span>
              </span>
              <div className="flex flex-wrap gap-2">
                {(["পুরুষ", "নারী", "অন্যান্য"] as const).map((g) => (
                  <ChoiceBtn
                    key={g}
                    active={gender === g}
                    onClick={() => setGender(g)}
                  >
                    {tx(g)}
                  </ChoiceBtn>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ধাপ ২: রক্তদানের অভিজ্ঞতা */}
        <section>
          <SectionLabel num={tx("২")} title={tx("আগে রক্ত দিয়েছেন?")} />
          <div className="mt-4 flex flex-wrap gap-2">
            <ChoiceBtn
              active={donatedBefore === "no"}
              onClick={() => {
                setDonatedBefore("no");
                setLastDate("");
              }}
            >
              {tx("না, এটাই প্রথম 😊")}
            </ChoiceBtn>
            <ChoiceBtn
              active={donatedBefore === "yes"}
              onClick={() => setDonatedBefore("yes")}
            >
              {tx("হ্যাঁ, দিয়েছি")}
            </ChoiceBtn>
          </div>
          {donatedBefore === "yes" && (
            <div className="mt-4 max-w-xs">
              <label htmlFor="elig-last" className="label">{tx("সর্বশেষ রক্তদানের তারিখ *")}</label>
              <input
              id="elig-last"
                type="date"
                className="input"
                value={lastDate}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setLastDate(e.target.value)}
              />
            </div>
          )}
        </section>

        {/* ধাপ ৩: স্বাস্থ্য প্রশ্ন */}
        <section>
          <SectionLabel
            num={tx("৩")}
            title={tx("স্বাস্থ্য সংক্রান্ত কয়েকটি প্রশ্ন")}
          />
          <div className="mt-4 space-y-4">
            {healthQuestions.map((q) => (
              <div key={q.id} className="rounded-xl bg-surface-2 p-4">
                <p className="text-base font-medium leading-relaxed text-ink">
                  {q.q}
                </p>
                <div className="mt-2.5 flex gap-2">
                  <ChoiceBtn
                    small
                    active={ans[q.id] === "yes"}
                    onClick={() => setA(q.id, "yes")}
                  >
                    {tx("হ্যাঁ")}
                  </ChoiceBtn>
                  <ChoiceBtn
                    small
                    active={ans[q.id] === "no"}
                    onClick={() => setA(q.id, "no")}
                  >
                    {tx("না")}
                  </ChoiceBtn>
                </div>
              </div>
            ))}
          </div>
        </section>

        <button
          onClick={evaluate}
          disabled={!formComplete}
          className="btn-primary min-h-12 w-full disabled:cursor-not-allowed disabled:opacity-40"
        >
          {formComplete
            ? tx("🔍 ফলাফল দেখুন")
            : tx("👆 সবগুলো প্রশ্নের উত্তর দিন")}
        </button>
        </CardBody>
      </Card>
      </Reveal>

      <Reveal className="mt-4">
        <Callout tone="info">
          {tx(
            "এই পরীক্ষাটি শুধু আপনার ব্রাউজারেই চলে — কোনো তথ্য সার্ভারে পাঠানো হয় না। নাম বা ফোন নম্বর দেওয়ার দরকার নেই।",
          )}
        </Callout>
      </Reveal>
    </div>
  );
}

/** ধাপের শিরোনাম — পেজের h1-এর সন্তান, তাই h2 (h3 হলে স্তর লাফ দিত)। */
function SectionLabel({ num, title }: { num: string; title: string }) {
  return (
    <h2 className="flex items-center gap-2.5 font-display font-bold text-ink">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-sm text-white">
        {num}
      </span>
      {title}
    </h2>
  );
}

function ChoiceBtn({
  active,
  onClick,
  children,
  small,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl font-medium transition ${
        small ? "min-h-12 px-5 text-base" : "min-h-12 px-6 text-base"
      } ${
        active
          ? "bg-brand-600 text-white shadow-md ring-2 ring-brand-600 ring-offset-1"
          : "bg-surface text-ink-2 ring-1 ring-line hover:bg-tint hover:text-brand "
      }`}
    >
      {children}
    </button>
  );
}
