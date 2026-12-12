// =============================================================
//  Bangla → English: new public services (hub, compatibility,
//  donation guide, request tracker, SOS, quick-help wizard)
// =============================================================

export const SERVICES_UI: Record<string, string> = {
  // Hub
  সেবা: "Services",
  "সব সেবা": "All services",
  "আমাদের সেবা": "Our services",
  "এক ছাদে সব সেবা": "Every service under one roof",
  "জরুরি রক্ত থেকে দাতা নিবন্ধন, সামঞ্জস্যতা যাচাই, অনুরোধ ট্র্যাক ও SOS শেয়ার — যা লাগবে, এখানেই।":
    "From emergency blood to donor registration, compatibility, request tracking and SOS sharing — everything you need is here.",
  "সেবা খুঁজুন…": "Search services…",
  "যেমন: দাতা, সামঞ্জস্যতা, ট্র্যাক, SOS": "e.g. donor, compatibility, track, SOS",
  "কোনো সেবা মেলেনি": "No matching service",
  "অন্য শব্দ দিয়ে খুঁজুন, অথবা সব সেবা দেখুন।": "Try another word, or view all services.",
  "জরুরি সাহায্য": "Emergency help",
  "রক্ত লাগলে এখনই যা করবেন": "What to do when blood is needed now",
  "রক্তদাতা সেবা": "Donor services",
  "দাতা হোন, যোগ্যতা যাচাই করুন": "Become a donor and check eligibility",
  "স্মার্ট টুলস": "Smart tools",
  "সামঞ্জস্যতা, ট্র্যাক, SOS ও গাইড": "Compatibility, tracking, SOS and guides",
  সংগঠন: "The society",
  "আমাদের কাজ, খবর ও যোগাযোগ": "Our work, news and contact",
  নতুন: "New",
  "২৪/৭": "24/7",
  "খুলুন →": "Open →",
  "কী লাগবে জানি না?": "Not sure what you need?",
  "৩টি প্রশ্নে সঠিক সেবায় পৌঁছে যান।": "Reach the right service in 3 questions.",
  "দ্রুত সহায়তা শুরু করুন →": "Start quick help →",
  "Ctrl+K দিয়ে যেকোনো সেবা খুঁজুন": "Find any service with Ctrl+K",

  // Compatibility
  "রক্ত সামঞ্জস্যতা": "Blood compatibility",
  "কাকে দিতে পারি, কার কাছ থেকে নিতে পারি?": "Who can I give to, and receive from?",
  "গ্রুপ বেছে নিন — লাল রক্তকণিকা (RBC) সামঞ্জস্যতা মুহূর্তে দেখাবে। এটি সাধারণ নির্দেশিকা, চূড়ান্ত মিল হাসপাতালের ল্যাব করবে।":
    "Pick a group — red-cell (RBC) compatibility appears instantly. This is a general guide; the hospital lab makes the final match.",
  "আপনার / রোগীর গ্রুপ": "Your / the patient's group",
  "এই গ্রুপ যাদেরকে দিতে পারে": "This group can donate to",
  "এই গ্রুপ যাদের কাছ থেকে নিতে পারে": "This group can receive from",
  "মিলিয়ে দাতা খুঁজুন": "Find matching donors",
  "এই গ্রুপের অনুরোধ করুন": "Request this group",
  "পূর্ণ সামঞ্জস্যতা সারণি": "Full compatibility chart",
  "সারি = দাতা, কলাম = গ্রহীতা। ✓ মানে দিতে পারে।":
    "Rows = donor, columns = recipient. ✓ means they can give.",
  "দিতে পারেন": "Shown as compatible in this simplified red-cell chart",
  "দিতে পারেন না": "Not shown as compatible in this simplified red-cell chart",
  "প্লাজমার সামঞ্জস্যতা লোহিত রক্তকণিকার chart থেকে আলাদা":
    "Plasma compatibility guidance differs from red-cell guidance.",
  "প্লাজমার ক্ষেত্রে AB সর্বজনীন দাতা এবং O সর্বজনীন গ্রহীতা। প্লেটলেটের নিয়ম আলাদা — হাসপাতাল বলবে কী লাগবে।":
    "For plasma, AB is the universal donor and O the universal recipient. Platelet rules differ — the hospital will say what is needed.",

  // Guide
  "রক্তদান গাইড": "Donation guide",
  "আগে, দিনে ও পরে যা জানা দরকার": "What to know before, during and after",
  "এই গাইড সাধারণ তথ্য; চিকিৎসা পরামর্শ বা ছাড়পত্র নয়। যোগ্যতা, বিরতি ও পরবর্তী যত্নের জন্য রক্তদান কেন্দ্র বা চিকিৎসকের নির্দেশনা অনুসরণ করুন।":
    "This guide is general information, not medical advice or clearance. Follow your blood service or clinician for eligibility, intervals and aftercare.",
  আগে: "Before",
  দিনে: "During",
  পরে: "After",
  "পরবর্তী তারিখ": "Next date",
  চেকলিস্ট: "Checklist",
  "আমার চেকলিস্ট": "My checklist",
  "মুছে ফেলুন": "Clear",
  "চেকলিস্ট প্রিন্ট করুন": "Print checklist",
  "শেষ রক্তদানের তারিখ": "Date of last donation",
  "শেষ দানের পর প্রাথমিক হিসাব": "Preliminary estimate since your last donation",
  "শেষ দানের তারিখ দিলে এই টুল ৯০ দিনের একটি সরল অনুমান দেখায়; এটি যোগ্যতা নির্ধারণ করে না।":
    "With a last-donation date, this tool shows a simplified 90-day estimate; it does not determine eligibility.",
  "এই হিসাব অনুযায়ী বিরতি পূর্ণ; রক্তকেন্দ্রে যাচাই করুন":
    "The estimate has passed; confirm with a blood service",
  "প্রাথমিক আনুমানিক তারিখ (চূড়ান্ত নয়)": "Preliminary estimated date (not final)",
  "তারিখ না দিলে এই টুল সময়ের অনুমান দিতে পারে না; রক্তকেন্দ্রের screening-ই যোগ্যতা নির্ধারণ করে।":
    "Without a date, this tool cannot estimate an interval; a blood service determines eligibility.",
  "দিন বাকি": "days left",
  "কেন্দ্রের পরামর্শ": "Guidance from the donation centre",
  "মনে রাখুন": "Keep in mind",
  "যোগ্যতা যাচাই করুন": "Check eligibility",
  "রক্তদাতা হিসেবে নিবন্ধন করুন": "Register as a donor",
  "চেকলিস্টের নির্বাচন এই ব্রাউজারের local storage-এ থাকে; অন্য ব্রাউজার বা ডিভাইসে নাও থাকতে পারে। সংবেদনশীল তথ্য দেবেন না।":
    "Checklist selections are stored in this browser's local storage and may not appear on another browser or device. Do not enter sensitive details.",

  // Track
  "অনুরোধ ট্র্যাক করুন": "Track a request",
  "রক্ত পেয়েছেন কি না, অনুরোধ এখনো লাইভ কি না — দেখে নিন।":
    "See whether blood has been received and whether the request is still live.",
  "রোগীর নাম, হাসপাতাল বা অনুরোধ আইডি": "Patient name, hospital or request ID",
  খুঁজুন: "Search",
  "খুঁছি…": "Searching…",
  "এই ডিভাইস থেকে করা অনুরোধ": "Requests made on this device",
  "কোনো অনুরোধ পাওয়া যায়নি": "No request found",
  "নাম বা হাসপাতাল একটু অন্যভাবে লিখে দেখুন। ফোন নম্বর দিয়ে খোঁজা যায় না — গোপনীয়তার জন্য।":
    "Try a slightly different name or hospital. We cannot search by phone number — for privacy.",
  দেখুন: "View",
  লাইভ: "Live",
  বাতিল: "Cancelled",
  "টি মিলেছে": "matched",
  "নতুন অনুরোধ পোস্ট করুন": "Post a new request",

  // SOS
  "SOS শেয়ার মেসেজ": "SOS share message",
  "এক ক্লিকে WhatsApp, SMS ও Facebook-এ পাঠান": "Send on WhatsApp, SMS and Facebook in one tap",
  "তথ্য দিন — নিচে প্রস্তুত বার্তা তৈরি হবে। ফোন নম্বর শুধু আপনি দিলেই বার্তায় যাবে।":
    "Fill in the details — a ready message appears below. The phone number is included only if you type it.",
  "বার্তা প্রিভিউ": "Message preview",
  "WhatsApp-এ পাঠান": "Send on WhatsApp",
  "SMS পাঠান": "Send SMS",
  "Facebook-এ শেয়ার": "Share on Facebook",
  "বার্তা কপি করুন": "Copy message",
  "অতিরিক্ত কথা (ঐচ্ছিক)": "Extra note (optional)",
  "যেমন: অপারেশনের আগে আজ রাতেই লাগবে": "e.g. needed tonight before surgery",
  "অনুরোধও পোস্ট করুন": "Also post a request",
  "শেয়ারের পাশাপাশি ওয়েবসাইটে অনুরোধ রাখলে দাতারা খুঁজে পান।":
    "Alongside sharing, posting on the site lets donors find you.",

  // Wizard
  "দ্রুত সহায়তা": "Quick help",
  "আপনি কী করতে চান?": "What would you like to do?",
  "৩ ধাপে সঠিক জায়গায় পৌঁছে যান — কোনো অ্যাকাউন্ট লাগবে না।":
    "Reach the right place in 3 steps — no account needed.",
  "আমার রক্ত লাগবে": "I need blood",
  "রোগীর জন্য দাতা খুঁজুন বা অনুরোধ পোস্ট করুন": "Find a donor for a patient or post a request",
  "আমি রক্ত দিতে চাই": "I want to donate",
  "যোগ্যতা দেখে নিবন্ধন করুন": "Check eligibility and register",
  "স্বেচ্ছাসেবক হতে চাই": "I want to volunteer",
  "শিবির ও সমন্বয়ে হাত লাগান": "Help with camps and coordination",
  "জরুরি নম্বর লাগবে": "I need emergency numbers",
  "হাসপাতাল, ব্লাড ব্যাংক, ৯৯৯": "Hospitals, blood banks, 999",
  পরবর্তী: "Next",
  "আগের ধাপ": "Back",
  "রক্তের গ্রুপ বেছে নিন": "Pick a blood group",
  "জেলা (ঐচ্ছিক)": "District (optional)",
  "কত জরুরি?": "How urgent?",
  "এখনই / আজ": "Now / today",
  "আগামী কয়েকদিন": "In the next few days",
  "আপনার জন্য প্রস্তুত পথ": "A path ready for you",
  "এই গ্রুপের দাতা খুঁজুন": "Find donors of this group",
  "অনুরোধ পোস্ট করুন": "Post a request",
  "SOS বার্তা তৈরি করুন": "Build an SOS message",
  "জরুরি ডিরেক্টরি খুলুন": "Open the emergency directory",
  "দানের আগে গাইড পড়ুন": "Read the donation guide",
  "নিবন্ধন করুন": "Register",
  "স্বেচ্ছাসেবক আবেদন": "Volunteer application",

  // Command palette
  "প্যালেট বন্ধ করুন": "Close palette",
  "কমান্ড প্যালেট": "Command palette",
  "সেবা বা পেজ খুঁজুন": "Search services or pages",
  "গ্রুপ শর্টকাট": "Group shortcuts",
  দাতা: "donors",
  "কোনো ফলাফল নেই": "No results",
  "নেভিগেট করতে ↑↓, খুলতে Enter, বন্ধ করতে Esc": "↑↓ to move, Enter to open, Esc to close",

  // Home preview
  "নতুন সেবা": "New services",
  "যা জীবন বাঁচাতে সময় কমায়": "Built to save time when a life is on the line",
  "জরুরি প্রয়োজনে প্রাসঙ্গিক তথ্য ও পৃষ্ঠা খুঁজুন":
    "Find relevant information and pages for urgent needs",
  "সব সেবা দেখুন →": "See all services →",
};
