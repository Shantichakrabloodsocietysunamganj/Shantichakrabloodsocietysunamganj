// =============================================================
//  Exact copy registry — ধাপ ৫ (টার্নারি → tr)
//  -----------------------------------------------------------
//  আগে ৪০০+ জায়গায় লেখা ছিল `en ? "English" : "বাংলা"`। ফলের সমস্যা:
//  নতুন লেখা যোগ করতে দুই ভাষায় হাতে লিখতে হতো, একটা ভুল হলে ধরা পড়ত
//  না, আর ভাষা বদলালে লেখা গুলিয়ে যেত।
//
//  এখন কল-site-এ লেখা হয় একবার — `tr("English")` — বাংলাটা এখান থেকে
//  আসে। `tr()` দুই দিকেই চলে (বাংলা→ইংরেজি পুরনো কল, ইংরেজি→বাংলা নতুন
//  কল), তাই মাইগ্রেশন ধাপে ধাপে নিরাপদ।
// =============================================================

/** English → Bangla for `tr("English copy")` call sites. */
export const EN_COPY: Record<string, string> = {
  "100% free": "১০০% ফ্রি",
  "About us": "আমাদের সম্পর্কে",
  "Could not save the campaign. Check the schedule and your permission.": "ক্যাম্পেইন সংরক্ষণ করা যায়নি। সময় ও অনুমতি যাচাই করুন।",
  "Campaign saved.": "ক্যাম্পেইন সংরক্ষিত হয়েছে।",
  "Could not save the entry. Check the required details and consent.": "তথ্য সংরক্ষণ করা যায়নি। প্রয়োজনীয় তথ্য ও সম্মতি যাচাই করুন।",
  "Donor added to the roster.": "দাতা তালিকায় যোগ হয়েছে।",
  "Could not update the request.": "অনুরোধ হালনাগাদ করা যায়নি।",
  "Phone access request approved.": "নম্বর দেখার অনুরোধ অনুমোদন হয়েছে।",
  "Request rejected.": "অনুরোধ প্রত্যাখ্যান হয়েছে।",
  "Could not change the permission.": "অনুমতি পরিবর্তন করা যায়নি।",
  "Permission updated.": "অনুমতি হালনাগাদ হয়েছে।",
  "Campaign management permission required": "ক্যাম্পেইন পরিচালনার অনুমতি নেই",
  "Campaign management": "ক্যাম্পেইন ব্যবস্থাপনা",
  "Donor phone request status": "দাতা নম্বর অনুরোধের অবস্থা",
  "Request list could not be loaded.": "অনুরোধ তালিকা আনা যায়নি।",
  "Donor phone request permission required": "দাতার নম্বরের অনুরোধ দেখার অনুমতি নেই",
  "Only designated society officers can view these requests.": "শুধু মনোনীত সংগঠনের দায়িত্বশীলরা অনুরোধ দেখতে পারবেন।",
  "Donor phone-number requests": "দাতার ফোন নম্বরের অনুরোধ",
  "Call the requester offline and verify the need before approving.": "আবেদনকারীর সাথে অফলাইনে ফোনে কথা বলে যাচাই করার পরই অনুমোদন দিন।",
  "Pending requests": "অপেক্ষমাণ অনুরোধ",
  Requester: "আবেদনকারী",
  Expired: "মেয়াদ শেষ",
  "Approved link expires": "অনুমোদিত লিংকের মেয়াদ",
  "Approve after offline verification": "অফলাইনে যাচাই করে অনুমোদন",
  "Designated reviewers": "মনোনীত পর্যালোচক",
  "The president or founder can nominate or remove an active member for 90 days.": "সভাপতি বা প্রতিষ্ঠাতা সক্রিয় সদস্যকে ৯০ দিনের জন্য মনোনীত বা প্রত্যাহার করতে পারেন।",
  Nominate: "মনোনীত করুন",
  Age: "বয়স",
  Gender: "লিঙ্গ",
  Availability: "প্রাপ্যতা",
  "Marked as available": "উপলভ্য হিসেবে চিহ্নিত",
  "Availability is not confirmed now": "এখন প্রাপ্যতা নিশ্চিত নয়",
  Verification: "যাচাই",
  "Not verified": "যাচাই করা হয়নি",
  "The president or general secretary can grant this permission from the admin panel.": "সভাপতি বা সাধারণ সম্পাদক অ্যাডমিন প্যানেল থেকে এই অনুমতি দিতে পারেন।",
  "Campaigns and donor roster": "ক্যাম্পেইন ও দাতা তালিকা",
  "Schedule campaigns, save donor records, and review contact requests.": "সময় নির্ধারণ করুন, তালিকা সংরক্ষণ করুন এবং যোগাযোগের অনুরোধ পর্যালোচনা করুন।",
  "New campaign": "নতুন ক্যাম্পেইন",
  "Edit campaign": "ক্যাম্পেইন সম্পাদনা",
  "Campaign schedule": "ক্যাম্পেইনের সময়সূচি",
  "Campaign name *": "ক্যাম্পেইনের নাম *",
  Starts: "শুরু",
  Ends: "শেষ",
  "Campaign description": "ক্যাম্পেইনের বিবরণ",
  Scheduled: "নির্ধারিত",
  "Live now": "এখন চলছে",
  "No campaigns have been scheduled yet.": "এখনো কোনো ক্যাম্পেইন নির্ধারিত হয়নি।",
  "Add to the donor roster": "দাতা তালিকায় যোগ করুন",
  "Donor records can be added with consent whether or not a campaign is running.": "ক্যাম্পেইন চলুক বা না চলুক, দাতার সম্মতি নিয়ে তথ্য যোগ করা যাবে।",
  "Donor name *": "দাতার নাম *",
  "No campaign / general roster": "কোনো ক্যাম্পেইন নয় / সাধারণ তালিকা",
  "The donor consented to public display of their name, blood group, and area. Their phone number stays private.": "দাতা তার নাম, রক্তের গ্রুপ ও এলাকা পাবলিক তালিকায় দেখাতে সম্মতি দিয়েছেন। ফোন নম্বর গোপন থাকবে।",
  "Add donor": "দাতা যোগ করুন",
  "Phone access requests": "নম্বর দেখার অনুরোধ",
  "There are no requests yet.": "এখনো কোনো অনুরোধ আসেনি।",
  "Individual campaign permissions": "ব্যক্তিভিত্তিক ক্যাম্পেইন অনুমতি",
  "The president or general secretary can grant or revoke a member's access for 90 days.": "সভাপতি/সাধারণ সম্পাদক সদস্যকে ৯০ দিনের জন্য অনুমতি দিতে বা বাতিল করতে পারবেন।",
  "Access by role": "পদ অনুযায়ী অনুমতি",
  "Search member name or role": "সদস্যের নাম বা পদ খুঁজুন",
  "No name": "নাম নেই",
  "Revoke access": "অনুমতি বাতিল",
  "Saved donor roster": "সংরক্ষিত দাতা তালিকা",
  "No donors have been added yet.": "এখনো কোনো দাতা যোগ করা হয়নি।",
  "Could not show the phone number. Try again.": "নম্বর দেখানো যায়নি। আবার চেষ্টা করুন।",
  "Could not send the request. Sign in and try again.": "অনুরোধ পাঠানো যায়নি। লগইন করে আবার চেষ্টা করুন।",
  "Phone access request sent. The number will appear here after approval.": "নম্বরের অনুরোধ পাঠানো হয়েছে। অনুমোদনের পর এখানেই দেখা যাবে।",
  "A campaign is live now": "এখন ক্যাম্পেইন চলছে",
  "Upcoming campaigns": "আসন্ন ক্যাম্পেইন",
  "There are no live or upcoming campaigns right now.": "এই মুহূর্তে কোনো চলমান বা আসন্ন ক্যাম্পেইন নেই।",
  "Donor roster": "দাতা তালিকা",
  "Names and areas are visible; phone numbers require approval.": "নাম ও এলাকা দেখা যাবে; ফোন নম্বর পেতে অনুমতি লাগবে।",
  "Sign in to request a phone number.": "ফোন নম্বরের অনুরোধ করতে লগইন করুন।",
  "Message with request (optional)": "অনুরোধের বার্তা (ঐচ্ছিক)",
  "Tell us why you want to contact this donor": "কেন যোগাযোগ করতে চান লিখুন",
  "Awaiting approval": "অনুমতির অপেক্ষায়",
  "View approved number": "অনুমোদিত নম্বর দেখুন",
  "Request number": "নম্বরের অনুরোধ",
  "No donors are listed yet.": "এখনো কোনো দাতা তালিকাভুক্ত নেই।",
  "Blood campaigns & donor list": "রক্তদান ক্যাম্পেইন ও দাতা তালিকা",
  Breadcrumb: "পৃষ্ঠার পথনির্দেশ",
  "Active Requests": "চলমান অনুরোধ",
  "Active Volunteers": "সক্রিয় স্বেচ্ছাসেবক",
  "Active requests": "চলমান অনুরোধ",
  "Additional information (optional)": "অতিরিক্ত তথ্য (ঐচ্ছিক)",
  "Additional note (optional)": "অতিরিক্ত বিবরণ (ঐচ্ছিক)",
  Address: "ঠিকানা",
  "Age (18–60, optional)": "বয়স (১৮–৬০, ঐচ্ছিক)",
  "Age must be between 18 and 60.": "বয়স ১৮ থেকে ৬০-এর মধ্যে হতে হবে।",
  "All donors": "সব দাতা",
  "All groups": "সব গ্রুপ",
  "All registered donors": "সব নিবন্ধিত দাতা",
  "Choose a blood group": "রক্তের গ্রুপ বেছে নিন",
  // সংখ্যাটা গতিশীল, তাই অভিধানে শুধু শেষাংশ — কল-সাইটে
  // `${সংখ্যা} ${tr("donors found")}`
  "donor found": "জন দাতা পাওয়া গেছে",
  "donors found": "জন দাতা পাওয়া গেছে",
  "No donors match these filters": "এই ফিল্টারে কোনো দাতা পাওয়া যায়নি",
  "Try changing a blood group or location.": "রক্তের গ্রুপ বা এলাকা বদলে আবার দেখুন।",
  "No donor records are currently listed": "বর্তমানে কোনো দাতা-রেকর্ড তালিকাভুক্ত নেই",
  Notifications: "বিজ্ঞপ্তি",
  "Listing filters and donor availability have not been independently verified.":
    "তালিকাভুক্তির ফিল্টার ও দাতার প্রাপ্যতা স্বাধীনভাবে যাচাই করা হয়নি।",
  "All events": "সব কর্মসূচি",
  "An optional last donation date helps estimate when you may be eligible again.":
    "সর্বশেষ রক্তদানের তারিখ দিলে পরবর্তীবার কবে দিতে পারবেন তা বোঝা সহজ হবে।",
  "Any district": "যেকোনো জেলা",
  "Area or neighborhood (optional)": "এলাকা বা মহল্লা (ঐচ্ছিক)",
  "Ask about blood, donors & emergencies • / for shortcuts":
    "রক্ত, দাতা, জরুরি সেবা নিয়ে প্রশ্ন করুন • / দিয়ে শর্টকাট",
  "Assalamu Alaikum! 👋 I'm Shanti 🤖, your AI helper. Need blood, find a donor, or have a question? I'm always here. Type / for shortcuts.":
    "আসসালামু আলাইকুম! 👋 আমি শান্তি 🤖 — আপনার AI সহকারী। রক্ত লাগলে, দাতা খুঁজতে, বা যেকোনো প্রশ্নে আমি সবসময় পাশে আছি। শর্টকাট: / দিয়ে শুরু করুন।",
  "Auto-refresh": "স্বয়ংক্রিয় আপডেট",
  Back: "পেছনে",
  "Back home": "হোমে ফিরুন",
  Balance: "অবশিষ্ট ব্যালেন্স",
  "Be the first to join the public directory.":
    "প্রথম রক্তদাতা হিসেবে যুক্ত হোন!",
  "Become a Supporter": "সমর্থক হোন",
  "Become a donor": "রক্তদাতা হোন",
  Blog: "ব্লগ",
  "Blood Units": "রক্ত ইউনিট",
  "Blood Units Collected": "সংগৃহীত রক্ত (ইউনিট)",
  "Blood donation camps, awareness programs and community events.":
    "রক্তদান শিবির, সচেতনতামূলক ও সামাজিক কর্মসূচি।",
  "Blood group": "রক্তের গ্রুপ",
  "Blood group *": "রক্তের গ্রুপ *",
  "Blood request results": "রক্তের অনুরোধের ফলাফল",
  "Blood request views": "রক্তের অনুরোধের ভিউ",
  "Blood seeker results": "রক্তপ্রার্থীর ফলাফল",
  "Blood support": "রক্ত সহায়তা",
  Call: "কল",
  "Call Us": "কল করুন",
  "Call now": "এখনই কল",
  "Call or WhatsApp us — our volunteers will guide you.":
    "কল বা WhatsApp করুন — আমাদের স্বেচ্ছাসেবকরা আপনাকে গাইড করবেন।",
  "Can donate to": "দিতে পারে",
  "Can receive from": "নিতে পারে",
  Cancel: "বাতিল",
  Cancelled: "বাতিল",
  Certificate: "সনদ",
  "Check compatibility": "রক্ত সামঞ্জস্যতা যাচাই",
  "Compatibility charts are simplified; a hospital or blood bank confirms suitability.": "সামঞ্জস্যতার chart সরলীকৃত; উপযুক্ততা হাসপাতাল বা blood bank নিশ্চিত করে।",
  "Check eligibility": "যোগ্যতা যাচাই",
  "Check your connection and try again.":
    "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।",
  "Choose a blood group.": "রক্তের গ্রুপ নির্বাচন করুন।",
  "Choose a district": "জেলা বেছে নিন",
  "Choose a district.": "জেলা নির্বাচন করুন।",
  "Choose a group": "গ্রুপ বেছে নিন",
  "Choose an upazila": "উপজেলা বেছে নিন",
  "Choose an upazila.": "উপজেলা নির্বাচন করুন।",
  "Choose the district and upazila where donors can reach you.":
    "যে জেলা ও উপজেলায় আপনার সঙ্গে যোগাযোগ করা যাবে তা বেছে নিন।",
  "Choose today or a later date.": "আজ অথবা পরের কোনো তারিখ বেছে নিন।",
  "Clear chat": "নতুন চ্যাট",
  Close: "বন্ধ",
  "Close dialog": "ডায়ালগ বন্ধ করুন",
  Compatibility: "রক্ত সামঞ্জস্যতা",
  "Complete registration": "নিবন্ধন সম্পন্ন করুন",
  Component: "কী দরকার",
  "Component needed": "কোন উপাদান প্রয়োজন",
  "Condition / disease (optional)": "রোগীর অবস্থা / রোগ (ঐচ্ছিক)",
  Contact: "যোগাযোগ",
  "Contact Us": "যোগাযোগ করুন",
  "Contact details": "যোগাযোগের তথ্য",
  "Contact mobile (optional)": "যোগাযোগ মোবাইল (ঐচ্ছিক)",
  "Contact mobile *": "যোগাযোগের মোবাইল নম্বর *",
  "Contact name": "যোগাযোগের নাম",
  "Contact person's name *": "যোগাযোগকারীর নাম *",
  Continue: "পরের ধাপ",
  "Copied!": "কপি হয়েছে!",
  Copy: "কপি করুন",
  "Could not load donors": "রক্তদাতা তালিকা লোড করা যায়নি",
  "Could not update the request. Please try again.":
    "অনুরোধ আপডেট করা যায়নি। আবার চেষ্টা করুন।",
  Critical: "জরুরি ঘাটতি",
  "Date blood is needed *": "যে তারিখে রক্ত লাগবে *",
  Details: "পর্যালোচনা",
  "Did you receive blood?": "আপনি কি রক্ত পেয়েছেন?",
  District: "জেলা",
  "District *": "জেলা *",
  "Donation Records": "রক্তদান রেকর্ড",
  "Donation availability": "রক্তদানের প্রস্তুতি",
  "Donation guide": "রক্তদান গাইড",
  Donor: "দাতা",
  "Donor profile photo preview": "রক্তদাতার প্রোফাইল ছবির প্রিভিউ",
  "Donors by blood group": "গ্রুপ অনুযায়ী দাতা",
  "Donor records marked available by blood group": "রক্তের গ্রুপভিত্তিক উপলভ্য হিসেবে চিহ্নিত দাতা-রেকর্ড",
  "Counts reflect donor-record flags, not confirmed real-time availability.": "এই সংখ্যা দাতা-রেকর্ডে চিহ্নিত অবস্থা; তাৎক্ষণিক উপলভ্যতার নিশ্চয়তা নয়।",
  "Requests marked completed": "সম্পন্ন হিসেবে চিহ্নিত অনুরোধ",
  "Edit request details": "অনুরোধের তথ্য সম্পাদনা",
  Email: "ইমেইল",
  "Emergency numbers": "জরুরি নম্বর",
  "Enter a valid Bangladesh mobile number.":
    "সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন।",
  "Enter at least 2 characters.": "কমপক্ষে ২টি অক্ষর লিখুন।",
  "Enter between 1 and 10 units.": "১ থেকে ১০ ইউনিটের মধ্যে লিখুন।",
  "Enter the hemoglobin value.": "হিমোগ্লোবিনের মান লিখুন।",
  "Enter your name.": "আপনার নাম লিখুন।",
  "Entries appear here once the cashier publishes them.":
    "ক্যাশিয়ার হিসাব প্রকাশ করলে এখানে দেখা যাবে।",
  Events: "কর্মসূচি",
  "Events & Programs": "ইভেন্ট ও কর্মসূচি",
  Expense: "ব্যয়",
  "Experiences from our community": "আপনাদের অভিজ্ঞতা",
  FAQ: "সাধারণ প্রশ্ন",
  Female: "নারী",
  "Fields marked with * are required. The public donor listing is designed not to display your phone number; production privacy behavior has not been independently verified.":
    "* চিহ্নিত তথ্যগুলো আবশ্যক। প্রকাশ্য দাতা তালিকায় ফোন নম্বর না দেখানোর নকশা রয়েছে; বাস্তব গোপনীয়তা-প্রবাহ স্বাধীনভাবে যাচাই করা হয়নি।",
  "Filter blood requests": "রক্তের অনুরোধ ফিল্টার",
  "Filter blood seekers": "রক্তপ্রার্থীর তালিকা ফিল্টার",
  Find: "খুঁজুন",
  "Find a blood seeker": "রক্তপ্রার্থী খুঁজুন",
  "Find a donor": "রক্তদাতা খুঁজুন",
  "Find a request": "অনুরোধ খুঁজুন",
  "Find matching donors": "মিল থাকা রক্তদাতা খুঁজুন",
  "For donors": "দাতার জন্য",
  "Registration is free. The public donor listing is designed not to show phone numbers; contact access uses a separate permission-based process.":
    "নিবন্ধন বিনামূল্যে; প্রকাশ্য দাতা তালিকায় ফোন নম্বর না দেখানোর নকশা রয়েছে, যোগাযোগের তথ্য আলাদা অনুমতি-নির্ভর প্রক্রিয়ায় ব্যবহৃত হতে পারে।",
  "Frequently asked questions": "প্রায়শই জিজ্ঞাসিত প্রশ্ন",
  Fulfilled: "সম্পন্ন",
  "Full compatibility table": "পূর্ণ সামঞ্জস্যতা সারণি",
  "Full name *": "পুরো নাম *",
  "Future Goals": "ভবিষ্যৎ লক্ষ্য",
  "Gender (optional)": "লিঙ্গ (ঐচ্ছিক)",
  "Get in touch": "যোগাযোগ",
  Good: "ভালো",
  "Green months are paid. Tap a month to toggle (cashier only).":
    "সবুজ মাসে চাঁদা দেওয়া হয়েছে। ক্যাশিয়ার ক্লিক করে মার্ক/আনমার্ক করতে পারেন।",
  Group: "গ্রুপ",
  "Hemoglobin (g/dL) *": "হিমোগ্লোবিন (g/dL) *",
  "Hemoglobin, age, gender, condition, and phone are not part of the public request feed. The optional note from the previous step may be public.":
    "হিমোগ্লোবিন, বয়স, লিঙ্গ, রোগের তথ্য ও ফোন নম্বর প্রকাশ্য অনুরোধ ফিডে থাকে না। আগের ধাপের ঐচ্ছিক বিবরণ প্রকাশ্য হতে পারে।",
  Hospital: "হাসপাতাল",
  "Hospital *": "হাসপাতাল *",
  "How Support May Help": "সহায়তা কীভাবে কাজে লাগতে পারে",
  "How the team can reach you": "আপনার সাথে যোগাযোগ",
  "Humanitarian initiative": "মানবিক উদ্যোগ",
  "I request public listing of only my name, blood group, district, and upazila. Production consent and privacy filters have not been independently verified.":
    "আমি শুধু আমার নাম, রক্তের গ্রুপ, জেলা ও উপজেলা প্রকাশ্য তালিকায় দেখানোর অনুরোধ করছি। production-এ সম্মতি ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি।",
  "I am currently available to donate blood.":
    "আমি বর্তমানে রক্তদানে প্রস্তুত আছি।",
  "I can help with blood requests, finding donors, registration, donations, and more. Type / for shortcuts or ask me anything!":
    "আমি রক্ত চাওয়া, দাতা খোঁজা, নিবন্ধন, ডোনেশন ইত্যাদিতে সাহায্য করি। / দিয়ে শর্টকাট বা যা খুশি জিজ্ঞাসা করুন!",
  "Image must be under 200KB. Please compress it and try again.":
    "ছবি ২০০ কিলোবাইটের মধ্যে হতে হবে। ছবি ছোট করে আবার চেষ্টা করুন।",
  Impact: "আমাদের অর্জন",
  Income: "আয়",
  "Income − expense": "আয় − ব্যয়",
  "Join our next blood donation camps and programs.":
    "আমাদের পরবর্তী রক্তদান শিবির ও কর্মসূচিতে যুক্ত হোন।",
  "Join the Sylhet donor-information network. Your registration may support volunteer coordination; donor availability and patient outcomes cannot be guaranteed.":
    "সিলেটের রক্তদাতা-তথ্য সমন্বয়ে যুক্ত হোন। আপনার নিবন্ধন স্বেচ্ছাসেবী সমন্বয়ে সহায়তা করতে পারে; দাতা পাওয়া বা চিকিৎসার ফল নিশ্চিত নয়।",
  "Keep the optional note within 2,000 characters.":
    "ঐচ্ছিক বিবরণ ২,০০০ অক্ষরের মধ্যে রাখুন।",
  "Keep the request live and ask tomorrow":
    "অনুরোধ লাইভ থাকবে, আগামীকাল আবার জানাবে",
  LIVE: "লাইভ",
  "Last donation date (optional)": "সর্বশেষ রক্তদানের তারিখ (ঐচ্ছিক)",
  Listen: "শুনুন",
  Live: "লাইভ",
  "Live Activity": "লাইভ কার্যকলাপ",
  "Live requests": "লাইভ অনুরোধ",
  "Live seekers": "লাইভ রক্তপ্রার্থী",
  "Live status": "লাইভ স্ট্যাটাস",
  "Lives this network has touched.": "যাদের জীবন এই নেটওয়ার্ক ছুঁয়ে গেছে।",
  "Loading requests": "অনুরোধ লোড হচ্ছে",
  "Loading requests…": "অনুরোধ লোড হচ্ছে…",
  Location: "স্থান",
  Low: "কম",
  "Main navigation": "মূল নেভিগেশন",
  Male: "পুরুষ",
  "Mark this request as fulfilled": "অনুরোধটি সম্পন্ন হিসেবে দেখাবে",
  "Maximum 200 KB; a square crop works best.":
    "সর্বোচ্চ ২০০ কিলোবাইট; চৌকো ছবি ভালো দেখাবে।",
  Media: "মিডিয়া",
  "Media Coverage": "মিডিয়া কভারেজ",
  "Medical details and review": "চিকিৎসা তথ্য ও পর্যালোচনা",
  "Medical information and review": "চিকিৎসা তথ্য ও যাচাই",
  "Member names and dues, donor contact details, private notes, voucher images and the person who recorded an entry. Totals include dues income without naming who paid.":
    "সদস্যের নাম ও চাঁদার ব্যক্তিগত হিসাব, দাতার যোগাযোগ, অভ্যন্তরীণ নোট, ভাউচারের ছবি বা এন্ট্রি কে করেছেন — কিছুই প্রকাশ করা হয় না। চাঁদার মোট আয় সামগ্রিকভাবে অন্তর্ভুক্ত, কিন্তু কে কত দিয়েছেন তা নয়।",
  "Message *": "বার্তা *",
  "Mobile number *": "মোবাইল নম্বর *",
  Moderate: "মোটামুটি",
  "Month by month": "মাস অনুযায়ী আয় ও ব্যয়",
  "Monthly income and expense chart": "মাসিক আয় ও ব্যয়ের চার্ট",
  NEW: "এইমাত্র এলো",
  "NEW BLOOD REQUEST": "নতুন রক্তের অনুরোধ",
  "Name *": "নাম *",
  "Need blood now?": "এখনই রক্ত দরকার?",
  "Needed by": "লাগবে তারিখ",
  "Needed on": "লাগবে যেদিন",
  "Needs blood": "রক্ত প্রয়োজন",
  "New chat": "নতুন চ্যাট",
  "New events will appear here.": "নতুন কর্মসূচি এখানে প্রকাশ করা হবে।",
  "Newest 100 entries": "সর্বশেষ ১০০টি এন্ট্রি",
  Next: "পরের পৃষ্ঠা",
  "Next year": "পরের বছর",
  "No active requests listed right now":
    "এই মুহূর্তে কোনো চলমান অনুরোধ তালিকাভুক্ত নেই",
  "No blood requests listed right now":
    "এই মুহূর্তে কোনো রক্তের অনুরোধ তালিকাভুক্ত নেই",
  "No donors yet.": "এখনো কেউ নিবন্ধন করেননি।",
  "No events yet": "এখনো কোনো কর্মসূচি নেই",
  "No one is waiting for blood right now":
    "এই মুহূর্তে কেউ রক্তের অপেক্ষায় নেই",
  "No requests match these filters": "এই ফিল্টারে কোনো অনুরোধ পাওয়া যায়নি",
  "No voices loaded yet…": "এখনো ভয়েস লোড হচ্ছে…",
  "No, still looking": "না, এখনো পাইনি",
  "Your support may help with volunteer coordination and community awareness; donor availability and medical outcomes cannot be guaranteed.":
    "আপনার সহায়তা স্বেচ্ছাসেবী সমন্বয় ও জনসচেতনতায় কাজে লাগতে পারে; দাতা পাওয়া বা চিকিৎসার ফল নিশ্চিত নয়।",
  "Only if relevant": "প্রয়োজন হলে লিখুন",
  "Only published entries are counted.":
    "কেবল প্রকাশযোগ্য এন্ট্রিগুলো এখানে গণনা করা হয়েছে।",
  "Open blood requests": "চলমান রক্তের অনুরোধ",
  "Open directory": "তালিকা খুলুন",
  Other: "অন্যান্য",
  "Our Impact": "আমাদের অর্জন",
  "Our Mission & Vision": "আমাদের লক্ষ্য ও স্বপ্ন",
  "Past Events": "অতীত কর্মসূচি",
  "Patient age (optional)": "রোগীর বয়স (ঐচ্ছিক)",
  "Patient and hospital": "রোগী ও হাসপাতাল",
  "Patient and hospital:": "রোগী ও হাসপাতাল",
  "Patient gender (optional)": "রোগীর লিঙ্গ (ঐচ্ছিক)",
  "Patient name": "রোগীর নাম",
  "Patient name *": "রোগীর নাম *",
  "Patient, hospital, area": "রোগী, হাসপাতাল, এলাকা",
  "Patients Helped": "সাহায্যপ্রাপ্ত রোগী",
  "Patients helped": "সাহায্যপ্রাপ্ত রোগী",
  Phone: "ফোন",
  "The public donor directory is designed not to display phone numbers.": "প্রকাশ্য দাতা তালিকায় ফোন নম্বর না দেখানোর নকশা রয়েছে।",
  Plasma: "প্লাজমা",
  Platelets: "প্লেটলেট",
  "Please choose an option.": "অনুগ্রহ করে একটি অপশন বেছে নিন।",
  "Please refresh the page.": "পেজটি রিফ্রেশ করুন।",
  "Please review the highlighted fields.":
    "চিহ্নিত তথ্যগুলো যাচাই করে ঠিক করুন।",
  "Please try again in a moment.": "একটু পরে আবার চেষ্টা করুন।",
  "Posting…": "পোস্ট হচ্ছে…",
  "Posting a request may add information to a public list; production visibility rules have not been independently verified, and donor availability or response is not guaranteed.":
    "অনুরোধ পোস্ট করলে কিছু তথ্য প্রকাশ্য তালিকায় যুক্ত হতে পারে; production-এ দৃশ্যমানতার নিয়ম স্বাধীনভাবে যাচাই করা হয়নি, আর দাতা পাওয়া বা সাড়া নিশ্চিত নয়।",
  "Prefer not to say": "উল্লেখ করতে চাই না",
  Previous: "আগের পৃষ্ঠা",
  "Previous year": "আগের বছর",
  Privacy: "গোপনীয়তা",
  "Privacy policy →": "গোপনীয়তা নীতি →",
  "Public request listings": "প্রকাশ্য অনুরোধের তালিকা",
  "The repository's public-request view is designed to include patient and contact names and the optional note. Some screens shorten multi-part names; single-part names may appear in full, and notes may appear as submitted. This display formatting is not an access control. Production view, permissions, and contact-access controls have not been independently verified. Treat request details as public; provide only necessary information and do not put phone numbers or private health details in the note.":
    "কোডে নির্ধারিত public-request view-তে রোগী ও যোগাযোগকারীর নাম এবং ঐচ্ছিক নোট রাখার নকশা আছে। কিছু পর্দায় একাধিক অংশের নাম সংক্ষিপ্ত করে দেখানো হয়; এক-অংশের নাম পুরো দেখা যেতে পারে, আর নোট জমা দেওয়া অবস্থায় দেখা যেতে পারে। পর্দায় নাম সংক্ষিপ্ত করে দেখানো মানে মূল ডেটায় প্রবেশ বন্ধ করা নয়। production view, অনুমতি ও যোগাযোগ-প্রবেশের নিয়ম স্বাধীনভাবে যাচাই করা হয়নি। অনুরোধের তথ্য প্রকাশ্য ধরে নিন; শুধু প্রয়োজনীয় তথ্য দিন এবং নোটে ফোন নম্বর বা ব্যক্তিগত স্বাস্থ্যতথ্য লিখবেন না।",
  "Donor listings are not designed to show phone numbers directly. Request forms collect a contact number; call/WhatsApp buttons may use it through a separate process. Production access and rate-limit behavior have not been independently verified. Provide a number you consent to use for this request and do not include phone numbers in the optional note.":
    "দাতা-তালিকায় ফোন নম্বর সরাসরি দেখানোর নকশা নেই। রক্তের অনুরোধ ফর্মে যোগাযোগ নম্বর নেওয়া হয়; অনুরোধের কল/WhatsApp বোতাম আলাদা প্রক্রিয়ায় তা ব্যবহার করতে পারে। production access ও rate-limit আচরণ স্বাধীনভাবে যাচাই করা হয়নি। অনুরোধের যোগাযোগের জন্য ব্যবহার করতে সম্মত এমন নম্বর দিন এবং ঐচ্ছিক নোটে নম্বর দেবেন না।",
  "Public listing is optional in this form": "এই ফর্মে প্রকাশ্য তালিকা ঐচ্ছিক",
  "Public donor listing": "প্রকাশ্য দাতা তালিকা",
  "Public listing preference": "প্রকাশ্য তালিকার পছন্দ",
  "Profile photo (optional)": "প্রোফাইল ছবি (ঐচ্ছিক)",
  "Provide a contact so the organization can follow up.":
    "সংগঠন থেকে যোগাযোগের জন্য একটি নম্বর ও নাম দিন।",
  "Public request details": "প্রকাশ্য অনুরোধের তথ্য",
  "Publish request": "অনুরোধ প্রকাশ করুন",
  "Published entries": "প্রকাশিত এন্ট্রি",
  "Published income, expense and balance — no member or donor names, no private notes.":
    "প্রকাশযোগ্য আয়, ব্যয় ও ব্যালেন্স — সদস্য বা দাতার নাম, অভ্যন্তরীণ নোট কিছুই প্রকাশ করা হয় না।",
  "Questions, suggestions or partnership? Reach out.":
    "প্রশ্ন, পরামর্শ বা সহযোগিতার জন্য যোগাযোগ করুন।",
  "Read article →": "পড়ুন →",
  Refresh: "রিফ্রেশ",
  "Refresh requests": "অনুরোধ রিফ্রেশ করুন",
  "Register as a blood donor": "রক্তদাতা হিসেবে নিবন্ধন করুন",
  "Register now": "এখনই নিবন্ধন করুন",
  "Registered Donors": "নিবন্ধিত দাতা",
  "Registered donors": "নিবন্ধিত রক্তদাতা",
  "Registered blood donors": "নিবন্ধিত রক্তদাতা",
  "Registering…": "নিবন্ধন হচ্ছে…",
  "Registration received": "নিবন্ধন সম্পন্ন",
  Reload: "রিফ্রেশ",
  "Remind me later": "পরে মনে করিয়ে দিন",
  Request: "রক্তের তথ্য",
  "Request blood": "রক্তের অনুরোধ করুন",
  "Request details": "বিস্তারিত",
  "Request form progress": "অনুরোধ ফর্মের অগ্রগতি",
  "Request list": "অনুরোধ তালিকা",
  "Request result pages": "অনুরোধের ফলাফলের পৃষ্ঠা",
  "Request status timeline": "অনুরোধের অবস্থা",
  "Request steps": "অনুরোধের ধাপ",
  "Request submitted": "অনুরোধ জমা হয়েছে",
  "Requested by": "অনুরোধকারী",
  "Requests could not be loaded": "অনুরোধের তালিকা আনা যায়নি",
  Required: "দিন",
  "SOS message": "SOS মেসেজ",
  "Search name or place": "নাম বা এলাকা দিয়ে খুঁজুন",
  "See all": "সব দেখুন",
  "Seeker result pages": "রক্তপ্রার্থীর ফলাফলের পৃষ্ঠা",
  Select: "নির্বাচন",
  "Select a group": "রক্তের গ্রুপ নির্বাচন করুন",
  "Select an upazila": "উপজেলা নির্বাচন করুন",
  Send: "পাঠান",
  "Send Message": "বার্তা পাঠান",
  "Sending…": "পাঠানো হচ্ছে…",
  Shanti: "শান্তি",
  "Shanti AI": "শান্তি AI",
  "Shanti AI — ask about blood, donors & emergencies":
    "শান্তি AI — রক্ত, দাতা ও জরুরি সেবা নিয়ে প্রশ্ন করুন",
  "Share the essential details in a few clear steps. The request is published as soon as you submit.":
    "কয়েকটি সহজ ধাপে প্রয়োজনীয় তথ্য দিন। জমা দেওয়ার সঙ্গে সঙ্গেই অনুরোধটি প্রকাশ করা হয়।",
  "Since 2024": "২০২৪ থেকে",
  Stop: "থামুন",
  "Success stories": "সাফল্যের গল্প",
  "Services and information": "সেবা ও তথ্য",
  "Sunamganj upazilas": "সুনামগঞ্জের উপজেলা",
  "Support Our Mission": "আমাদের মিশনে পাশে দাঁড়ান",
  "Support Us": "সহযোগিতা করুন",
  "Support us": "সহযোগিতা করুন",
  "Tell donors what is needed and where.":
    "কী রক্ত দরকার এবং কোথায় দরকার—তা জানান।",
  Terms: "শর্তাবলী",
  "Thank you for stepping forward": "মানবিক উদ্যোগে এগিয়ে আসার জন্য ধন্যবাদ",
  "Thank you!": "ধন্যবাদ!",
  "Thank you. The request is now marked fulfilled.":
    "ধন্যবাদ। অনুরোধটি ‘রক্ত পাওয়া গেছে’ হিসেবে সম্পন্ন হয়েছে।",
  "The ledger could not be loaded": "হিসাব আনা যায়নি",
  "The public request list can help donors find the details they need. Please keep your phone available for follow-up.":
    "অনুরোধ প্রকাশ্য তালিকায় দেখা যেতে পারে। production-এ গোপনীয়তার নিয়ন্ত্রণ ও দাতার সাড়া স্বাধীনভাবে যাচাই করা হয়নি; সংবেদনশীল তথ্য শেয়ার করা এড়িয়ে চলুন।",
  "The repository's public-request view is designed to include patient and contact names and the optional note. Some screens shorten multi-part names; single-part names may appear in full, and notes may appear as submitted. Display shortening is not an access control. Production view, permissions, and contact-access behavior have not been independently verified. Submit only necessary details; do not put phone numbers, private health details, or other sensitive information in the note.":
    "কোডে নির্ধারিত public-request view-তে রোগী ও যোগাযোগকারীর নাম এবং ঐচ্ছিক নোট রাখার নকশা আছে। কিছু পর্দায় একাধিক অংশের নাম সংক্ষিপ্ত করে দেখানো হয়; এক-অংশের নাম পুরো দেখা যেতে পারে, আর নোট জমা দেওয়া অবস্থায় দেখা যেতে পারে। পর্দায় নাম সংক্ষিপ্ত করে দেখানো মানে মূল ডেটায় প্রবেশ বন্ধ করা নয়। production view, অনুমতি ও যোগাযোগ-প্রবেশের আচরণ স্বাধীনভাবে যাচাই করা হয়নি। শুধু প্রয়োজনীয় তথ্য দিন; নোটে ফোন নম্বর, ব্যক্তিগত স্বাস্থ্যতথ্য বা অন্য সংবেদনশীল তথ্য দেবেন না।",
  "The request will stay live. We will ask again tomorrow.":
    "অনুরোধটি লাইভ থাকবে। আগামীকাল আবার জানতে চাইব।",
  "The society": "সংগঠন",
  "These details can help the team understand the request.":
    "এই তথ্যগুলো অনুরোধের প্রয়োজন বুঝতে সহায়তা করে।",
  "This note may be visible publicly. Do not include phone numbers or private medical details.":
    "এই বিবরণ প্রকাশ্য তালিকায় দেখা যেতে পারে। ফোন নম্বর বা ব্যক্তিগত চিকিৎসা-তথ্য লিখবেন না।",
  "This notice is visible only on the browser used to post the request.":
    "এই নোটিশটি শুধু যে ব্রাউজার থেকে অনুরোধ করা হয়েছিল সেখানেই দেখা যায়।",
  "The public request view does not select the phone field, but call/WhatsApp actions may use a separate contact process. Production contact access and rate limits have not been independently verified; use a number you consent to use for this request.":
    "প্রকাশ্য অনুরোধ-view-তে ফোনের field নেওয়া হয় না, তবে কল/WhatsApp বোতাম আলাদা যোগাযোগ-প্রক্রিয়ায় নম্বর ব্যবহার করতে পারে। production-এ যোগাযোগের প্রবেশাধিকার ও rate limit স্বাধীনভাবে যাচাই করা হয়নি; এই অনুরোধে ব্যবহার করতে সম্মত এমন নম্বর দিন।",
  "Total expense": "মোট ব্যয়",
  "Total income": "মোট আয়",
  "Track a request": "অনুরোধ ট্র্যাক",
  Transparency: "স্বচ্ছতা",
  "Try a different area or blood group, or create a new request.":
    "অন্য এলাকা বা রক্তের গ্রুপ বেছে দেখুন, অথবা নতুন অনুরোধ তৈরি করুন।",
  "Try a different area or blood group, or search the live seeker list.":
    "অন্য এলাকা বা রক্তের গ্রুপ বেছে দেখুন, অথবা লাইভ রক্তপ্রার্থী তালিকায় খুঁজুন।",
  "Try again": "আবার চেষ্টা করুন",
  "Type or / shortcuts…": "লিখুন বা / শর্টকাট…",
  Units: "ইউনিট",
  "Units needed *": "প্রয়োজনীয় ইউনিট *",
  Upazila: "উপজেলা",
  "Upazila *": "উপজেলা *",
  Upcoming: "আসন্ন কর্মসূচি",
  "Upcoming events": "আসন্ন কর্মসূচি",
  "Urgent assistance": "জরুরি রক্তসেবা",
  "Urgent or critical only": "শুধু জরুরি / সংকটাপন্ন",
  View: "কার্ড",
  "View blood requests": "অনুরোধের তালিকা দেখুন",
  "View donor directory": "রক্তদাতা তালিকা দেখুন",
  "Visit our page →": "আমাদের পেজে লাইক দিন →",
  Voice: "ভয়েস",
  "Voice input not supported in this browser.":
    "এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয়।",
  "Voice settings": "ভয়েস সেটিংস",
  "Voluntary society": "স্বেচ্ছাসেবী সংগঠন",
  Volunteer: "স্বেচ্ছাসেবক",
  "Volunteer-run": "স্বেচ্ছাসেবক পরিচালিত",
  Volunteers: "স্বেচ্ছাসেবক",
  "Walaikum Assalam! 😊 How can I help? Need blood, find a donor, or become one?":
    "ওয়ালাইকুম আসসালাম! 😊 বলুন — রক্ত লাগবে, দাতা খুঁজবেন, নাকি রক্তদাতা হবেন?",
  "Want to support us directly?": "সরাসরি সহযোগিতা করতে চান?",
  "We couldn't post the request. Please try again.":
    "অনুরোধটি পোস্ট করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।",
  "What Your Support May Help With": "আপনার সহায়তায় যে কাজগুলো হতে পারে",
  "Where can you donate?": "কোথায় রক্ত দিতে পারবেন?",
  "Where the money goes": "আমাদের হিসাব, সবার সামনে",
  "Where the press has covered our work.":
    "বিভিন্ন গণমাধ্যমে আমাদের কার্যক্রমের প্রতিবেদন।",
  "Which groups match?": "কোন গ্রুপ কার সাথে মেলে?",
  "Whole blood": "সম্পূর্ণ রক্ত",
  "Yes, we received blood": "হ্যাঁ, রক্ত পেয়েছি",
  "This form includes a public-listing preference; production behavior has not been independently verified.":
    "এই ফর্মে প্রকাশ্য তালিকার পছন্দ নির্ধারণের সুযোগ আছে; production-এ এর কার্যকারিতা স্বাধীনভাবে যাচাই করা হয়নি।",
  "You're welcome! 🤍 Donate blood, save lives.":
    "আপনাকেও ধন্যবাদ! 🤍 রক্ত দিন, জীবন বাঁচান।",
  "Your details": "আপনার তথ্য",
  "The public donor listing is designed not to show phone numbers. Contact access uses a separate permission-based process, which has not been independently tested in every production flow.":
    "প্রকাশ্য দাতা তালিকায় ফোন নম্বর না দেখানোর নকশা রয়েছে। যোগাযোগের তথ্য আলাদা অনুমতি-নির্ভর প্রক্রিয়ায় ব্যবহৃত হতে পারে; সব বাস্তব প্রবাহ স্বাধীনভাবে যাচাই করা হয়নি।",
  "Your message has been received.":
    "আপনার বার্তা পেয়েছি। শীঘ্রই যোগাযোগ করব।",
  "Your request is now posted": "আপনার অনুরোধটি প্রকাশ করা হয়েছে",
  available: "জন উপলভ্য হিসেবে চিহ্নিত",
  "marked available": "জন উপলভ্য হিসেবে চিহ্নিত",
  "e.g. 7.5": "যেমন: ৭.৫",
  "just now": "এইমাত্র",
  "mark paid": "মার্ক করুন",
  months: "মাস",
  paid: "দেওয়া হয়েছে",
  requests: "টি অনুরোধ",
  reversal: "বিপরীত এন্ট্রি",
  "unit(s)": "ব্যাগ",
  units: "ইউনিট",
  unpaid: "বকেয়া",
  upcoming: "আসছে",
  "updates automatically": "স্বয়ংক্রিয় আপডেট",
  urgent: "জরুরি",
  "↺ Reset to auto": "↺ অটোতে ফিরুন",
  "✓ You may be eligible to donate now.":
    "✓ আপনি এখন রক্তদানে প্রস্তুত হতে পারেন।",
  "🔊 Voice": "🔊 ভয়েস",
  "How monthly dues are counted": "মাসিক চাঁদা কীভাবে হিসাব হয়",
  "Billing starts from the month a member joins — months before that are never charged.": "সদস্য যে মাসে যোগ দেন, বিলিং শুরু হয় সেই মাস থেকে — তার আগের মাস কখনো ধরা হয় না।",
  "Each month uses the rate that was in force that month, not today's rate.": "প্রতিটি মাসে সেই মাসে প্রচলিত হার ধরা হয়, আজকের হার নয়।",
  "Every recorded payment creates exactly one ledger entry, and its receipt is verifiable by voucher number.": "প্রতিটি রেকর্ড করা পরিশোধে লেজারে ঠিক একটি এন্ট্রি তৈরি হয়, আর রসিদটি ভাউচার নং দিয়ে যাচাই করা যায়।",
  "A voided payment is never deleted: a reversing entry stays in the ledger.": "বাতিল করা পরিশোধ কখনো মুছে ফেলা হয় না — লেজারে বিপরীত এন্ট্রি থেকে যায়।",
  "See my dues →": "আমার চাঁদা দেখুন →",
  "My receipts →": "আমার রসিদ →",
  "Print and verify": "প্রিন্ট ও যাচাই",
  "A receipt for every payment — print, PDF or verify later": "প্রতিটি পরিশোধের রসিদ — প্রিন্ট, PDF বা যাচাইয়ের জন্য",
  "Total arrears": "মোট বকেয়া",
  "month(s) paid before joining — needs reconciling": "মাসের চাঁদা যোগদানের আগে জমা — সমন্বয় দরকার",
  "Receipt no.": "রসিদ নং",
  "This receipt was not found, or it is not yours.": "এই রসিদটি পাওয়া যায়নি, অথবা এটি আপনার নয়।",
  "Back to all receipts": "সব রসিদে ফিরুন",
  "All receipts": "সব রসিদ",
  "Print / Save PDF": "প্রিন্ট / PDF সংরক্ষণ",
  "Dues payment receipt": "চাঁদা পরিশোধের রসিদ",
  "This receipt has been voided — a reversing entry exists in the ledger.": "এই রসিদটি বাতিল করা হয়েছে — লেজারে বিপরীত এন্ট্রি হয়েছে।",
  "Member details": "সদস্যের তথ্য",
  "Payment details": "পরিশোধের বিবরণ",
  "Dues month": "যে মাসের চাঁদা",
  "Paid on": "জমার তারিখ",
  "Received by": "গ্রহণকারী",
  "Status": "অবস্থা",
  "Total paid": "মোট পরিশোধিত",
  "A digital receipt for every payment — keep a print or PDF; it can be checked against the voucher number in the ledger.": "প্রতিটি পরিশোধের ডিজিটাল রসিদ — প্রিন্ট বা PDF করে রাখতে পারেন, ভাউচার নং দিয়ে লেজারে যাচাই করা যায়।",
  "Dues screen": "চাঁদার পর্দা",
  "Name, receipt or voucher no…": "নাম, রসিদ বা ভাউচার নং…",
  "Search receipts": "রসিদ খুঁজুন",
  "No receipts in this year": "এই বছরে কোনো রসিদ নেই",
  "No unpaid months were found in the loaded records.":
    "লোড করা রেকর্ডে কোনো অপরিশোধিত মাস পাওয়া যায়নি।",
  "Nothing found": "কিছু পাওয়া যায়নি",
  "Once dues are recorded, receipts appear here — each with its own code.": "চাঁদা রেকর্ড হলে এখানে রসিদ তৈরি হবে — প্রতিটি রসিদের নিজস্ব কোড থাকবে।",
  "Try another name, receipt code or year.": "অন্য নাম, রসিদ কোড বা বছর দিয়ে খুঁজুন।",
  "Go to the dues screen": "চাঁদার পর্দায় যান",
  "Voided receipts are never deleted — the ledger keeps a reversing entry, so old paper receipts can still be matched.": "বাতিল করা রসিদ মুছে ফেলা হয় না — লেজারে বিপরীত এন্ট্রি থাকে, তাই পুরোনো কাগজের রসিদও মিলিয়ে দেখা যায়।",
  "month(s) overdue": "মাসের বকেয়া",
  "Unpaid months": "বকেয়া মাস",
  "Dues were recorded for a month before you joined — please contact the cashier to reconcile.": "আপনার যোগদানের আগের মাসের চাঁদা জমা পড়েছে — হিসাব সমন্বয়ের জন্য ক্যাশিয়ারের সঙ্গে যোগাযোগ করুন।",
  "Nothing overdue": "কোনো বকেয়া নেই",
  "Reminder message copied — send it by SMS or WhatsApp.": "রিমাইন্ডার বার্তা কপি হয়েছে — SMS/হোয়াটসঅ্যাপে পাঠান।",
  "Could not copy — the browser denied permission.": "কপি করা যায়নি — ব্রাউজার অনুমতি দেয়নি।",
  "Copy the reminder and send it by SMS or WhatsApp. Arrears start from the member's join month — earlier months are never billed. When an old rate is not on record the amount is shown as approximate.": "রিমাইন্ডার বার্তা কপি করে SMS বা হোয়াটসঅ্যাপে পাঠান। হিসাব যোগদানের মাস থেকে শুরু — তার আগের মাস কখনো বকেয়া হয় না। পুরোনো হার অনুপস্থিত থাকলে বকেয়ার অঙ্ক আনুমানিক দেখানো হয়।",
  "Copy the reminder and send it by SMS or WhatsApp. Dues shown here come from site records and may be incomplete or approximate; confirm the join month, historical rates, and payment entries with the cashier.":
    "রিমাইন্ডার কপি করে SMS বা WhatsApp-এ পাঠান। এখানে দেখানো চাঁদার তথ্য সাইটের রেকর্ড থেকে এসেছে; অসম্পূর্ণ বা আনুমানিক হতে পারে। যোগদানের মাস, পুরোনো হার ও পরিশোধের এন্ট্রি ক্যাশিয়ারের সঙ্গে মিলিয়ে নিন।",
  "Dues receipts": "চাঁদার রসিদ",
  "Requests marked active": "সক্রিয় হিসেবে চিহ্নিত অনুরোধ",
  "Request listings": "অনুরোধের তালিকা",
  "No requests marked active are listed right now":
    "এই মুহূর্তে সক্রিয় হিসেবে চিহ্নিত কোনো অনুরোধ তালিকাভুক্ত নেই",
  "The website accepted your request submission":
    "ওয়েবসাইটে আপনার অনুরোধ জমা হয়েছে",
  "If this browser keeps the reminder, it checks while you use the site. It may ask after 6 p.m. local time on the needed date, but not before 12 hours after submission. Choosing “still looking” schedules another check about 24 hours later; dismissing snoozes it for 6 hours. No SMS is sent, and the reminder does not confirm the request status.":
    "এই ব্রাউজারে রিমাইন্ডার থাকলে সাইট ব্যবহার করার সময় এটি পরীক্ষা করা হয়। প্রয়োজনের তারিখে এই ডিভাইসের স্থানীয় সময় সন্ধ্যা ৬টার পর, তবে জমা দেওয়ার অন্তত ১২ ঘণ্টা পরে জানতে চাইতে পারে। “এখনও খুঁজছি” বাছলে প্রায় ২৪ ঘণ্টা পরে আবার পরীক্ষা হয়; বন্ধ করলে ৬ ঘণ্টার জন্য স্থগিত থাকে। SMS পাঠানো হয় না, আর রিমাইন্ডার অনুরোধের অবস্থা নিশ্চিত করে না।",
  "This step collects contact details. Production display and contact-access behavior have not been independently verified; provide only the minimum information needed.":
    "এই ধাপে যোগাযোগের তথ্য নেওয়া হয়। বাস্তবে তথ্য প্রদর্শন ও যোগাযোগের প্রবাহ স্বাধীনভাবে যাচাই করা হয়নি; শুধু ন্যূনতম প্রয়োজনীয় তথ্য দিন।",
  "A contact number is required for this form. Production display and contact-access behavior have not been independently verified; do not add sensitive details.":
    "এই ফর্মে যোগাযোগের নম্বর আবশ্যক। বাস্তবে তথ্য প্রদর্শন ও যোগাযোগের প্রবাহ স্বাধীনভাবে যাচাই করা হয়নি; সংবেদনশীল অতিরিক্ত তথ্য দেবেন না।",
  "The form collects health and contact details. Production request queries and privacy filters have not been independently verified; some request details or notes may be public. Submit only necessary information and avoid sensitive details, especially in the optional note.":
    "ফর্মে স্বাস্থ্য ও যোগাযোগের তথ্য নেওয়া হয়। চালু সাইটের অনুরোধ-query ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি; কিছু তথ্য বা নোট প্রকাশ্য হতে পারে। শুধু প্রয়োজনীয় তথ্য দিন এবং বিশেষ করে ঐচ্ছিক নোটে সংবেদনশীল তথ্য এড়িয়ে চলুন।",
  "This is a request record listed on the site. Details, status, and contact access may be outdated or unavailable; donor availability and response are not guaranteed. For urgent needs, contact a hospital or blood bank directly.":
    "এটি সাইটে তালিকাভুক্ত অনুরোধের রেকর্ড। তথ্য, অবস্থা বা যোগাযোগের সুযোগ পুরোনো বা অনুপলভ্য হতে পারে; দাতা পাওয়া বা সাড়া নিশ্চিত নয়। জরুরি প্রয়োজনে সরাসরি হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করুন।",
  "Marked active": "সক্রিয় হিসেবে চিহ্নিত",
  "Marked completed": "সম্পন্ন হিসেবে চিহ্নিত",
  "Listed as needing blood": "রক্তের প্রয়োজন হিসেবে তালিকাভুক্ত",
  "request records are marked active on this site — view →":
    "এই সাইটে সক্রিয় হিসেবে চিহ্নিত অনুরোধের রেকর্ড — দেখুন →",
  "NEW REQUEST RECORD": "নতুন অনুরোধের রেকর্ড",
  "Try to contact": "যোগাযোগের চেষ্টা করুন",
  "Search for a request record": "অনুরোধের রেকর্ড খুঁজুন",
  "This page shows site-listed status only; details may be outdated, and a completed mark does not confirm blood receipt or patient outcome.":
    "এই পৃষ্ঠায় শুধু সাইটে থাকা অবস্থা দেখানো হয়; তথ্য পুরোনো হতে পারে, আর সম্পন্ন হিসেবে চিহ্নিত হওয়া রক্ত পাওয়া বা রোগীর ফল নিশ্চিত করে না।",
  "Search by patient name, hospital, or request ID. Phone search is not available here; this does not verify other privacy filters.":
    "রোগীর নাম, হাসপাতাল বা অনুরোধ আইডি দিয়ে খুঁজুন। এখানে ফোন দিয়ে খোঁজা যায় না; এতে অন্য গোপনীয়তা-ফিল্টার যাচাই হয় না।",
  "No matching request record was found": "মিল থাকা অনুরোধের রেকর্ড পাওয়া যায়নি",
  "Search results may be incomplete or delayed; no match does not mean no one needs blood. For urgent needs, contact a hospital or blood bank.":
    "খোঁজের ফল অসম্পূর্ণ বা দেরিতে আসতে পারে; কোনো ফল না থাকা মানে কারও রক্তের প্রয়োজন নেই—এমন নয়। জরুরি প্রয়োজনে হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করুন।",
  "Choose a group to view a simplified ABO/Rh red-cell chart. It is general educational information, not a compatibility decision for a specific patient; a hospital or blood bank determines suitability and required testing.":
    "সরলীকৃত ABO/Rh লোহিত রক্তকণিকার chart দেখতে গ্রুপ বেছে নিন। এটি সাধারণ শিক্ষামূলক তথ্য, কোনো নির্দিষ্ট রোগীর সামঞ্জস্যতার সিদ্ধান্ত নয়; উপযুক্ততা ও প্রয়োজনীয় পরীক্ষা হাসপাতাল বা ব্লাড ব্যাংক নির্ধারণ করে।",
  "O− in simplified red-cell charts": "সরলীকৃত red-cell chart-এ O−",
  "O− is often called a universal red-cell donor in simplified ABO/Rh charts; this is not a blanket transfusion rule. A blood bank must assess the specific patient and product.":
    "সরলীকৃত ABO/Rh chart-এ O−-কে কখনো universal red-cell donor বলা হয়; এটি সব transfusion-এর সাধারণ নিয়ম নয়। নির্দিষ্ট রোগী ও পণ্যের উপযুক্ততা blood bank-কে যাচাই করতে হবে।",
  "AB+ in simplified red-cell charts": "সরলীকৃত red-cell chart-এ AB+",
  "AB+ is shown as able to receive red cells from all listed ABO/Rh groups in this simplified chart; a blood bank must confirm specific suitability.":
    "এই সরলীকৃত chart-এ AB+ সব তালিকাভুক্ত ABO/Rh গ্রুপের red cell নিতে পারে হিসেবে দেখানো হয়েছে; নির্দিষ্ট উপযুক্ততা blood bank নিশ্চিত করবে।",
  "Search donor records for this group": "এই গ্রুপের দাতা-রেকর্ড খুঁজুন",
  "Simplified ABO/Rh red-cell chart": "সরলীকৃত ABO/Rh red-cell chart",
  "Rows are donor groups and columns are recipient groups; this simplified chart does not replace blood-bank testing.":
    "সারিতে দাতার গ্রুপ, কলামে গ্রহীতার গ্রুপ; এই সরলীকৃত chart blood bank-এর পরীক্ষার বিকল্প নয়।",
  "Simplified red-cell compatibility chart — rows are donors and columns are recipients; confirm suitability with a hospital or blood bank.":
    "সরলীকৃত red-cell compatibility chart — সারিতে দাতা, কলামে গ্রহীতা; উপযুক্ততা হাসপাতাল বা blood bank-এ নিশ্চিত করুন।",
  "Plasma rules differ from this red-cell chart. In simplified ABO plasma guidance, group AB is often described as a universal donor and group O as a universal recipient; actual component suitability and testing must be determined by a hospital or blood bank. Platelet rules also differ.":
    "প্লাজমার নিয়ম এই red-cell chart থেকে আলাদা। সরলীকৃত ABO plasma নির্দেশিকায় AB-কে প্রায়ই universal donor এবং O-কে universal recipient বলা হয়; বাস্তবে উপাদানের উপযুক্ততা ও পরীক্ষা হাসপাতাল বা blood bank নির্ধারণ করবে। Platelet-এর নিয়মও আলাদা।",
  "This simplified chart is for general education only; it does not determine suitability or required testing for a specific patient. A hospital or blood bank decides.":
    "এই সরলীকৃত chart শুধু সাধারণ শিক্ষার জন্য; এটি নির্দিষ্ট রোগীর উপযুক্ততা বা প্রয়োজনীয় পরীক্ষা নির্ধারণ করে না। হাসপাতাল বা blood bank সিদ্ধান্ত নেয়।",
  "3D Perspective": "৩ডি দৃষ্টিকোণ",
  "2D View": "২ডি দৃশ্য",
  "Recent activity": "সাম্প্রতিক কার্যকলাপ",
  "Refreshes periodically": "নির্দিষ্ট বিরতিতে হালনাগাদ হয়",
  "The site may help coordinate donor information and requests; it does not guarantee donor availability, contact access, response times, or medical outcomes. Follow hospital or blood-bank guidance. Support methods are listed separately; verify the recipient and payment details independently before sending money.":
    "সাইট দাতা-তথ্য ও অনুরোধ সমন্বয়ে সহায়তা করতে পারে; দাতা পাওয়া, যোগাযোগের সুযোগ, সাড়া দেওয়ার সময় বা চিকিৎসার ফল নিশ্চিত নয়। হাসপাতাল বা blood bank-এর নির্দেশনা অনুসরণ করুন। সহযোগিতার পদ্ধতি আলাদা করে দেওয়া আছে; অর্থ পাঠানোর আগে প্রাপক ও পরিশোধের তথ্য স্বাধীনভাবে যাচাই করুন।",
  "The site is not a substitute for clinical assessment, transfusion testing, or treatment. A hospital or blood bank determines suitability and care.":
    "সাইটের তথ্য চিকিৎসাগত মূল্যায়ন, transfusion পরীক্ষা বা চিকিৎসার বিকল্প নয়। উপযুক্ততা ও চিকিৎসা হাসপাতাল বা blood bank নির্ধারণ করে।",
  "The website accepted your volunteer application. Review, approval, or follow-up contact is not guaranteed.":
    "ওয়েবসাইট আপনার স্বেচ্ছাসেবক আবেদন জমা গ্রহণ করেছে। পর্যালোচনা, অনুমোদন বা পরে যোগাযোগ নিশ্চিত নয়।",
  "Volunteer participation may support community coordination; outcomes and responses are not guaranteed.":
    "স্বেচ্ছাসেবায় অংশগ্রহণ স্থানীয় সমন্বয়ে সহায়তা করতে পারে; ফলাফল বা সাড়া নিশ্চিত নয়।",
  "This form collects contact details. Production storage and privacy behavior have not been independently verified; provide only necessary information.":
    "এই ফর্মে যোগাযোগের তথ্য নেওয়া হয়। চালু সাইটে সংরক্ষণ ও গোপনীয়তার আচরণ স্বাধীনভাবে যাচাই করা হয়নি; শুধু প্রয়োজনীয় তথ্য দিন।",
  "Registering may support donor-information coordination; donor availability and patient outcomes are not guaranteed.":
    "নিবন্ধন দাতা-তথ্য সমন্বয়ে সহায়তা করতে পারে; দাতা পাওয়া বা রোগীর ফল নিশ্চিত নয়।",
  "Contact details shown on this page come from the site's records and have not been independently verified. Contact availability or response is not guaranteed; avoid sharing sensitive personal or medical information.":
    "এই পাতায় দেখানো যোগাযোগের তথ্য সাইটের রেকর্ড থেকে এসেছে এবং স্বাধীনভাবে যাচাই করা হয়নি। যোগাযোগের সুযোগ বা সাড়া নিশ্চিত নয়; ব্যক্তিগত বা চিকিৎসাসংক্রান্ত সংবেদনশীল তথ্য শেয়ার করবেন না।",
  "Browse links for emergency information, donor registration, compatibility guidance, request records, and SOS sharing. Service availability and response are not guaranteed.":
    "জরুরি তথ্য, দাতা নিবন্ধন, সামঞ্জস্যতার সাধারণ নির্দেশিকা, অনুরোধের রেকর্ড ও SOS শেয়ারের লিংক দেখুন। সেবা পাওয়া বা সাড়া নিশ্চিত নয়।",
  "Answer 3 questions to see relevant pages and possible next steps.":
    "প্রাসঙ্গিক পৃষ্ঠা ও সম্ভাব্য পরবর্তী পদক্ষেপ দেখতে ৩টি প্রশ্নের উত্তর দিন।",
  "Receipt records shown here come from site finance queries; completeness and consistency with the ledger have not been independently verified. Confirm payment details with an authorized finance officer.":
    "এখানে সাইটের অর্থ-সংক্রান্ত query থেকে ফেরত আসা রসিদ-রেকর্ড দেখানো হয়; পূর্ণতা ও ledger-এর সঙ্গে মিল স্বাধীনভাবে যাচাই করা হয়নি। অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে পরিশোধের তথ্য নিশ্চিত করুন।",
  "No receipt records were returned for this year": "এই বছরের জন্য কোনো রসিদ-রেকর্ড ফেরত আসেনি",
  "No receipt record was returned for this year. This does not confirm whether a payment occurred; verify with an authorized finance officer.":
    "এই বছরের জন্য কোনো রসিদ-রেকর্ড ফেরত আসেনি। এতে পরিশোধ হয়েছে কি না নিশ্চিত হয় না; অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে যাচাই করুন।",
  "A voided or reversal status shown here reflects the record returned by the site; verify corrections and ledger entries with an authorized finance officer. Production ledger behavior has not been independently verified.":
    "এখানে দেখানো বাতিল বা বিপরীত এন্ট্রির অবস্থা সাইটের ফেরত দেওয়া রেকর্ডের প্রতিফলন; সংশোধন ও ledger-এর এন্ট্রি অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে যাচাই করুন। চালু ledger-এর আচরণ স্বাধীনভাবে যাচাই করা হয়নি।",
  "Receipt records shown here may be incomplete; confirm payment and voucher details with an authorized finance officer.":
    "এখানে দেখানো রসিদ-রেকর্ড অসম্পূর্ণ হতে পারে; অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে পরিশোধ ও ভাউচারের তথ্য নিশ্চিত করুন।",
  "The site estimates dues from the recorded join month; verify the member record and applicable rate with an authorized finance officer.":
    "সাইটে নথিভুক্ত যোগদানের মাস ধরে চাঁদা হিসাব করা হয়; সদস্যের রেকর্ড ও প্রযোজ্য হার অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে যাচাই করুন।",
  "Displayed rates come from site records and have not been independently verified; confirm amounts with an authorized finance officer.":
    "দেখানো হার সাইটের রেকর্ড থেকে নেওয়া এবং স্বাধীনভাবে যাচাই করা হয়নি; অঙ্ক অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে নিশ্চিত করুন।",
  "This page displays receipt and ledger records returned by its queries; completeness and voucher matching have not been independently verified.":
    "এই পৃষ্ঠায় query থেকে ফেরত আসা রসিদ ও ledger-রেকর্ড দেখানো হয়; পূর্ণতা ও ভাউচারের সঙ্গে মিল স্বাধীনভাবে যাচাই করা হয়নি।",
  "A voided or reversal status shown here reflects a returned record; confirm any correction with an authorized finance officer. Production ledger behavior has not been independently verified.":
    "এখানে দেখানো বাতিল বা বিপরীত এন্ট্রির অবস্থা ফেরত আসা রেকর্ডের প্রতিফলন; যেকোনো সংশোধন অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে নিশ্চিত করুন। চালু ledger-এর আচরণ স্বাধীনভাবে যাচাই করা হয়নি।",
  "Try a different area or blood group, or search the request listings.":
    "অন্য এলাকা বা রক্তের গ্রুপ বেছে দেখুন, অথবা তালিকাভুক্ত অনুরোধ খুঁজুন।",
  "This request record was not found": "এই অনুরোধের রেকর্ড পাওয়া যায়নি",
  "এই পদে সব আসন পূর্ণ — বর্তমানে আমন্ত্রণ পাঠানো যাবে না।":
    "Every seat for this role is taken — no invitation can be sent right now.",


  "A request may appear in a public list. Production privacy controls and donor response have not been independently verified; avoid sharing sensitive details.":
    "অনুরোধ প্রকাশ্য তালিকায় দেখা যেতে পারে। production-এ গোপনীয়তার নিয়ন্ত্রণ ও দাতার সাড়া স্বাধীনভাবে যাচাই করা হয়নি; সংবেদনশীল তথ্য শেয়ার করা এড়িয়ে চলুন।",
  "I currently indicate possible availability to donate; this is not confirmed.":
    "আমি বর্তমানে রক্তদানে সম্ভাব্যভাবে উপলভ্য বলে ইঙ্গিত দিচ্ছি; এটি নিশ্চিত প্রাপ্যতা নয়।",
  "Listed requests": "তালিকাভুক্ত অনুরোধ",
  "Phone, email, and address details listed here have not been independently verified. Contact availability and response are not guaranteed; do not send sensitive personal or medical information.":
    "এখানে তালিকাভুক্ত ফোন, ইমেইল ও ঠিকানা স্বাধীনভাবে যাচাই করা হয়নি। যোগাযোগের সুযোগ বা সাড়া নিশ্চিত নয়; ব্যক্তিগত বা চিকিৎসাসংক্রান্ত সংবেদনশীল তথ্য পাঠাবেন না।",
  "The website accepted your message; a reply is not guaranteed.":
    "ওয়েবসাইট আপনার বার্তা গ্রহণ করেছে; জবাব নিশ্চিত নয়।",
  "The form includes a public-listing preference. Production consent and privacy filters have not been independently verified; donor availability and response are not guaranteed.":
    "ফর্মে প্রকাশ্য তালিকায় দেখানোর পছন্দ দেওয়া যায়। চালু সাইটে সম্মতি ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি; দাতা পাওয়া বা সাড়া নিশ্চিত নয়।",
  "Directory summary": "তালিকার সারসংক্ষেপ",
  "No records were returned by the listing query; this does not indicate whether anyone chose public listing.":
    "তালিকার query কোনো রেকর্ড ফেরত দেয়নি; এতে কেউ প্রকাশ্য তালিকা বেছে নিয়েছেন কি না বোঝা যায় না।",
  "Some request details may appear in a public list. Follow-up, donor availability, and response are not guaranteed; if you want follow-up, keep the number you provided reachable.":
    "কিছু অনুরোধের তথ্য প্রকাশ্য তালিকায় দেখা যেতে পারে। পরে যোগাযোগ, দাতা পাওয়া বা সাড়া নিশ্চিত নয়; পরে যোগাযোগ চাইলে আপনার দেওয়া নম্বরটি সচল রাখুন।",
  "Submit only necessary details. Some request information may appear in a public list; production visibility rules have not been independently verified.":
    "শুধু প্রয়োজনীয় তথ্য দিন। কিছু অনুরোধের তথ্য প্রকাশ্য তালিকায় দেখা যেতে পারে; চালু সাইটে দৃশ্যমানতার নিয়ম স্বাধীনভাবে যাচাই করা হয়নি।",
  "Published finance records are returned by site queries; production queries and privacy filters have not been independently verified. This is not an independent audit.":
    "সাইটের query থেকে ফেরত আসা অর্থ-সংক্রান্ত রেকর্ড প্রকাশিত হয়; চালু query ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি। এটি স্বাধীন নিরীক্ষা নয়।",
  "Public data and privacy checks": "প্রকাশ্য তথ্য ও গোপনীয়তা যাচাই",
  "This page displays summaries and entries returned by public finance queries. Production RPCs and privacy filters have not been independently verified; do not assume personal information or private notes are excluded.":
    "এই পৃষ্ঠায় public finance query থেকে ফেরত আসা সারাংশ ও এন্ট্রি দেখানো হয়। চালু RPC ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি; ব্যক্তিগত তথ্য বা private note বাদ পড়েছে ধরে নেবেন না।",
  "Assalamu Alaikum! I'm Shanti, an AI helper. I can try to answer questions about blood requests, donors, and the site. Type / for shortcuts.":
    "আসসালামু আলাইকুম! আমি শান্তি, একটি AI সহকারী। রক্তের অনুরোধ, দাতা ও সাইট সম্পর্কে প্রশ্নের উত্তর দেওয়ার চেষ্টা করতে পারি। শর্টকাটের জন্য / লিখুন।",
  "Donor records": "দাতা-রেকর্ড",
  "Recorded blood units": "নথিভুক্ত রক্তের ইউনিট",
  "Volunteer records": "স্বেচ্ছাসেবক-রেকর্ড",
  "Listed contact details have not been independently verified; response and payment instructions are not guaranteed. Verify the recipient and account through a separate trusted channel before sending money.":
    "সাইটে তালিকাভুক্ত যোগাযোগের তথ্য স্বাধীনভাবে যাচাই করা হয়নি; সাড়া বা অর্থ পাঠানোর নির্দেশনা নিশ্চিত নয়। টাকা পাঠানোর আগে প্রাপক ও হিসাবের তথ্য অন্য কোনো বিশ্বস্ত মাধ্যমে যাচাই করুন।",
  "Published stories are not independently verified for source, consent, or patient outcomes.":
    "প্রকাশিত গল্পের উৎস, সম্মতি বা রোগীর ফল স্বাধীনভাবে যাচাই করা হয়নি।",
  "You're welcome! Voluntary donation may support patient care; medical outcomes are not guaranteed.":
    "আপনাকেও ধন্যবাদ! স্বেচ্ছায় রক্তদান রোগীর চিকিৎসায় সহায়তা করতে পারে; চিকিৎসার ফল নিশ্চিত নয়।",
  "Excel/CSV": "এক্সেল/CSV",
  "✓ QR": "✓ কিউআর",
};

/** Bangla → English, the other direction (same pairs). */
export const CODEX: Record<string, string> = {
  "ক্যাম্পেইন ব্যবস্থাপনা": "Campaign management",
  "* চিহ্নিত তথ্যগুলো আবশ্যক। প্রকাশ্য দাতা তালিকায় ফোন নম্বর না দেখানোর নকশা রয়েছে; বাস্তব গোপনীয়তা-প্রবাহ স্বাধীনভাবে যাচাই করা হয়নি।":
    "Fields marked with * are required. The public donor listing is designed not to display your phone number; production privacy behavior has not been independently verified.",
  "SOS মেসেজ": "SOS message",
  "অতিরিক্ত তথ্য (ঐচ্ছিক)": "Additional information (optional)",
  "অতিরিক্ত বিবরণ (ঐচ্ছিক)": "Additional note (optional)",
  "অতীত কর্মসূচি": "Past Events",
  "অনুগ্রহ করে একটি অপশন বেছে নিন।": "Please choose an option.",
  "অনুরোধ আপডেট করা যায়নি। আবার চেষ্টা করুন।":
    "Could not update the request. Please try again.",
  "অনুরোধ খুঁজুন": "Find a request",
  "অনুরোধ জমা হয়েছে": "Request submitted",
  "অনুরোধ ট্র্যাক": "Track a request",
  "অনুরোধ তালিকা": "Request list",
  "অনুরোধ প্রকাশ করুন": "Publish request",
  "অনুরোধ ফর্মের অগ্রগতি": "Request form progress",
  "অনুরোধ রিফ্রেশ করুন": "Refresh requests",
  "অনুরোধ লাইভ থাকবে, আগামীকাল আবার জানাবে":
    "Keep the request live and ask tomorrow",
  "অনুরোধ লোড হচ্ছে": "Loading requests",
  "অনুরোধ লোড হচ্ছে…": "Loading requests…",
  অনুরোধকারী: "Requested by",
  "অনুরোধটি পোস্ট করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।":
    "We couldn't post the request. Please try again.",
  "অনুরোধটি লাইভ থাকবে। আগামীকাল আবার জানতে চাইব।":
    "The request will stay live. We will ask again tomorrow.",
  "অনুরোধটি সম্পন্ন হিসেবে দেখাবে": "Mark this request as fulfilled",
  "অনুরোধের অবস্থা": "Request status timeline",
  "অনুরোধের তথ্য সম্পাদনা": "Edit request details",
  "অনুরোধের তালিকা আনা যায়নি": "Requests could not be loaded",
  "অনুরোধের তালিকা দেখুন": "View blood requests",
  "কোডে নির্ধারিত public-request view-তে রোগী ও যোগাযোগকারীর নাম এবং ঐচ্ছিক নোট রাখার নকশা আছে। কিছু পর্দায় একাধিক অংশের নাম সংক্ষিপ্ত করে দেখানো হয়; এক-অংশের নাম পুরো দেখা যেতে পারে, আর নোট জমা দেওয়া অবস্থায় দেখা যেতে পারে। পর্দায় নাম সংক্ষিপ্ত করে দেখানো মানে মূল ডেটায় প্রবেশ বন্ধ করা নয়। production view, অনুমতি ও যোগাযোগ-প্রবেশের আচরণ স্বাধীনভাবে যাচাই করা হয়নি। শুধু প্রয়োজনীয় তথ্য দিন; নোটে ফোন নম্বর, ব্যক্তিগত স্বাস্থ্যতথ্য বা অন্য সংবেদনশীল তথ্য দেবেন না।":
    "The repository's public-request view is designed to include patient and contact names and the optional note. Some screens shorten multi-part names; single-part names may appear in full, and notes may appear as submitted. Display shortening is not an access control. Production view, permissions, and contact-access behavior have not been independently verified. Submit only necessary details; do not put phone numbers, private health details, or other sensitive information in the note.",
  "অনুরোধের ধাপ": "Request steps",
  "অনুরোধের ফলাফলের পৃষ্ঠা": "Request result pages",
  "অন্য এলাকা বা রক্তের গ্রুপ বেছে দেখুন, অথবা নতুন অনুরোধ তৈরি করুন।":
    "Try a different area or blood group, or create a new request.",
  "অন্য এলাকা বা রক্তের গ্রুপ বেছে দেখুন, অথবা লাইভ রক্তপ্রার্থী তালিকায় খুঁজুন।":
    "Try a different area or blood group, or search the live seeker list.",
  অন্যান্য: "Other",
  "অবশিষ্ট ব্যালেন্স": "Balance",
  "আগের পৃষ্ঠা": "Previous",
  "আগের বছর": "Previous year",
  "আজ অথবা পরের কোনো তারিখ বেছে নিন।": "Choose today or a later date.",
  "রক্তের গ্রুপভিত্তিক উপলভ্য হিসেবে চিহ্নিত দাতা-রেকর্ড":
    "Donor records marked available by blood group",
  "এই সংখ্যা দাতা-রেকর্ডে চিহ্নিত অবস্থা; তাৎক্ষণিক উপলভ্যতার নিশ্চয়তা নয়।":
    "Counts reflect donor-record flags, not confirmed real-time availability.",
  "সম্পন্ন হিসেবে চিহ্নিত অনুরোধ": "Requests marked completed",
  "আপনার সহায়তা স্বেচ্ছাসেবী সমন্বয় ও জনসচেতনতায় কাজে লাগতে পারে; দাতা পাওয়া বা চিকিৎসার ফল নিশ্চিত নয়।":
    "Your support may help with volunteer coordination and community awareness; donor availability and medical outcomes cannot be guaranteed.",
  "প্রকাশ্য দাতা তালিকায় ফোন নম্বর না দেখানোর নকশা রয়েছে।":
    "The public donor directory is designed not to display phone numbers.",
  "আপনাকেও ধন্যবাদ! 🤍 রক্ত দিন, জীবন বাঁচান।":
    "You're welcome! 🤍 Donate blood, save lives.",
  "আপনাদের অভিজ্ঞতা": "Experiences from our community",
  "আপনার অনুরোধটি প্রকাশ করা হয়েছে": "Your request is now posted",
  "আপনার তথ্য": "Your details",
  "আপনার নাম লিখুন।": "Enter your name.",
  "আপনার বার্তা পেয়েছি। শীঘ্রই যোগাযোগ করব।":
    "Your message has been received.",
  "সহায়তা কীভাবে কাজে লাগতে পারে": "How Support May Help",
  "আপনার সহায়তায় যে কাজগুলো হতে পারে": "What Your Support May Help With",
  "আপনার সাথে যোগাযোগ": "How the team can reach you",
  "আপনি কি রক্ত পেয়েছেন?": "Did you receive blood?",
  "আবার চেষ্টা করুন": "Try again",
  "আমাদের অর্জন": "Impact",
  "আমাদের পরবর্তী রক্তদান শিবির ও কর্মসূচিতে যুক্ত হোন।":
    "Join our next blood donation camps and programs.",
  "আমাদের পেজে লাইক দিন →": "Visit our page →",
  "আমাদের মিশনে পাশে দাঁড়ান": "Support Our Mission",
  "আমাদের লক্ষ্য ও স্বপ্ন": "Our Mission & Vision",
  "আমাদের সম্পর্কে": "About us",
  "পৃষ্ঠার পথনির্দেশ": "Breadcrumb",
  "আমাদের হিসাব, সবার সামনে": "Where the money goes",
  "আমি বর্তমানে রক্তদানে প্রস্তুত আছি।":
    "I am currently available to donate blood.",
  "আমি রক্ত চাওয়া, দাতা খোঁজা, নিবন্ধন, ডোনেশন ইত্যাদিতে সাহায্য করি। / দিয়ে শর্টকাট বা যা খুশি জিজ্ঞাসা করুন!":
    "I can help with blood requests, finding donors, registration, donations, and more. Type / for shortcuts or ask me anything!",
  "আমি শুধু আমার নাম, রক্তের গ্রুপ, জেলা ও উপজেলা প্রকাশ্য তালিকায় দেখানোর অনুরোধ করছি। production-এ সম্মতি ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি।":
    "I request public listing of only my name, blood group, district, and upazila. Production consent and privacy filters have not been independently verified.",
  আয়: "Income",
  "আয় − ব্যয়": "Income − expense",
  আসছে: "upcoming",
  "আসন্ন কর্মসূচি": "Upcoming",
  "আসসালামু আলাইকুম! 👋 আমি শান্তি 🤖 — আপনার AI সহকারী। রক্ত লাগলে, দাতা খুঁজতে, বা যেকোনো প্রশ্নে আমি সবসময় পাশে আছি। শর্টকাট: / দিয়ে শুরু করুন।":
    "Assalamu Alaikum! 👋 I'm Shanti 🤖, your AI helper. Need blood, find a donor, or have a question? I'm always here. Type / for shortcuts.",
  ইউনিট: "Units",
  "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।":
    "Check your connection and try again.",
  "ইভেন্ট ও কর্মসূচি": "Events & Programs",
  ইমেইল: "Email",
  উপজেলা: "Upazila",
  "উপজেলা *": "Upazila *",
  "উপজেলা নির্বাচন করুন": "Select an upazila",
  "উপজেলা নির্বাচন করুন।": "Choose an upazila.",
  "উপজেলা বেছে নিন": "Choose an upazila",
  "উল্লেখ করতে চাই না": "Prefer not to say",
  "এই তথ্যগুলো অনুরোধের প্রয়োজন বুঝতে সহায়তা করে।":
    "These details can help the team understand the request.",
  "এই নোটিশটি শুধু যে ব্রাউজার থেকে অনুরোধ করা হয়েছিল সেখানেই দেখা যায়।":
    "This notice is visible only on the browser used to post the request.",
  "এই ফিল্টারে কোনো অনুরোধ পাওয়া যায়নি": "No requests match these filters",
  "এই বিবরণ প্রকাশ্য তালিকায় দেখা যেতে পারে। ফোন নম্বর বা ব্যক্তিগত চিকিৎসা-তথ্য লিখবেন না।":
    "This note may be visible publicly. Do not include phone numbers or private medical details.",
  "এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয়।":
    "Voice input not supported in this browser.",
  "এই মুহূর্তে কেউ রক্তের অপেক্ষায় নেই":
    "No one is waiting for blood right now",
  "এই মুহূর্তে কোনো চলমান অনুরোধ তালিকাভুক্ত নেই":
    "No active requests listed right now",
  "এই মুহূর্তে কোনো রক্তের অনুরোধ তালিকাভুক্ত নেই":
    "No blood requests listed right now",
  এইমাত্র: "just now",
  "এইমাত্র এলো": "NEW",
  "একটু পরে আবার চেষ্টা করুন।": "Please try again in a moment.",
  "এখনই কল": "Call now",
  "এখনই নিবন্ধন করুন": "Register now",
  "এখনই রক্ত দরকার?": "Need blood now?",
  "এখনো কেউ নিবন্ধন করেননি।": "No donors yet.",
  "এখনো কোনো কর্মসূচি নেই": "No events yet",
  "এখনো ভয়েস লোড হচ্ছে…": "No voices loaded yet…",
  "এলাকা বা মহল্লা (ঐচ্ছিক)": "Area or neighborhood (optional)",
  "ঐচ্ছিক বিবরণ ২,০০০ অক্ষরের মধ্যে রাখুন।":
    "Keep the optional note within 2,000 characters.",
  "ওয়ালাইকুম আসসালাম! 😊 বলুন — রক্ত লাগবে, দাতা খুঁজবেন, নাকি রক্তদাতা হবেন?":
    "Walaikum Assalam! 😊 How can I help? Need blood, find a donor, or become one?",
  "কপি করুন": "Copy",
  "কপি হয়েছে!": "Copied!",
  কম: "Low",
  "কমপক্ষে ২টি অক্ষর লিখুন।": "Enter at least 2 characters.",
  "কয়েকটি সহজ ধাপে প্রয়োজনীয় তথ্য দিন। জমা দেওয়ার সঙ্গে সঙ্গেই অনুরোধটি প্রকাশ করা হয়।":
    "Share the essential details in a few clear steps. The request is published as soon as you submit.",
  কর্মসূচি: "Events",
  কল: "Call",
  "কল করুন": "Call Us",
  "কল বা WhatsApp করুন — আমাদের স্বেচ্ছাসেবকরা আপনাকে গাইড করবেন।":
    "Call or WhatsApp us — our volunteers will guide you.",
  কার্ড: "View",
  "কী দরকার": "Component",
  "কী রক্ত দরকার এবং কোথায় দরকার—তা জানান।":
    "Tell donors what is needed and where.",
  "কেবল প্রকাশযোগ্য এন্ট্রিগুলো এখানে গণনা করা হয়েছে।":
    "Only published entries are counted.",
  "কোথায় রক্ত দিতে পারবেন?": "Where can you donate?",
  "কোন উপাদান প্রয়োজন": "Component needed",
  "কোন গ্রুপ কার সাথে মেলে?": "Which groups match?",
  "ক্যাশিয়ার হিসাব প্রকাশ করলে এখানে দেখা যাবে।":
    "Entries appear here once the cashier publishes them.",
  খুঁজুন: "Find",
  গোপনীয়তা: "Privacy",
  "গোপনীয়তা নীতি →": "Privacy policy →",
  "প্রকাশ্য অনুরোধের তালিকা": "Public request listings",
  "কোডে নির্ধারিত public-request view-তে রোগী ও যোগাযোগকারীর নাম এবং ঐচ্ছিক নোট রাখার নকশা আছে। কিছু পর্দায় একাধিক অংশের নাম সংক্ষিপ্ত করে দেখানো হয়; এক-অংশের নাম পুরো দেখা যেতে পারে, আর নোট জমা দেওয়া অবস্থায় দেখা যেতে পারে। পর্দায় নাম সংক্ষিপ্ত করে দেখানো মানে মূল ডেটায় প্রবেশ বন্ধ করা নয়। production view, অনুমতি ও যোগাযোগ-প্রবেশের নিয়ম স্বাধীনভাবে যাচাই করা হয়নি। অনুরোধের তথ্য প্রকাশ্য ধরে নিন; শুধু প্রয়োজনীয় তথ্য দিন এবং নোটে ফোন নম্বর বা ব্যক্তিগত স্বাস্থ্যতথ্য লিখবেন না।":
    "The repository's public-request view is designed to include patient and contact names and the optional note. Some screens shorten multi-part names; single-part names may appear in full, and notes may appear as submitted. This display formatting is not an access control. Production view, permissions, and contact-access controls have not been independently verified. Treat request details as public; provide only necessary information and do not put phone numbers or private health details in the note.",
  "দাতা-তালিকায় ফোন নম্বর সরাসরি দেখানোর নকশা নেই। রক্তের অনুরোধ ফর্মে যোগাযোগ নম্বর নেওয়া হয়; অনুরোধের কল/WhatsApp বোতাম আলাদা প্রক্রিয়ায় তা ব্যবহার করতে পারে। production access ও rate-limit আচরণ স্বাধীনভাবে যাচাই করা হয়নি। অনুরোধের যোগাযোগের জন্য ব্যবহার করতে সম্মত এমন নম্বর দিন এবং ঐচ্ছিক নোটে নম্বর দেবেন না।":
    "Donor listings are not designed to show phone numbers directly. Request forms collect a contact number; call/WhatsApp buttons may use it through a separate process. Production access and rate-limit behavior have not been independently verified. Provide a number you consent to use for this request and do not include phone numbers in the optional note.",
  গ্রুপ: "Group",
  "গ্রুপ অনুযায়ী দাতা": "Donors by blood group",
  "গ্রুপ বেছে নিন": "Choose a group",
  "চলমান অনুরোধ": "Active Requests",
  "চলমান রক্তের অনুরোধ": "Open blood requests",
  "চিকিৎসা তথ্য ও পর্যালোচনা": "Medical details and review",
  "চিকিৎসা তথ্য ও যাচাই": "Medical information and review",
  "চিহ্নিত তথ্যগুলো যাচাই করে ঠিক করুন।":
    "Please review the highlighted fields.",
  "ছবি ২০০ কিলোবাইটের মধ্যে হতে হবে। ছবি ছোট করে আবার চেষ্টা করুন।":
    "Image must be under 200KB. Please compress it and try again.",
  "জন উপলভ্য হিসেবে চিহ্নিত": "marked available",
  জরুরি: "urgent",
  "জরুরি ঘাটতি": "Critical",
  "জরুরি নম্বর": "Emergency numbers",
  "জরুরি রক্তসেবা": "Urgent assistance",
  জেলা: "District",
  "জেলা *": "District *",
  "জেলা নির্বাচন করুন।": "Choose a district.",
  "জেলা বেছে নিন": "Choose a district",
  "টি অনুরোধ": "requests",
  ঠিকানা: "Address",
  "প্রকাশ্য দাতা তালিকায় ফোন নম্বর না দেখানোর নকশা রয়েছে। যোগাযোগের তথ্য আলাদা অনুমতি-নির্ভর প্রক্রিয়ায় ব্যবহৃত হতে পারে; সব বাস্তব প্রবাহ স্বাধীনভাবে যাচাই করা হয়নি।":
    "The public donor listing is designed not to show phone numbers. Contact access uses a separate permission-based process, which has not been independently tested in every production flow.",
  "তালিকা খুলুন": "Open directory",
  "এই ফর্মে প্রকাশ্য তালিকা ঐচ্ছিক": "Public listing is optional in this form",
  "প্রকাশ্য দাতা তালিকা": "Public donor listing",
  "প্রকাশ্য তালিকার পছন্দ": "Public listing preference",
  "রক্তের গ্রুপ বেছে নিন": "Choose a blood group",
  "জন দাতা পাওয়া গেছে": "donors found",
  "সব গ্রুপ": "All groups",
  "সব নিবন্ধিত দাতা": "All registered donors",
  "এই ফিল্টারে কোনো দাতা পাওয়া যায়নি": "No donors match these filters",
  "বর্তমানে কোনো দাতা-রেকর্ড তালিকাভুক্ত নেই": "No donor records are currently listed",
  "তালিকাভুক্তির ফিল্টার ও দাতার প্রাপ্যতা স্বাধীনভাবে যাচাই করা হয়নি।":
    "Listing filters and donor availability have not been independently verified.",
  "রক্তের গ্রুপ বা এলাকা বদলে আবার দেখুন।":
    "Try changing a blood group or location.",
  থামুন: "Stop",
  দাতা: "Donor",
  "দাতার জন্য": "For donors",
  "দিতে পারে": "Can donate to",
  দিন: "Required",
  "দেওয়া হয়েছে": "paid",
  "ধন্যবাদ!": "Thank you!",
  "ধন্যবাদ। অনুরোধটি ‘রক্ত পাওয়া গেছে’ হিসেবে সম্পন্ন হয়েছে।":
    "Thank you. The request is now marked fulfilled.",
  "নতুন কর্মসূচি এখানে প্রকাশ করা হবে।": "New events will appear here.",
  "নতুন চ্যাট": "Clear chat",
  "নতুন রক্তের অনুরোধ": "NEW BLOOD REQUEST",
  "প্রকাশ্য অনুরোধ-view-তে ফোনের field নেওয়া হয় না, তবে কল/WhatsApp বোতাম আলাদা যোগাযোগ-প্রক্রিয়ায় নম্বর ব্যবহার করতে পারে। production-এ যোগাযোগের প্রবেশাধিকার ও rate limit স্বাধীনভাবে যাচাই করা হয়নি; এই অনুরোধে ব্যবহার করতে সম্মত এমন নম্বর দিন।":
    "The public request view does not select the phone field, but call/WhatsApp actions may use a separate contact process. Production contact access and rate limits have not been independently verified; use a number you consent to use for this request.",
  "না, এখনো পাইনি": "No, still looking",
  "নাম *": "Name *",
  "নাম বা এলাকা দিয়ে খুঁজুন": "Search name or place",
  নারী: "Female",
  "নিতে পারে": "Can receive from",
  "নিবন্ধন সম্পন্ন": "Registration received",
  "নিবন্ধন সম্পন্ন করুন": "Complete registration",
  "নিবন্ধন হচ্ছে…": "Registering…",
  "নিবন্ধিত দাতা": "Registered Donors",
  "নিবন্ধিত রক্তদাতা": "Registered donors",
  নির্বাচন: "Select",
  "পড়ুন →": "Read article →",
  "এই ফর্মে প্রকাশ্য তালিকার পছন্দ নির্ধারণের সুযোগ আছে; production-এ এর কার্যকারিতা স্বাধীনভাবে যাচাই করা হয়নি।":
    "This form includes a public-listing preference; production behavior has not been independently verified.",
  "পরে মনে করিয়ে দিন": "Remind me later",
  "পরের ধাপ": "Continue",
  "পরের পৃষ্ঠা": "Next",
  "পরের বছর": "Next year",
  পর্যালোচনা: "Details",
  পাঠান: "Send",
  "পাঠানো হচ্ছে…": "Sending…",
  পুরুষ: "Male",
  "পুরো নাম *": "Full name *",
  "পূর্ণ সামঞ্জস্যতা সারণি": "Full compatibility table",
  পেছনে: "Back",
  "পেজটি রিফ্রেশ করুন।": "Please refresh the page.",
  "পোস্ট হচ্ছে…": "Posting…",
  "প্রকাশযোগ্য আয়, ব্যয় ও ব্যালেন্স — সদস্য বা দাতার নাম, অভ্যন্তরীণ নোট কিছুই প্রকাশ করা হয় না।":
    "Published income, expense and balance — no member or donor names, no private notes.",
  "প্রকাশিত এন্ট্রি": "Published entries",
  "অনুরোধ পোস্ট করলে কিছু তথ্য প্রকাশ্য তালিকায় যুক্ত হতে পারে; production-এ দৃশ্যমানতার নিয়ম স্বাধীনভাবে যাচাই করা হয়নি, আর দাতা পাওয়া বা সাড়া নিশ্চিত নয়।":
    "Posting a request may add information to a public list; production visibility rules have not been independently verified, and donor availability or response is not guaranteed.",
  "অনুরোধ প্রকাশ্য তালিকায় দেখা যেতে পারে। production-এ গোপনীয়তার নিয়ন্ত্রণ ও দাতার সাড়া স্বাধীনভাবে যাচাই করা হয়নি; সংবেদনশীল তথ্য শেয়ার করা এড়িয়ে চলুন।":
    "A request may appear in a public list. Production privacy controls and donor response have not been independently verified; avoid sharing sensitive details.",
  "প্রকাশ্য অনুরোধের তথ্য": "Public request details",
  "প্রথম রক্তদাতা হিসেবে যুক্ত হোন!":
    "Be the first to join the public directory.",
  "প্রয়োজন হলে লিখুন": "Only if relevant",
  "প্রয়োজনীয় ইউনিট *": "Units needed *",
  "প্রশ্ন, পরামর্শ বা সহযোগিতার জন্য যোগাযোগ করুন।":
    "Questions, suggestions or partnership? Reach out.",
  "প্রায়শই জিজ্ঞাসিত প্রশ্ন": "Frequently asked questions",
  "প্রোফাইল ছবি (ঐচ্ছিক)": "Profile photo (optional)",
  প্লাজমা: "Plasma",
  প্লেটলেট: "Platelets",
  ফোন: "Phone",
  বকেয়া: "unpaid",
  বন্ধ: "Close",
  "ডায়ালগ বন্ধ করুন": "Close dialog",
  বিজ্ঞপ্তি: "Notifications",
  "বয়স (১৮–৬০, ঐচ্ছিক)": "Age (18–60, optional)",
  "বয়স ১৮ থেকে ৬০-এর মধ্যে হতে হবে।": "Age must be between 18 and 60.",
  বাতিল: "Cancel",
  "বার্তা *": "Message *",
  "বার্তা পাঠান": "Send Message",
  "নিবন্ধন বিনামূল্যে; প্রকাশ্য দাতা তালিকায় ফোন নম্বর না দেখানোর নকশা রয়েছে, যোগাযোগের তথ্য আলাদা অনুমতি-নির্ভর প্রক্রিয়ায় ব্যবহৃত হতে পারে।":
    "Registration is free. The public donor listing is designed not to show phone numbers; contact access uses a separate permission-based process.",
  "বিপরীত এন্ট্রি": "reversal",
  "বিভিন্ন গণমাধ্যমে আমাদের কার্যক্রমের প্রতিবেদন।":
    "Where the press has covered our work.",
  বিস্তারিত: "Request details",
  ব্যয়: "Expense",
  ব্যাগ: "unit(s)",
  ব্লগ: "Blog",
  "ভবিষ্যৎ লক্ষ্য": "Future Goals",
  ভয়েস: "Voice",
  "ভয়েস সেটিংস": "Voice settings",
  ভালো: "Good",
  "ভুল গ্রুপের রক্ত প্রাণঘাতী হতে পারে — দেওয়ার আগে অবশ্যই মিলিয়ে নিন।":
    "Compatibility charts are simplified; a hospital or blood bank confirms suitability.",
  "মানবিক উদ্যোগ": "Humanitarian initiative",
  "মানবিক উদ্যোগে এগিয়ে আসার জন্য ধন্যবাদ": "Thank you for stepping forward",
  "মার্ক করুন": "mark paid",
  মাস: "months",
  "মাস অনুযায়ী আয় ও ব্যয়": "Month by month",
  "মাসিক আয় ও ব্যয়ের চার্ট": "Monthly income and expense chart",
  মিডিয়া: "Media",
  "মিডিয়া কভারেজ": "Media Coverage",
  "মিল থাকা রক্তদাতা খুঁজুন": "Find matching donors",
  "মূল নেভিগেশন": "Main navigation",
  "মোট আয়": "Total income",
  "মোট ব্যয়": "Total expense",
  মোটামুটি: "Moderate",
  "মোবাইল নম্বর *": "Mobile number *",
  "যাদের জীবন এই নেটওয়ার্ক ছুঁয়ে গেছে।": "Lives this network has touched.",
  "যে জেলা ও উপজেলায় আপনার সঙ্গে যোগাযোগ করা যাবে তা বেছে নিন।":
    "Choose the district and upazila where donors can reach you.",
  "যে তারিখে রক্ত লাগবে *": "Date blood is needed *",
  "যেকোনো জেলা": "Any district",
  "যেমন: ৭.৫": "e.g. 7.5",
  যোগাযোগ: "Contact",
  "যোগাযোগ করুন": "Contact Us",
  "যোগাযোগ মোবাইল (ঐচ্ছিক)": "Contact mobile (optional)",
  "যোগাযোগকারীর নাম *": "Contact person's name *",
  "যোগাযোগের তথ্য": "Contact details",
  "যোগাযোগের নাম": "Contact name",
  "যোগাযোগের মোবাইল নম্বর *": "Contact mobile *",
  "যোগ্যতা যাচাই": "Check eligibility",
  "রক্ত ইউনিট": "Blood Units",
  "রক্ত প্রয়োজন": "Needs blood",
  "এই ব্রাউজারে রিমাইন্ডার থাকলে সাইট ব্যবহার করার সময় এটি পরীক্ষা করা হয়। প্রয়োজনের তারিখে এই ডিভাইসের স্থানীয় সময় সন্ধ্যা ৬টার পর, তবে জমা দেওয়ার অন্তত ১২ ঘণ্টা পরে জানতে চাইতে পারে। “এখনও খুঁজছি” বাছলে প্রায় ২৪ ঘণ্টা পরে আবার পরীক্ষা হয়; বন্ধ করলে ৬ ঘণ্টার জন্য স্থগিত থাকে। SMS পাঠানো হয় না, আর রিমাইন্ডার অনুরোধের অবস্থা নিশ্চিত করে না।":
    "If this browser keeps the reminder, it checks while you use the site. It may ask after 6 p.m. local time on the needed date, but not before 12 hours after submission. Choosing “still looking” schedules another check about 24 hours later; dismissing snoozes it for 6 hours. No SMS is sent, and the reminder does not confirm the request status.",
  "রক্ত সহায়তা": "Blood support",
  "রক্ত সামঞ্জস্যতা": "Compatibility",
  "রক্ত সামঞ্জস্যতা যাচাই": "Check compatibility",
  "রক্ত, দাতা, জরুরি সেবা নিয়ে প্রশ্ন করুন • / দিয়ে শর্টকাট":
    "Ask about blood, donors & emergencies • / for shortcuts",
  "রক্তদাতা খুঁজুন": "Find a donor",
  "রক্তদাতা তালিকা দেখুন": "View donor directory",
  "রক্তদাতা তালিকা লোড করা যায়নি": "Could not load donors",
  "রক্তদাতা হিসেবে নিবন্ধন করুন": "Register as a blood donor",
  "রক্তদাতা হোন": "Become a donor",
  "রক্তদাতার প্রোফাইল ছবির প্রিভিউ": "Donor profile photo preview",
  "রক্তদান গাইড": "Donation guide",
  "রক্তদান রেকর্ড": "Donation Records",
  "রক্তদান শিবির, সচেতনতামূলক ও সামাজিক কর্মসূচি।":
    "Blood donation camps, awareness programs and community events.",
  "রক্তদানের প্রস্তুতি": "Donation availability",
  "রক্তপ্রার্থী খুঁজুন": "Find a blood seeker",
  "রক্তপ্রার্থীর তালিকা ফিল্টার": "Filter blood seekers",
  "রক্তপ্রার্থীর ফলাফল": "Blood seeker results",
  "রক্তপ্রার্থীর ফলাফলের পৃষ্ঠা": "Seeker result pages",
  "রক্তের অনুরোধ করুন": "Request blood",
  "রক্তের অনুরোধ ফিল্টার": "Filter blood requests",
  "রক্তের অনুরোধের ফলাফল": "Blood request results",
  "রক্তের অনুরোধের ভিউ": "Blood request views",
  "রক্তের গ্রুপ": "Blood group",
  "রক্তের গ্রুপ *": "Blood group *",
  "রক্তের গ্রুপ নির্বাচন করুন": "Select a group",
  "রক্তের গ্রুপ নির্বাচন করুন।": "Choose a blood group.",
  "রক্তের তথ্য": "Request",
  রিফ্রেশ: "Refresh",
  "রোগী ও হাসপাতাল": "Patient and hospital",
  "রোগী, হাসপাতাল, এলাকা": "Patient, hospital, area",
  "রোগীর অবস্থা / রোগ (ঐচ্ছিক)": "Condition / disease (optional)",
  "রোগীর নাম": "Patient name",
  "রোগীর নাম *": "Patient name *",
  "রোগীর বয়স (ঐচ্ছিক)": "Patient age (optional)",
  "রোগীর লিঙ্গ (ঐচ্ছিক)": "Patient gender (optional)",
  লাইভ: "LIVE",
  "লাইভ অনুরোধ": "Live requests",
  "লাইভ কার্যকলাপ": "Live Activity",
  "লাইভ রক্তপ্রার্থী": "Live seekers",
  "লাইভ স্ট্যাটাস": "Live status",
  "লাগবে তারিখ": "Needed by",
  "লাগবে যেদিন": "Needed on",
  "লিখুন বা / শর্টকাট…": "Type or / shortcuts…",
  "লিঙ্গ (ঐচ্ছিক)": "Gender (optional)",
  শর্তাবলী: "Terms",
  শান্তি: "Shanti",
  "শান্তি AI": "Shanti AI",
  "শান্তি AI — রক্ত, দাতা ও জরুরি সেবা নিয়ে প্রশ্ন করুন":
    "Shanti AI — ask about blood, donors & emergencies",
  "শুধু জরুরি / সংকটাপন্ন": "Urgent or critical only",
  শুনুন: "Listen",
  সংগঠন: "The society",
  "সংগঠন থেকে যোগাযোগের জন্য একটি নম্বর ও নাম দিন।":
    "Provide a contact so the organization can follow up.",
  "সংগৃহীত রক্ত (ইউনিট)": "Blood Units Collected",
  "সক্রিয় স্বেচ্ছাসেবক": "Active Volunteers",
  "সেবা ও তথ্য": "Services and information",
  "সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন।":
    "Enter a valid Bangladesh mobile number.",
  "সদস্যের নাম ও চাঁদার ব্যক্তিগত হিসাব, দাতার যোগাযোগ, অভ্যন্তরীণ নোট, ভাউচারের ছবি বা এন্ট্রি কে করেছেন — কিছুই প্রকাশ করা হয় না। চাঁদার মোট আয় সামগ্রিকভাবে অন্তর্ভুক্ত, কিন্তু কে কত দিয়েছেন তা নয়।":
    "Member names and dues, donor contact details, private notes, voucher images and the person who recorded an entry. Totals include dues income without naming who paid.",
  সনদ: "Certificate",
  "সব কর্মসূচি": "All events",
  "সব দাতা": "All donors",
  "সব দেখুন": "See all",
  "সবুজ মাসে চাঁদা দেওয়া হয়েছে। ক্যাশিয়ার ক্লিক করে মার্ক/আনমার্ক করতে পারেন।":
    "Green months are paid. Tap a month to toggle (cashier only).",
  "সমর্থক হোন": "Become a Supporter",
  সম্পন্ন: "Fulfilled",
  "সম্পূর্ণ রক্ত": "Whole blood",
  "সরাসরি সহযোগিতা করতে চান?": "Want to support us directly?",
  "সর্বশেষ রক্তদানের তারিখ (ঐচ্ছিক)": "Last donation date (optional)",
  "সর্বশেষ রক্তদানের তারিখ দিলে পরবর্তীবার কবে দিতে পারবেন তা বোঝা সহজ হবে।":
    "An optional last donation date helps estimate when you may be eligible again.",
  "সর্বশেষ ১০০টি এন্ট্রি": "Newest 100 entries",
  "সর্বোচ্চ ২০০ কিলোবাইট; চৌকো ছবি ভালো দেখাবে।":
    "Maximum 200 KB; a square crop works best.",
  "সহযোগিতা করুন": "Support Us",
  "সাধারণ প্রশ্ন": "FAQ",
  "সাফল্যের গল্প": "Success stories",
  "সাহায্যপ্রাপ্ত রোগী": "Patients Helped",
  "সিলেটের রক্তদাতা-তথ্য সমন্বয়ে যুক্ত হোন। আপনার নিবন্ধন স্বেচ্ছাসেবী সমন্বয়ে সহায়তা করতে পারে; দাতা পাওয়া বা চিকিৎসার ফল নিশ্চিত নয়।":
    "Join the Sylhet donor-information network. Your registration may support volunteer coordination; donor availability and patient outcomes cannot be guaranteed.",
  "সুনামগঞ্জের উপজেলা": "Sunamganj upazilas",
  স্থান: "Location",
  স্বচ্ছতা: "Transparency",
  "স্বয়ংক্রিয় আপডেট": "Auto-refresh",
  স্বেচ্ছাসেবক: "Volunteer",
  "স্বেচ্ছাসেবক পরিচালিত": "Volunteer-run",
  "স্বেচ্ছাসেবী সংগঠন": "Voluntary society",
  হাসপাতাল: "Hospital",
  "হাসপাতাল *": "Hospital *",
  "হিমোগ্লোবিন (g/dL) *": "Hemoglobin (g/dL) *",
  "হিমোগ্লোবিন, বয়স, লিঙ্গ, রোগের তথ্য ও ফোন নম্বর প্রকাশ্য অনুরোধ ফিডে থাকে না। আগের ধাপের ঐচ্ছিক বিবরণ প্রকাশ্য হতে পারে।":
    "Hemoglobin, age, gender, condition, and phone are not part of the public request feed. The optional note from the previous step may be public.",
  "হিমোগ্লোবিনের মান লিখুন।": "Enter the hemoglobin value.",
  "হিসাব আনা যায়নি": "The ledger could not be loaded",
  "হোমে ফিরুন": "Back home",
  "হ্যাঁ, রক্ত পেয়েছি": "Yes, we received blood",
  "১ থেকে ১০ ইউনিটের মধ্যে লিখুন।": "Enter between 1 and 10 units.",
  "১০০% ফ্রি": "100% free",
  "২০২৪ থেকে": "Since 2024",
  "↺ অটোতে ফিরুন": "↺ Reset to auto",
  "✓ আপনি এখন রক্তদানে প্রস্তুত হতে পারেন।":
    "✓ You may be eligible to donate now.",
  "🔊 ভয়েস": "🔊 Voice",
  "প্রতিটি পরিশোধের রসিদ — প্রিন্ট, PDF বা যাচাইয়ের জন্য": "A receipt for every payment — print, PDF or verify later",
  "মোট বকেয়া": "Total arrears",
  "মাসের চাঁদা যোগদানের আগে জমা — সমন্বয় দরকার": "month(s) paid before joining — needs reconciling",
  "রসিদ নং": "Receipt no.",
  "এই রসিদটি পাওয়া যায়নি, অথবা এটি আপনার নয়।": "This receipt was not found, or it is not yours.",
  "সব রসিদে ফিরুন": "Back to all receipts",
  "সব রসিদ": "All receipts",
  "প্রিন্ট / PDF সংরক্ষণ": "Print / Save PDF",
  "চাঁদা পরিশোধের রসিদ": "Dues payment receipt",
  "এই রসিদটি বাতিল করা হয়েছে — লেজারে বিপরীত এন্ট্রি হয়েছে।": "This receipt has been voided — a reversing entry exists in the ledger.",
  "সদস্যের তথ্য": "Member details",
  "পরিশোধের বিবরণ": "Payment details",
  "যে মাসের চাঁদা": "Dues month",
  "জমার তারিখ": "Paid on",
  "গ্রহণকারী": "Received by",
  "অবস্থা": "Status",
  "মোট পরিশোধিত": "Total paid",
  "প্রতিটি পরিশোধের ডিজিটাল রসিদ — প্রিন্ট বা PDF করে রাখতে পারেন, ভাউচার নং দিয়ে লেজারে যাচাই করা যায়।": "A digital receipt for every payment — keep a print or PDF; it can be checked against the voucher number in the ledger.",
  "চাঁদার পর্দা": "Dues screen",
  "নাম, রসিদ বা ভাউচার নং…": "Name, receipt or voucher no…",
  "রসিদ খুঁজুন": "Search receipts",
  "এই বছরে কোনো রসিদ নেই": "No receipts in this year",
  "কিছু পাওয়া যায়নি": "Nothing found",
  "চাঁদা রেকর্ড হলে এখানে রসিদ তৈরি হবে — প্রতিটি রসিদের নিজস্ব কোড থাকবে।": "Once dues are recorded, receipts appear here — each with its own code.",
  "অন্য নাম, রসিদ কোড বা বছর দিয়ে খুঁজুন।": "Try another name, receipt code or year.",
  "চাঁদার পর্দায় যান": "Go to the dues screen",
  "বাতিল করা রসিদ মুছে ফেলা হয় না — লেজারে বিপরীত এন্ট্রি থাকে, তাই পুরোনো কাগজের রসিদও মিলিয়ে দেখা যায়।": "Voided receipts are never deleted — the ledger keeps a reversing entry, so old paper receipts can still be matched.",
  "মাসের বকেয়া": "month(s) overdue",
  "বকেয়া মাস": "Unpaid months",
  "আপনার যোগদানের আগের মাসের চাঁদা জমা পড়েছে — হিসাব সমন্বয়ের জন্য ক্যাশিয়ারের সঙ্গে যোগাযোগ করুন।": "Dues were recorded for a month before you joined — please contact the cashier to reconcile.",
  "কোনো বকেয়া নেই": "Nothing overdue",
  "লোড করা রেকর্ডে কোনো অপরিশোধিত মাস পাওয়া যায়নি।":
    "No unpaid months were found in the loaded records.",
  "রিমাইন্ডার বার্তা কপি হয়েছে — SMS/হোয়াটসঅ্যাপে পাঠান।": "Reminder message copied — send it by SMS or WhatsApp.",
  "রিমাইন্ডার কপি করে SMS বা WhatsApp-এ পাঠান। এখানে দেখানো চাঁদার তথ্য সাইটের রেকর্ড থেকে এসেছে; অসম্পূর্ণ বা আনুমানিক হতে পারে। যোগদানের মাস, পুরোনো হার ও পরিশোধের এন্ট্রি ক্যাশিয়ারের সঙ্গে মিলিয়ে নিন।":
    "Copy the reminder and send it by SMS or WhatsApp. Dues shown here come from site records and may be incomplete or approximate; confirm the join month, historical rates, and payment entries with the cashier.",
  "কপি করা যায়নি — ব্রাউজার অনুমতি দেয়নি।": "Could not copy — the browser denied permission.",
  "রিমাইন্ডার বার্তা কপি করে SMS বা হোয়াটসঅ্যাপে পাঠান। হিসাব যোগদানের মাস থেকে শুরু — তার আগের মাস কখনো বকেয়া হয় না। পুরোনো হার অনুপস্থিত থাকলে বকেয়ার অঙ্ক আনুমানিক দেখানো হয়।": "Copy the reminder and send it by SMS or WhatsApp. Arrears start from the member's join month — earlier months are never billed. When an old rate is not on record the amount is shown as approximate.",
  "চাঁদার রসিদ": "Dues receipts",
  "আমার চাঁদা দেখুন →": "See my dues →",
  "আমার রসিদ →": "My receipts →",
  "মাসিক চাঁদা কীভাবে হিসাব হয়": "How monthly dues are counted",
  "সদস্য যে মাসে যোগ দেন, বিলিং শুরু হয় সেই মাস থেকে — তার আগের মাস কখনো ধরা হয় না।": "Billing starts from the month a member joins — months before that are never charged.",
  "প্রতিটি মাসে সেই মাসে প্রচলিত হার ধরা হয়, আজকের হার নয়।": "Each month uses the rate that was in force that month, not today's rate.",
  "প্রতিটি রেকর্ড করা পরিশোধে লেজারে ঠিক একটি এন্ট্রি তৈরি হয়, আর রসিদটি ভাউচার নং দিয়ে যাচাই করা যায়।": "Every recorded payment creates exactly one ledger entry, and its receipt is verifiable by voucher number.",
  "বাতিল করা পরিশোধ কখনো মুছে ফেলা হয় না — লেজারে বিপরীত এন্ট্রি থেকে যায়।": "A voided payment is never deleted: a reversing entry stays in the ledger.",
  "প্রিন্ট ও যাচাই": "Print and verify",
  "সক্রিয় হিসেবে চিহ্নিত": "Marked active",
  "সম্পন্ন হিসেবে চিহ্নিত": "Marked completed",
  "Every seat for this role is taken — no invitation can be sent right now.":
    "এই পদে সব আসন পূর্ণ — বর্তমানে আমন্ত্রণ পাঠানো যাবে না।",

  "সামঞ্জস্যতার chart সরলীকৃত; উপযুক্ততা হাসপাতাল বা blood bank নিশ্চিত করে।":
    "Compatibility charts are simplified; a hospital or blood bank confirms suitability.",
  "সক্রিয় হিসেবে চিহ্নিত অনুরোধ":
    "Requests marked active",
  "অনুরোধের তালিকা":
    "Request listings",
  "এই মুহূর্তে সক্রিয় হিসেবে চিহ্নিত কোনো অনুরোধ তালিকাভুক্ত নেই":
    "No requests marked active are listed right now",
  "ওয়েবসাইটে আপনার অনুরোধ জমা হয়েছে":
    "The website accepted your request submission",
  "এই ধাপে যোগাযোগের তথ্য নেওয়া হয়। বাস্তবে তথ্য প্রদর্শন ও যোগাযোগের প্রবাহ স্বাধীনভাবে যাচাই করা হয়নি; শুধু ন্যূনতম প্রয়োজনীয় তথ্য দিন।":
    "This step collects contact details. Production display and contact-access behavior have not been independently verified; provide only the minimum information needed.",
  "এই ফর্মে যোগাযোগের নম্বর আবশ্যক। বাস্তবে তথ্য প্রদর্শন ও যোগাযোগের প্রবাহ স্বাধীনভাবে যাচাই করা হয়নি; সংবেদনশীল অতিরিক্ত তথ্য দেবেন না।":
    "A contact number is required for this form. Production display and contact-access behavior have not been independently verified; do not add sensitive details.",
  "ফর্মে স্বাস্থ্য ও যোগাযোগের তথ্য নেওয়া হয়। চালু সাইটের অনুরোধ-query ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি; কিছু তথ্য বা নোট প্রকাশ্য হতে পারে। শুধু প্রয়োজনীয় তথ্য দিন এবং বিশেষ করে ঐচ্ছিক নোটে সংবেদনশীল তথ্য এড়িয়ে চলুন।":
    "The form collects health and contact details. Production request queries and privacy filters have not been independently verified; some request details or notes may be public. Submit only necessary information and avoid sensitive details, especially in the optional note.",
  "এটি সাইটে তালিকাভুক্ত অনুরোধের রেকর্ড। তথ্য, অবস্থা বা যোগাযোগের সুযোগ পুরোনো বা অনুপলভ্য হতে পারে; দাতা পাওয়া বা সাড়া নিশ্চিত নয়। জরুরি প্রয়োজনে সরাসরি হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করুন।":
    "This is a request record listed on the site. Details, status, and contact access may be outdated or unavailable; donor availability and response are not guaranteed. For urgent needs, contact a hospital or blood bank directly.",
  "রক্তের প্রয়োজন হিসেবে তালিকাভুক্ত":
    "Listed as needing blood",
  "এই সাইটে সক্রিয় হিসেবে চিহ্নিত অনুরোধের রেকর্ড — দেখুন →":
    "request records are marked active on this site — view →",
  "নতুন অনুরোধের রেকর্ড":
    "NEW REQUEST RECORD",
  "যোগাযোগের চেষ্টা করুন":
    "Try to contact",
  "অনুরোধের রেকর্ড খুঁজুন":
    "Search for a request record",
  "এই পৃষ্ঠায় শুধু সাইটে থাকা অবস্থা দেখানো হয়; তথ্য পুরোনো হতে পারে, আর সম্পন্ন হিসেবে চিহ্নিত হওয়া রক্ত পাওয়া বা রোগীর ফল নিশ্চিত করে না।":
    "This page shows site-listed status only; details may be outdated, and a completed mark does not confirm blood receipt or patient outcome.",
  "রোগীর নাম, হাসপাতাল বা অনুরোধ আইডি দিয়ে খুঁজুন। এখানে ফোন দিয়ে খোঁজা যায় না; এতে অন্য গোপনীয়তা-ফিল্টার যাচাই হয় না।":
    "Search by patient name, hospital, or request ID. Phone search is not available here; this does not verify other privacy filters.",
  "মিল থাকা অনুরোধের রেকর্ড পাওয়া যায়নি":
    "No matching request record was found",
  "খোঁজের ফল অসম্পূর্ণ বা দেরিতে আসতে পারে; কোনো ফল না থাকা মানে কারও রক্তের প্রয়োজন নেই—এমন নয়। জরুরি প্রয়োজনে হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করুন।":
    "Search results may be incomplete or delayed; no match does not mean no one needs blood. For urgent needs, contact a hospital or blood bank.",
  "সরলীকৃত ABO/Rh লোহিত রক্তকণিকার chart দেখতে গ্রুপ বেছে নিন। এটি সাধারণ শিক্ষামূলক তথ্য, কোনো নির্দিষ্ট রোগীর সামঞ্জস্যতার সিদ্ধান্ত নয়; উপযুক্ততা ও প্রয়োজনীয় পরীক্ষা হাসপাতাল বা ব্লাড ব্যাংক নির্ধারণ করে।":
    "Choose a group to view a simplified ABO/Rh red-cell chart. It is general educational information, not a compatibility decision for a specific patient; a hospital or blood bank determines suitability and required testing.",
  "সরলীকৃত red-cell chart-এ O−":
    "O− in simplified red-cell charts",
  "সরলীকৃত ABO/Rh chart-এ O−-কে কখনো universal red-cell donor বলা হয়; এটি সব transfusion-এর সাধারণ নিয়ম নয়। নির্দিষ্ট রোগী ও পণ্যের উপযুক্ততা blood bank-কে যাচাই করতে হবে।":
    "O− is often called a universal red-cell donor in simplified ABO/Rh charts; this is not a blanket transfusion rule. A blood bank must assess the specific patient and product.",
  "সরলীকৃত red-cell chart-এ AB+":
    "AB+ in simplified red-cell charts",
  "এই সরলীকৃত chart-এ AB+ সব তালিকাভুক্ত ABO/Rh গ্রুপের red cell নিতে পারে হিসেবে দেখানো হয়েছে; নির্দিষ্ট উপযুক্ততা blood bank নিশ্চিত করবে।":
    "AB+ is shown as able to receive red cells from all listed ABO/Rh groups in this simplified chart; a blood bank must confirm specific suitability.",
  "এই গ্রুপের দাতা-রেকর্ড খুঁজুন":
    "Search donor records for this group",
  "সরলীকৃত ABO/Rh red-cell chart":
    "Simplified ABO/Rh red-cell chart",
  "সারিতে দাতার গ্রুপ, কলামে গ্রহীতার গ্রুপ; এই সরলীকৃত chart blood bank-এর পরীক্ষার বিকল্প নয়।":
    "Rows are donor groups and columns are recipient groups; this simplified chart does not replace blood-bank testing.",
  "সরলীকৃত red-cell compatibility chart — সারিতে দাতা, কলামে গ্রহীতা; উপযুক্ততা হাসপাতাল বা blood bank-এ নিশ্চিত করুন।":
    "Simplified red-cell compatibility chart — rows are donors and columns are recipients; confirm suitability with a hospital or blood bank.",
  "প্লাজমার নিয়ম এই red-cell chart থেকে আলাদা। সরলীকৃত ABO plasma নির্দেশিকায় AB-কে প্রায়ই universal donor এবং O-কে universal recipient বলা হয়; বাস্তবে উপাদানের উপযুক্ততা ও পরীক্ষা হাসপাতাল বা blood bank নির্ধারণ করবে। Platelet-এর নিয়মও আলাদা।":
    "Plasma rules differ from this red-cell chart. In simplified ABO plasma guidance, group AB is often described as a universal donor and group O as a universal recipient; actual component suitability and testing must be determined by a hospital or blood bank. Platelet rules also differ.",
  "সাম্প্রতিক কার্যকলাপ":
    "Recent activity",
  "নির্দিষ্ট বিরতিতে হালনাগাদ হয়":
    "Refreshes periodically",
  "সাইট দাতা-তথ্য ও অনুরোধ সমন্বয়ে সহায়তা করতে পারে; দাতা পাওয়া, যোগাযোগের সুযোগ, সাড়া দেওয়ার সময় বা চিকিৎসার ফল নিশ্চিত নয়। হাসপাতাল বা blood bank-এর নির্দেশনা অনুসরণ করুন। সহযোগিতার পদ্ধতি আলাদা করে দেওয়া আছে; অর্থ পাঠানোর আগে প্রাপক ও পরিশোধের তথ্য স্বাধীনভাবে যাচাই করুন।":
    "The site may help coordinate donor information and requests; it does not guarantee donor availability, contact access, response times, or medical outcomes. Follow hospital or blood-bank guidance. Support methods are listed separately; verify the recipient and payment details independently before sending money.",
  "সাইটের তথ্য চিকিৎসাগত মূল্যায়ন, transfusion পরীক্ষা বা চিকিৎসার বিকল্প নয়। উপযুক্ততা ও চিকিৎসা হাসপাতাল বা blood bank নির্ধারণ করে।":
    "The site is not a substitute for clinical assessment, transfusion testing, or treatment. A hospital or blood bank determines suitability and care.",
  "ওয়েবসাইট আপনার স্বেচ্ছাসেবক আবেদন জমা গ্রহণ করেছে। পর্যালোচনা, অনুমোদন বা পরে যোগাযোগ নিশ্চিত নয়।":
    "The website accepted your volunteer application. Review, approval, or follow-up contact is not guaranteed.",
  "স্বেচ্ছাসেবায় অংশগ্রহণ স্থানীয় সমন্বয়ে সহায়তা করতে পারে; ফলাফল বা সাড়া নিশ্চিত নয়।":
    "Volunteer participation may support community coordination; outcomes and responses are not guaranteed.",
  "এই ফর্মে যোগাযোগের তথ্য নেওয়া হয়। চালু সাইটে সংরক্ষণ ও গোপনীয়তার আচরণ স্বাধীনভাবে যাচাই করা হয়নি; শুধু প্রয়োজনীয় তথ্য দিন।":
    "This form collects contact details. Production storage and privacy behavior have not been independently verified; provide only necessary information.",
  "নিবন্ধন দাতা-তথ্য সমন্বয়ে সহায়তা করতে পারে; দাতা পাওয়া বা রোগীর ফল নিশ্চিত নয়।":
    "Registering may support donor-information coordination; donor availability and patient outcomes are not guaranteed.",
  "এই পাতায় দেখানো যোগাযোগের তথ্য সাইটের রেকর্ড থেকে এসেছে এবং স্বাধীনভাবে যাচাই করা হয়নি। যোগাযোগের সুযোগ বা সাড়া নিশ্চিত নয়; ব্যক্তিগত বা চিকিৎসাসংক্রান্ত সংবেদনশীল তথ্য শেয়ার করবেন না।":
    "Contact details shown on this page come from the site's records and have not been independently verified. Contact availability or response is not guaranteed; avoid sharing sensitive personal or medical information.",
  "জরুরি তথ্য, দাতা নিবন্ধন, সামঞ্জস্যতার সাধারণ নির্দেশিকা, অনুরোধের রেকর্ড ও SOS শেয়ারের লিংক দেখুন। সেবা পাওয়া বা সাড়া নিশ্চিত নয়।":
    "Browse links for emergency information, donor registration, compatibility guidance, request records, and SOS sharing. Service availability and response are not guaranteed.",
  "প্রাসঙ্গিক পৃষ্ঠা ও সম্ভাব্য পরবর্তী পদক্ষেপ দেখতে ৩টি প্রশ্নের উত্তর দিন।":
    "Answer 3 questions to see relevant pages and possible next steps.",
  "এখানে সাইটের অর্থ-সংক্রান্ত query থেকে ফেরত আসা রসিদ-রেকর্ড দেখানো হয়; পূর্ণতা ও ledger-এর সঙ্গে মিল স্বাধীনভাবে যাচাই করা হয়নি। অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে পরিশোধের তথ্য নিশ্চিত করুন।":
    "Receipt records shown here come from site finance queries; completeness and consistency with the ledger have not been independently verified. Confirm payment details with an authorized finance officer.",
  "এই বছরের জন্য কোনো রসিদ-রেকর্ড ফেরত আসেনি":
    "No receipt records were returned for this year",
  "এই বছরের জন্য কোনো রসিদ-রেকর্ড ফেরত আসেনি। এতে পরিশোধ হয়েছে কি না নিশ্চিত হয় না; অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে যাচাই করুন।":
    "No receipt record was returned for this year. This does not confirm whether a payment occurred; verify with an authorized finance officer.",
  "এখানে দেখানো বাতিল বা বিপরীত এন্ট্রির অবস্থা সাইটের ফেরত দেওয়া রেকর্ডের প্রতিফলন; সংশোধন ও ledger-এর এন্ট্রি অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে যাচাই করুন। চালু ledger-এর আচরণ স্বাধীনভাবে যাচাই করা হয়নি।":
    "A voided or reversal status shown here reflects the record returned by the site; verify corrections and ledger entries with an authorized finance officer. Production ledger behavior has not been independently verified.",
  "এখানে দেখানো রসিদ-রেকর্ড অসম্পূর্ণ হতে পারে; অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে পরিশোধ ও ভাউচারের তথ্য নিশ্চিত করুন।":
    "Receipt records shown here may be incomplete; confirm payment and voucher details with an authorized finance officer.",
  "সাইটে নথিভুক্ত যোগদানের মাস ধরে চাঁদা হিসাব করা হয়; সদস্যের রেকর্ড ও প্রযোজ্য হার অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে যাচাই করুন।":
    "The site estimates dues from the recorded join month; verify the member record and applicable rate with an authorized finance officer.",
  "দেখানো হার সাইটের রেকর্ড থেকে নেওয়া এবং স্বাধীনভাবে যাচাই করা হয়নি; অঙ্ক অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে নিশ্চিত করুন।":
    "Displayed rates come from site records and have not been independently verified; confirm amounts with an authorized finance officer.",
  "এই পৃষ্ঠায় query থেকে ফেরত আসা রসিদ ও ledger-রেকর্ড দেখানো হয়; পূর্ণতা ও ভাউচারের সঙ্গে মিল স্বাধীনভাবে যাচাই করা হয়নি।":
    "This page displays receipt and ledger records returned by its queries; completeness and voucher matching have not been independently verified.",
  "এখানে দেখানো বাতিল বা বিপরীত এন্ট্রির অবস্থা ফেরত আসা রেকর্ডের প্রতিফলন; যেকোনো সংশোধন অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে নিশ্চিত করুন। চালু ledger-এর আচরণ স্বাধীনভাবে যাচাই করা হয়নি।":
    "A voided or reversal status shown here reflects a returned record; confirm any correction with an authorized finance officer. Production ledger behavior has not been independently verified.",
  "অন্য এলাকা বা রক্তের গ্রুপ বেছে দেখুন, অথবা তালিকাভুক্ত অনুরোধ খুঁজুন।":
    "Try a different area or blood group, or search the request listings.",
  "এই অনুরোধের রেকর্ড পাওয়া যায়নি":
    "This request record was not found",

  "আমি বর্তমানে রক্তদানে সম্ভাব্যভাবে উপলভ্য বলে ইঙ্গিত দিচ্ছি; এটি নিশ্চিত প্রাপ্যতা নয়।":
    "I currently indicate possible availability to donate; this is not confirmed.",
  "তালিকাভুক্ত অনুরোধ":
    "Listed requests",
  "এখানে তালিকাভুক্ত ফোন, ইমেইল ও ঠিকানা স্বাধীনভাবে যাচাই করা হয়নি। যোগাযোগের সুযোগ বা সাড়া নিশ্চিত নয়; ব্যক্তিগত বা চিকিৎসাসংক্রান্ত সংবেদনশীল তথ্য পাঠাবেন না।":
    "Phone, email, and address details listed here have not been independently verified. Contact availability and response are not guaranteed; do not send sensitive personal or medical information.",
  "ওয়েবসাইট আপনার বার্তা গ্রহণ করেছে; জবাব নিশ্চিত নয়।":
    "The website accepted your message; a reply is not guaranteed.",
  "ফর্মে প্রকাশ্য তালিকায় দেখানোর পছন্দ দেওয়া যায়। চালু সাইটে সম্মতি ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি; দাতা পাওয়া বা সাড়া নিশ্চিত নয়।":
    "The form includes a public-listing preference. Production consent and privacy filters have not been independently verified; donor availability and response are not guaranteed.",
  "তালিকার সারসংক্ষেপ":
    "Directory summary",
  "তালিকার query কোনো রেকর্ড ফেরত দেয়নি; এতে কেউ প্রকাশ্য তালিকা বেছে নিয়েছেন কি না বোঝা যায় না।":
    "No records were returned by the listing query; this does not indicate whether anyone chose public listing.",
  "কিছু অনুরোধের তথ্য প্রকাশ্য তালিকায় দেখা যেতে পারে। পরে যোগাযোগ, দাতা পাওয়া বা সাড়া নিশ্চিত নয়; পরে যোগাযোগ চাইলে আপনার দেওয়া নম্বরটি সচল রাখুন।":
    "Some request details may appear in a public list. Follow-up, donor availability, and response are not guaranteed; if you want follow-up, keep the number you provided reachable.",
  "শুধু প্রয়োজনীয় তথ্য দিন। কিছু অনুরোধের তথ্য প্রকাশ্য তালিকায় দেখা যেতে পারে; চালু সাইটে দৃশ্যমানতার নিয়ম স্বাধীনভাবে যাচাই করা হয়নি।":
    "Submit only necessary details. Some request information may appear in a public list; production visibility rules have not been independently verified.",
  "সাইটের query থেকে ফেরত আসা অর্থ-সংক্রান্ত রেকর্ড প্রকাশিত হয়; চালু query ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি। এটি স্বাধীন নিরীক্ষা নয়।":
    "Published finance records are returned by site queries; production queries and privacy filters have not been independently verified. This is not an independent audit.",
  "প্রকাশ্য তথ্য ও গোপনীয়তা যাচাই":
    "Public data and privacy checks",
  "এই পৃষ্ঠায় public finance query থেকে ফেরত আসা সারাংশ ও এন্ট্রি দেখানো হয়। চালু RPC ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি; ব্যক্তিগত তথ্য বা private note বাদ পড়েছে ধরে নেবেন না।":
    "This page displays summaries and entries returned by public finance queries. Production RPCs and privacy filters have not been independently verified; do not assume personal information or private notes are excluded.",
  "আসসালামু আলাইকুম! আমি শান্তি, একটি AI সহকারী। রক্তের অনুরোধ, দাতা ও সাইট সম্পর্কে প্রশ্নের উত্তর দেওয়ার চেষ্টা করতে পারি। শর্টকাটের জন্য / লিখুন।":
    "Assalamu Alaikum! I'm Shanti, an AI helper. I can try to answer questions about blood requests, donors, and the site. Type / for shortcuts.",
  "দাতা নম্বর অনুরোধের অবস্থা": "Donor phone request status",
  "অনুরোধ তালিকা আনা যায়নি।": "Request list could not be loaded.",
  "দাতার নম্বরের অনুরোধ দেখার অনুমতি নেই": "Donor phone request permission required",
  "শুধু মনোনীত সংগঠনের দায়িত্বশীলরা অনুরোধ দেখতে পারবেন।": "Only designated society officers can view these requests.",
  "দাতার ফোন নম্বরের অনুরোধ": "Donor phone-number requests",
  "আবেদনকারীর সাথে অফলাইনে ফোনে কথা বলে যাচাই করার পরই অনুমোদন দিন।": "Call the requester offline and verify the need before approving.",
  "অপেক্ষমাণ অনুরোধ": "Pending requests",
  "আবেদনকারী": "Requester",
  "মেয়াদ শেষ": "Expired",
  "অনুমোদিত লিংকের মেয়াদ": "Approved link expires",
  "অফলাইনে যাচাই করে অনুমোদন": "Approve after offline verification",
  "মনোনীত পর্যালোচক": "Designated reviewers",
  "সভাপতি বা প্রতিষ্ঠাতা সক্রিয় সদস্যকে ৯০ দিনের জন্য মনোনীত বা প্রত্যাহার করতে পারেন।": "The president or founder can nominate or remove an active member for 90 days.",
  "মনোনীত করুন": "Nominate",
  "বয়স": "Age",
  "লিঙ্গ": "Gender",
  "প্রাপ্যতা": "Availability",
  "উপলভ্য হিসেবে চিহ্নিত": "Marked as available",
  "এখন প্রাপ্যতা নিশ্চিত নয়": "Availability is not confirmed now",
  "যাচাই": "Verification",
  "যাচাই করা হয়নি": "Not verified",
  "দাতা-রেকর্ড":
    "Donor records",
  "নথিভুক্ত রক্তের ইউনিট":
    "Recorded blood units",
  "স্বেচ্ছাসেবক-রেকর্ড":
    "Volunteer records",
  "সাইটে তালিকাভুক্ত যোগাযোগের তথ্য স্বাধীনভাবে যাচাই করা হয়নি; সাড়া বা অর্থ পাঠানোর নির্দেশনা নিশ্চিত নয়। টাকা পাঠানোর আগে প্রাপক ও হিসাবের তথ্য অন্য কোনো বিশ্বস্ত মাধ্যমে যাচাই করুন।":
    "Listed contact details have not been independently verified; response and payment instructions are not guaranteed. Verify the recipient and account through a separate trusted channel before sending money.",
  "প্রকাশিত গল্পের উৎস, সম্মতি বা রোগীর ফল স্বাধীনভাবে যাচাই করা হয়নি।":
    "Published stories are not independently verified for source, consent, or patient outcomes.",
  "আপনাকেও ধন্যবাদ! স্বেচ্ছায় রক্তদান রোগীর চিকিৎসায় সহায়তা করতে পারে; চিকিৎসার ফল নিশ্চিত নয়।":
    "You're welcome! Voluntary donation may support patient care; medical outcomes are not guaranteed.",
  "এই সরলীকৃত chart শুধু সাধারণ শিক্ষার জন্য; এটি নির্দিষ্ট রোগীর উপযুক্ততা বা প্রয়োজনীয় পরীক্ষা নির্ধারণ করে না। হাসপাতাল বা blood bank সিদ্ধান্ত নেয়।":
    "This simplified chart is for general education only; it does not determine suitability or required testing for a specific patient. A hospital or blood bank decides.",
  "সঠিক বাংলাদেশি মোবাইল নম্বর দিন।": "Enter a valid Bangladesh mobile number.",
  "ক্যাম্পেইন সংরক্ষণ করা যায়নি। সময় ও অনুমতি যাচাই করুন।": "Could not save the campaign. Check the schedule and your permission.",
  "রক্তদান ক্যাম্পেইন ও দাতা তালিকা": "Blood campaigns & donor list",
  "ক্যাম্পেইন সংরক্ষিত হয়েছে।": "Campaign saved.",
  "তথ্য সংরক্ষণ করা যায়নি। প্রয়োজনীয় তথ্য ও সম্মতি যাচাই করুন।": "Could not save the entry. Check the required details and consent.",
  "দাতা তালিকায় যোগ হয়েছে।": "Donor added to the roster.",
  "অনুরোধ হালনাগাদ করা যায়নি।": "Could not update the request.",
  "নম্বর দেখার অনুরোধ অনুমোদন হয়েছে।": "Phone access request approved.",
  "অনুরোধ প্রত্যাখ্যান হয়েছে।": "Request rejected.",
  "অনুমতি পরিবর্তন করা যায়নি।": "Could not change the permission.",
  "অনুমতি হালনাগাদ হয়েছে।": "Permission updated.",
  "ক্যাম্পেইন পরিচালনার অনুমতি নেই": "Campaign management permission required",
  "সভাপতি বা সাধারণ সম্পাদক অ্যাডমিন প্যানেল থেকে এই অনুমতি দিতে পারেন।": "The president or general secretary can grant this permission from the admin panel.",
  "ক্যাম্পেইন ও দাতা তালিকা": "Campaigns and donor roster",
  "সময় নির্ধারণ করুন, তালিকা সংরক্ষণ করুন এবং যোগাযোগের অনুরোধ পর্যালোচনা করুন।": "Schedule campaigns, save donor records, and review contact requests.",
  "নতুন ক্যাম্পেইন": "New campaign",
  "ক্যাম্পেইন সম্পাদনা": "Edit campaign",
  "ক্যাম্পেইনের সময়সূচি": "Campaign schedule",
  "ক্যাম্পেইনের নাম *": "Campaign name *",
  "শুরু": "Starts",
  "শেষ": "Ends",
  "ক্যাম্পেইনের বিবরণ": "Campaign description",
  "নির্ধারিত": "Scheduled",
  "ক্যাম্পেইন সময়সূচি": "Campaign schedule",
  "এখন চলছে": "Live now",
  "এখনো কোনো ক্যাম্পেইন নির্ধারিত হয়নি।": "No campaigns have been scheduled yet.",
  "দাতা তালিকায় যোগ করুন": "Add to the donor roster",
  "ক্যাম্পেইন চলুক বা না চলুক, দাতার সম্মতি নিয়ে তথ্য যোগ করা যাবে।": "Donor records can be added with consent whether or not a campaign is running.",
  "দাতার নাম *": "Donor name *",
  "কোনো ক্যাম্পেইন নয় / সাধারণ তালিকা": "No campaign / general roster",
  "দাতা তার নাম, রক্তের গ্রুপ ও এলাকা পাবলিক তালিকায় দেখাতে সম্মতি দিয়েছেন। ফোন নম্বর গোপন থাকবে।": "The donor consented to public display of their name, blood group, and area. Their phone number stays private.",
  "দাতা যোগ করুন": "Add donor",
  "নম্বর দেখার অনুরোধ": "Phone access requests",
  "এখনো কোনো অনুরোধ আসেনি।": "There are no requests yet.",
  "ব্যক্তিভিত্তিক ক্যাম্পেইন অনুমতি": "Individual campaign permissions",
  "সভাপতি/সাধারণ সম্পাদক সদস্যকে ৯০ দিনের জন্য অনুমতি দিতে বা বাতিল করতে পারবেন।": "The president or general secretary can grant or revoke a member's access for 90 days.",
  "পদ অনুযায়ী অনুমতি": "Access by role",
  "সদস্যের নাম বা পদ খুঁজুন": "Search member name or role",
  "নাম নেই": "No name",
  "অনুমতি বাতিল": "Revoke access",
  "সংরক্ষিত দাতা তালিকা": "Saved donor roster",
  "এখনো কোনো দাতা যোগ করা হয়নি।": "No donors have been added yet.",
  "নম্বর দেখানো যায়নি। আবার চেষ্টা করুন।": "Could not show the phone number. Try again.",
  "অনুরোধ পাঠানো যায়নি। লগইন করে আবার চেষ্টা করুন।": "Could not send the request. Sign in and try again.",
  "নম্বরের অনুরোধ পাঠানো হয়েছে। অনুমোদনের পর এখানেই দেখা যাবে।": "Phone access request sent. The number will appear here after approval.",
  "এখন ক্যাম্পেইন চলছে": "A campaign is live now",
  "আসন্ন ক্যাম্পেইন": "Upcoming campaigns",
  "এই মুহূর্তে কোনো চলমান বা আসন্ন ক্যাম্পেইন নেই।": "There are no live or upcoming campaigns right now.",
  "দাতা তালিকা": "Donor roster",
  "নাম ও এলাকা দেখা যাবে; ফোন নম্বর পেতে অনুমতি লাগবে।": "Names and areas are visible; phone numbers require approval.",
  "ফোন নম্বরের অনুরোধ করতে লগইন করুন।": "Sign in to request a phone number.",
  "অনুরোধের বার্তা (ঐচ্ছিক)": "Message with request (optional)",
  "কেন যোগাযোগ করতে চান লিখুন": "Tell us why you want to contact this donor",
  "অনুমতির অপেক্ষায়": "Awaiting approval",
  "অনুমোদিত নম্বর দেখুন": "View approved number",
  "নম্বরের অনুরোধ": "Request number",
  "এখনো কোনো দাতা তালিকাভুক্ত নেই।": "No donors are listed yet.",
  "চলমান": "Live",
  "৩ডি দৃষ্টিকোণ": "3D Perspective",
  "২ডি দৃশ্য": "2D View",
  "এক্সেল/CSV": "Excel/CSV",
  "✓ কিউআর": "✓ QR",
};

/** ফাইলভিত্তিক ব্যতিক্রম: একই ইংরেজি শব্দ ভিন্ন প্রেক্ষাপটে ভিন্ন বাংলা। */
export const COPY_OVERRIDES: Record<string, Record<string, string>> = {
  "app/page": {
    "Live requests": "চলমান অনুরোধ",
  },
  "app/request-blood": {
    "Enter a valid Bangladesh mobile number.":
      "সঠিক বাংলাদেশি মোবাইল নম্বর দিন।",
    "Patient and hospital": "রোগী ও হাসপাতালের তথ্য",
    "Patient and hospital:": "রোগী ও হাসপাতাল",
  },
  "components/DonorCard": {
    Request: "অনুরোধ",
  },
  "components/Footer": {
    "Request blood": "রক্তের অনুরোধ",
    Compatibility: "সামঞ্জস্যতা",
    Transparency: "স্বচ্ছতা ও হিসাব",
    "Blood campaigns & donor list": "রক্তদান ক্যাম্পেইন ও দাতা তালিকা",
  },
  "components/RequestCard": {
    "Needed by": "প্রয়োজনের তারিখ",
  },
  "components/RequesterCard": {
    "Request details": "অনুরোধের বিস্তারিত",
  },
};
