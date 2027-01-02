import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";
import { tr, trFor } from "../i18n";
import { COPY_OVERRIDES } from "./copy";
import { stripEmoji } from "@/lib/copy-clean";

/**
 * ধাপ ৫-এর মাইগ্রেশন রক্ষাকবচ।
 *
 * যেসব লেখা আগে `en ? "English" : "বাংলা"` ছিল, সেগুলো এখন `tr("English")`
 * বা `trFor("ফাইল", "English")`। এই টেস্ট Git থেকে পুরনো (pre-migration)
 * ফাইল পড়ে নিশ্চিত করে যে প্রতিটি মাইগ্রেট হওয়া সাইটে বাংলা মোডে **আগের
 * ঠিক সেই বাংলা লেখাটাই** ফিরে আসে — অর্থাৎ রিফ্যাক্টরে শব্দ বদলায়নি।
 *
 * সাজসজ্জার ইমোজি ইচ্ছাকৃতভাবে বাদ (দেখুন `lib/copy-clean.ts`), তাই তুলনার
 * আগে দুই পাশ থেকেই ইমোজি ছেঁকে নেওয়া হয় — এতে গার্ডটা লেখা বদল ধরবে,
 * অলংকরণ নয়।
 */
const PAIR = /\ben\s*\?\s*"((?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)"/g;
const CALL = /\b(?:tr|tx|ti)\(\s*"((?:[^"\\]|\\.)*)"/g;

/**
 * একই লেখা ফাইলের ভেতরেই থাকে — এমন ধরে নেওয়া ভুল হয়ে দাঁড়ায়।
 * ফাইল ভাঙার পর (যেমন পেজ → কম্পোনেন্ট) লেখা নতুন ফাইলে চলে যায়, আর
 * same-file চেক নীরবে কম স্ট্রিং যাচাই করে। তাই এখন পুরো বর্তমান
 * ট্রি-জুড়ে `tr`/`tx` কলের সেট ধরা হয়।
 */
function currentCallSites(): Set<string> {
  const calls = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        for (const m of readFileSync(path, "utf8").matchAll(CALL)) calls.add(m[1]);
      }
    }
  };
  walk("src");
  return calls;
}

/** ফাইল-স্কোপড অনুবাদক যেসব ফাইলে ব্যবহার হচ্ছে (key → path)। */
const FILE_FOR: Record<string, string> = {
  "app/page": "src/app/page.tsx",
  "app/request-blood": "src/app/request-blood/RequestBloodClient.tsx",
  "components/DonorCard": "src/components/DonorCard.tsx",
  "components/Footer": "src/components/Footer.tsx",
  "components/RequestCard": "src/components/RequestCard.tsx",
  "components/RequesterCard": "src/components/RequesterCard.tsx",
};
// মাইগ্রেশনের আগের শেষ কমিট (self-hosted fonts).
const BASE = "f0dbae0";
// Release baseline already retired/reworded old copy (privacy and medical claims).
// Compare identities, not an obsolete 393-era count of *live* call sites.
const RELEASE_BASE = "1ca0e8353a9974170833607dc5b15ec5676ea5d6";

/**
 * Release baseline-এর পরে ইচ্ছাকৃতভাবে বদলানো লেখা। নতুন কিছু যোগ করার আগে
 * কারণ লিখুন — তালিকায় না থাকলে লেখা হারালে টেস্ট লাল হবে।
 */
const RETIRED = [
  // ২০২৭-০১-০২ (Phase 34): RequesterFollowUp কাস্টম overlay থেকে shared
  // Sheet-এ গেল; নিজের X বাটনের "Remind me later" লেবেলের বদলে এখন
  // Sheet-এর মানক "Close dialog" — আচরণ একই (dismiss = 6h পিছিয়ে)।
  "src/components/RequesterFollowUp.tsx: Remind me later",
  // ২০২৬-১২-২২: দুই ট্যাবের প্রায় একই নাম ছিল; এখন "By date" / "By blood group"।
  "src/components/RequestsTabs.tsx: Request list",
  // ২০২৬-১২-২৪: তিন ধাপের বদলে এক পাতার ফর্ম; ধাপ, অগ্রগতি ও পর্যালোচনার লেখা নেই।
  "src/app/request-blood/RequestBloodClient.tsx: Back",
  "src/app/request-blood/RequestBloodClient.tsx: Continue",
  "src/app/request-blood/RequestBloodClient.tsx: Details",
  "src/app/request-blood/RequestBloodClient.tsx: Edit request details",
  "src/app/request-blood/RequestBloodClient.tsx: How the team can reach you",
  "src/app/request-blood/RequestBloodClient.tsx: Medical details and review",
  "src/app/request-blood/RequestBloodClient.tsx: Medical information and review",
  "src/app/request-blood/RequestBloodClient.tsx: Public request details",
  "src/app/request-blood/RequestBloodClient.tsx: Request form progress",
  "src/app/request-blood/RequestBloodClient.tsx: Request steps",
  "src/app/request-blood/RequestBloodClient.tsx: Request",
  "src/app/request-blood/RequestBloodClient.tsx: Tell donors what is needed and where.",
  "src/app/request-blood/RequestBloodClient.tsx: These details can help the team understand the request.",
  // DonorCard নিজে এই লেখা আর ব্যবহার করে না; অনুরোধ ফর্মের "Request" ধাপের সঙ্গে মিলে যেত।
  "src/components/DonorCard.tsx: Request",
  // ২০২৬-১২-২৬: BloodSeekersClient.tsx ফাইলটি অপসারিত হয়েছে — লেখাগুলো বাকি কোনো
  // কম্পোনেন্টে আর ব্যবহার হয় না। মাইগ্রেশন গার্ড তাদের হারিয়ে গেলে লাল দেয়,
  // তাই ইচ্ছাকৃতভাবে রিটায়ার করা হলো।
  "src/app/blood-seekers/BloodSeekersClient.tsx: Blood seeker results",
  "src/app/blood-seekers/BloodSeekersClient.tsx: Filter blood seekers",
  "src/app/blood-seekers/BloodSeekersClient.tsx: Find a blood seeker",
  "src/app/blood-seekers/BloodSeekersClient.tsx: Group",
  "src/app/blood-seekers/BloodSeekersClient.tsx: No blood requests listed right now",
  "src/app/blood-seekers/BloodSeekersClient.tsx: Seeker result pages",
  // ২০২৬-১২-২৬: RequestsTabs তে "Blood request views" লেখাটি আর নেই — ট্যাব লেখা সরিয়ে নেওয়া হয়েছে।
  "src/components/RequestsTabs.tsx: Blood request views",
  // ২০২৬-১২-৩১: হোমপেজের দুটি বর্ণনা-কার্ডের বদলে Facebook-স্টাইল Composer
  // (HomeComposer, PLAN-2026-12-31 Phase 1)। একই দুটি কাজ এখন কম্পোজারের
  // বড় অ্যাকশনে আছে; কার্ডের শিরোনাম-লেখা দুটি আর ব্যবহার হয় না।
  "src/app/page.tsx: Need blood now?",
  "src/app/page.tsx: Register now",
  // 2027-01-02: BloodSeekersClient একীকরণের পর পেজিনেশন লেখা বাকি ছিল;
  // RequestsClient-এর পেজারও সরানো হয়েছে — Next/Previous, ফলাফল-সংখ্যা ও
  // "requests" লেবেল আর কোথাও ডাকা হয় না, তাই রিটায়ার করা হলো।
  "src/app/blood-seekers/BloodSeekersClient.tsx: Next",
  "src/app/blood-seekers/BloodSeekersClient.tsx: Previous",
  "src/app/blood-seekers/BloodSeekersClient.tsx: requests",
  "src/app/requests/RequestsClient.tsx: Blood request results",
  "src/app/requests/RequestsClient.tsx: Next",
  "src/app/requests/RequestsClient.tsx: Previous",
  "src/app/requests/RequestsClient.tsx: Request result pages",
  "src/app/requests/RequestsClient.tsx: requests",
];

/**
 * পর্যালোচিত নতুন কল-সাইট: BASE যুগের এই EN লেখাগুলো এখন অন্য
 * কম্পোনেন্ট থেকে ডাকা হয় (সাধারণ শব্দ/লেবেল), RELEASE_BASE-এর
 * কল-সাইটে ছিল না বলে expected-এ নেই। বর্তমান ব্যবহার বৈধ —
 * তাই checked থেকে বাদ দেয়া হয়, কিন্তু টেস্ট নিশ্চিত করে যে
 * এগুলো সত্যিই আজও আছে (stale allowance চলবে না)।
 */
/**
 * পর্যালোচিত পুনঃশব্দায়ন: identity → বর্তমানে অভিধানে গৃহীত বাংলা রূপ।
 * টেস্ট নিশ্চিত করে যে drift-এর প্রতিটি এন্ট্রি ঠিক এখানকার রূপের
 * সঙ্গেই মেলে — শব্দ আবার বদলালে এখানে আপডেট করতে হবে।
 */
const REVIEWED_REWORDS: Record<string, string> = {
  // 2027-01-02: BASE-এ "NEW" জোড়া ছিল "এইমাত্র এলো"; ব্যাজে ছোট ও
  // স্পষ্ট "নতুন" ব্যবহারই বর্তমান লাইভ রূপ।
  "src/components/RequesterCard.tsx: NEW": "নতুন",
};

const REVIEWED_ADDITIONS = [
  "src/app/compatibility/CompatibilityClient.tsx: Donor",
  "src/components/Footer.tsx: Active requests",
  "src/components/home/DonationSection.tsx: Volunteers",
];

function releaseCallSites(): Set<string> {
  const calls = new Set<string>();
  const files = execSync(`git ls-tree -r --name-only ${RELEASE_BASE}`, { encoding: "utf8" })
    .split("\n").filter(file => /^src\/.*\.tsx?$/.test(file));
  for (const file of files) {
    const source = execSync(`git show ${RELEASE_BASE}:./${file}`, { encoding: "utf8" });
    for (const match of source.matchAll(CALL)) calls.add(match[1]);
  }
  return calls;
}

/**
 * Git ইতিহাস পাওয়া যাচ্ছে কি না।
 *
 * CI-তে checkout স্বাভাবিকভাবে shallow (depth=1) হয়, ফলে `git show f0dbae0`
 * ব্যর্থ হয়। আগে সেটা হতো "silent skip": checked == 0 → গার্ডটা লাল হতো,
 * অথবা unchecked পাশ করত। এখন shallow হলে টেস্ট স্পষ্টভাবে skip হয় —
 * আর CI-র `check` job-এ `fetch-depth: 0` দেওয়া আছে বলে আসল যাচাই ওখানেই চলে।
 *
 * ⚠️ আগে এখানে একটি `full-history` job-এর কথা লেখা ছিল, যেটি কখনো ছিলই না —
 * বাস্তবে একটি job-ই আছে (`check`), আর সেটিই `fetch-depth: 0` নেয়।
 * সঠিকভাবে যাচাই করা হয়েছে (২০২৬-১২-১০): রিপো unshallow করে
 * `f0dbae0` আনার পর টেস্টটি skip না হয়ে চলে এবং তৎকালীন স্ট্রিংগুলো মেলাত; বর্তমান release-এ ৩০৪টি অবশিষ্ট আছে।
 */
function hasMigrationBase(): boolean {
  // `git` নিজেই উপরের ফোল্ডারে রিপো খুঁজে নেয়, তাই ".git" নিজে খোঁজার দরকার নেই।
  try {
    execSync(`git cat-file -e ${BASE}^{commit}`, { stdio: "ignore" });
    execSync(`git cat-file -e ${RELEASE_BASE}^{commit}`, { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

describe.skipIf(!hasMigrationBase())("ternary → tr() migration", () => {
  it("keeps every Bangla string byte-identical", () => {
    const files = execSync("git ls-tree -r --name-only " + BASE, {
      encoding: "utf8",
    })
      .split("\n")
      .filter((f) => f.endsWith(".tsx"));
    const drift: string[] = [];
    const expectedCalls = releaseCallSites();
    const checked: string[] = [];
    const expected: string[] = [];
    let sourcePairs = 0;
    const treeCalls = currentCallSites();


    for (const file of files) {
      let before: string;
      try {
        before = execSync(`git show ${BASE}:./${file}`, { encoding: "utf8" });
      } catch {
        continue;
      }
      const key = Object.keys(FILE_FOR).find((k) => FILE_FOR[k] === file);
      // The string may have been moved into a component during a file split,
      // so look it up across the whole tree rather than in this one file.
      const calls = treeCalls;

      for (const m of before.matchAll(PAIR)) {
        const [, en, bn] = m;
        if (!/[\u0980-\u09FF]/.test(bn) || en === bn) continue;
        sourcePairs++;
        const identity = `${file}: ${en}`;
        if (expectedCalls.has(en)) expected.push(identity);
        if (!calls.has(en)) continue;
        checked.push(identity);
        const got =
          key && COPY_OVERRIDES[key]?.[en]
            ? trFor(key, en, "bn")
            : tr(en, "bn");
        if (stripEmoji(got) !== stripEmoji(bn))
          drift.push(`${file}: "${en}" → "${got}" (was "${bn}")`);
      }
    }

    // The historical source has 413 bilingual pairs. Its complete inventory
    // must be readable, while live-copy coverage must not silently shrink (or
    // grow unreviewed) relative to the release baseline. Reworded/deleted unsafe
    // copy need not be resurrected merely to satisfy an old numeric threshold.
    expect(sourcePairs).toBe(413);
    expect(expected).toHaveLength(304);
    // A retired entry must have existed and must really be gone.
    expect(RETIRED.filter((id) => !expected.includes(id))).toEqual([]);
    const live = expected.filter((id) => !RETIRED.includes(id));
    // Reviewed additions must really be present today (no stale allowances).
    expect(REVIEWED_ADDITIONS.filter((id) => !checked.includes(id))).toEqual([]);
    const checkedLive = checked.filter((id) => !REVIEWED_ADDITIONS.includes(id));
    expect(checkedLive.sort()).toEqual(live.sort());
    // Every drift entry must be a reviewed rewording with the exact
    // accepted current rendering — and each allowance must still apply.
    const driftId = (d: string) => {
      const m = d.match(/^(.*): "(.*)" → /);
      return m ? `${m[1]}: ${m[2]}` : d;
    };
    expect(
      Object.keys(REVIEWED_REWORDS).filter(
        (id) => !drift.some((d) => driftId(d) === id && d.includes(`→ "${REVIEWED_REWORDS[id]}"`)),
      ),
    ).toEqual([]);
    expect(
      drift.filter(
        (d) => !(driftId(d) in REVIEWED_REWORDS && d.includes(`→ "${REVIEWED_REWORDS[driftId(d)]}"`)),
      ),
    ).toEqual([]);
  });
});
