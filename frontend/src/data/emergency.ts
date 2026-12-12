// =============================================================
//  জরুরি যোগাযোগ ডিরেক্টরি — নম্বর যোগ/পরিবর্তন করতে এখানেই করুন।
//  ⚠️ নম্বরগুলো জনস্বার্থে উন্মুক্ত উৎস থেকে সংগৃহীত — মাঝে মাঝে যাচাই করুন।
// =============================================================

export type Hotline = {
  name: string;
  number: string;
  desc: string;
  icon: string;
};

export type FacilityType = "govt" | "private" | "org";

export type Facility = {
  name: string;
  type: FacilityType;
  area: string;
  phones: string[];
  /** ব্লাড ব্যাংক / রক্ত পাওয়া যায় কি না */
  bloodBank: boolean;
  note?: string;
};

// --- জাতীয় জরুরি হটলাইন ---
export const nationalHotlines: Hotline[] = [
  {
    name: "জাতীয় জরুরি সেবা",
    number: "999",
    desc: "পুলিশ, ফায়ার সার্ভিস ও অ্যাম্বুলেন্সের জন্য তালিকাভুক্ত জরুরি নম্বর; বর্তমান সেবা নিশ্চিত করুন",
    icon: "Siren",
  },
  {
    name: "স্বাস্থ্য বাতায়ন",
    number: "16263",
    desc: "সরকারি স্বাস্থ্য সেবা ও ডাক্তারের তথ্য",
    icon: "Stethoscope",
  },
  {
    name: "আইইডিসিআর",
    number: "10655",
    desc: "রোগতত্ত্ব, রোগ নিয়ন্ত্রণ ও গবেষণা প্রতিষ্ঠান",
    icon: "Activity",
  },
  {
    name: "জরুরি সহায়তা",
    number: "109",
    desc: "নারী ও শিশু নির্যাতন প্রতিরোধ হেল্পলাইন",
    icon: "ShieldCheck",
  },
];

// --- সুনামগঞ্জ জেলা ---
export const sunamganjFacilities: Facility[] = [
  {
    name: "সুনামগঞ্জ সদর হাসপাতাল",
    type: "govt",
    area: "সুনামগঞ্জ সদর",
    phones: ["0871-62250"],
    bloodBank: true,
    // Directory entry only; do not treat this as a verified emergency line.
    note: "সমাজসেবা নম্বর হিসেবে তালিকাভুক্ত; জরুরি যোগাযোগ ও পরিষেবা নিশ্চিত করুন",
  },
];

export const sunamganjNote =
  "এই পৃষ্ঠায় উপজেলা স্বাস্থ্য কমপ্লেক্সের যোগাযোগ নম্বর নেই। নিকটস্থ প্রতিষ্ঠানের অবস্থান, খোলা থাকার সময়, অ্যাম্বুলেন্স ও রেফারেল তথ্য স্থানীয় স্বাস্থ্য কর্তৃপক্ষ বা প্রতিষ্ঠানের কাছে নিশ্চিত করুন।";

// --- সিলেটের হাসপাতাল ও ব্লাড ব্যাংক ---
export const sylhetFacilities: Facility[] = [
  {
    name: "সিলেট এম.এ.জি. ওসমানী মেডিকেল কলেজ হাসপাতাল",
    type: "govt",
    area: "কাজলশাহ, সিলেট",
    // Directory entry only; verify the number and service before relying on it.
    phones: ["02996631213"],
    bloodBank: true,
    note: "ব্লাড ব্যাংক ও জরুরি পরিষেবার তথ্য সরাসরি নিশ্চিত করুন",
  },
  {
    name: "সন্ধানী (সিলেট ওসমানী মেডিকেল কলেজ শাখা)",
    type: "org",
    area: "ওসমানী মেডিকেল কলেজ ক্যাম্পাস, সিলেট",
    phones: ["0821-710880"],
    bloodBank: true,
    note: "সংগঠনের কার্যক্রম ও দাতা-সহায়তা সরাসরি নিশ্চিত করুন",
  },
  {
    name: "রেড ক্রিসেন্ট মাতৃমঙ্গল হাসপাতাল",
    type: "org",
    area: "চৌহাট্টা, সিলেট",
    phones: ["0821-724098"],
    bloodBank: true,
  },
  {
    name: "জালালাবাদ রাগীব-রাবেয়া মেডিকেল কলেজ হাসপাতাল",
    type: "private",
    area: "সুনামগঞ্জ রোড, পাঠানটুলা, সিলেট",
    phones: ["0821-719096"],
    bloodBank: true,
  },
  {
    name: "ইবনে সিনা হাসপাতাল সিলেট",
    type: "private",
    area: "সোবহানীঘাট, সিলেট",
    phones: ["0821-2832735"],
    bloodBank: true,
  },
  {
    name: "মাউন্ট এডোরা হসপিটাল",
    type: "private",
    area: "আখালিয়া ও নয়াসড়ক, সিলেট",
    phones: ["09678-225566"],
    bloodBank: false,
    note: "যোগাযোগ ও খোলা থাকার সময় নিশ্চিত করুন",
  },
  {
    name: "সিলেট উইমেন্স মেডিকেল কলেজ হাসপাতাল",
    type: "private",
    area: "মিরবক্সটুলা, সিলেট",
    phones: ["0821-2830040"],
    bloodBank: false,
  },
  {
    name: "নর্থ ইষ্ট মেডিকেল কলেজ হাসপাতাল",
    type: "private",
    area: "দক্ষিণ সুরমা, সিলেট",
    phones: ["0821-728587"],
    bloodBank: false,
  },
  {
    name: "পার্কভিউ মেডিকেল কলেজ হাসপাতাল",
    type: "private",
    area: "ভিআইপি রোড, তালতলা, সিলেট",
    phones: ["0821-728878"],
    bloodBank: false,
  },
];

// --- অ্যাম্বুলেন্স সংক্রান্ত তথ্য ---
export const ambulanceSteps: { title: string; desc: string }[] = [
  {
    title: "বর্তমান সরকারি জরুরি নির্দেশনা দেখুন",
    desc: "এই ডিরেক্টরি জরুরি নম্বর বা সাড়া যাচাই করে না; বর্তমান সরকারি নির্দেশনা অনুসরণ করুন।",
  },
  {
    title: "সংশ্লিষ্ট প্রতিষ্ঠানে যোগাযোগ করুন",
    desc: "যাত্রার আগে খোলা থাকার সময়, অ্যাম্বুলেন্স ও পরিষেবার বর্তমান প্রাপ্যতা সরাসরি নিশ্চিত করুন।",
  },
  {
    title: "স্থানীয় স্বাস্থ্য কর্তৃপক্ষকে জিজ্ঞাসা করুন",
    desc: "নিকটস্থ প্রতিষ্ঠানের অবস্থান, রেফারেল ও পরিবহনের তথ্য স্থানীয় স্বাস্থ্য কর্তৃপক্ষের কাছে যাচাই করুন।",
  },
];

export const facilityTypeLabel: Record<FacilityType, string> = {
  govt: "সরকারি",
  private: "বেসরকারি",
  org: "সংগঠন",
};

/** Icon name per facility type, rendered by <ServiceIcon />. */
export const facilityTypeIcon: Record<FacilityType, string> = {
  govt: "Landmark",
  private: "Vault",
  org: "HeartHandshake",
};
