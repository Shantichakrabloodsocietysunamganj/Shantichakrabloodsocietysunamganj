export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  title_en?: string;
  excerpt: string;
  excerpt_en?: string;
  content: string[];
  content_en?: string[];
  author: string;
  created_at: string;
  cover_url: string | null;
  category: string;
}

/**
 * Static fallback articles. Keep public-service promises conservative and
 * medical guidance non-prescriptive until a qualified reviewer approves it.
 */
export const STATIC_BLOG_ARTICLES: BlogArticle[] = [
  {
    id: "emergency-blood-sunamganj",
    slug: "emergency-blood-sunamganj",
    title: "সুনামগঞ্জে জরুরি রক্তের প্রয়োজন হলে কী করবেন",
    title_en: "What to do when blood is urgently needed in Sunamganj",
    excerpt:
      "হাসপাতালের নির্দেশনা নিশ্চিত করে রক্তের অনুরোধ জানানো ও সহায়তা খোঁজার ধাপগুলো জেনে নিন।",
    excerpt_en:
      "How to follow hospital guidance, submit a blood request and look for assistance.",
    category: "জরুরি রক্তসেবা",
    author: "শান্তিচক্র ব্লাড সোসাইটি",
    created_at: "2026-08-11T10:00:00Z",
    cover_url:
      "https://res.cloudinary.com/easd4c4k/image/upload/v1785333426/IMG_20260710_181427963_jzig7z.jpg",
    content: [
      "প্রথমে চিকিৎসক বা হাসপাতালের কাছ থেকে রক্তের গ্রুপ, প্রয়োজনীয় রক্তের উপাদান, ইউনিট ও সময়সীমা নিশ্চিত করুন। জীবন-ঝুঁকির জরুরি অবস্থায় চিকিৎসা প্রতিষ্ঠানের নির্দেশনা নিন।",
      "ওয়েবসাইটের /request-blood ফর্মে অনুরোধ জানানোর সময় কেবল প্রয়োজনীয় তথ্য দিন। রোগীর অপ্রয়োজনীয় পরিচয় বা চিকিৎসাসংক্রান্ত বিস্তারিত প্রকাশ করবেন না।",
      "/donors পৃষ্ঠায় গ্রুপ ও এলাকা অনুযায়ী তালিকাভুক্ত দাতা-রেকর্ড দেখা যায়। চালু সাইটে সম্মতি-ফিল্টার ও যোগাযোগ-গোপনীয়তার আচরণ স্বাধীনভাবে যাচাই করা হয়নি; বর্তমান প্রাপ্যতা বা সাড়া নিশ্চিত নয়। সহায়তার জন্য /contact পৃষ্ঠায় তালিকাভুক্ত যোগাযোগ ব্যবহার করতে পারেন।",
      "ওয়েবসাইটের তালিকা চিকিৎসা-সিদ্ধান্তের বিকল্প নয়। রক্তের উপাদান, পরীক্ষা ও transfusion-এর উপযুক্ততা হাসপাতাল বা blood bank নির্ধারণ করে।",
    ],
    content_en: [
      "First confirm the blood group, component, units and timing with the treating clinician or hospital. In a life-threatening emergency, follow the medical facility's instructions.",
      "When using the /request-blood form, provide only the information needed for coordination. Avoid publishing unnecessary patient identity or medical details.",
      "The /donors page shows donor records listed by group and area. Production consent filters and contact-privacy behavior have not been independently verified; current availability or response is not guaranteed. You may use the contact details listed on /contact for assistance.",
      "The website is not a substitute for medical decisions. The hospital or blood bank determines the component, testing and suitability for transfusion.",
    ],
  },
  {
    id: "before-donating-blood-guide",
    slug: "before-donating-blood-guide",
    title: "রক্তদাতা হওয়ার আগে কী কী জানা প্রয়োজন",
    title_en: "What to know before becoming a blood donor",
    excerpt:
      "রক্তদানের যোগ্যতা ব্যক্তির স্বাস্থ্য, ওষুধ, আগের দান ও blood bank-এর বর্তমান নীতির ওপর নির্ভর করে।",
    excerpt_en:
      "Eligibility depends on individual health, medicines, donation history and current blood-bank policy.",
    category: "স্বাস্থ্য সচেতনতা",
    author: "শান্তিচক্র ব্লাড সোসাইটি",
    created_at: "2026-08-10T10:00:00Z",
    cover_url:
      "https://res.cloudinary.com/easd4c4k/image/upload/v1785333427/IMG_20260520_122929449_lqtjjm.jpg",
    content: [
      "রক্তদানের যোগ্যতা সবার জন্য এক নয়। বয়স, স্বাস্থ্য, ওষুধ, আগের দান ও স্থানীয় blood-bank নীতির মতো বিষয় বিবেচিত হতে পারে; অনলাইনের কোনো তালিকা নিজে থেকে চূড়ান্ত সিদ্ধান্ত দেয় না।",
      "রক্তদান কেন্দ্রে আপনার স্বাস্থ্য-অবস্থা, ওষুধ ও আগের দানের তথ্য সঠিকভাবে জানান। প্রশিক্ষিত কর্মীরা বর্তমান নিয়মে প্রয়োজনীয় screening করে সিদ্ধান্ত নেবেন।",
      "/eligibility পৃষ্ঠার তথ্য কেবল প্রাথমিক ধারণার জন্য। আপনি উপযুক্ত কি না—চূড়ান্ত সিদ্ধান্ত চিকিৎসক বা blood bank-এর। সন্দেহ থাকলে আগে তাঁদের সঙ্গে কথা বলুন।",
    ],
    content_en: [
      "Eligibility is not the same for everyone. Age, health, medicines, donation history and local blood-bank policy may be considered; an online checklist cannot make the final decision.",
      "Tell the donation centre accurately about your health, medicines and previous donations. Trained staff will assess you under current guidance.",
      "The information on /eligibility is only an initial guide. A doctor or blood bank makes the final decision. If unsure, ask them before donating.",
    ],
  },
  {
    id: "benefits-and-safety-of-blood-donation",
    slug: "benefits-and-safety-of-blood-donation",
    title: "রক্তদানের নিরাপত্তা ও কী আশা করবেন",
    title_en: "Blood donation safety and what to expect",
    excerpt:
      "রক্তদান একটি স্বেচ্ছাসেবামূলক কাজ; ব্যক্তিগত স্বাস্থ্য-উপকার বা ঝুঁকি সম্পর্কে চিকিৎসকের পরামর্শ নিন।",
    excerpt_en:
      "Donation is a voluntary service; ask a clinician about personal health benefits or risks.",
    category: "স্বাস্থ্য সচেতনতা",
    author: "শান্তিচক্র ব্লাড সোসাইটি",
    created_at: "2026-08-09T10:00:00Z",
    cover_url:
      "https://res.cloudinary.com/easd4c4k/image/upload/v1785333426/IMG_20260710_181427963_jzig7z.jpg",
    content: [
      "রক্তদান রোগীর চিকিৎসায় সহায়তা করতে পারে, তবে এটিকে দাতার স্বাস্থ্য-উন্নতির চিকিৎসা হিসেবে দেখা উচিত নয়। প্রতিটি ব্যক্তির অভিজ্ঞতা ও ঝুঁকি আলাদা হতে পারে।",
      "অনুমোদিত blood donation centre-এ প্রশিক্ষিত কর্মীদের কাছ থেকে প্রক্রিয়া, ব্যবহৃত সরঞ্জাম ও সম্ভাব্য প্রতিক্রিয়া সম্পর্কে জেনে নিন। কোনো চিকিৎসা-প্রক্রিয়াকেই ঝুঁকিমুক্ত বলে ধরে নেবেন না।",
      "রক্তদানের আগে অসুস্থ বোধ করলে বা পরে অস্বস্তি হলে কেন্দ্রের কর্মী বা চিকিৎসকের সঙ্গে যোগাযোগ করুন। নিজের চিকিৎসা-প্রয়োজনকে রক্তদানের তথ্য দিয়ে প্রতিস্থাপন করবেন না।",
    ],
    content_en: [
      "Blood donation may support a patient's care, but it should not be treated as a medical intervention for improving the donor's health. Experiences and risks can differ between people.",
      "At an authorized donation centre, ask trained staff about the process, equipment and possible reactions. Do not assume any medical procedure is entirely risk-free.",
      "If you feel unwell before donating or have concerns afterwards, contact the centre or a clinician. Do not use general donation information in place of personal medical care.",
    ],
  },
  {
    id: "who-can-donate-a-positive-blood",
    slug: "who-can-donate-a-positive-blood",
    title: "A+ রক্ত ও সামঞ্জস্যতা: blood bank-এ যাচাই জরুরি",
    title_en: "A-positive blood compatibility: why a blood bank must check",
    excerpt:
      "রক্তের গ্রুপের সাধারণ chart transfusion-এর সিদ্ধান্ত নয়; উপাদান ও crossmatch blood bank-এ যাচাই করতে হয়।",
    excerpt_en:
      "A general blood-group chart is not a transfusion decision; component and crossmatch must be checked by a blood bank.",
    category: "রক্তের গ্রুপ ও সামঞ্জস্যতা",
    author: "শান্তিচক্র ব্লাড সোসাইটি",
    created_at: "2026-08-08T10:00:00Z",
    cover_url: null,
    content: [
      "A+ একটি ABO/Rh blood-group label। সামঞ্জস্যতা কোন blood component দেওয়া হচ্ছে এবং রোগীর clinical context কী—তার ওপর নির্ভর করতে পারে।",
      "শুধু A+ লেখা দেখে donor বা blood product নির্বাচন করবেন না। হাসপাতাল বা blood bank typing, প্রয়োজনীয় পরীক্ষা ও crossmatch করে সিদ্ধান্ত নেয়।",
      "ওয়েবসাইটের compatibility chart সাধারণ শিক্ষামূলক তথ্য; এটি চিকিৎসক বা laboratory testing-এর বিকল্প নয়।",
    ],
    content_en: [
      "A-positive is an ABO/Rh blood-group label. Compatibility can depend on the blood component and the patient's clinical context.",
      "Do not select a donor or blood product from an A-positive label alone. A hospital or blood bank makes the decision after typing, required testing and crossmatching.",
      "The website's compatibility chart is general educational information; it does not replace a clinician or laboratory testing.",
    ],
  },
  {
    id: "why-o-negative-blood-is-crucial",
    slug: "why-o-negative-blood-is-crucial",
    title: "O− রক্ত সম্পর্কে গুরুত্বপূর্ণ সীমা",
    title_en: "Important limits to know about O-negative blood",
    excerpt:
      "O−-কে কিছু red-cell পরিস্থিতিতে universal donor বলা হয়; এটি সব component বা transfusion-এর জন্য blanket rule নয়।",
    excerpt_en:
      "O-negative is called a universal donor in some red-cell contexts; this is not a blanket rule for every component or transfusion.",
    category: "রক্তের গ্রুপ ও সামঞ্জস্যতা",
    author: "শান্তিচক্র ব্লাড সোসাইটি",
    created_at: "2026-08-07T10:00:00Z",
    cover_url: null,
    content: [
      "O−-কে কখনো red blood cell-এর নির্দিষ্ট পরিস্থিতিতে ‘universal donor’ বলা হয়। এই শব্দটি সব blood component, সব রোগী বা সব transfusion-এর ক্ষেত্রে একইভাবে প্রযোজ্য নয়।",
      "জরুরি পরিস্থিতিতে কোন পণ্য ব্যবহার হবে তা চিকিৎসক ও blood bank-এর protocol অনুযায়ী ঠিক হয়। সম্ভব হলে প্রয়োজনীয় পরীক্ষা ও crossmatch করা হয়।",
      "রক্তের গ্রুপের নাম দেখে নিজে থেকে রক্ত নির্বাচন বা transfusion-এর সিদ্ধান্ত নেবেন না; হাসপাতাল বা blood bank-এর সঙ্গে যোগাযোগ করুন।",
    ],
    content_en: [
      "O-negative is sometimes called a ‘universal donor’ in specific red-blood-cell contexts. The term does not apply in the same way to every component, patient or transfusion.",
      "In an emergency, clinicians and the blood bank decide what product to use under their protocols. Required testing and crossmatching are performed when possible.",
      "Do not choose blood or make a transfusion decision from a group label alone; contact a hospital or blood bank.",
    ],
  },
  {
    id: "what-to-eat-after-blood-donation",
    slug: "what-to-eat-after-blood-donation",
    title: "রক্তদানের পর কী করবেন",
    title_en: "What to do after donating blood",
    excerpt:
      "রক্তদানের পর পরিচর্যা ও কোনো অস্বস্তি হলে কী করবেন—কেন্দ্রের নির্দেশনা মেনে চলুন।",
    excerpt_en:
      "Follow the donation centre's aftercare advice and know what to do if you feel unwell.",
    category: "স্বাস্থ্য সচেতনতা",
    author: "শান্তিচক্র ব্লাড সোসাইটি",
    created_at: "2026-08-06T10:00:00Z",
    cover_url: null,
    content: [
      "রক্তদানের পর কেন্দ্রের কর্মীদের কাছ থেকে বিশ্রাম, পানীয় ও দৈনন্দিন কাজে ফেরার নির্দেশনা জেনে নিন। ব্যক্তিভেদে পরামর্শ ভিন্ন হতে পারে।",
      "অস্বস্তি, মাথা ঘোরা, রক্তপাত বা অন্য কোনো উদ্বেগ হলে কেন্দ্রের কর্মী বা চিকিৎসকের সঙ্গে যোগাযোগ করুন। গুরুতর উপসর্গে জরুরি চিকিৎসা নিন।",
      "কোন খাবার বা কাজ আপনার জন্য উপযুক্ত—এ বিষয়ে সাধারণ অনলাইন লেখা নয়, আপনার donation centre বা চিকিৎসকের পরামর্শ অনুসরণ করুন।",
    ],
    content_en: [
      "Ask the donation centre staff about rest, fluids and when to return to normal activities. Advice may differ between people.",
      "If you feel unwell, dizzy, have bleeding or another concern, contact the centre or a clinician. Seek urgent medical care for serious symptoms.",
      "For advice about food or activities that is right for you, follow your donation centre or clinician rather than a general online article.",
    ],
  },
  {
    id: "how-often-can-you-donate-blood",
    slug: "how-often-can-you-donate-blood",
    title: "আবার রক্তদানের আগে বিরতি কীভাবে নিশ্চিত করবেন",
    title_en: "How to check the interval before donating again",
    excerpt:
      "রক্তদানের বিরতি সবার জন্য এক নয়; blood bank-এর বর্তমান নির্দেশনা ও ব্যক্তিগত স্বাস্থ্য অনুযায়ী যাচাই করুন।",
    excerpt_en:
      "Donation intervals are not the same for everyone; check current blood-bank guidance and your health situation.",
    category: "স্বাস্থ্য সচেতনতা",
    author: "শান্তিচক্র ব্লাড সোসাইটি",
    created_at: "2026-08-05T10:00:00Z",
    cover_url: null,
    content: [
      "কতদিন পর আবার রক্ত দেওয়া যাবে তা blood component, আগের দানের তারিখ, ব্যক্তিগত স্বাস্থ্য ও স্থানীয় নীতির ওপর নির্ভর করতে পারে। একটি নির্দিষ্ট ব্যবধান সবার জন্য ধরে নেবেন না।",
      "/eligibility পৃষ্ঠার date estimate কেবল প্রাথমিক তথ্য; সেটি চিকিৎসাগত clearance নয়। দানের আগে blood bank বা চিকিৎসকের সঙ্গে আপনার পরিস্থিতি যাচাই করুন।",
      "অসুস্থতা, ওষুধ বা আগের দানের পর কোনো সমস্যা থাকলে তা donation centre-কে জানান এবং তাঁদের নির্দেশনা অনুসরণ করুন।",
    ],
    content_en: [
      "When you may donate again can depend on the component, your last donation, personal health and local policy. Do not assume one fixed interval applies to everyone.",
      "A date estimate on /eligibility is only preliminary information, not medical clearance. Check your situation with a blood bank or clinician before donating.",
      "Tell the donation centre about illness, medicines or problems after a previous donation, and follow its guidance.",
    ],
  },
  {
    id: "how-to-find-blood-donor-in-sunamganj",
    slug: "how-to-find-blood-donor-in-sunamganj",
    title: "সুনামগঞ্জে রক্তের প্রয়োজনে অনলাইন সেবা ব্যবহার",
    title_en: "Using online support when blood is needed in Sunamganj",
    excerpt:
      "অনুরোধ পোস্ট করা ও তালিকাভুক্ত দাতা-রেকর্ড দেখা যায়; বর্তমান সম্মতি-ফিল্টার, প্রাপ্যতা বা সাড়া স্বাধীনভাবে নিশ্চিত নয়।",
    excerpt_en:
      "You can post a request and browse listed donor records; production consent filters, availability and response are not independently verified.",
    category: "জরুরি রক্তসেবা",
    author: "শান্তিচক্র ব্লাড সোসাইটি",
    created_at: "2026-08-04T10:00:00Z",
    cover_url: null,
    content: [
      "জরুরি রক্তের প্রয়োজনে /request-blood পৃষ্ঠায় অনুরোধ জানাতে পারেন। শুধু প্রয়োজনীয় তথ্য দিন; অনুরোধের কিছু তথ্য public list-এ দেখা যেতে পারে।",
      "/donors পৃষ্ঠায় গ্রুপ ও এলাকা অনুযায়ী তালিকাভুক্ত দাতা-রেকর্ড দেখা যায়। চালু সাইটে সম্মতি-ফিল্টার ও যোগাযোগ-গোপনীয়তা স্বাধীনভাবে যাচাই করা হয়নি; সহায়তার জন্য /contact পৃষ্ঠায় তালিকাভুক্ত যোগাযোগ ব্যবহার করতে পারেন।",
      "তালিকায় নাম থাকা মানেই দাতা তখন উপলভ্য বা নির্দিষ্ট সময়ে সাড়া দেবেন—এমন নয়। চিকিৎসা, crossmatch ও transfusion-এর সিদ্ধান্ত হাসপাতাল বা blood bank-এর।",
    ],
    content_en: [
      "You can submit a request on /request-blood. Provide only necessary details; some request information may appear in the public list.",
      "The /donors page shows donor records listed by group and area. Production consent filters and contact-privacy behavior have not been independently verified; you may use the contact details listed on /contact for assistance.",
      "A listing does not mean a donor is currently available or will respond within a particular time. Hospitals and blood banks handle medical assessment, crossmatching and transfusion decisions.",
    ],
  },
  {
    id: "myths-and-facts-about-blood-donation",
    slug: "myths-and-facts-about-blood-donation",
    title: "রক্তদান সম্পর্কে প্রশ্ন: নিরাপদ তথ্য কোথায় পাবেন",
    title_en: "Questions about blood donation: where to get reliable information",
    excerpt:
      "রক্তদানের অভিজ্ঞতা ও যোগ্যতা ব্যক্তিভেদে ভিন্ন; absolute claim-এর বদলে trained staff-কে জিজ্ঞেস করুন।",
    excerpt_en:
      "Donation experiences and eligibility vary; ask trained staff instead of relying on absolute claims.",
    category: "স্বাস্থ্য সচেতনতা",
    author: "শান্তিচক্র ব্লাড সোসাইটি",
    created_at: "2026-08-03T10:00:00Z",
    cover_url: null,
    content: [
      "রক্তদানের পর সাময়িক প্রতিক্রিয়া ব্যক্তি অনুযায়ী ভিন্ন হতে পারে। নিজের স্বাস্থ্য-উপকার বা ঝুঁকি সম্পর্কে নিশ্চিত দাবি না করে donation centre-এর কর্মী বা চিকিৎসকের সঙ্গে কথা বলুন।",
      "রক্ত সংগ্রহের সরঞ্জাম ও সংক্রমণ-নিয়ন্ত্রণ পদ্ধতি সম্পর্কে অনুমোদিত কেন্দ্রের কর্মীদের জিজ্ঞেস করুন। কোনো চিকিৎসা-প্রক্রিয়াকে ঝুঁকিশূন্য বলা ঠিক নয়।",
      "কোনো স্বাস্থ্য-অবস্থা বা ওষুধ থাকলেই সবাই স্বয়ংক্রিয়ভাবে eligible বা ineligible—এমন নয়। আপনার ক্ষেত্রে সিদ্ধান্ত প্রশিক্ষিত স্বাস্থ্যকর্মী নেবেন।",
    ],
    content_en: [
      "Temporary reactions after donation can vary. Ask donation-centre staff or a clinician about your own health instead of relying on blanket claims about benefits or risks.",
      "Ask staff at an authorized centre about collection equipment and infection-control practices. It is not appropriate to describe a medical procedure as risk-free.",
      "A health condition or medicine does not automatically make everyone eligible or ineligible. Trained health staff assess each person.",
    ],
  },
  {
    id: "how-voluntary-donation-saves-lives",
    slug: "how-voluntary-donation-saves-lives",
    title: "স্বেচ্ছায় রক্তদান ও সেবা সমন্বয়",
    title_en: "Voluntary blood donation and service coordination",
    excerpt:
      "স্বেচ্ছায় রক্তদান community support-এর অংশ; নিরাপত্তা ও উপযুক্ততা blood service-এ যাচাই হয়।",
    excerpt_en:
      "Voluntary donation is one form of community support; safety and suitability are assessed by blood services.",
    category: "মানবিক সেবা",
    author: "শান্তিচক্র ব্লাড সোসাইটি",
    created_at: "2026-08-02T10:00:00Z",
    cover_url: null,
    content: [
      "স্বেচ্ছায় রক্তদান community support-এর একটি উপায়। রক্ত সংগ্রহ, পরীক্ষা, সংরক্ষণ ও রোগীর জন্য উপযুক্ততা নির্ধারণ blood service ও চিকিৎসা প্রতিষ্ঠানের কাজ।",
      "শান্তিচক্র ব্লাড সোসাইটি অনুরোধ ও দাতাদের তথ্য সমন্বয়ে সহায়তা করে। ওয়েবসাইটে থাকা তথ্য দাতা পাওয়া, response time বা চিকিৎসার ফল নিশ্চিত করে না।",
      "সংগঠনের সমন্বয়সেবা স্বেচ্ছাসেবামূলক; হাসপাতাল বা blood bank-এর পরীক্ষা, পণ্য ও চিকিৎসা-সংক্রান্ত নিয়ম আলাদা হতে পারে। খরচ বা প্রক্রিয়া সংশ্লিষ্ট প্রতিষ্ঠানের কাছে নিশ্চিত করুন।",
    ],
    content_en: [
      "Voluntary blood donation is one form of community support. Blood services and medical facilities handle collection, testing, storage and suitability for a patient.",
      "Shantichakra Blood Society helps coordinate request and donor information. Website information cannot guarantee a donor, response time or medical outcome.",
      "The society's coordination is voluntary; hospital or blood-bank testing, products and treatment policies may differ. Confirm costs and procedures with the facility concerned.",
    ],
  },
];

/** Return copy-reviewed static text for known legacy database slugs. */
export function getReviewedStaticBlogArticle(slugOrId: string | null | undefined) {
  if (!slugOrId) return undefined;
  return STATIC_BLOG_ARTICLES.find(
    (article) => article.slug === slugOrId || article.id === slugOrId,
  );
}
