// =============================================================
//  Bangla → English: eligibility checker + AI assistant chips
// =============================================================

export const ELIGIBILITY: Record<string, string> = {
  // Health questions
  "এই মুহূর্তে কি জ্বর, সর্দি-কাশি বা কোনো সংক্রমণ আছে?":
    "Do you currently have a fever, a cold/cough or any infection?",
  "এই উত্তরটি রক্তকেন্দ্র বা স্বাস্থ্যকর্মীর সঙ্গে যাচাই করুন; এই self-check চিকিৎসা নির্দেশনা দেয় না।":
    "Check this answer with a blood service or health professional; this self-check does not provide medical advice.",
  "ডেন্টাল চিকিৎসার পর কবে রক্তদান করা যাবে তা রক্তকেন্দ্র বা স্বাস্থ্যকর্মীর কাছে যাচাই করুন।":
    "Check with a blood service or health professional when you may donate after dental treatment.",
  "শল্যচিকিৎসা বা রক্ত গ্রহণের পরের যোগ্যতা এই self-check নির্ধারণ করতে পারে না; রক্তকেন্দ্র বা চিকিৎসকের সঙ্গে যাচাই করুন।":
    "This self-check cannot determine eligibility after surgery or receiving blood; check with a blood service or clinician.",
  "ট্যাটু, পিয়ার্সিং বা ব্যবহৃত সূঁচের ঘটনার পরের যোগ্যতা এই self-check নির্ধারণ করতে পারে না; রক্তকেন্দ্রের সঙ্গে যাচাই করুন।":
    "This self-check cannot determine eligibility after a tattoo, piercing, or exposure to a used needle; check with a blood service.",
  "এই স্বাস্থ্য-অবস্থা থাকলে self-check যোগ্যতা নির্ধারণ করতে পারে না; আপনার অবস্থা ও ওষুধ রক্তকেন্দ্র বা চিকিৎসকের সঙ্গে আলোচনা করুন।":
    "This self-check cannot determine eligibility with this health condition; discuss your condition and medicines with a blood service or clinician.",
  "এই self-check স্বাস্থ্য-উত্তরের ভিত্তিতে যোগ্যতা নির্ধারণ করতে পারে না; রক্তকেন্দ্র বা স্বাস্থ্যকর্মীর সঙ্গে যাচাই করুন।":
    "This self-check cannot determine eligibility from these health answers; check with a blood service or health professional.",
  "সম্পূর্ণ সুস্থ হওয়ার পর রক্ত দিন।": "Donate once you have fully recovered.",
  "গত ৭২ ঘণ্টায় কি দাঁত তোলা বা কোনো ডেন্টাল সার্জারি হয়েছে?":
    "Have you had a tooth extraction or dental surgery in the last 72 hours?",
  "ছোটখাটো ডেন্টাল চিকিৎসার কয়েক দিন পর রক্ত দেওয়া যায়।":
    "You can donate a few days after minor dental treatment.",
  "আপনি কি গর্ভবতী অথবা বুকের দুধ পান করছেন?": "Are you pregnant or breastfeeding?",
  "গর্ভাবস্থায় ও স্তন্যদানকালে রক্তদান নিরাপদ নয় — পরে আবার চেষ্টা করুন।":
    "Donating is not safe during pregnancy or breastfeeding — please try again later.",
  "গত ৬ মাসে কি বড় শল্যচিকিৎসা হয়েছে বা রক্ত/রক্তের উপাদান গ্রহণ করেছেন?":
    "In the last 6 months have you had major surgery or received blood or blood products?",
  "ঘটনার অন্তত ৬ মাস পর চিকিৎসকের পরামর্শে রক্ত দিন।":
    "Donate at least 6 months afterwards, on your doctor's advice.",
  "গত ৬ মাসে কি ট্যাটু, বডি পিয়ার্সিং করেছেন বা ব্যবহৃত সুই/সিরিঞ্জ শরীরে লেগেছে?":
    "In the last 6 months have you had a tattoo or body piercing, or been exposed to a used needle/syringe?",
  "ঘটনার অন্তত ৬ মাস পর রক্তদান করা যাবে।": "You may donate at least 6 months after that.",
  "হৃদরোগ, চিকিৎসাধীন উচ্চ রক্তচাপ, ডায়াবেটিস, কিডনি-লিভারের দীর্ঘস্থায়ী রোগ, হেপাটাইটিস বি/সি, এইচআইভি বা ক্যান্সারের ইতিহাস আছে কি?":
    "Do you have a history of heart disease, treated high blood pressure, diabetes, chronic kidney or liver disease, hepatitis B/C, HIV or cancer?",
  "এই অবস্থাগুলো থাকলে চিকিৎসকের সুনির্দিষ্ট পরামর্শ ছাড়া রক্তদান করবেন না — অনেক ক্ষেত্রে এটি স্থায়ীভাবে নিষেধ।":
    "With these conditions do not donate without specific medical advice — in many cases it is permanently disallowed.",
  "এই মুহূর্তে কি নিয়মিত কোনো ঔষধ (অ্যান্টিবায়োটিকসহ) সেবন করছেন?":
    "Are you currently taking any regular medication (including antibiotics)?",
  "রক্তদানের দিন ঔষধের নাম টেকনিশিয়ান/চিকিৎসককে অবশ্যই জানাবেন।":
    "Be sure to tell the technician or doctor the names of your medicines on donation day.",

  // Verdicts
  "এই self-check বয়সের ভিত্তিতে যোগ্যতা নিশ্চিত করতে পারে না; বয়সের নিয়ম রক্তকেন্দ্র বা স্বাস্থ্যকর্মীর কাছে যাচাই করুন।":
    "This self-check cannot confirm eligibility based on age; verify age requirements with a blood service or health professional.",
  "এই self-check-এর ৫০ কেজি সীমা চিকিৎসাগতভাবে যাচাই করা নয়; আপনার যোগ্যতা রক্তকেন্দ্র বা স্বাস্থ্যকর্মীর কাছে নিশ্চিত করুন।":
    "The 50 kg threshold used by this self-check has not been clinically reviewed; confirm your eligibility with a blood service or health professional.",
  "শেষ রক্তদানের ব্যবধানের ৯০/১২০ দিনের হিসাবটি কেবল প্রাথমিক অনুমান; রক্তকেন্দ্রের সঙ্গে নিশ্চিত করুন।":
    "The 90/120-day interval calculation is only a preliminary estimate; confirm it with a blood service.",
  "সাময়িক কারণে এই মুহূর্তে রক্তদানে বিরত থাকুন।":
    "For temporary reasons, please hold off donating right now.",
  "৪ মাস (১২০ দিন)": "4 months (120 days)",
  "৩ মাস (৯০ দিন)": "3 months (90 days)",
  "শেষ রক্তদানের ব্যবধানের প্রাথমিক হিসাব পূর্ণ হয়েছে; রক্তকেন্দ্রে যাচাই করুন।":
    "The preliminary interval estimate has passed; confirm with a blood service.",
  "প্রাথমিক self-check অনুযায়ী আপনি সম্ভাব্যভাবে উপযুক্ত হতে পারেন":
    "This preliminary self-check suggests you may be suitable, but it is not clearance.",
  "⏳ এই তারিখটি কেবল প্রাথমিক অনুমান": "⏳ This date is a preliminary estimate only",
  "⏳ আপনার উত্তরগুলো রক্তকেন্দ্রে যাচাই করুন":
    "⏳ Please review your answers with a blood service",
  "এই self-check চূড়ান্ত যোগ্যতা নির্ধারণ করে না":
    "This self-check cannot determine final eligibility",
  "👨‍⚕️ আগে চিকিৎসকের পরামর্শ নিন": "👨‍⚕️ Please consult a doctor first",
  "আনুমানিক তারিখ — এটি চিকিৎসাগত ছাড়পত্র নয়":
    "Estimated date — this is not medical clearance",

  "আর মাত্র": "Only",
  "দিন বাকি ⏳": "days to go ⏳",

  // Tips
  "🩸 রক্তদানের আগে মনে রাখুন:": "🩸 Before donating, remember:",
  "আগের রাতে পর্যাপ্ত ঘুম ও হালকা বেলা খাবার খান":
    "Sleep well the night before and eat a light meal",
  "পর্যাপ্ত পানি পান করুন, খালি পেটে যাবেন না":
    "Drink plenty of water and never go on an empty stomach",
  "পরিচয়পত্র (জাতীয় পরিচয়পত্র/বহনযোগ্য আইডি) সঙ্গে রাখুন":
    "Carry an ID (national ID card or other photo ID)",
  "রক্তদাতা হিসেবে নিবন্ধন করুন →": "Register as a donor →",
  "দাতারা যেমন করছেন দেখুন": "See what other donors are doing",
  "এখনই নিবন্ধন করে রাখুন →": "Register now →",
  "↻ আবার যাচাই করুন": "↻ Check again",
  "এই প্রাথমিক self-check চিকিৎসা পরামর্শ বা ছাড়পত্র নয়; সাধারণ নিয়ম ব্যক্তির অবস্থা বা স্থানীয় নীতি পুরোপুরি ধরতে নাও পারে। চূড়ান্ত সিদ্ধান্ত রক্তদান কেন্দ্রের প্রশিক্ষিত কর্মী বা চিকিৎসক নেবেন।":
    "This preliminary self-check is not medical advice or clearance; general rules may not reflect personal circumstances or local policy. A trained blood-service professional or clinician makes the final decision.",

  // Form steps
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "মৌলিক তথ্য": "Basic details",
  "আপনার বয়স (বছর) *": "Your age (years) *",
  "যেমন: ২৫": "e.g. 25",
  "ওজন (কেজি) *": "Weight (kg) *",
  "যেমন: ৫২": "e.g. 52",
  "লিঙ্গ *": "Gender *",
  "(রক্তদানের নিরাপদ ব্যবধান নির্ভর করে)": "(the safe donation interval depends on this)",
  পুরুষ: "Male",
  নারী: "Female",
  অন্যান্য: "Other",
  "আগে রক্ত দিয়েছেন?": "Have you donated before?",
  "না, এটাই প্রথম 😊": "No, this is my first time 😊",
  "হ্যাঁ, দিয়েছি": "Yes, I have",
  "সর্বশেষ রক্তদানের তারিখ *": "Date of your last donation *",
  "স্বাস্থ্য সংক্রান্ত কয়েকটি প্রশ্ন": "A few health questions",
  হ্যাঁ: "Yes",
  না: "No",
  "🔍 ফলাফল দেখুন": "🔍 See the result",
  "👆 সবগুলো প্রশ্নের উত্তর দিন": "👆 Please answer every question",
  "এই self-check-এ ব্যক্তিগত শনাক্তকারী তথ্য দেবেন না; এর গোপনীয়তা আচরণ স্বাধীনভাবে যাচাই করা হয়নি।":
    "Do not enter personal identifiers in this self-check; its privacy behavior has not been independently verified.",

  // AI assistant quick-reply chips
  "🔎 দাতা খুঁজুন": "🔎 Find donors",
  "📞 যোগাযোগ": "📞 Contact",
  "🩸 রক্তদাতা হব": "🩸 I want to donate",
  "📊 আমাদের অর্জন": "📊 Our impact",
  "🚨 রক্ত লাগবে": "🚨 I need blood",
  "🩸 রক্ত লাগবে": "🩸 I need blood",
  "🔊 শান্তির ভয়েস": "🔊 Shanti's voice",
  "📰 মিডিয়া": "📰 Media",
  "📅 কর্মসূচি": "📅 Events",
  "🙋 স্বেচ্ছাসেবক": "🙋 Volunteer",
};
