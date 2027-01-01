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
  "Active blood requests": "সক্রিয় রক্তের অনুরোধ",
  "Urgent or critical": "জরুরি বা প্রাণসংকট",
  "Matching requests": "সম্ভাব্য মিলিয়ে অনুরোধ",
  "Updated live": "সচেতন আপডেট",
  "Filter by facility type": "প্রতিষ্ঠানের ধরন দিয়ে ফিল্টার",
  "Blood group and area": "রক্তের গ্রুপ ও এলাকা",
  "List unavailable right now": "তালিকা এখন দেখা যাচ্ছে না",
  "Donation steps": "দানের ধাপ",
  "Public preview": "পাবলিক প্রিভিউ",
  "Note": "বিবরণ",
  "Reminder": "স্মরণী",
  "Could not post": "জমা দেওয়া হয়নি",
  "Treat as public": "পাবলিক হিসেবে ধরুন",
  "Please fix": "অপরিবর্তন করুন",
  "The contact mobile is never shown publicly — people reach you through the request link.":
    "যোগাযোগের মোবাইল কখনো পাবলিকভাবে দেখা যায় না — অনুরোধের লিংক থেকেই করবেন যোগাযোগ।",
  "I'm on it": "আমি দেখছি",
  "You are handling this": "আপনি দেখছেন",
  "Handled by:": "দেখছেন:",
  "Nobody has taken this yet": "এখনো কেউ দায়িত্ব নেননি",
  "Hand it back": "দায়িত্ব ছেড়ে দিন",
  "View details": "বিস্তারিত দেখুন",
  "There are no active blood requests right now.": "এখন কোনো সক্রিয় রক্তের অনুরোধ নেই।",
  "The request list could not be loaded.": "অনুরোধের তালিকা লোড করা যায়নি।",
  "Someone else has already taken this request.": "অন্য একজন আগেই এই অনুরোধের দায়িত্ব নিয়েছেন।",
  "This request is no longer active.": "অনুরোধটি আর সক্রিয় নেই।",
  "My dues": "আমার চাঁদা",
  "Open dashboard": "ড্যাশবোর্ড খুলুন",
  "Register as a donor": "দাতা হিসেবে নিবন্ধন করুন",
  "Sign in for your dashboard and dues. Staff tools are available only with the required permissions.": "ড্যাশবোর্ড ও চাঁদার হিসাব দেখতে লগইন করুন। প্রয়োজনীয় অনুমতি থাকলেই অফিসের টুল ব্যবহার করা যায়।",
  "Member and office work": "সদস্য ও অফিসের কাজ",
  "Check donation eligibility and register your interest. Registration does not guarantee a match or disclose your phone number publicly.": "রক্তদানের যোগ্যতা যাচাই করে আগ্রহ নিবন্ধন করুন। নিবন্ধন মানেই মিল পাওয়া নিশ্চিত নয়, আর আপনার ফোন নম্বর প্রকাশ্যে দেখানো হয় না।",
  "I want to donate blood": "রক্ত দিতে চাই",
  "Post a blood request, then keep its link to check the status. For urgent care, contact a hospital directly.": "রক্তের অনুরোধ দিন, এরপর অবস্থা দেখতে অনুরোধের লিংকটি রাখুন। জরুরি চিকিৎসার জন্য সরাসরি হাসপাতালে যোগাযোগ করুন।",
  "I need blood": "রক্ত দরকার",
  "Does your patient need blood? Share here": "রোগীর জন্য রক্ত লাগবে? এখানে জানান",
  "No internet connection — pages may not load. Check your connection and try again.": "ইন্টারনেট নেই — পেজ লোড নাও হতে পারে। সংযোগ দেখে আবার চেষ্টা করুন।",
  "Search questions": "প্রশ্ন খুঁজুন",
  "No matching question — try different words": "কোনো প্রশ্ন মিলল না — অন্য শব্দে চেষ্টা করুন",
  "Call to join": "কল করে যোগ দিন",
  "Choose your next step": "আপনার পরবর্তী কাজ বেছে নিন",
  "Blood-group counts are temporarily unavailable. The total above is still available.": "গ্রুপভিত্তিক সংখ্যা আপাতত লোড করা যায়নি। উপরে মোট সংখ্যা দেওয়া আছে।",
  "Organizations could not be loaded. Please try again.": "সংগঠনের তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।",
  "Campaigns could not be loaded. Please try again.": "ক্যাম্পেইন লোড করা যায়নি। আবার চেষ্টা করুন।",
// ---- phase11: ক্যাম্পেইন, খাতার বদলে দাতা-তালিকা, নম্বর-প্রকাশ ----
  "Approved":
    "অনুমোদন হয়েছে",
  "Open this link to see the number once approved (it stays visible for 3 minutes):":
    "অনুমোদনের পর নম্বর দেখতে এই লিংকটি খুলুন (৩ মিনিট দেখা যাবে):",
  "Send request":
    "অনুরোধ পাঠান",
  "The request could not be sent. Please try again.":
    "অনুরোধ পাঠানো যায়নি। আবার চেষ্টা করুন।",
  "Your request has been sent. One of us will call to verify before approving.":
    "অনুরোধ পাঠানো হয়েছে। আমাদের একজন ফোন করে যাচাই করে অনুমোদন দেবেন।",
  "The request was declined.":
    "অনুরোধটি না নিয়ে বাতিল করা হয়েছে।",
  "Request declined":
    "অনুরোধটি নেওয়া হয়নি",
  "Tap to see the status":
    "অবস্থা দেখতে চাপুন",
  "Update":
    "আপডেট করুন",
  "Your request has arrived. One of us will call to verify before approving.":
    "আপনার অনুরোধ পৌঁছেছে। আমাদের একজন ফোন করে যাচাই করে অনুমোদন দেবেন।",
  "Too many requests from your number. Please try again in an hour.":
    "আপনার নম্বর থেকে অনেকবার অনুরোধ গেছে। এক ঘণ্টা পরে আবার চেষ্টা করুন।",
  "Your requests":
    "আপনার পাঠানো অনুরোধ",
  "Your phone number":
    "আপনার ফোন নম্বর",
  "Send a new request":
    "আবার অনুরোধ করুন",
  "One of us will call to verify; once approved the number is visible for 3 minutes.":
    "আমাদের একজন ফোন করে যাচাই করবেন; অনুমোদনের পর ৩ মিনিটের জন্য নম্বরটি দেখা যাবে।",
  "Upazila / area":
    "উপজেলা / এলাকা",
  "change it in the form above":
    "উপরের ফর্মে বদলান",
  "Decline this request?":
    "এই অনুরোধটি না নিয়ে বাতিল করবেন?",
  "Remove this campaign? Its donor list and requests stay as they are.":
    "এই ক্যাম্পেইনটি সরিয়ে ফেলবেন? তালিকা ও অনুরোধ অটুট থাকবে।",
  "This list replaces the paper khata — the people listed at our campaigns. Numbers stay half-hidden; if you need one, send a request and one of us will call to verify and open it.":
    "এই তালিকা কাগজের খাতার বদলে — ক্যাম্পেইনে যাঁদের নাম তোলা হয়েছে। নম্বর আধা ঢাকা থাকে; প্রয়োজন হলে অনুরোধ দিলে আমাদের একজন ফোন করে যাচাই করে নম্বরটি খুলে দেন।",
  "Nothing in this list yet.":
    "এই তালিকায় কিছু নেই।",
  "Remove this name from the list?":
    "এই নামটি তালিকা থেকে সরাবেন?",
  "No new requests right now.":
    "এই মুহূর্তে কোনো নতুন অনুরোধ নেই।",
  "This link could not be found":
    "এই লিংকটি খুঁজে পাওয়া গেল না",
  "No name matches these filters.":
    "এই শর্তে কোনো নাম পাওয়া যায়নি।",
  "Many names at once":
    "একসাথে অনেক নাম",
  "Running now":
    "এখন চলছে",
  "No campaign yet — add the first one with the form above.":
    "এখনো কোনো ক্যাম্পেইন নেই — উপরের ফর্ম দিয়ে প্রথমটি যোগ করুন।",
  "Area not given":
    "এলাকা লেখা নেই",
  "Show on the website":
    "ওয়েবসাইটে দেখান",
  "When and where we are collecting blood":
    "কখন কোথায় রক্তদান কর্মসূচি",
  "Actions":
    "কাজ",
  "Why it is needed (optional)":
    "কেন দরকার (ঐচ্ছিক)",
  "Which campaign's list":
    "কোন ক্যাম্পেইনের তালিকা",
  "Not part of a campaign (general list)":
    "কোনো ক্যাম্পেইনের নয় (সাধারণ তালিকা)",
  "No names yet.":
    "কোনো নাম নেই।",
  "No valid line was found. Give a name and number on every line.":
    "কোনো সঠিক লাইন পাওয়া যায়নি। প্রতিটি লাইনে নাম ও নম্বর দিন।",
  "By campaign":
    "ক্যাম্পেইন অনুযায়ী",
  "Campaign updated.":
    "ক্যাম্পেইন আপডেট হয়েছে।",
  "Campaign running":
    "ক্যাম্পেইন চলছে",
  "Campaign added.":
    "ক্যাম্পেইন যোগ হয়েছে।",
  "Edit campaign":
    "ক্যাম্পেইন সম্পাদনা",
  "Campaign removed.":
    "ক্যাম্পেইন সরানো হয়েছে।",
  "Campaigns":
    "ক্যাম্পেইন",
  "People who offered to donate at our campaigns":
    "ক্যাম্পেইনে যাঁরা রক্তদানে আগ্রহী",
  "Campaign name *":
    "ক্যাম্পেইনের নাম *",
  "From the khata, in one go":
    "খাতা থেকে একসাথে",
  "Enter the names and numbers from the khata here. The list is searchable on the website, but numbers stay half-hidden; anyone who asks gets one for 3 minutes after approval.":
    "খাতার নাম-নম্বর এখানে তুলুন। ওয়েবসাইটে সবার জন্য খোঁজা যাবে — তবে নম্বর আধা ঢাকা থাকবে; কেউ চাইলে অনুমোদনের পর ৩ মিনিটের জন্য পাবেন।",
  "Running":
    "চলছে",
  "List updated.":
    "তালিকা আপডেট হয়েছে।",
  "Fetching the list…":
    "তালিকা আসছে…",
  "Edit entry":
    "তালিকা সম্পাদনা",
  "Names on the list":
    "তালিকায় নাম",
  "Donor added.":
    "দাতা যোগ হয়েছে।",
  "Donor roster (instead of the khata)":
    "দাতা-তালিকা (খাতার বদলে)",
  "Donor roster":
    "দাতা-তালিকা",
  "Back to the donor roster":
    "দাতা-তালিকায় ফিরে যান",
  "Introduce yourself before calling the donor. Do not publish or share this number.":
    "দাতাকে ফোন করার আগে নিজের পরিচয় দিন। ফোন নম্বরটি কোথাও প্রকাশ বা শেয়ার করবেন না।",
  "Number requests arrive here. Call and confirm first, then approve — after that the person sees the number for only":
    "দাতার নম্বর চাইলে অনুরোধ এখানে আসে। ফোন করে কথা বলে নিশ্চিত হয়ে অনুমোদন দিন — এরপর তিনি কেবল",
  "Enter the donor's name.":
    "দাতার নাম লিখুন।",
  "Checking…":
    "দেখা হচ্ছে…",
  "Decline":
    "দেব না",
  "Type":
    "ধরন",
  "New campaign":
    "নতুন ক্যাম্পেইন",
  "New donor":
    "নতুন দাতা",
  "Number open":
    "নম্বর খোলা আছে",
  "Ask for the number":
    "নম্বর চাই",
  "Request a donor number":
    "নম্বর চাওয়ার অনুরোধ",
  "Time to view the number is over":
    "নম্বর দেখার সময় শেষ",
  "Number":
    "নম্বর",
  "Number requests":
    "নম্বরের অনুরোধ",
  "Name or area":
    "নাম বা এলাকা",
  "Name, number or area":
    "নাম, নম্বর বা এলাকা",
  "Enter your own name.":
    "নিজের নাম লিখুন।",
  "One person per line: name, number, group (optional), area (optional) — separated by commas.":
    "প্রতি লাইনে একজন: নাম, নম্বর, গ্রুপ (ঐচ্ছিক), এলাকা (ঐচ্ছিক) — কমা দিয়ে আলাদা করে।",
  "Every campaign's start and end time is listed here. While one is running it also appears at the top of the site, so nobody misses it.":
    "প্রতিটি ক্যাম্পেইনের শুরু ও শেষের সময় এখানেই থাকে। কোনোটি চলার সময় সাইটের উপরে আলাদা করে দেখানো হয়, যাতে কেউ হাতছাড়া না করেন।",
  "Phone number *":
    "ফোন নম্বর *",
  "Time left":
    "বাকি সময়",
  "Got it":
    "বুঝেছি",
  "minutes.":
    "মিনিটের জন্য নম্বরটি দেখতে পাবেন।",
  "Showing":
    "মোট দেখানো হচ্ছে",
  "The request was not approved after verification. For an urgent need, call our hotline.":
    "যাচাইয়ের পর অনুরোধটি অনুমোদন করা হয়নি। জরুরি প্রয়োজনে আমাদের হটলাইনে ফোন করুন।",
  "Requested by":
    "যিনি চাইছেন",
  "Blood group (if known)":
    "রক্তের গ্রুপ (জানা থাকলে)",
  "The link may be wrong, or the request was removed. You can send a new request from the list.":
    "লিংকটি ভুল হতে পারে, অথবা অনুরোধটি মুছে ফেলা হয়েছে। তালিকা থেকে আবার অনুরোধ করতে পারেন।",
  "You are seeing only this campaign's list.":
    "শুধু এই ক্যাম্পেইনের তালিকা দেখছেন।",
  "Starts *":
    "শুরু *",
  "Set the start and end times — the site shows “campaign running” on its own, and clears it when the time is over.":
    "শুরু ও শেষের সময় দিন — সময় হলে সাইটে নিজেই “ক্যাম্পেইন চলছে” দেখাবে, শেষ হলে মিলিয়ে যাবে।",
  "Give both the start and the end time.":
    "শুরুর ও শেষের সময় দুটোই দিন।",
  "Ends *":
    "শেষ *",
  "Finished":
    "শেষ হয়েছে",
  "Ended":
    "শেষ",
  "The end time must be after the start time.":
    "শেষের সময় শুরুর সময়ের পরে হতে হবে।",
  "Enter a valid phone number.":
    "সঠিক ফোন নম্বর লিখুন।",
  "Everyone's list":
    "সবার তালিকা",
  "Time over":
    "সময় শেষ",
  "Remove":
    "সরান",
  "Removed.":
    "সরানো হয়েছে।",
  "General list":
    "সাধারণ তালিকা",
  "Place / venue":
    "স্থান / ভেন্যু",
  "About us": "আমাদের সম্পর্কে",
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
  "Choose a blood group": "রক্তের গ্রুপ বেছে নিন",
  // সংখ্যাটা গতিশীল, তাই অভিধানে শুধু শেষাংশ — কল-সাইটে
  // `${সংখ্যা} ${tr("donors found")}`
  "donor found": "জন দাতা পাওয়া গেছে",
  "donors found": "জন দাতা পাওয়া গেছে",
  "No donors match these filters": "এই ফিল্টারে কোনো দাতা পাওয়া যায়নি",
  "Try changing a blood group or location.": "রক্তের গ্রুপ বা এলাকা বদলে আবার দেখুন।",
  "No donor records are currently listed": "বর্তমানে কোনো দাতা-রেকর্ড তালিকাভুক্ত নেই",
  "No donor has agreed to be listed publicly yet": "এখনো কোনো দাতা প্রকাশ্যে তালিকাভুক্ত হতে সম্মতি দেননি",
  "The society has registered donors, but names are only listed with each donor's written consent — so this public list can stay empty. Use “Request blood” to reach the blood desk.":
    "সংগঠনে নিবন্ধিত দাতা আছেন, কিন্তু প্রত্যেকের লিখিত সম্মতি ছাড়া নাম প্রকাশ করা হয় না — তাই এই প্রকাশ্য তালিকা খালি থাকতে পারে। রক্তের প্রয়োজনে “রক্তের অনুরোধ” দিয়ে ব্লাড ডেস্কে যোগাযোগ করুন।",
  Notifications: "বিজ্ঞপ্তি",
  "Not everyone listed is free to donate right now — confirm by phone before you rely on it.":
    "তালিকায় থাকা সবার পক্ষে এখনই রক্ত দেওয়া সম্ভব নাও হতে পারে — আগে ফোনে নিশ্চিত হয়ে নিন।",
  "All events": "সব কর্মসূচি",
  "An optional last donation date helps estimate when you may be eligible again.":
    "সর্বশেষ রক্তদানের তারিখ দিলে পরবর্তীবার কবে দিতে পারবেন তা বোঝা সহজ হবে।",
  "Any district": "যেকোনো জেলা",
  "Area or neighborhood (optional)": "এলাকা বা মহল্লা (ঐচ্ছিক)",
  "Ask about blood, donors & emergencies • / for shortcuts":
    "রক্ত, দাতা, জরুরি সেবা নিয়ে প্রশ্ন করুন • / দিয়ে শর্টকাট",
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
  "Quick actions": "হটকে অ্যাকশন",
  "Services": "সেবা",
  "Find a service, page or group…": "সেবা, পেজ বা গ্রুপ খুঁজুন…",
  "Blood group *": "রক্তের গ্রুপ *",
  "Blood request results": "রক্তের অনুরোধের ফলাফল",
  "Blood request views": "রক্তের অনুরোধের ভিউ",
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
  "O-negative is sometimes called a universal donor in simplified charts — but that is not a rule for every case. The blood bank decides what suits a particular patient.":
    "সরলীকৃত ছকে O−-কে অনেক সময় ‘সর্বজনীন দাতা’ বলা হয়; তবে এটি সব ক্ষেত্রে নিয়ম নয় — নির্দিষ্ট রোগীর জন্য উপযুক্ততা ঠিক করে ব্লাড ব্যাংক।",
  "This check is not medical advice or clearance; the blood-donation centre makes the final eligibility decision.":
    "এই পরীক্ষা চিকিৎসা-পরামর্শ বা ছাড়পত্র নয়; চূড়ান্ত যোগ্যতা ঠিক করে রক্তদান কেন্দ্র।",
  "What do I need to register as a donor?":
    "রক্তদাতা হিসেবে নিবন্ধন করতে কী লাগে?",
  "Your name, blood group, district and upazila, and a phone number — that is all. You decide whether your details appear in the public list, and your phone number never does.":
    "নাম, রক্তের গ্রুপ, জেলা ও উপজেলা আর একটি ফোন নম্বর — এই চারটি তথ্যই যথেষ্ট। আপনি নিজেই বেছে নেবেন আপনার তথ্য প্রকাশ্য তালিকায় দেখা যাবে কি না; ফোন নম্বর সেখানে কখনো দেখানো হয় না।",
  "What is the age limit for donating blood?":
    "রক্ত দিতে বয়সের সীমা কত?",
  "Eligibility depends on your health, local rules and the screening at the blood centre. This site does not decide eligibility — please talk to the blood centre or a doctor before donating.":
    "রক্তদানের যোগ্যতা নির্ভর করে আপনার স্বাস্থ্য, স্থানীয় নিয়ম ও রক্তকেন্দ্রের পরীক্ষার ওপর। এই সাইট যোগ্যতা ঠিক করে না; রক্ত দেওয়ার আগে রক্তকেন্দ্র বা চিকিৎসকের সঙ্গে কথা বলুন।",
  "How often can I donate blood?":
    "কতদিন পর পর রক্ত দেওয়া যায়?",
  "The right interval depends on your health and the centre's rules. Tell the blood centre when you last donated and follow their advice.":
    "পরবর্তী দানের উপযুক্ত সময় ব্যক্তির স্বাস্থ্য ও রক্তকেন্দ্রের নীতির ওপর নির্ভর করে। শেষ দানের তারিখসহ রক্তকেন্দ্র বা চিকিৎসকের কাছ থেকে পরামর্শ নিন; এখানে নির্দিষ্ট বিরতির নির্দেশনা দেওয়া হচ্ছে না।",
  "How do I ask for blood in an emergency?":
    "জরুরি রক্ত লাগলে কীভাবে অনুরোধ করব?",
  "Post a request on the “Need blood?” page with only the necessary details — some of it appears in the public list. For a life-threatening emergency, contact the hospital or blood bank directly.":
    "'রক্ত লাগবে?' পেজে শুধু প্রয়োজনীয় তথ্য দিয়ে অনুরোধ জমা দিন; অনুরোধের কিছু তথ্য প্রকাশ্য তালিকায় দেখা যেতে পারে। সাড়া নিশ্চিত নয়—জরুরি অবস্থায় হাসপাতাল বা ব্লাড ব্যাংকের সঙ্গে সরাসরি যোগাযোগ করুন।",
  "Is my information safe?":
    "আমার তথ্য কি নিরাপদ?",
  "Your phone number is never published, and only authorised volunteers see your details. Read the privacy policy to see exactly what we collect, and never submit more than is needed.":
    "এই FAQ থেকে তথ্যের নিরাপত্তা যাচাই করা যায় না। কী তথ্য সংগ্রহ ও ব্যবহার হয় জানতে গোপনীয়তা নীতি পড়ুন এবং ফর্মে প্রয়োজনের অতিরিক্ত বা সংবেদনশীল তথ্য দেবেন না।",
  "Is this service free?":
    "এই পরিষেবা কি ফ্রি?",
  "Yes, completely free. You never pay to find a donor or to post a request. If anyone asks you for money, tell us.":
    "হ্যাঁ, সম্পূর্ণ ফ্রি। রক্তদাতা খোঁজা বা রক্তের অনুরোধ জানানোর জন্য কোনো টাকা লাগে না। কেউ টাকা চাইলে আমাদের জানান।",

  "The society has registered donors, but a name appears here only with that donor's consent — so this public list can stay empty. Use “Request blood” to reach the blood desk.":
    "সংগঠনে দাতা নিবন্ধিত আছেন, তবে প্রত্যেকের নাম এখানে দেখা যায় কেবল তাঁর সম্মতিতে — তাই এই প্রকাশ্য তালিকা খালি থাকতে পারে। “রক্তের অনুরোধ” দিয়ে আমাদের সঙ্গে যোগাযোগ করুন।",
  "donors registered": "জন নিবন্ধিত দাতা",
  Donor: "দাতা",
  "Donors by blood group": "গ্রুপ অনুযায়ী দাতা",
  "Donor records marked available by blood group": "রক্তের গ্রুপভিত্তিক উপলভ্য হিসেবে চিহ্নিত দাতা-রেকর্ড",
  "Requests marked completed": "সম্পন্ন হিসেবে চিহ্নিত অনুরোধ",
  Email: "ইমেইল",
  "Emergency numbers": "জরুরি নম্বর",
  "Enter a valid Bangladesh mobile number.":
    "সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন।",
  "Enter at least 2 characters.": "কমপক্ষে ২টি অক্ষর লিখুন।",
  "Enter between 1 and 10 units.": "১ থেকে ১০ ইউনিটের মধ্যে লিখুন।",
  "Enter your name.": "আপনার নাম লিখুন।",
  "Entries appear here once the cashier publishes them.":
    "ক্যাশিয়ার হিসাব প্রকাশ করলে এখানে দেখা যাবে।",
  Events: "কর্মসূচি",
  "Events & Programs": "ইভেন্ট ও কর্মসূচি",
  Expense: "ব্যয়",
  "Experiences from our community": "আপনাদের অভিজ্ঞতা",
  FAQ: "সাধারণ প্রশ্ন",
  Female: "নারী",
  "Fields marked with * are required. Your phone number is never shown in the public donor listing.":
    "* চিহ্নিত তথ্যগুলো আবশ্যক। আপনার ফোন নম্বর প্রকাশ্য দাতা তালিকায় কখনো দেখানো হয় না।",
  "Filter blood requests": "রক্তের অনুরোধ ফিল্টার",
  Find: "খুঁজুন",
  "Find a donor": "রক্তদাতা খুঁজুন",
  "Find a request": "অনুরোধ খুঁজুন",
  "Find matching donors": "মিল থাকা রক্তদাতা খুঁজুন",
  "For donors": "দাতার জন্য",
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
  "Enter the hemoglobin value.": "হিমোগ্লোবিনের মান লিখুন।",
  "Enter an age from 0 to 120.": "০ থেকে ১২০-এর মধ্যে বয়স লিখুন।",
  Hospital: "হাসপাতাল",
  "Hospital *": "হাসপাতাল *",
  "How Support May Help": "সহায়তা কীভাবে কাজে লাগতে পারে",
  "How the team can reach you": "আপনার সাথে যোগাযোগ",
  "Humanitarian initiative": "মানবিক উদ্যোগ",
  "I agree to list only my name, blood group, district and upazila publicly.":
    "আমি শুধু আমার নাম, রক্তের গ্রুপ, জেলা ও উপজেলা প্রকাশ্য তালিকায় দেখাতে সম্মতি দিচ্ছি।",
  "I am currently available to donate blood.":
    "আমি বর্তমানে রক্তদানে প্রস্তুত আছি।",
  "I can help with blood requests, finding donors, registration, donations, and more. Type / for shortcuts or ask me anything!":
    "আমি রক্ত চাওয়া, দাতা খোঁজা, নিবন্ধন, ডোনেশন ইত্যাদিতে সাহায্য করি। / দিয়ে শর্টকাট বা যা খুশি জিজ্ঞাসা করুন!",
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
  "Live requests": "লাইভ অনুরোধ",
  "Loading requests": "অনুরোধ লোড হচ্ছে",
  "Loading requests…": "অনুরোধ লোড হচ্ছে…",
  Location: "স্থান",
  Low: "কম",
  "Main navigation": "মূল নেভিগেশন",
  Male: "পুরুষ",
  "Mark this request as fulfilled": "অনুরোধটি সম্পন্ন হিসেবে দেখাবে",
  Media: "মিডিয়া",
  "Media Coverage": "মিডিয়া কভারেজ",
  "Member names and dues, donor contact details, private notes, voucher images and the person who recorded an entry. Totals include dues income without naming who paid.":
    "সদস্যের নাম ও চাঁদার ব্যক্তিগত হিসাব, দাতার যোগাযোগ, অভ্যন্তরীণ নোট, ভাউচারের ছবি বা এন্ট্রি কে করেছেন — কিছুই প্রকাশ করা হয় না। চাঁদার মোট আয় সামগ্রিকভাবে অন্তর্ভুক্ত, কিন্তু কে কত দিয়েছেন তা নয়।",
  "Message *": "বার্তা *",
  "Mobile number *": "মোবাইল নম্বর *",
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
  "Blood and date": "রক্ত ও তারিখ",
  "Type the first letters — hospitals we know appear as suggestions.":
    "হাসপাতালের নামের প্রথম অক্ষর লিখুন — চেনা হাসপাতাল সুপারিশে আসবে।",
  "No report yet? The hospital can check it — ask them before you submit.":
    "রিপোর্ট নেই? হাসপাতালেই পরীক্ষা করা যায় — জমা দেওয়ার আগে জেনে নিন।",
  "Patient gender (optional)": "রোগীর লিঙ্গ (ঐচ্ছিক)",
  "Patient name": "রোগীর নাম",
  "Patient name *": "রোগীর নাম *",
  "Patient, hospital, area": "রোগী, হাসপাতাল, এলাকা",
  "Patients Helped": "সাহায্যপ্রাপ্ত রোগী",
  "Patients helped": "সাহায্যপ্রাপ্ত রোগী",
  Phone: "ফোন",
  Plasma: "প্লাজমা",
  Platelets: "প্লেটলেট",
  "Please choose an option.": "অনুগ্রহ করে একটি অপশন বেছে নিন।",
  "Please refresh the page.": "পেজটি রিফ্রেশ করুন।",
  "Please review the highlighted fields.":
    "চিহ্নিত তথ্যগুলো যাচাই করে ঠিক করুন।",
  "Please try again in a moment.": "একটু পরে আবার চেষ্টা করুন।",
  "Posting…": "পোস্ট হচ্ছে…",
  "Posting a request adds the patient's name, hospital and your note to the public list.":
    "অনুরোধ পোস্ট করলে রোগীর নাম, হাসপাতাল ও আপনার নোট প্রকাশ্য তালিকায় যোগ হয়।",
  "Prefer not to say": "উল্লেখ করতে চাই না",
  Previous: "আগের পৃষ্ঠা",
  "Previous year": "আগের বছর",
  Privacy: "গোপনীয়তা",
  "Privacy policy →": "গোপনীয়তা নীতি →",
  "Public request listings": "প্রকাশ্য অনুরোধের তালিকা",
  "Your request appears publicly with the patient's name, the contact name and your note. Provide only what is needed, and never put phone numbers or private medical details in the note.":
    "আপনার অনুরোধে রোগীর নাম, যোগাযোগকারীর নাম ও আপনার লেখা নোট প্রকাশ্যে দেখা যায়। শুধু প্রয়োজনীয় তথ্য দিন, আর নোটে কখনো ফোন নম্বর বা ব্যক্তিগত চিকিৎসা-তথ্য লিখবেন না।",
  "Public listing is optional in this form": "এই ফর্মে প্রকাশ্য তালিকা ঐচ্ছিক",
  "Public donor listing": "প্রকাশ্য দাতা তালিকা",
  "Public listing preference": "প্রকাশ্য তালিকার পছন্দ",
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
  "By blood group": "রক্তের গ্রুপ অনুযায়ী",
  "Request result pages": "অনুরোধের ফলাফলের পৃষ্ঠা",
  "Request status timeline": "অনুরোধের অবস্থা",
  "Request submitted": "অনুরোধ জমা হয়েছে",
  "Requests could not be loaded": "অনুরোধের তালিকা আনা যায়নি",
  Required: "দিন",
  "SOS message": "SOS মেসেজ",
  "Search name or place": "নাম বা এলাকা দিয়ে খুঁজুন",
  "See all": "সব দেখুন",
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
    "আপনার অনুরোধ প্রকাশ্য তালিকায় দেখা যেতে পারে — তাই সংবেদনশীল তথ্য শেয়ার করা এড়িয়ে চলুন।",
  "Treat request details as public: the patient's name, the contact name and your note are visible to everyone. Submit only what is necessary and never put phone numbers, private medical details or other sensitive information in the note.":
    "অনুরোধের তথ্য প্রকাশ্য ধরে নিন — রোগীর নাম, যোগাযোগকারীর নাম ও আপনার নোট সবার দেখার জন্য থাকে। শুধু প্রয়োজনীয় তথ্য দিন, আর নোটে কখনো ফোন নম্বর, ব্যক্তিগত চিকিৎসা-তথ্য বা অন্য সংবেদনশীল তথ্য লিখবেন না।",
  "The request will stay live. We will ask again tomorrow.":
    "অনুরোধটি লাইভ থাকবে। আগামীকাল আবার জানতে চাইব।",
  "The society": "সংগঠন",
  "This note may be visible publicly. Do not include phone numbers or private medical details.":
    "এই বিবরণ প্রকাশ্য তালিকায় দেখা যেতে পারে। ফোন নম্বর বা ব্যক্তিগত চিকিৎসা-তথ্য লিখবেন না।",
  "This notice is visible only on the browser used to post the request.":
    "এই নোটিশটি শুধু যে ব্রাউজার থেকে অনুরোধ করা হয়েছিল সেখানেই দেখা যায়।",
  "The public request list never shows your phone number; the call and WhatsApp buttons use the number you enter here. Use one you are happy to be contacted on.":
    "প্রকাশ্য অনুরোধ তালিকায় আপনার ফোন নম্বর দেখা যায় না; কল ও WhatsApp বোতাম আপনার দেওয়া নম্বরই ব্যবহার করে। যে নম্বরে যোগাযোগ করতে সম্মত, সেটিই দিন।",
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
  Voice: "ভয়েস",
  "Voice input not supported in this browser.":
    "এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয়।",
  "Voice settings": "ভয়েস সেটিংস",
  "Voluntary society": "স্বেচ্ছাসেবী সংগঠন",
  Volunteer: "স্বেচ্ছাসেবক",
  Volunteers: "স্বেচ্ছাসেবক",
  "Want to support us directly?": "সরাসরি সহযোগিতা করতে চান?",
  "We couldn't post the request. Please try again.":
    "অনুরোধটি পোস্ট করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।",
  "What Your Support May Help With": "আপনার সহায়তায় যে কাজগুলো হতে পারে",
  "Where can you donate?": "কোথায় রক্ত দিতে পারবেন?",
  "Where the money goes": "আমাদের হিসাব, সবার সামনে",
  "Where the press has covered our work.":
    "বিভিন্ন গণমাধ্যমে আমাদের কার্যক্রমের প্রতিবেদন।",
  "Whole blood": "সম্পূর্ণ রক্ত",
  "Yes, we received blood": "হ্যাঁ, রক্ত পেয়েছি",
  "You're welcome! 🤍 Donate blood, save lives.":
    "আপনাকেও ধন্যবাদ! 🤍 রক্ত দিন, জীবন বাঁচান।",
  "Your details": "আপনার তথ্য",
  "Phone numbers are never published in the donor listing; only authorised volunteers can see them.":
    "দাতা-তালিকায় ফোন নম্বর কখনো প্রকাশ করা হয় না; কেবল অনুমতিপ্রাপ্ত স্বেচ্ছাসেবকেরা তা দেখেন।",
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
  "How monthly dues are counted": "মাসিক চাঁদা কীভাবে হিসাব হয়",
  "See my dues →": "আমার চাঁদা দেখুন →",
  "My receipts →": "আমার রসিদ →",
  "Print and verify": "প্রিন্ট ও যাচাই",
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
  "Dues screen": "চাঁদার পর্দা",
  "Name, receipt or voucher no…": "নাম, রসিদ বা ভাউচার নং…",
  "Search receipts": "রসিদ খুঁজুন",
  "No unpaid months were found in the loaded records.":
    "লোড করা রেকর্ডে কোনো অপরিশোধিত মাস পাওয়া যায়নি।",
  "Nothing found": "কিছু পাওয়া যায়নি",
  "Try another name, receipt code or year.": "অন্য নাম, রসিদ কোড বা বছর দিয়ে খুঁজুন।",
  "Go to the dues screen": "চাঁদার পর্দায় যান",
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
  "No requests marked active are listed right now":
    "এই মুহূর্তে সক্রিয় হিসেবে চিহ্নিত কোনো অনুরোধ তালিকাভুক্ত নেই",
  "The website accepted your request submission":
    "ওয়েবসাইটে আপনার অনুরোধ জমা হয়েছে",
  "If this browser keeps the reminder, it checks while you use the site. It may ask after 6 p.m. local time on the needed date, but not before 12 hours after submission. Choosing “still looking” schedules another check about 24 hours later; dismissing snoozes it for 6 hours. No SMS is sent, and the reminder does not confirm the request status.":
    "এই ব্রাউজারে রিমাইন্ডার থাকলে সাইট ব্যবহার করার সময় এটি পরীক্ষা করা হয়। প্রয়োজনের তারিখে এই ডিভাইসের স্থানীয় সময় সন্ধ্যা ৬টার পর, তবে জমা দেওয়ার অন্তত ১২ ঘণ্টা পরে জানতে চাইতে পারে। “এখনও খুঁজছি” বাছলে প্রায় ২৪ ঘণ্টা পরে আবার পরীক্ষা হয়; বন্ধ করলে ৬ ঘণ্টার জন্য স্থগিত থাকে। SMS পাঠানো হয় না, আর রিমাইন্ডার অনুরোধের অবস্থা নিশ্চিত করে না।",
  "A contact number is required for this form. Please do not add sensitive details beyond it.":
    "এই ফর্মে যোগাযোগের নম্বর আবশ্যক। এর বাইরে সংবেদনশীল তথ্য যোগ করবেন না।",
  "This is a request record listed on the site. Details, status, and contact access may be outdated or unavailable; donor availability and response are not guaranteed. For urgent needs, contact a hospital or blood bank directly.":
    "এটি সাইটে তালিকাভুক্ত অনুরোধের রেকর্ড। তথ্য, অবস্থা বা যোগাযোগের সুযোগ পুরোনো বা অনুপলভ্য হতে পারে; দাতা পাওয়া বা সাড়া নিশ্চিত নয়। জরুরি প্রয়োজনে সরাসরি হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করুন।",
  "Marked active": "সক্রিয় হিসেবে চিহ্নিত",
  "Marked completed": "সম্পন্ন হিসেবে চিহ্নিত",
  "Listed as needing blood": "রক্তের প্রয়োজন হিসেবে তালিকাভুক্ত",
  "request records are marked active on this site — view →":
    "এই সাইটে সক্রিয় হিসেবে চিহ্নিত অনুরোধের রেকর্ড — দেখুন →",
  "Search for a request record": "অনুরোধের রেকর্ড খুঁজুন",
  "This page shows site-listed status only; details may be outdated, and a completed mark does not confirm blood receipt or patient outcome.":
    "এই পৃষ্ঠায় শুধু সাইটে থাকা অবস্থা দেখানো হয়; তথ্য পুরোনো হতে পারে, আর সম্পন্ন হিসেবে চিহ্নিত হওয়া রক্ত পাওয়া বা রোগীর ফল নিশ্চিত করে না।",
  "Search by patient name, hospital, or request ID. Phone search is not available here; this does not verify other privacy filters.":
    "রোগীর নাম, হাসপাতাল বা অনুরোধ আইডি দিয়ে খুঁজুন। ফোন নম্বর দিয়ে এখানে খোঁজা যায় না।",
  "No matching request record was found": "মিল থাকা অনুরোধের রেকর্ড পাওয়া যায়নি",
  "Search results may be incomplete or delayed; no match does not mean no one needs blood. For urgent needs, contact a hospital or blood bank.":
    "খোঁজের ফল অসম্পূর্ণ বা দেরিতে আসতে পারে; কোনো ফল না থাকা মানে কারও রক্তের প্রয়োজন নেই—এমন নয়। জরুরি প্রয়োজনে হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করুন।",
  "Choose a group to view a simplified ABO/Rh red-cell chart. It is general educational information, not a compatibility decision for a specific patient; a hospital or blood bank determines suitability and required testing.":
    "সরলীকৃত ABO/Rh ছক দেখতে গ্রুপ বেছে নিন। এটি সাধারণ ধারণার জন্য, কোনো নির্দিষ্ট রোগীর সিদ্ধান্ত নয়; কোন রক্ত মিলবে তা হাসপাতাল বা ব্লাড ব্যাংকের পরীক্ষাতেই ঠিক হয়।",
  "O− in simplified red-cell charts": "সরলীকৃত ছকে O−",
  "O− is often called a universal red-cell donor in simplified ABO/Rh charts; this is not a blanket transfusion rule. A blood bank must assess the specific patient and product.":
    "সরলীকৃত ছকে O−-কে অনেক সময় ‘সর্বজনীন দাতা’ বলা হয়; তবে এটি সব ক্ষেত্রে নিয়ম নয়। নির্দিষ্ট রোগীর জন্য কোন রক্ত উপযুক্ত, তা ব্লাড ব্যাংকই ঠিক করে।",
  "AB+ in simplified red-cell charts": "সরলীকৃত ছকে AB+",
  "AB+ is shown as able to receive red cells from all listed ABO/Rh groups in this simplified chart; a blood bank must confirm specific suitability.":
    "এই সরলীকৃত ছকে AB+ সব গ্রুপের রক্ত নিতে পারে বলে দেখানো হয়েছে; নির্দিষ্ট ক্ষেত্রে উপযুক্ততা ব্লাড ব্যাংক নিশ্চিত করে।",
  "Search donor records for this group": "এই গ্রুপের দাতা-রেকর্ড খুঁজুন",
  "Simplified ABO/Rh red-cell chart": "সরলীকৃত ABO/Rh ছক",
  "Rows are donor groups and columns are recipient groups; this simplified chart does not replace blood-bank testing.":
    "সারিতে দাতার গ্রুপ, কলামে গ্রহীতার গ্রুপ; এই ছক ব্লাড ব্যাংকের পরীক্ষার বিকল্প নয়।",
  "Simplified red-cell compatibility chart — rows are donors and columns are recipients; confirm suitability with a hospital or blood bank.":
    "সরলীকৃত সামঞ্জস্যতার ছক — সারিতে দাতা, কলামে গ্রহীতা; উপযুক্ততা হাসপাতাল বা ব্লাড ব্যাংকে নিশ্চিত করুন।",
  "Plasma rules differ from this red-cell chart. In simplified ABO plasma guidance, group AB is often described as a universal donor and group O as a universal recipient; actual component suitability and testing must be determined by a hospital or blood bank. Platelet rules also differ.":
    "প্লাজমার নিয়ম এই ছক থেকে আলাদা। প্লাজমায় AB-কে অনেক সময় ‘সর্বজনীন দাতা’ আর O-কে ‘সর্বজনীন গ্রহীতা’ বলা হয়; তবে কোন উপাদান উপযুক্ত, তা হাসপাতাল বা ব্লাড ব্যাংকের পরীক্ষাই ঠিক করে। অণুচক্রিকার (প্লেটলেট) নিয়মও ভিন্ন।",
  "This simplified chart is for general education only; it does not determine suitability or required testing for a specific patient. A hospital or blood bank decides.":
    "এই সরলীকৃত ছক শুধু সাধারণ ধারণার জন্য; নির্দিষ্ট রোগীর উপযুক্ততা বা পরীক্ষা এটি ঠিক করে না। সিদ্ধান্ত নেয় হাসপাতাল বা ব্লাড ব্যাংক।",
  "3D Perspective": "৩ডি দৃষ্টিকোণ",
  "2D View": "২ডি দৃশ্য",
  "Recent activity": "সাম্প্রতিক কার্যকলাপ",
  "Refreshes periodically": "নির্দিষ্ট বিরতিতে হালনাগাদ হয়",
  "We help people find each other in an emergency. Whether a donor is free to donate, and how the patient does, depends on the hospital and the donor — please follow the guidance of the doctors and the blood bank.":
    "আমরা শুধু জরুরি মুহূর্তে দাতা ও রোগীর পরিবারের মধ্যে যোগাযোগের পথ করে দিই। দাতা কখন রক্ত দিতে পারবেন এবং রোগীর চিকিৎসার ফল কেমন হবে, তা নির্ভর করে হাসপাতাল ও রক্তদাতার ওপর — চিকিৎসক ও ব্লাড ব্যাংকের পরামর্শ মেনে চলুন।",
  "The site is not a substitute for clinical assessment, transfusion testing, or treatment. A hospital or blood bank determines suitability and care.":
    "সাইটের তথ্য চিকিৎসকের পরামর্শ, রক্ত-পরীক্ষা বা চিকিৎসার বিকল্প নয়। উপযুক্ততা ও চিকিৎসা ঠিক করে হাসপাতাল বা ব্লাড ব্যাংক।",
  "The website accepted your volunteer application. Review, approval, or follow-up contact is not guaranteed.":
    "ওয়েবসাইট আপনার স্বেচ্ছাসেবক আবেদন জমা গ্রহণ করেছে। পর্যালোচনা, অনুমোদন বা পরে যোগাযোগ নিশ্চিত নয়।",
  "Volunteer participation may support community coordination; outcomes and responses are not guaranteed.":
    "স্বেচ্ছাসেবায় অংশগ্রহণ স্থানীয় সমন্বয়ে সহায়তা করতে পারে; ফলাফল বা সাড়া নিশ্চিত নয়।",
  "This form collects contact details. Please give only what is necessary.":
    "এই ফর্মে যোগাযোগের তথ্য নেওয়া হয়। শুধু প্রয়োজনীয় তথ্য দিন।",
  "Registering may support donor-information coordination; donor availability and patient outcomes are not guaranteed.":
    "নিবন্ধন দাতা-তথ্য সমন্বয়ে সহায়তা করতে পারে; দাতা পাওয়া বা রোগীর ফল নিশ্চিত নয়।",
  "These contact details come from the society's own records. Please do not share sensitive personal or medical information when you call.":
    "এই যোগাযোগের তথ্য সমিতির নিজের রেকর্ড থেকে নেওয়া। ফোন করার সময় ব্যক্তিগত বা চিকিৎসাসংক্রান্ত সংবেদনশীল তথ্য শেয়ার করবেন না।",
  "Browse links for emergency information, donor registration, compatibility guidance, request records, and SOS sharing. Service availability and response are not guaranteed.":
    "জরুরি নম্বর, দাতা নিবন্ধন, রক্তের সামঞ্জস্যতা, অনুরোধের তালিকা ও SOS বার্তা — সব এক জায়গায়।",
  "Answer 3 questions to see relevant pages and possible next steps.":
    "প্রাসঙ্গিক পৃষ্ঠা ও সম্ভাব্য পরবর্তী পদক্ষেপ দেখতে ৩টি প্রশ্নের উত্তর দিন।",
  "Every subscription receipt you have paid is listed here. If something does not match, talk to the finance officer.":
    "আপনার দেওয়া প্রতিটি চাঁদার রসিদ এখানে দেখা যায়। কোনো অমিল থাকলে অর্থ সম্পাদকের সঙ্গে যোগাযোগ করুন।",
  "No receipt records were returned for this year": "এই বছরের জন্য কোনো রসিদ-রেকর্ড ফেরত আসেনি",
  "No receipt record was returned for this year. This does not confirm whether a payment occurred; verify with an authorized finance officer.":
    "এই বছরের জন্য কোনো রসিদ-রেকর্ড ফেরত আসেনি। এতে পরিশোধ হয়েছে কি না নিশ্চিত হয় না; অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে যাচাই করুন।",
  "A voided or reversed entry stays visible here, marked as void. Ask the finance officer if you need to know why it was corrected.":
    "বাতিল বা সংশোধিত এন্ট্রি এখানেই বাতিল হিসেবে দেখা যায়। সংশোধনের কারণ জানতে অর্থ সম্পাদকের সঙ্গে কথা বলুন।",
  "Receipt records shown here may be incomplete; confirm payment and voucher details with an authorized finance officer.":
    "এখানে দেখানো রসিদ-রেকর্ড অসম্পূর্ণ হতে পারে; অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে পরিশোধ ও ভাউচারের তথ্য নিশ্চিত করুন।",
  "The site estimates dues from the recorded join month; verify the member record and applicable rate with an authorized finance officer.":
    "সাইটে নথিভুক্ত যোগদানের মাস ধরে চাঁদা হিসাব করা হয়; সদস্যের রেকর্ড ও প্রযোজ্য হার অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে যাচাই করুন।",
  "Every receipt and ledger entry is listed here, and the voucher behind each one is kept on file.":
    "এখানে প্রতিটি রসিদ ও হিসাবের এন্ট্রি দেখা যায়, আর প্রতিটির পেছনের ভাউচার সংরক্ষিত থাকে।",
  "Try a different area or blood group, or search the request listings.":
    "অন্য এলাকা বা রক্তের গ্রুপ বেছে দেখুন, অথবা তালিকাভুক্ত অনুরোধ খুঁজুন।",
  "এই পদে সব আসন পূর্ণ — বর্তমানে আমন্ত্রণ পাঠানো যাবে না।":
    "Every seat for this role is taken — no invitation can be sent right now.",

  "Your request may appear in the public list, so avoid sharing sensitive details.":
    "আপনার অনুরোধ প্রকাশ্য তালিকায় দেখা যেতে পারে — তাই সংবেদনশীল তথ্য শেয়ার করা এড়িয়ে চলুন।",
  "I currently indicate possible availability to donate; this is not confirmed.":
    "আমি বর্তমানে রক্তদানে সম্ভাব্যভাবে উপলভ্য বলে ইঙ্গিত দিচ্ছি; এটি নিশ্চিত প্রাপ্যতা নয়।",
  "Listed requests": "তালিকাভুক্ত অনুরোধ",
  "These phone, email and address details come from the society's own list. Please do not send sensitive personal or medical information.":
    "এই ফোন, ইমেইল ও ঠিকানা সমিতির নিজের তালিকা থেকে নেওয়া। ব্যক্তিগত বা চিকিৎসাসংক্রান্ত সংবেদনশীল তথ্য পাঠাবেন না।",
  "The website accepted your message; a reply is not guaranteed.":
    "ওয়েবসাইট আপনার বার্তা গ্রহণ করেছে; জবাব নিশ্চিত নয়।",
  "The form lets you choose whether to be listed publicly. A listing does not guarantee the donor is free to donate right now.":
    "ফর্মে আপনি নিজেই বেছে নিতে পারেন আপনার তথ্য প্রকাশ্য তালিকায় দেখানো হবে কি না। তালিকায় থাকা মানে এই নয় যে দাতা এখনই রক্ত দিতে প্রস্তুত।",
  "Directory summary": "তালিকার সারসংক্ষেপ",
  "Some request details may appear in a public list. Follow-up, donor availability, and response are not guaranteed; if you want follow-up, keep the number you provided reachable.":
    "কিছু অনুরোধের তথ্য প্রকাশ্য তালিকায় দেখা যেতে পারে। পরে যোগাযোগ, দাতা পাওয়া বা সাড়া নিশ্চিত নয়; পরে যোগাযোগ চাইলে আপনার দেওয়া নম্বরটি সচল রাখুন।",
  "Submit only necessary details — some request information appears in the public list.":
    "শুধু প্রয়োজনীয় তথ্য দিন — অনুরোধের কিছু তথ্য প্রকাশ্য তালিকায় দেখা যায়।",
  "Public data and privacy checks": "প্রকাশ্য তথ্য ও গোপনীয়তা যাচাই",
  "Only the society's income and expense summaries and entries are shown here — no member's personal information or internal notes.":
    "এখানে কেবল সংগঠনের আয়-ব্যয়ের সারাংশ ও এন্ট্রি দেখা যায় — কোনো সদস্যের ব্যক্তিগত তথ্য বা অভ্যন্তরীণ নোট নয়।",
  "Assalamu Alaikum! I'm Shanti, an AI helper. I can try to answer questions about blood requests, donors, and the site. Type / for shortcuts.":
    "আসসালামু আলাইকুম! আমি শান্তি, একটি AI সহকারী। রক্তের অনুরোধ, দাতা ও সাইট সম্পর্কে প্রশ্নের উত্তর দেওয়ার চেষ্টা করতে পারি। শর্টকাটের জন্য / লিখুন।",
  "Donor records": "দাতা-রেকর্ড",
  "Recorded blood units": "নথিভুক্ত রক্তের ইউনিট",
  "Volunteer records": "স্বেচ্ছাসেবক-রেকর্ড",
  "Stories are published with the consent of the people involved; patients' personal details are kept private.":
    "গল্পগুলো সংশ্লিষ্ট ব্যক্তিদের সম্মতি নিয়ে প্রকাশ করা হয়; রোগীর ব্যক্তিগত তথ্য গোপন রাখা হয়।",
  "You're welcome! Voluntary donation may support patient care; medical outcomes are not guaranteed.":
    "আপনাকেও ধন্যবাদ! স্বেচ্ছায় রক্তদান রোগীর চিকিৎসায় সহায়তা করতে পারে; চিকিৎসার ফল নিশ্চিত নয়।",
  "You can change this choice at any time from your dashboard.":
    "এই পছন্দ আপনি যেকোনো সময় ড্যাশবোর্ড থেকে বদলাতে পারবেন।",
  "Blood requests are public. A request shows the patient's name, the contact name and your note to anyone visiting the site. Provide only what is necessary and never put phone numbers or private medical details in the note.":
    "রক্তের অনুরোধ প্রকাশ্য। সাইটে ঢুকলেই রোগীর নাম, যোগাযোগকারীর নাম ও আপনার লেখা নোট দেখা যায়। শুধু প্রয়োজনীয় তথ্য দিন, আর নোটে কখনো ফোন নম্বর বা ব্যক্তিগত চিকিৎসা-তথ্য লিখবেন না।",
  "Every income and expense we record is listed here, newest first, with the receipt behind it.":
    "আমাদের প্রতিটি আয় ও ব্যয় এখানে নতুন আগে এই ক্রমে দেখা যায়, প্রতিটির পেছনে রসিদসহ।",
  "Call us to find out how to send your support.":
    "সহযোগিতা পাঠানোর পদ্ধতি জানতে সরাসরি ফোন করুন।",
  "Phone numbers are never shown in the donor listing. The request form asks for a number so families can be reached by call or WhatsApp — give one you are happy to be contacted on, and do not repeat it in the note.":
    "দাতা-তালিকায় ফোন নম্বর দেখানো হয় না। রক্তের অনুরোধের ফর্মে যোগাযোগের নম্বর নেওয়া হয়, যাতে কল বা WhatsApp করে পরিবারের সঙ্গে যোগাযোগ করা যায়। যে নম্বরে যোগাযোগ করতে আপনি সম্মত, সেটিই দিন — নোটে আবার লিখবেন না।",
  "If you have a question about a rate or an amount, contact the finance officer.":
    "হার ও অঙ্ক সম্পর্কে প্রশ্ন থাকলে অর্থ সম্পাদকের সঙ্গে যোগাযোগ করুন।",
  "The receipt or voucher for every entry is kept on file.":
    "প্রতিটি এন্ট্রির পাশে সংশ্লিষ্ট রসিদ বা ভাউচার সংরক্ষিত থাকে।",
  "If an entry is voided or corrected, it stays visible here, marked as void — nothing is hidden.":
    "কোনো এন্ট্রি বাতিল বা সংশোধন হলে তা এখানেই বাতিল হিসেবে দেখানো হয় — লুকানো হয় না।",
  "Excel/CSV": "এক্সেল/CSV",
  "✓ QR": "✓ কিউআর",
  "No phone number appears in this list. Only the society's authorised volunteers see numbers — they make the contact with the patient's family.":
    "তালিকায় কারও ফোন নম্বর নেই। নম্বর দেখেন কেবল সংগঠনের অনুমতিপ্রাপ্ত স্বেচ্ছাসেবকেরা — তাঁরা রোগীর পরিবারের সঙ্গে যোগাযোগ করিয়ে দেন।",
  "Only a cashier or an office-holder can open a receipt copy.":
    "রসিদের কপি দেখতে ক্যাশিয়ার বা পদাধিকারের অনুমতি লাগে।",
  "Donor phone request permission required": "দাতার নম্বরের অনুরোধ দেখার অনুমতি নেই",
  "Donor phone-number requests": "দাতার ফোন নম্বরের অনুরোধ",
  "Pending requests": "অপেক্ষমাণ অনুরোধ",
  "Requester": "আবেদনকারী",
  "Approved link expires": "অনুমোদিত লিংকের মেয়াদ",
  "Approve after offline verification": "অফলাইনে যাচাই করে অনুমোদন",
  "Designated reviewers": "মনোনীত পর্যালোচক",
  "Nominate": "মনোনীত করুন",
  "No name": "নাম নেই",
  "Expiry": "মেয়াদ",
  "Expired": "মেয়াদ শেষ",
  "Pending": "অপেক্ষমাণ",
  "Rejected": "প্রত্যাখ্যাত",
  "Reject": "প্রত্যাখ্যান",
  "There are no requests yet.": "এখনো কোনো অনুরোধ আসেনি।",
  "Revoke access": "অনুমতি বাতিল",
  "Donor phone request status": "দাতা নম্বর অনুরোধের অবস্থা",
  "Could not change the permission.": "অনুমতি পরিবর্তন করা যায়নি।",
  "Permission updated.": "অনুমতি হালনাগাদ হয়েছে।",
  "Could not update the request.": "অনুরোধ হালনাগাদ করা যায়নি।",
  "Request approved.": "অনুরোধ অনুমোদিত হয়েছে।",
  "Request rejected.": "অনুরোধ প্রত্যাখ্যান হয়েছে।",
  "Request list could not be loaded.": "অনুরোধ তালিকা আনা যায়নি।",
  "Only designated society officers can view these requests.": "শুধু মনোনীত সংগঠনের দায়িত্বশীলরা অনুরোধ দেখতে পারবেন।",
  "Call the requester offline and verify the need before approving.": "আবেদনকারীর সাথে অফলাইনে ফোনে কথা বলে যাচাই করার পরই অনুমোদন দিন।",
  "The president or founder can nominate or remove an active member for 90 days.": "সভাপতি বা প্রতিষ্ঠাতা সক্রিয় সদস্যকে ৯০ দিনের জন্য মনোনীত বা প্রত্যাহার করতে পারেন।",
  "Units needed": "ইউনিট সংখ্যা",
  "Contact phone": "যোগাযোগকারীর ফোন",
  "Save": "সংরক্ষণ করুন",
  "Upazila, blood group, date and link are always sent. Illness details are never sent.": "উপজেলা, রক্তের গ্রুপ, তারিখ আর লিংক সবসময় যায়। রোগের তথ্য কখনো যায় না।",
  "Could not load the message settings.": "বার্তার সেটিং লোড করা যায়নি।",
  "Settings saved.": "সেটিং সংরক্ষণ হয়েছে।",
  "Settings could not be saved.": "সেটিং সংরক্ষণ করা যায়নি।",
  "What the message shows (admins only)": "বার্তায় কী দেখাবে (শুধু অ্যাডমিন)",
  "Warning: if name or phone is on, everyone in the Telegram group will see it. A sent message cannot be taken back.": "সতর্কতা: নাম বা ফোন চালু করলে Telegram গ্রুপের সবাই সেটা দেখবে। পাঠানো বার্তা ফেরানো যায় না।",
  "Title": "শিরোনাম",
  "Position": "পদবি",
  "Category": "শ্রেণি",
  "Method name": "মেথড নাম",
  "Account number": "অ্যাকাউন্ট নম্বর",
  "Account type": "অ্যাকাউন্ট টাইপ",
  "Event name": "ইভেন্টের নাম",
  "Question": "প্রশ্ন",
  "Answer": "উত্তর",
  "Source": "সোর্স",
  "Link": "লিংক",
  "Publication date": "প্রকাশনা তারিখ",
  "Name list": "নামের তালিকা",
  "Role": "ভূমিকা",
  "Rating": "রেটিং",
// ---- phase19: blood community (feed, profiles, awareness, admin) ----
  "Community moderation": "সম্প্রদায় পরিচালনা",
  "Review member-submitted donation records, member reports and recent posts. Every count on this page comes from live database records.": "সদস্যদের জমা দেওয়া রক্তদান রেকর্ড, সদস্যদের রিপোর্ট ও সাম্প্রতিক পোস্ট পর্যালোচনা করুন। এই পেজের প্রতিটি সংখ্যা লাইভ ডেটাবেস রেকর্ড থেকে আসে।",
  "Platform statistics": "প্ল্যাটফর্মের পরিসংখ্যান",
  "Verified donations": "যাচাইকৃত রক্তদান",
  "Verified units": "যাচাইকৃত ইউনিট",
  "Donor responses": "দাতাদের সাড়া",
  "Community posts": "সম্প্রদায় পোস্ট",
  "Available donors": "প্রস্তুত দাতা",
  "Campaign participants": "ক্যাম্পেইন অংশগ্রহণকারী",
  "Fulfilled requests": "সম্পন্ন অনুরোধ",
  "Platform statistics are unavailable right now. Counts are never estimated.": "প্ল্যাটফর্মের পরিসংখ্যান এখন পাওয়া যাচ্ছে না। সংখ্যা কখনো অনুমান করা হয় না।",
  "Donation records awaiting verification": "যাচাইয়ের অপেক্ষায় রক্তদান রেকর্ড",
  "No records are waiting for verification.": "যাচাইয়ের অপেক্ষায় কোনো রেকর্ড নেই।",
  "Open member reports": "খোলা সদস্য রিপোর্ট",
  "No open reports right now.": "এখন কোনো খোলা রিপোর্ট নেই।",
  "View reported post": "রিপোর্ট করা পোস্ট দেখুন",
  "Recent community posts": "সাম্প্রতিক সম্প্রদায় পোস্ট",
  "No community posts yet.": "এখনো কোনো সম্প্রদায় পোস্ট নেই।",
  "Blood awareness center": "রক্ত সচেতনতা কেন্দ্র",
  "General information about blood groups, eligibility, preparation, aftercare and misconceptions — so you can donate safely and help confidently.": "রক্তের গ্রুপ, যোগ্যতা, প্রস্তুতি, পরবর্তী যত্ন ও ভুল ধারণা সম্পর্কে সাধারণ তথ্য — যাতে নিরাপদে দান করতে পারেন ও আত্মবিশ্বাসের সঙ্গে সাহায্য করতে পারেন।",
  "This page is general education only, not medical advice. Whether someone may donate or receive blood is decided by qualified medical staff and the blood bank after testing.": "এই পেজটি শুধু সাধারণ শিক্ষামূলক তথ্য, চিকিৎসা পরামর্শ নয়। কে রক্ত দিতে বা নিতে পারবেন, তা পরীক্ষার পর যোগ্য চিকিৎসা কর্মীরাই ঠিক করেন।",
  "Blood group compatibility chart": "রক্তের গ্রুপ সামঞ্জস্য ছক",
  "A simplified red-cell chart for general education. Plasma and platelets follow different rules, and a hospital or blood bank decides suitability.": "সাধারণ শিক্ষার জন্য একটি সরল লাল-কণিকা ছক। প্লাজমা ও প্লেটলেটের নিয়ম আলাদা হতে পারে, আর উপযুক্ততা ঠিক করে হাসপাতাল বা ব্লাড ব্যাংক।",
  "Open the compatibility checker": "সামঞ্জস্য যাচাইকারী খুলুন",
  "Check donation eligibility": "রক্তদানের যোগ্যতা যাচাই করুন",
  "More answers about donating, registering and requesting blood are in the FAQ.": "রক্তদান, নিবন্ধন ও অনুরোধ সম্পর্কে আরও উত্তর FAQ-তে আছে।",
  "Read the FAQ": "FAQ পড়ুন",
  "Donation guide and checklist": "রক্তদান গাইড ও চেকলিস্ট",
  "Emergency contacts": "জরুরি যোগাযোগ",
  "This post could not be loaded": "এই পোস্টটি লোড করা যায়নি",
  "The community feed is briefly unavailable. Please try again shortly.": "সম্প্রদায় ফিডটি সাময়িকভাবে অনুপলব্ধ। কিছুক্ষণ পর আবার চেষ্টা করুন।",
  "Back to the blood community": "রক্ত সম্প্রদায়ে ফিরে যান",
  "Community post": "সম্প্রদায়ের পোস্ট",
  "Blood needs, donation news and awareness from members — only about blood donation. Phone numbers are never posted here; contact always goes through the request pages.": "সদস্যদের রক্তের প্রয়োজন, দানের খবর ও সচেতনতা — শুধু রক্তদান সম্পর্কে। এখানে ফোন নম্বর কখনো পোস্ট হয় না; যোগাযোগ সবসময় অনুরোধের পেজ থেকেই হয়।",
  "Request blood urgently": "জরুরি ভিত্তিতে রক্তের অনুরোধ করুন",
  "Find blood donors": "রক্তদাতা খুঁজুন",
  "Community so far": "এ পর্যন্ত সম্প্রদায়",
  "posts": "পোস্ট",
  "donors marked available": "প্রস্তুত হিসেবে চিহ্নিত দাতা",
  "Filter posts by category": "বিভাগ দিয়ে পোস্ট ফিল্টার করুন",
  "My posts": "আমার পোস্ট",
  "All posts": "সব পোস্ট",
  "Blood community help": "রক্ত সম্প্রদায়ের সহায়তা",
  "How this feed helps": "এই ফিড কীভাবে সাহায্য করে",
  "See a blood need and respond from the request page — your phone number stays private.": "রক্তের প্রয়োজন দেখে অনুরোধের পেজ থেকে সাড়া দিন — আপনার ফোন নম্বর গোপন থাকে।",
  "Donors can mark themselves available in their profile so matches can reach them.": "দাতারা তাঁদের প্রোফাইলে নিজেকে প্রস্তুত চিহ্নিত করতে পারেন, যাতে মিললে তাঁদের কাছে অনুরোধ পৌঁছায়।",
  "Register for a campaign or volunteer from the campaigns page.": "ক্যাম্পেইন পেজ থেকে ক্যাম্পেইনে নিবন্ধন করুন বা স্বেচ্ছাসেবক হোন।",
  "Blood donation campaigns": "রক্তদান ক্যাম্পেইন",
  "My community profile": "আমার সম্প্রদায় প্রোফাইল",
  "Stay safe": "নিরাপদ থাকুন",
  "Report misleading posts with the flag button. Never pay anyone who promises blood through this feed — report that too.": "ভুল তথ্যের পোস্ট ফ্ল্যাগ বোতাম দিয়ে রিপোর্ট করুন। এই ফিডের মাধ্যমে রক্তের প্রতিশ্রুতি দিয়ে কেউ টাকা চাইলে সেটাও রিপোর্ট করুন।",
  "Blood community": "রক্ত সম্প্রদায়",
  "Profile cover photo": "প্রোফাইল কভার ছবি",
  "Verified donor": "যাচাইকৃত দাতা",
  "Last donation": "শেষ রক্তদান",
  "donations": "রক্তদান",
  "Donation history": "রক্তদানের ইতিহাস",
  "Only staff-verified donation records are shown here.": "এখানে শুধু কর্মীদের যাচাই করা রক্তদান রেকর্ড দেখানো হয়।",
  "No verified donation records to show yet.": "দেখানোর মতো যাচাইকৃত রক্তদান রেকর্ড এখনো নেই।",
  "Community posts by this donor": "এই দাতার সম্প্রদায় পোস্ট",
  "See all community posts": "সব সম্প্রদায় পোস্ট দেখুন",
  "Available donors only": "শুধু প্রস্তুত দাতা",
  "Donors who marked themselves ready to donate": "যাঁরা নিজেকে রক্ত দিতে প্রস্তুত চিহ্নিত করেছেন",
  "Verified donations by month": "মাস অনুযায়ী যাচাইকৃত রক্তদান",
  "Counted only from staff-verified donation records in the last 12 months.": "শুধু কর্মীদের যাচাই করা রেকর্ড থেকে গত ১২ মাসের হিসাব।",
  "Monthly verified donation units chart": "মাস অনুযায়ী যাচাইকৃত রক্তদান ইউনিটের ছক",
  "Community responses to blood requests:": "রক্তের অনুরোধে সম্প্রদায়ের সাড়া:",
  "Campaign participants:": "ক্যাম্পেইন অংশগ্রহণকারী:",
  "Notification settings": "বিজ্ঞপ্তি সেটিংস",
  "Tap the title to open": "খুলতে শিরোনামে চাপ দিন",
  "Community member": "সম্প্রদায়ের সদস্য",
  "View the community feed": "সম্প্রদায় ফিড দেখুন",
  "My recent community posts": "আমার সাম্প্রতিক সম্প্রদায় পোস্ট",
  "Donors shown for reference": "তথ্যের জন্য দেখানো দাতা",
  "Nearby donors in a compatible group": "সামঞ্জস্যপূর্ণ গ্রুপের কাছাকাছি দাতা",
  "Shown for reference only, with the donors' listing consent. Phone numbers are never shown here; eligibility and compatibility are confirmed by the hospital or blood bank.": "শুধু তথ্যের জন্য, দাতাদের তালিকাভুক্তির সম্মতি অনুযায়ী। এখানে ফোন নম্বর কখনো দেখানো হয় না; যোগ্যতা ও সামঞ্জস্য নিশ্চিত করে হাসপাতাল বা ব্লাড ব্যাংক।",
  "Share in the blood community": "রক্ত সম্প্রদায়ে শেয়ার করুন",
  "Verify this donation record?": "এই রক্তদান রেকর্ড যাচাই করবেন?",
  "Reject this donation record?": "এই রক্তদান রেকর্ড বাতিল করবেন?",
  "Verify": "যাচাই করুন",
  "Donation record verified.": "রক্তদান রেকর্ড যাচাই হয়েছে।",
  "Donation record rejected.": "রক্তদান রেকর্ড যাচাই হয়নি।",
  "Verified": "যাচাইকৃত",
  "Not verified": "যাচাই হয়নি",
  "Report updated.": "রিপোর্ট হালনাগাদ হয়েছে।",
  "Reviewed": "পর্যালোচনা হয়েছে",
  "Mark resolved": "সমাধান হিসেবে চিহ্নিত করুন",
  "Dismiss": "বাতিল করুন",
  "Expire past-due blood requests?": "মেয়াদ পার হওয়া রক্তের অনুরোধ শেষ করবেন?",
  "Open requests whose needed date has passed will be marked expired.": "যেসব খোলা অনুরোধের প্রয়োজন-তারিখ পার হয়ে গেছে, সেগুলো মেয়াদ শেষ হিসেবে চিহ্নিত হবে।",
  "Expire them": "শেষ করুন",
  "Expired requests:": "মেয়াদ শেষ অনুরোধ:",
  "Expire past-due requests": "মেয়াদ পার হওয়া অনুরোধ শেষ করুন",
  "Registered for this campaign.": "এই ক্যাম্পেইনে নিবন্ধন হয়েছে।",
  "Registration cancelled.": "নিবন্ধন বাতিল হয়েছে।",
  "Log in to register": "নিবন্ধন করতে লগইন করুন",
  "Registered as volunteer": "স্বেচ্ছাসেবক হিসেবে নিবন্ধিত",
  "Registered as donor": "দাতা হিসেবে নিবন্ধিত",
  "Cancel registration": "নিবন্ধন বাতিল করুন",
  "Register as donor": "দাতা হিসেবে নিবন্ধন করুন",
  "Join as volunteer": "স্বেচ্ছাসেবক হিসেবে যোগ দিন",
  "Write something about blood donation, or separate shorter sentences.": "রক্তদান সম্পর্কে কিছু লিখুন, অথবা ছোট ছোট বাক্যে ভাগ করে লিখুন।",
  "Please check the category and blood group.": "বিভাগ ও রক্তের গ্রুপ যাচাই করুন।",
  "Your post has been published.": "আপনার পোস্ট প্রকাশ হয়েছে।",
  "You have posted many times recently. Please wait a little.": "আপনি সম্প্রতি অনেকবার পোস্ট করেছেন। একটু অপেক্ষা করুন।",
  "Write a blood post": "রক্তের পোস্ট লিখুন",
  "Share blood need, donation news or awareness…": "রক্তের প্রয়োজন, দানের খবর বা সচেতনতা জানান…",
  "Post category": "পোস্টের বিভাগ",
  "Blood group (optional)": "রক্তের গ্রুপ (ঐচ্ছিক)",
  "None": "কোনোটিই নয়",
  "Link a blood request (optional)": "রক্তের অনুরোধ লিংক করুন (ঐচ্ছিক)",
  "Link a campaign (optional)": "ক্যাম্পেইন লিংক করুন (ঐচ্ছিক)",
  "Selected photos": "নির্বাচিত ছবি",
  "Selected photo preview": "নির্বাচিত ছবির পূর্বরূপ",
  "Remove photo": "ছবি সরান",
  "Add photos": "ছবি যোগ করুন",
  "Up to 4 photos, each within 200 KB": "সর্বোচ্চ ৪টি ছবি, প্রতিটি ২০০ কেবির মধ্যে",
  "Post": "পোস্ট করুন",
  "Delete this comment?": "এই মন্তব্য মুছবেন?",
  "The comment text will be removed.": "মন্তব্যের লেখাটি সরিয়ে দেওয়া হবে।",
  "Delete": "মুছুন",
  "This comment was removed": "এই মন্তব্যটি সরানো হয়েছে",
  "Edit comment": "মন্তব্য সম্পাদনা করুন",
  "Reply": "উত্তর দিন",
  "Edit": "সম্পাদনা করুন",
  "Saved": "সংরক্ষিত",
  "Removed from saved": "সংরক্ষণ থেকে সরানো হয়েছে",
  "Blood community post": "রক্ত সম্প্রদায় পোস্ট",
  "Link copied": "লিংক কপি হয়েছে",
  "Copy this link to share": "শেয়ার করতে এই লিংক কপি করুন",
  "You have already reported this post. Our team will review it.": "আপনি এই পোস্টটি আগেই রিপোর্ট করেছেন। আমাদের দল এটি পর্যালোচনা করবে।",
  "Report received. Our team will review it.": "রিপোর্ট পাওয়া গেছে। আমাদের দল এটি পর্যালোচনা করবে।",
  "Post updated": "পোস্ট হালনাগাদ হয়েছে",
  "Photo upload failed": "ছবি আপলোড হয়নি",
  "Delete this post?": "এই পোস্ট মুছবেন?",
  "The post will be removed from the blood community feed.": "রক্ত সম্প্রদায় ফিড থেকে পোস্টটি সরিয়ে দেওয়া হবে।",
  "Hide this post?": "এই পোস্ট লুকাবেন?",
  "Remove this post?": "এই পোস্ট সরাবেন?",
  "Hide": "লুকান",
  "Post hidden": "পোস্ট লুকানো হয়েছে",
  "Post restored": "পোস্ট ফিরিয়ে আনা হয়েছে",
  "Verified member": "যাচাইকৃত সদস্য",
  "Hidden": "লুকানো",
  "Removed": "সরানো হয়েছে",
  "Blood donation related photo": "রক্তদান সম্পর্কিত ছবি",
  "Linked blood request": "লিংক করা রক্তের অনুরোধ",
  "Campaign": "ক্যাম্পেইন",
  "Post activity": "পোস্টের কার্যকলাপ",
  "Likes": "পছন্দ",
  "Support": "সমর্থন",
  "Comments": "মন্তব্য",
  "Shares": "শেয়ার",
  "Like": "পছন্দ করুন",
  "Comment": "মন্তব্য করুন",
  "Share": "শেয়ার করুন",
  "Report": "রিপোর্ট করুন",
  "Hide for review": "পর্যালোচনার জন্য লুকান",
  "Restore post": "পোস্ট ফিরিয়ে আনুন",
  "Edit post": "পোস্ট সম্পাদনা করুন",
  "Post photos": "পোস্টের ছবি",
  "Save changes": "পরিবর্তন সংরক্ষণ করুন",
  "Why are you reporting this post?": "এই পোস্ট রিপোর্ট করছেন কেন?",
  "Details (optional)": "বিস্তারিত (ঐচ্ছিক)",
  "Send report": "রিপোর্ট পাঠান",
  "Replying to": "উত্তর দিচ্ছেন",
  "Write a comment": "মন্তব্য লিখুন",
  "Write a reply…": "উত্তর লিখুন…",
  "Write a comment…": "মন্তব্য লিখুন…",
  "Send comment": "মন্তব্য পাঠান",
  "Log in to comment": "মন্তব্য করতে লগইন করুন",
  "No comments yet. Be the first to help with a kind reply.": "এখনো কোনো মন্তব্য নেই। সদয় উত্তরে প্রথম হোন।",
  "Share blood needs and donation news": "রক্তের প্রয়োজন ও দানের খবর জানান",
  "Log in to post, react and comment. Everyone can read the feed.": "পোস্ট, প্রতিক্রিয়া ও মন্তব্য করতে লগইন করুন। সবাই ফিড পড়তে পারবে।",
  "Log in": "লগইন করুন",
  "No posts in this category yet": "এই বিভাগে এখনো কোনো পোস্ট নেই",
  "Blood needs, donation stories and campaign news from members will appear here.": "সদস্যদের রক্তের প্রয়োজন, দানের গল্প ও ক্যাম্পেইনের খবর এখানে দেখা যাবে।",
  "Need blood? Post a request": "রক্ত লাগবে? অনুরোধ দিন",
  "Final blood compatibility and medical eligibility are confirmed by the hospital or blood bank — this feed never declares anyone eligible.": "চূড়ান্ত রক্তের সামঞ্জস্য ও চিকিৎসা যোগ্যতা নিশ্চিত করে হাসপাতাল বা ব্লাড ব্যাংক — এই ফিড কখনো কাউকে যোগ্য ঘোষণা করে না।",
  "Blood donors": "রক্তদাতা",
  "This is your request. Responses from willing donors reach you as notifications here and by phone through the society.": "এটি আপনার অনুরোধ। আগ্রহী দাতাদের সাড়া বিজ্ঞপ্তি হিসেবে এখানে এবং সমিতির মাধ্যমে ফোনে পৌঁছাবে।",
  "Can you donate for this request?": "এই অনুরোধের জন্য আপনি রক্ত দিতে পারবেন?",
  "Log in to respond. Your phone number is never shown on this page.": "সাড়া দিতে লগইন করুন। এই পেজে আপনার ফোন নম্বর কখনো দেখানো হয় না।",
  "Log in to respond": "সাড়া দিতে লগইন করুন",
  "Thank you — your response has been sent.": "ধন্যবাদ — আপনার সাড়া পাঠানো হয়েছে।",
  "The requester and the society team are notified. Please confirm suitability with the hospital or blood bank before donating.": "অনুরোধকারী ও সমিতির দলকে জানানো হয়েছে। রক্ত দেওয়ার আগে হাসপাতাল বা ব্লাড ব্যাংকের কাছে উপযুক্ততা নিশ্চিত করুন।",
  "Your response has been sent.": "আপনার সাড়া পাঠানো হয়েছে।",
  "Your response notifies the requester without showing your phone number.": "আপনার সাড়া ফোন নম্বর না দেখিয়েই অনুরোধকারীকে জানাবে।",
  "Short note to the requester (optional)": "অনুরোধকারীর জন্য সংক্ষিপ্ত বার্তা (ঐচ্ছিক)",
  "For example: I am O+ and can reach the hospital by evening.": "যেমন: আমি O+ গ্রুপের, সন্ধ্যার মধ্যে হাসপাতালে পৌঁছাতে পারব।",
  "I can help — respond": "আমি সাহায্য করতে পারি — সাড়া দিন",
  "Final compatibility and eligibility are confirmed by the hospital or blood bank.": "চূড়ান্ত সামঞ্জস্য ও যোগ্যতা নিশ্চিত করে হাসপাতাল বা ব্লাড ব্যাংক।",
  "Cover photo upload failed": "কভার ছবি আপলোড হয়নি",
  "Profile photo upload failed": "প্রোফাইল ছবি আপলোড হয়নি",
  "Profile saved.": "প্রোফাইল সংরক্ষিত হয়েছে।",
  "Notification preferences saved.": "বিজ্ঞপ্তি পছন্দ সংরক্ষিত হয়েছে।",
  "Complete your donor profile first, then submit a donation record.": "আগে দাতা প্রোফাইল সম্পূর্ণ করুন, তারপর রক্তদান রেকর্ড জমা দিন।",
  "Donation record submitted for verification.": "রক্তদান রেকর্ড যাচাইয়ের জন্য জমা দেওয়া হয়েছে।",
  "Change cover": "কভার বদলান",
  "Change cover photo": "কভার ছবি বদলান",
  "Profile photo": "প্রোফাইল ছবি",
  "Change photo": "ছবি বদলান",
  "Change profile photo": "প্রোফাইল ছবি বদলান",
  "Bio (shown on your community posts)": "বায়ো (আপনার সম্প্রদায় পোস্টে দেখানো হয়)",
  "A line about you and your blood group…": "আপনার ও আপনার রক্তের গ্রুপ সম্পর্কে এক লাইন…",
  "Show my blood group on my posts": "আমার পোস্টে আমার রক্তের গ্রুপ দেখান",
  "Off by default. Your phone number is never shown on posts either way.": "ডিফল্টভাবে বন্ধ। দুভাবেই পোস্টে আপনার ফোন নম্বর কখনো দেখানো হয় না।",
  "Donor availability": "দাতার প্রস্তুতি",
  "Matching donors who mark themselves available can be notified about new requests in their compatible groups.": "যেসব দাতা নিজেকে প্রস্তুত চিহ্নিত করেন, তাঁরা সামঞ্জস্যপূর্ণ গ্রুপের নতুন অনুরোধের বিজ্ঞপ্তি পেতে পারেন।",
  "You do not have a donor profile yet.": "আপনার এখনো দাতা প্রোফাইল নেই।",
  "to set availability and submit donation records.": "প্রস্তুতি নির্ধারণ ও রক্তদান রেকর্ড জমা দিতে।",
  "Saving…": "সংরক্ষণ হচ্ছে…",
  "Save profile": "প্রোফাইল সংরক্ষণ করুন",
  "Notification preferences": "বিজ্ঞপ্তি পছন্দ",
  "Choose what reaches you. Emergency blood requests in your compatible group are the most time-critical.": "কী কী বিজ্ঞপ্তি পাবেন বেছে নিন। আপনার সামঞ্জস্যপূর্ণ গ্রুপের জরুরি রক্তের অনুরোধ সবচেয়ে সময়-সংবেদনশীল।",
  "Save notification preferences": "বিজ্ঞপ্তি পছন্দ সংরক্ষণ করুন",
  "Submit a donation record": "রক্তদান রেকর্ড জমা দিন",
  "Records you submit wait for staff verification and are counted only after verification.": "আপনার জমা দেওয়া রেকর্ড কর্মীদের যাচাইয়ের অপেক্ষায় থাকে এবং যাচাইয়ের পরেই গণনা হয়।",
  "Donation date": "রক্তদানের তারিখ",
  "Location (optional)": "এলাকা (ঐচ্ছিক)",
  "For example: Sylhet Sadar": "যেমন: সিলেট সদর",
  "Hospital or organization (optional)": "হাসপাতাল বা প্রতিষ্ঠান (ঐচ্ছিক)",
  "Where you donated": "কোথায় রক্ত দিয়েছেন",
  "Note (optional)": "নোট (ঐচ্ছিক)",
  "Submit for verification": "যাচাইয়ের জন্য জমা দিন",
  "A donor profile is required before submitting records.": "রেকর্ড জমা দেওয়ার আগে দাতা প্রোফাইল প্রয়োজন।",
  "My donation records": "আমার রক্তদান রেকর্ড",
  "No donation records yet. Verified records will appear here with their verification status.": "এখনো কোনো রক্তদান রেকর্ড নেই। যাচাইকৃত রেকর্ড এখানে যাচাইয়ের অবস্থাসহ দেখা যাবে।",
// ---- phase20: request response loop + feed discovery ----
  "People who offered to help": "সাহায্যের জন্য এগিয়ে আসা মানুষ",
  "Your response to this request": "এই অনুরোধে আপনার সাড়া",
  "No donor responses yet": "এখনো কোনো দাতার সাড়া নেই",
  "Share this request in the blood community — responses will appear here. Phone numbers are never shown here.": "এই অনুরোধটি রক্ত সম্প্রদায়ে শেয়ার করুন — সাড়া এলে এখানেই দেখা যাবে। এখানে ফোন নম্বর কখনো দেখানো হয় না।",
  "Mark contact requested": "যোগাযোগের অনুরোধ করুন",
  "Confirm help": "সাহায্য নিশ্চিত করুন",
  "Decline this response": "এই সাড়া নেবেন না",
  "Withdraw my response": "আমার সাড়া প্রত্যাহার করুন",
  "Respond again": "আবার সাড়া দিন",
  "Response status updated": "সাড়ার অবস্থা হালনাগাদ হয়েছে",
  "Response status": "সাড়ার অবস্থা",
  "You have responded to this request.": "আপনি এই অনুরোধে সাড়া দিয়েছেন।",
  "You withdrew your response. You can respond again if you are still willing to help.": "আপনি আপনার সাড়া প্রত্যাহার করেছেন। এখনো সাহায্য করতে চাইলে আবার সাড়া দিতে পারেন।",
  "Donor responses are listed below — confirm or decline each one here. Phone numbers stay private.": "দাতাদের সাড়া নিচে দেওয়া আছে — এখানেই প্রতিটি নিশ্চিত বা বাতিল করুন। ফোন নম্বর গোপন থাকে।",
  "Search posts": "পোস্ট খুঁজুন",
  "Search post text": "পোস্টের লেখা খুঁজুন",
  "Saved posts": "সংরক্ষিত পোস্ট",
  "Load more posts": "আরও পোস্ট দেখুন",
  "Newer posts": "নতুন পোস্ট",
  "More posts": "আরও পোস্ট",
  "Clear search": "খোঁজা মুছুন",
  "Search results for": "খোঁজার ফল",
  "My help responses": "সাহায্যের জন্য আমার সাড়া",
  "Requests where you offered to help": "যে অনুরোধগুলোতে আপনি সাহায্যের সাড়া দিয়েছেন",
// ---- phase21: campaign participants ----
  "Campaign registrations": "ক্যাম্পেইনের নিবন্ধন",
  "No registrations yet": "এখনো কোনো নিবন্ধন নেই",
  "Mark attended": "উপস্থিত হিসেবে চিহ্নিত করুন",
  "Undo attendance": "উপস্থিতি বাতিল করুন",
  "Attendance updated": "উপস্থিতির অবস্থা হালনাগাদ হয়েছে",
  "Registrations could not be loaded. Please try again.": "নিবন্ধনের তালিকা লোড করা যায়নি। আবার চেষ্টা করুন।",
  "registered participants": "জন নিবন্ধন করেছেন",
// ---- phase22: advanced blood features ----
  "Update request status": "অনুরোধের অবস্থা আপডেট করুন",
  "Mark arranged": "ব্যবস্থা হয়েছে হিসেবে চিহ্নিত করুন",
  "Mark completed": "সম্পন্ন হিসেবে চিহ্নিত করুন",
  "Mark cancelled": "বাতিল হিসেবে চিহ্নিত করুন",
  "Mark approved": "সক্রিয় হিসেবে চিহ্নিত করুন",
  "Mark responding": "সাড়া পাচ্ছে হিসেবে চিহ্নিত করুন",
  "Mark pending": "অপেক্ষমাণ হিসেবে চিহ্নিত করুন",
  "Mark expired": "মেয়াদ শেষ হিসেবে চিহ্নিত করুন",
  "Updating…": "আপডেট হচ্ছে…",
  "Status updated": "অবস্থা আপডেট হয়েছে",
  "Staff correction: changing the status also notifies matching donors again when a request is marked approved.": "স্টাফ সংশোধন: কোনো অনুরোধ সক্রিয় হিসেবে চিহ্নিত করলে সম্ভাব্য দাতাদের আবার জানানো হবে।",
  "Only you (the requester) can move this request forward here. Donors who responded will see the updated status.": "শুধু আপনিই (অনুরোধকারী) এখান থেকে এই অনুরোধ এগিয়ে নিতে পারেন। যাঁরা সাড়া দিয়েছেন তাঁরা আপডেটেড অবস্থা দেখবেন।",
  "View progress": "অগ্রগতি দেখুন",
  "Hide progress": "অগ্রগতি লুকান",
  "Loading progress…": "অগ্রগতি লোড হচ্ছে…",
  "No recorded activity yet.": "এখনো কোনো কার্যক্রম নথিভুক্ত হয়নি।",
  "Donor achievements": "দাতার অর্জনসমূহ",
  "Only verified donations and recorded community help unlock these badges.": "শুধু যাচাইকৃত রক্তদান ও নথিভুক্ত সম্প্রদায়-সহায়তাই এই ব্যাজগুলো আনলক করে।",
  "Earned": "অর্জিত",
  "Progress": "অগ্রগতি",
  "Nearby district": "কাছাকাছি জেলা",
  "Nearby upazila": "কাছাকাছি উপজেলা",
  "Anywhere": "যেকোনো জায়গা",
  "Closest donors first within each group (approximate area only — no exact location is stored or shown).": "প্রতি গ্রুপে কাছাকাছি দাতা আগে (শুধু আনুমানিক এলাকা — সঠিক অবস্থান সংরক্ষণ বা প্রদর্শন করা হয় না)।",
  "Blood analytics": "রক্ত পরিসংখ্যান",
  "Live counts from donor, request, donation and campaign records. Completed counts come from the recorded activity timeline.": "দাতা, অনুরোধ, রক্তদান ও ক্যাম্পেইন রেকর্ড থেকে সরাসরি গণনা। সম্পন্ন সংখ্যা নথিভুক্ত কার্যক্রম-সময়রেখা থেকে আসে।",
  "Period": "সময়কাল",
  "Last 30 days": "শেষ ৩০ দিন",
  "Last 90 days": "শেষ ৯০ দিন",
  "Last year": "শেষ ১ বছর",
  "Analytics could not be loaded. Please try again later.": "পরিসংখ্যান লোড করা যায়নি। পরে আবার চেষ্টা করুন।",
  "Total donors": "মোট দাতা",
  "Available now": "এখন প্রস্তুত",
  "Emergency requests active": "সক্রিয় জরুরি অনুরোধ",
  "Requests in period": "এই সময়ে অনুরোধ",
  "Completed in period": "এই সময়ে সম্পন্ন",
  "Donation units": "রক্তদানের ইউনিট",
  "Response offers": "সাড়ার প্রস্তাব",
  "Monthly verified donations": "মাসভিত্তিক যাচাইকৃত রক্তদান",
  "No donation data yet.": "এখনো রক্তদানের তথ্য নেই।",
  "Registered donors per group": "প্রতি গ্রুপে নিবন্ধিত দাতা",
  "Donors by district": "জেলা অনুযায়ী দাতা",
  "Donors by upazila": "উপজেলা অনুযায়ী দাতা",
  "No district data yet.": "এখনো জেলার তথ্য নেই।",
  "No upazila data yet.": "এখনো উপজেলার তথ্য নেই।",
  "No requests yet.": "এখনো কোনো অনুরোধ নেই।",
  "No responses yet.": "এখনো কোনো সাড়া নেই।",
  "Campaign performance": "ক্যাম্পেইনের কর্মক্ষমতা",
  "Starts": "শুরু",
  "Registered": "নিবন্ধিত",
  "Attended": "উপস্থিত ছিলেন",
  "No campaigns yet.": "এখনো কোনো ক্যাম্পেইন নেই।",
  "Admin control center": "অ্যাডমিন কন্ট্রোল সেন্টার",
  "One place for every review queue: donor and donation verification, request verification, emergency monitoring, duplicate detection, reports and suspicious-activity signals.": "প্রতিটি পর্যালোচনা কিউ এক জায়গায়: দাতা ও রক্তদান যাচাই, অনুরোধ যাচাই, জরুরি পর্যবেক্ষণ, ডুপ্লিকেট শনাক্তকরণ, রিপোর্ট ও সন্দেহজনক কার্যক্রমের সংকেত।",
  "Open queues": "খোলা কিউসমূহ",
  "Donation-record verification, post reports, stale requests": "রক্তদান-রেকর্ড যাচাই, পোস্ট রিপোর্ট, পুরোনো অনুরোধ",
  "All recorded donations and their verification state": "সব নথিভুক্ত রক্তদান ও তাদের যাচাই-অবস্থা",
  "Finance reports": "আর্থিক রিপোর্ট",
  "Money and collection reports": "অর্থ ও সংগ্রহের রিপোর্ট",
  "Donor phone requests": "দাতার ফোন অনুরোধ",
  "Public donor-number requests to review": "পর্যালোচনার জন্য পাবলিক দাতা-নম্বরের অনুরোধ",
  "Member number-access requests to review": "পর্যালোচনার জন্য সদস্যের নম্বর-অ্যাক্সেস অনুরোধ",
  "Activity log": "অ্যাক্টিভিটি লগ",
  "Who did what, for audit": "কে কী করেছেন, অডিটের জন্য",
  "Donors, requests, donations and campaign performance": "দাতা, অনুরোধ, রক্তদান ও ক্যাম্পেইনের কর্মক্ষমতা",
  "Emergency requests needing attention": "মনোযোগ প্রয়োজন এমন জরুরি অনুরোধ",
  "No active emergency requests.": "কোনো সক্রিয় জরুরি অনুরোধ নেই।",
  "Needed": "প্রয়োজন",
  "Duplicate request candidates": "সম্ভাব্য ডুপ্লিকেট অনুরোধ",
  "Open requests sharing the same hospital, blood group and needed date. Review before cancelling any of them.": "একই হাসপাতাল, রক্তের গ্রুপ ও প্রয়োজন-তারিখের খোলা অনুরোধ। কোনোটা বাতিলের আগে পর্যালোচনা করুন।",
  "No duplicate candidates found": "কোনো ডুপ্লিকেট প্রার্থী পাওয়া যায়নি",
  "Suspicious activity signals": "সন্দেহজনক কার্যক্রমের সংকেত",
  "Automatic counts that flag unusual volume for human review — they never punish anyone by themselves.": "অস্বাভাবিক পরিমাণ চিহ্নিত করা স্বয়ংক্রিয় গণনা — এগুলো নিজে থেকে কাউকে শাস্তি দেয় না।",
  "Signals unavailable right now.": "এই মুহূর্তে সংকেত পাওয়া যাচ্ছে না।",
  "Highest single member": "একক সদস্যের সর্বোচ্চ",
  "Members with 10+ posts in the last hour": "শেষ এক ঘণ্টায় ১০+ পোস্ট করা সদস্য",
  "Members with 20+ response offers today": "আজ ২০+ সাড়ার প্রস্তাব দেওয়া সদস্য",
  "Open post reports": "খোলা পোস্ট রিপোর্ট",
  "Donation records pending over 7 days": "৭ দিনের বেশি অপেক্ষমাণ রক্তদান রেকর্ড",
  "Requests awaiting verification": "যাচাই অপেক্ষমাণ অনুরোধ",
  "Donors awaiting approval": "অনুমোদন অপেক্ষমাণ দাতা",
  "Verified donors": "যাচাইকৃত দাতা",
  "New donors": "নতুন দাতা",
  "Request status": "অনুরোধের অবস্থা",
  "Donation records": "রক্তদান রেকর্ড",
};

/** Bangla → English, the other direction (same pairs). */
export const CODEX: Record<string, string> = {
  "জরুরি বা প্রাণসংকট": "Urgent or critical",
  "সম্ভাব্য মিলিয়ে অনুরোধ": "Matching requests",
  "সচেতন আপডেট": "Updated live",
  "পাবলিক প্রিভিউ": "Public preview",
  "প্রতিষ্ঠানের ধরন দিয়ে ফিল্টার": "Filter by facility type",
  "রক্তের গ্রুপ ও এলাকা": "Blood group and area",
  "তালিকা এখন দেখা যাচ্ছে না": "List unavailable right now",
  "দানের ধাপ": "Donation steps",
  "বিবরণ": "Note",
  "স্মরণী": "Reminder",
  "জমা দেওয়া হয়নি": "Could not post",
  "পাবলিক হিসেবে ধরুন": "Treat as public",
  "অপরিবর্তন করুন": "Please fix",
  "যোগাযোগের মোবাইল কখনো পাবলিকভাবে দেখা যায় না — অনুরোধের লিংক থেকেই করবেন যোগাযোগ।":
    "The contact mobile is never shown publicly — people reach you through the request link.",
  "সক্রিয় রক্তের অনুরোধ": "Active blood requests",
  "আমি দেখছি": "I'm on it",
  "আপনি দেখছেন": "You are handling this",
  "দেখছেন:": "Handled by:",
  "এখনো কেউ দায়িত্ব নেননি": "Nobody has taken this yet",
  "দায়িত্ব ছেড়ে দিন": "Hand it back",
  "বিস্তারিত দেখুন": "View details",
  "এখন কোনো সক্রিয় রক্তের অনুরোধ নেই।": "There are no active blood requests right now.",
  "অনুরোধের তালিকা লোড করা যায়নি।": "The request list could not be loaded.",
  "অন্য একজন আগেই এই অনুরোধের দায়িত্ব নিয়েছেন।": "Someone else has already taken this request.",
  "অনুরোধটি আর সক্রিয় নেই।": "This request is no longer active.",
  "আমার চাঁদা": "My dues",
  "ড্যাশবোর্ড খুলুন": "Open dashboard",
  "দাতা হিসেবে নিবন্ধন করুন": "Register as a donor",
  "ড্যাশবোর্ড ও চাঁদার হিসাব দেখতে লগইন করুন। প্রয়োজনীয় অনুমতি থাকলেই অফিসের টুল ব্যবহার করা যায়।": "Sign in for your dashboard and dues. Staff tools are available only with the required permissions.",
  "সদস্য ও অফিসের কাজ": "Member and office work",
  "রক্তদানের যোগ্যতা যাচাই করে আগ্রহ নিবন্ধন করুন। নিবন্ধন মানেই মিল পাওয়া নিশ্চিত নয়, আর আপনার ফোন নম্বর প্রকাশ্যে দেখানো হয় না।": "Check donation eligibility and register your interest. Registration does not guarantee a match or disclose your phone number publicly.",
  "রক্ত দিতে চাই": "I want to donate blood",
  "রক্তের অনুরোধ দিন, এরপর অবস্থা দেখতে অনুরোধের লিংকটি রাখুন। জরুরি চিকিৎসার জন্য সরাসরি হাসপাতালে যোগাযোগ করুন।": "Post a blood request, then keep its link to check the status. For urgent care, contact a hospital directly.",
  "রক্ত দরকার": "I need blood",
  "রোগীর জন্য রক্ত লাগবে? এখানে জানান": "Does your patient need blood? Share here",
  "ইন্টারনেট নেই — পেজ লোড নাও হতে পারে। সংযোগ দেখে আবার চেষ্টা করুন।": "No internet connection — pages may not load. Check your connection and try again.",
  "প্রশ্ন খুঁজুন": "Search questions",
  "কোনো প্রশ্ন মিলল না — অন্য শব্দে চেষ্টা করুন": "No matching question — try different words",
  "কল করে যোগ দিন": "Call to join",
  "আপনার পরবর্তী কাজ বেছে নিন": "Choose your next step",
  "গ্রুপভিত্তিক সংখ্যা আপাতত লোড করা যায়নি। উপরে মোট সংখ্যা দেওয়া আছে।": "Blood-group counts are temporarily unavailable. The total above is still available.",
  "সংগঠনের তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।": "Organizations could not be loaded. Please try again.",
  "ক্যাম্পেইন লোড করা যায়নি। আবার চেষ্টা করুন।": "Campaigns could not be loaded. Please try again.",
// ---- phase11 (একই জোড়া, উল্টো দিক) ----
  "অনুমোদন হয়েছে":
    "Approved",
  "অনুমোদনের পর নম্বর দেখতে এই লিংকটি খুলুন (৩ মিনিট দেখা যাবে):":
    "Open this link to see the number once approved (it stays visible for 3 minutes):",
  "অনুরোধ পাঠান":
    "Send request",
  "অনুরোধ পাঠানো যায়নি। আবার চেষ্টা করুন।":
    "The request could not be sent. Please try again.",
  "অনুরোধ পাঠানো হয়েছে। আমাদের একজন ফোন করে যাচাই করে অনুমোদন দেবেন।":
    "Your request has been sent. One of us will call to verify before approving.",
  "অনুরোধটি না নিয়ে বাতিল করা হয়েছে।":
    "The request was declined.",
  "অনুরোধটি নেওয়া হয়নি":
    "Request declined",
  "অবস্থা দেখতে চাপুন":
    "Tap to see the status",
  "আপডেট করুন":
    "Update",
  "আপনার অনুরোধ পৌঁছেছে। আমাদের একজন ফোন করে যাচাই করে অনুমোদন দেবেন।":
    "Your request has arrived. One of us will call to verify before approving.",
  "আপনার নম্বর থেকে অনেকবার অনুরোধ গেছে। এক ঘণ্টা পরে আবার চেষ্টা করুন।":
    "Too many requests from your number. Please try again in an hour.",
  "আপনার পাঠানো অনুরোধ":
    "Your requests",
  "আপনার ফোন নম্বর":
    "Your phone number",
  "আবার অনুরোধ করুন":
    "Send a new request",
  "আমাদের একজন ফোন করে যাচাই করবেন; অনুমোদনের পর ৩ মিনিটের জন্য নম্বরটি দেখা যাবে।":
    "One of us will call to verify; once approved the number is visible for 3 minutes.",
  "উপজেলা / এলাকা":
    "Upazila / area",
  "উপরের ফর্মে বদলান":
    "change it in the form above",
  "এই অনুরোধটি না নিয়ে বাতিল করবেন?":
    "Decline this request?",
  "এই ক্যাম্পেইনটি সরিয়ে ফেলবেন? তালিকা ও অনুরোধ অটুট থাকবে।":
    "Remove this campaign? Its donor list and requests stay as they are.",
  "এই তালিকা কাগজের খাতার বদলে — ক্যাম্পেইনে যাঁদের নাম তোলা হয়েছে। নম্বর আধা ঢাকা থাকে; প্রয়োজন হলে অনুরোধ দিলে আমাদের একজন ফোন করে যাচাই করে নম্বরটি খুলে দেন।":
    "This list replaces the paper khata — the people listed at our campaigns. Numbers stay half-hidden; if you need one, send a request and one of us will call to verify and open it.",
  "এই তালিকায় কিছু নেই।":
    "Nothing in this list yet.",
  "এই নামটি তালিকা থেকে সরাবেন?":
    "Remove this name from the list?",
  "এই মুহূর্তে কোনো নতুন অনুরোধ নেই।":
    "No new requests right now.",
  "এই লিংকটি খুঁজে পাওয়া গেল না":
    "This link could not be found",
  "এই শর্তে কোনো নাম পাওয়া যায়নি।":
    "No name matches these filters.",
  "একসাথে অনেক নাম":
    "Many names at once",
  "এখন চলছে":
    "Running now",
  "এখনো কোনো ক্যাম্পেইন নেই — উপরের ফর্ম দিয়ে প্রথমটি যোগ করুন।":
    "No campaign yet — add the first one with the form above.",
  "এলাকা লেখা নেই":
    "Area not given",
  "ওয়েবসাইটে দেখান":
    "Show on the website",
  "কখন কোথায় রক্তদান কর্মসূচি":
    "When and where we are collecting blood",
  "কাজ":
    "Actions",
  "কেন দরকার (ঐচ্ছিক)":
    "Why it is needed (optional)",
  "কোন ক্যাম্পেইনের তালিকা":
    "Which campaign's list",
  "কোনো ক্যাম্পেইনের নয় (সাধারণ তালিকা)":
    "Not part of a campaign (general list)",
  "কোনো নাম নেই।":
    "No names yet.",
  "কোনো সঠিক লাইন পাওয়া যায়নি। প্রতিটি লাইনে নাম ও নম্বর দিন।":
    "No valid line was found. Give a name and number on every line.",
  "ক্যাম্পেইন অনুযায়ী":
    "By campaign",
  "ক্যাম্পেইন আপডেট হয়েছে।":
    "Campaign updated.",
  "ক্যাম্পেইন চলছে":
    "Campaign running",
  "ক্যাম্পেইন যোগ হয়েছে।":
    "Campaign added.",
  "ক্যাম্পেইন সম্পাদনা":
    "Edit campaign",
  "ক্যাম্পেইন সরানো হয়েছে।":
    "Campaign removed.",
  "ক্যাম্পেইন":
    "Campaigns",
  "ক্যাম্পেইনে যাঁরা রক্তদানে আগ্রহী":
    "People who offered to donate at our campaigns",
  "ক্যাম্পেইনের নাম *":
    "Campaign name *",
  "খাতা থেকে একসাথে":
    "From the khata, in one go",
  "খাতার নাম-নম্বর এখানে তুলুন। ওয়েবসাইটে সবার জন্য খোঁজা যাবে — তবে নম্বর আধা ঢাকা থাকবে; কেউ চাইলে অনুমোদনের পর ৩ মিনিটের জন্য পাবেন।":
    "Enter the names and numbers from the khata here. The list is searchable on the website, but numbers stay half-hidden; anyone who asks gets one for 3 minutes after approval.",
  "চলছে":
    "Running",
  "তালিকা আপডেট হয়েছে।":
    "List updated.",
  "তালিকা আসছে…":
    "Fetching the list…",
  "তালিকা সম্পাদনা":
    "Edit entry",
  "তালিকায় নাম":
    "Names on the list",
  "দাতা যোগ হয়েছে।":
    "Donor added.",
  "দাতা-তালিকা (খাতার বদলে)":
    "Donor roster (instead of the khata)",
  "দাতা-তালিকা":
    "Donor roster",
  "দাতা-তালিকায় ফিরে যান":
    "Back to the donor roster",
  "দাতাকে ফোন করার আগে নিজের পরিচয় দিন। ফোন নম্বরটি কোথাও প্রকাশ বা শেয়ার করবেন না।":
    "Introduce yourself before calling the donor. Do not publish or share this number.",
  "দাতার নম্বর চাইলে অনুরোধ এখানে আসে। ফোন করে কথা বলে নিশ্চিত হয়ে অনুমোদন দিন — এরপর তিনি কেবল":
    "Number requests arrive here. Call and confirm first, then approve — after that the person sees the number for only",
  "দাতার নাম লিখুন।":
    "Enter the donor's name.",
  "দেখা হচ্ছে…":
    "Checking…",
  "দেব না":
    "Decline",
  "ধরন":
    "Type",
  "নতুন ক্যাম্পেইন":
    "New campaign",
  "নতুন দাতা":
    "New donor",
  "নম্বর খোলা আছে":
    "Number open",
  "নম্বর চাই":
    "Ask for the number",
  "নম্বর চাওয়ার অনুরোধ":
    "Request a donor number",
  "নম্বর দেখার সময় শেষ":
    "Time to view the number is over",
  "নম্বর":
    "Number",
  "নম্বরের অনুরোধ":
    "Number requests",
  "নাম বা এলাকা":
    "Name or area",
  "নাম, নম্বর বা এলাকা":
    "Name, number or area",
  "নিজের নাম লিখুন।":
    "Enter your own name.",
  "প্রতি লাইনে একজন: নাম, নম্বর, গ্রুপ (ঐচ্ছিক), এলাকা (ঐচ্ছিক) — কমা দিয়ে আলাদা করে।":
    "One person per line: name, number, group (optional), area (optional) — separated by commas.",
  "প্রতিটি ক্যাম্পেইনের শুরু ও শেষের সময় এখানেই থাকে। কোনোটি চলার সময় সাইটের উপরে আলাদা করে দেখানো হয়, যাতে কেউ হাতছাড়া না করেন।":
    "Every campaign's start and end time is listed here. While one is running it also appears at the top of the site, so nobody misses it.",
  "ফোন নম্বর *":
    "Phone number *",
  "বাকি সময়":
    "Time left",
  "বুঝেছি":
    "Got it",
  "মিনিটের জন্য নম্বরটি দেখতে পাবেন।":
    "minutes.",
  "মোট দেখানো হচ্ছে":
    "Showing",
  "যাচাইয়ের পর অনুরোধটি অনুমোদন করা হয়নি। জরুরি প্রয়োজনে আমাদের হটলাইনে ফোন করুন।":
    "The request was not approved after verification. For an urgent need, call our hotline.",
  "যিনি চাইছেন":
    "Requested by",
  "রক্তের গ্রুপ (জানা থাকলে)":
    "Blood group (if known)",
  "লিংকটি ভুল হতে পারে, অথবা অনুরোধটি মুছে ফেলা হয়েছে। তালিকা থেকে আবার অনুরোধ করতে পারেন।":
    "The link may be wrong, or the request was removed. You can send a new request from the list.",
  "শুধু এই ক্যাম্পেইনের তালিকা দেখছেন।":
    "You are seeing only this campaign's list.",
  "শুরু *":
    "Starts *",
  "শুরু ও শেষের সময় দিন — সময় হলে সাইটে নিজেই “ক্যাম্পেইন চলছে” দেখাবে, শেষ হলে মিলিয়ে যাবে।":
    "Set the start and end times — the site shows “campaign running” on its own, and clears it when the time is over.",
  "শুরুর ও শেষের সময় দুটোই দিন।":
    "Give both the start and the end time.",
  "শেষ *":
    "Ends *",
  "শেষ হয়েছে":
    "Finished",
  "শেষ":
    "Ended",
  "শেষের সময় শুরুর সময়ের পরে হতে হবে।":
    "The end time must be after the start time.",
  "সঠিক ফোন নম্বর লিখুন।":
    "Enter a valid phone number.",
  "সবার তালিকা":
    "Everyone's list",
  "সময় শেষ":
    "Time over",
  "সরান":
    "Remove",
  "সরানো হয়েছে।":
    "Removed.",
  "সাধারণ তালিকা":
    "General list",
  "স্থান / ভেন্যু":
    "Place / venue",
  "রসিদের কপি দেখতে ক্যাশিয়ার বা পদাধিকারের অনুমতি লাগে।":
    "Only a cashier or an office-holder can open a receipt copy.",
  "তালিকায় কারও ফোন নম্বর নেই। নম্বর দেখেন কেবল সংগঠনের অনুমতিপ্রাপ্ত স্বেচ্ছাসেবকেরা — তাঁরা রোগীর পরিবারের সঙ্গে যোগাযোগ করিয়ে দেন।":
    "No phone number appears in this list. Only the society's authorised volunteers see numbers — they make the contact with the patient's family.",
  "সরলীকৃত ছকে O−-কে অনেক সময় ‘সর্বজনীন দাতা’ বলা হয়; তবে এটি সব ক্ষেত্রে নিয়ম নয় — নির্দিষ্ট রোগীর জন্য উপযুক্ততা ঠিক করে ব্লাড ব্যাংক।":
    "O-negative is sometimes called a universal donor in simplified charts — but that is not a rule for every case. The blood bank decides what suits a particular patient.",
  "* চিহ্নিত তথ্যগুলো আবশ্যক। আপনার ফোন নম্বর প্রকাশ্য দাতা তালিকায় কখনো দেখানো হয় না।":
    "Fields marked with * are required. Your phone number is never shown in the public donor listing.",
  "এই পছন্দ আপনি যেকোনো সময় ড্যাশবোর্ড থেকে বদলাতে পারবেন।":
    "You can change this choice at any time from your dashboard.",
  "রক্তের অনুরোধ প্রকাশ্য। সাইটে ঢুকলেই রোগীর নাম, যোগাযোগকারীর নাম ও আপনার লেখা নোট দেখা যায়। শুধু প্রয়োজনীয় তথ্য দিন, আর নোটে কখনো ফোন নম্বর বা ব্যক্তিগত চিকিৎসা-তথ্য লিখবেন না।":
    "Blood requests are public. A request shows the patient's name, the contact name and your note to anyone visiting the site. Provide only what is necessary and never put phone numbers or private medical details in the note.",
  "আমাদের প্রতিটি আয় ও ব্যয় এখানে নতুন আগে এই ক্রমে দেখা যায়, প্রতিটির পেছনে রসিদসহ।":
    "Every income and expense we record is listed here, newest first, with the receipt behind it.",
  "সহযোগিতা পাঠানোর পদ্ধতি জানতে সরাসরি ফোন করুন।":
    "Call us to find out how to send your support.",
  "দাতা-তালিকায় ফোন নম্বর দেখানো হয় না। রক্তের অনুরোধের ফর্মে যোগাযোগের নম্বর নেওয়া হয়, যাতে কল বা WhatsApp করে পরিবারের সঙ্গে যোগাযোগ করা যায়। যে নম্বরে যোগাযোগ করতে আপনি সম্মত, সেটিই দিন — নোটে আবার লিখবেন না।":
    "Phone numbers are never shown in the donor listing. The request form asks for a number so families can be reached by call or WhatsApp — give one you are happy to be contacted on, and do not repeat it in the note.",
  "হার ও অঙ্ক সম্পর্কে প্রশ্ন থাকলে অর্থ সম্পাদকের সঙ্গে যোগাযোগ করুন।":
    "If you have a question about a rate or an amount, contact the finance officer.",
  "প্রতিটি এন্ট্রির পাশে সংশ্লিষ্ট রসিদ বা ভাউচার সংরক্ষিত থাকে।":
    "The receipt or voucher for every entry is kept on file.",
  "কোনো এন্ট্রি বাতিল বা সংশোধন হলে তা এখানেই বাতিল হিসেবে দেখানো হয় — লুকানো হয় না।":
    "If an entry is voided or corrected, it stays visible here, marked as void — nothing is hidden.",
  "এখানে কেবল সংগঠনের আয়-ব্যয়ের সারাংশ ও এন্ট্রি দেখা যায় — কোনো সদস্যের ব্যক্তিগত তথ্য বা অভ্যন্তরীণ নোট প্রকাশ করা হয় না।":
    "Only the society's income and expense summaries and entries are shown here — no member's personal information or internal notes.",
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
  "রক্তের গ্রুপ অনুযায়ী": "By blood group",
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
  "অনুরোধের তালিকা আনা যায়নি": "Requests could not be loaded",
  "অনুরোধের তালিকা দেখুন": "View blood requests",
  "অনুরোধের তথ্য প্রকাশ্য ধরে নিন — রোগীর নাম, যোগাযোগকারীর নাম ও আপনার নোট সবার দেখার জন্য থাকে। শুধু প্রয়োজনীয় তথ্য দিন, আর নোটে কখনো ফোন নম্বর, ব্যক্তিগত চিকিৎসা-তথ্য বা অন্য সংবেদনশীল তথ্য লিখবেন না।":
    "Treat request details as public: the patient's name, the contact name and your note are visible to everyone. Submit only what is necessary and never put phone numbers, private medical details or other sensitive information in the note.",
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
  "সম্পন্ন হিসেবে চিহ্নিত অনুরোধ": "Requests marked completed",
  "আপনার সহায়তা স্বেচ্ছাসেবী সমন্বয় ও জনসচেতনতায় কাজে লাগতে পারে; দাতা পাওয়া বা চিকিৎসার ফল নিশ্চিত নয়।":
    "Your support may help with volunteer coordination and community awareness; donor availability and medical outcomes cannot be guaranteed.",
  "আপনাকেও ধন্যবাদ! 🤍 রক্ত দিন, জীবন বাঁচান।":
    "You're welcome! 🤍 Donate blood, save lives.",
  "আপনাদের অভিজ্ঞতা": "Experiences from our community",
  "আপনার তথ্য": "Your details",
  "আপনার নাম লিখুন।": "Enter your name.",
  "সহায়তা কীভাবে কাজে লাগতে পারে": "How Support May Help",
  "আপনার সহায়তায় যে কাজগুলো হতে পারে": "What Your Support May Help With",
  "আপনার সাথে যোগাযোগ": "How the team can reach you",
  "আপনি কি রক্ত পেয়েছেন?": "Did you receive blood?",
  "আবার চেষ্টা করুন": "Try again",
  "আমাদের অর্জন": "Impact",
  "আমাদের পরবর্তী রক্তদান শিবির ও কর্মসূচিতে যুক্ত হোন।":
    "Join our next blood donation camps and programs.",
  "আমাদের মিশনে পাশে দাঁড়ান": "Support Our Mission",
  "আমাদের লক্ষ্য ও স্বপ্ন": "Our Mission & Vision",
  "আমাদের সম্পর্কে": "About us",
  "পৃষ্ঠার পথনির্দেশ": "Breadcrumb",
  "আমাদের হিসাব, সবার সামনে": "Where the money goes",
  "আমি বর্তমানে রক্তদানে প্রস্তুত আছি।":
    "I am currently available to donate blood.",
  "আমি রক্ত চাওয়া, দাতা খোঁজা, নিবন্ধন, ডোনেশন ইত্যাদিতে সাহায্য করি। / দিয়ে শর্টকাট বা যা খুশি জিজ্ঞাসা করুন!":
    "I can help with blood requests, finding donors, registration, donations, and more. Type / for shortcuts or ask me anything!",
  "আমি শুধু আমার নাম, রক্তের গ্রুপ, জেলা ও উপজেলা প্রকাশ্য তালিকায় দেখাতে সম্মতি দিচ্ছি।":
    "I agree to list only my name, blood group, district and upazila publicly.",
  আয়: "Income",
  "আয় − ব্যয়": "Income − expense",
  আসছে: "upcoming",
  "আসন্ন কর্মসূচি": "Upcoming",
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
  "এই নোটিশটি শুধু যে ব্রাউজার থেকে অনুরোধ করা হয়েছিল সেখানেই দেখা যায়।":
    "This notice is visible only on the browser used to post the request.",
  "এই ফিল্টারে কোনো অনুরোধ পাওয়া যায়নি": "No requests match these filters",
  "এই বিবরণ প্রকাশ্য তালিকায় দেখা যেতে পারে। ফোন নম্বর বা ব্যক্তিগত চিকিৎসা-তথ্য লিখবেন না।":
    "This note may be visible publicly. Do not include phone numbers or private medical details.",
  "এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয়।":
    "Voice input not supported in this browser.",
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
  "ক্যাশিয়ার হিসাব প্রকাশ করলে এখানে দেখা যাবে।":
    "Entries appear here once the cashier publishes them.",
  খুঁজুন: "Find",
  গোপনীয়তা: "Privacy",
  "গোপনীয়তা নীতি →": "Privacy policy →",
  "প্রকাশ্য অনুরোধের তালিকা": "Public request listings",
  "আপনার অনুরোধে রোগীর নাম, যোগাযোগকারীর নাম ও আপনার লেখা নোট প্রকাশ্যে দেখা যায়। শুধু প্রয়োজনীয় তথ্য দিন, আর নোটে কখনো ফোন নম্বর বা ব্যক্তিগত চিকিৎসা-তথ্য লিখবেন না।":
    "Your request appears publicly with the patient's name, the contact name and your note. Provide only what is needed, and never put phone numbers or private medical details in the note.",
  গ্রুপ: "Group",
  "গ্রুপ অনুযায়ী দাতা": "Donors by blood group",
  "গ্রুপ বেছে নিন": "Choose a group",
  "চলমান অনুরোধ": "Active Requests",
  "চলমান রক্তের অনুরোধ": "Open blood requests",
  "চিহ্নিত তথ্যগুলো যাচাই করে ঠিক করুন।":
    "Please review the highlighted fields.",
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
  "দাতা-তালিকায় ফোন নম্বর কখনো প্রকাশ করা হয় না; কেবল অনুমতিপ্রাপ্ত স্বেচ্ছাসেবকেরা তা দেখেন।":
    "Phone numbers are never published in the donor listing; only authorised volunteers can see them.",
  "তালিকা খুলুন": "Open directory",
  "এই ফর্মে প্রকাশ্য তালিকা ঐচ্ছিক": "Public listing is optional in this form",
  "প্রকাশ্য দাতা তালিকা": "Public donor listing",
  "প্রকাশ্য তালিকার পছন্দ": "Public listing preference",
  "রক্তের গ্রুপ বেছে নিন": "Choose a blood group",
  "জন দাতা পাওয়া গেছে": "donors found",
  "সব গ্রুপ": "All groups",
  "এই ফিল্টারে কোনো দাতা পাওয়া যায়নি": "No donors match these filters",
  "বর্তমানে কোনো দাতা-রেকর্ড তালিকাভুক্ত নেই": "No donor records are currently listed",
  "এখনো কোনো দাতা প্রকাশ্যে তালিকাভুক্ত হতে সম্মতি দেননি": "No donor has agreed to be listed publicly yet",
  "সংগঠনে নিবন্ধিত দাতা আছেন, কিন্তু প্রত্যেকের লিখিত সম্মতি ছাড়া নাম প্রকাশ করা হয় না — তাই এই প্রকাশ্য তালিকা খালি থাকতে পারে। রক্তের প্রয়োজনে “রক্তের অনুরোধ” দিয়ে ব্লাড ডেস্কে যোগাযোগ করুন।":
    "The society has registered donors, but names are only listed with each donor's written consent — so this public list can stay empty. Use “Request blood” to reach the blood desk.",
  "তালিকায় থাকা সবার পক্ষে এখনই রক্ত দেওয়া সম্ভব নাও হতে পারে — আগে ফোনে নিশ্চিত হয়ে নিন।":
    "Not everyone listed is free to donate right now — confirm by phone before you rely on it.",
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
  "প্রকাশ্য অনুরোধ তালিকায় আপনার ফোন নম্বর দেখা যায় না; কল ও WhatsApp বোতাম আপনার দেওয়া নম্বরই ব্যবহার করে। যে নম্বরে যোগাযোগ করতে সম্মত, সেটিই দিন।":
    "The public request list never shows your phone number; the call and WhatsApp buttons use the number you enter here. Use one you are happy to be contacted on.",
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
  "অনুরোধ পোস্ট করলে রোগীর নাম, হাসপাতাল ও আপনার নোট প্রকাশ্য তালিকায় যোগ হয়।":
    "Posting a request adds the patient's name, hospital and your note to the public list.",
  "আপনার অনুরোধ প্রকাশ্য তালিকায় দেখা যেতে পারে — তাই সংবেদনশীল তথ্য শেয়ার করা এড়িয়ে চলুন।":
    "Your request may appear in the public list, so avoid sharing sensitive details.",
  "প্রথম রক্তদাতা হিসেবে যুক্ত হোন!":
    "Be the first to join the public directory.",
  "প্রয়োজন হলে লিখুন": "Only if relevant",
  "প্রয়োজনীয় ইউনিট *": "Units needed *",
  "প্রশ্ন, পরামর্শ বা সহযোগিতার জন্য যোগাযোগ করুন।":
    "Questions, suggestions or partnership? Reach out.",
  "প্রায়শই জিজ্ঞাসিত প্রশ্ন": "Frequently asked questions",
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
  "মোবাইল নম্বর *": "Mobile number *",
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
  "রক্তদান গাইড": "Donation guide",
  "এই পরীক্ষা চিকিৎসা-পরামর্শ বা ছাড়পত্র নয়; চূড়ান্ত যোগ্যতা ঠিক করে রক্তদান কেন্দ্র।":
    "This check is not medical advice or clearance; the blood-donation centre makes the final eligibility decision.",
  "রক্তদাতা হিসেবে নিবন্ধন করতে কী লাগে?":
    "What do I need to register as a donor?",
  "নাম, রক্তের গ্রুপ, জেলা ও উপজেলা আর একটি ফোন নম্বর — এই চারটি তথ্যই যথেষ্ট। আপনি নিজেই বেছে নেবেন আপনার তথ্য প্রকাশ্য তালিকায় দেখা যাবে কি না; ফোন নম্বর সেখানে কখনো দেখানো হয় না।":
    "Your name, blood group, district and upazila, and a phone number — that is all. You decide whether your details appear in the public list, and your phone number never does.",
  "রক্ত দিতে বয়সের সীমা কত?":
    "What is the age limit for donating blood?",
  "রক্তদানের যোগ্যতা নির্ভর করে আপনার স্বাস্থ্য, স্থানীয় নিয়ম ও রক্তকেন্দ্রের পরীক্ষার ওপর। এই সাইট যোগ্যতা ঠিক করে না; রক্ত দেওয়ার আগে রক্তকেন্দ্র বা চিকিৎসকের সঙ্গে কথা বলুন।":
    "Eligibility depends on your health, local rules and the screening at the blood centre. This site does not decide eligibility — please talk to the blood centre or a doctor before donating.",
  "কতদিন পর পর রক্ত দেওয়া যায়?":
    "How often can I donate blood?",
  "পরবর্তী দানের উপযুক্ত সময় ব্যক্তির স্বাস্থ্য ও রক্তকেন্দ্রের নীতির ওপর নির্ভর করে। শেষ দানের তারিখসহ রক্তকেন্দ্র বা চিকিৎসকের কাছ থেকে পরামর্শ নিন; এখানে নির্দিষ্ট বিরতির নির্দেশনা দেওয়া হচ্ছে না।":
    "The right interval depends on your health and the centre's rules. Tell the blood centre when you last donated and follow their advice.",
  "জরুরি রক্ত লাগলে কীভাবে অনুরোধ করব?":
    "How do I ask for blood in an emergency?",
  "'রক্ত লাগবে?' পেজে শুধু প্রয়োজনীয় তথ্য দিয়ে অনুরোধ জমা দিন; অনুরোধের কিছু তথ্য প্রকাশ্য তালিকায় দেখা যেতে পারে। সাড়া নিশ্চিত নয়—জরুরি অবস্থায় হাসপাতাল বা ব্লাড ব্যাংকের সঙ্গে সরাসরি যোগাযোগ করুন।":
    "Post a request on the “Need blood?” page with only the necessary details — some of it appears in the public list. For a life-threatening emergency, contact the hospital or blood bank directly.",
  "আমার তথ্য কি নিরাপদ?":
    "Is my information safe?",
  "এই FAQ থেকে তথ্যের নিরাপত্তা যাচাই করা যায় না। কী তথ্য সংগ্রহ ও ব্যবহার হয় জানতে গোপনীয়তা নীতি পড়ুন এবং ফর্মে প্রয়োজনের অতিরিক্ত বা সংবেদনশীল তথ্য দেবেন না।":
    "Your phone number is never published, and only authorised volunteers see your details. Read the privacy policy to see exactly what we collect, and never submit more than is needed.",
  "এই পরিষেবা কি ফ্রি?":
    "Is this service free?",
  "হ্যাঁ, সম্পূর্ণ ফ্রি। রক্তদাতা খোঁজা বা রক্তের অনুরোধ জানানোর জন্য কোনো টাকা লাগে না। কেউ টাকা চাইলে আমাদের জানান।":
    "Yes, completely free. You never pay to find a donor or to post a request. If anyone asks you for money, tell us.",

  "সংগঠনে দাতা নিবন্ধিত আছেন, তবে প্রত্যেকের নাম এখানে দেখা যায় কেবল তাঁর সম্মতিতে — তাই এই প্রকাশ্য তালিকা খালি থাকতে পারে। “রক্তের অনুরোধ” দিয়ে আমাদের সঙ্গে যোগাযোগ করুন।":
    "The society has registered donors, but a name appears here only with that donor's consent — so this public list can stay empty. Use “Request blood” to reach the blood desk.",
  "জন নিবন্ধিত দাতা": "donors registered",
  "রক্তদান রেকর্ড": "Donation Records",
  "রক্তদান শিবির, সচেতনতামূলক ও সামাজিক কর্মসূচি।":
    "Blood donation camps, awareness programs and community events.",
  "রক্তদানের প্রস্তুতি": "Donation availability",
  "রক্তের অনুরোধ করুন": "Request blood",
  "রক্তের অনুরোধ ফিল্টার": "Filter blood requests",
  "রক্তের অনুরোধের ফলাফল": "Blood request results",
  "রক্তের অনুরোধের ভিউ": "Blood request views",
  "রক্তের গ্রুপ": "Blood group",
  "হটকে অ্যাকশন": "Quick actions",
  "সেবা": "Services",
  "সেবা, পেজ বা গ্রুপ খুঁজুন…": "Find a service, page or group…",
  "রক্তের গ্রুপ *": "Blood group *",
  "রক্তের গ্রুপ নির্বাচন করুন": "Select a group",
  "রক্তের গ্রুপ নির্বাচন করুন।": "Choose a blood group.",
  "রক্তের তথ্য": "Request",
  রিফ্রেশ: "Refresh",
  "রোগী ও হাসপাতাল": "Patient and hospital",
  "রক্ত ও তারিখ": "Blood and date",
  "হাসপাতালের নামের প্রথম অক্ষর লিখুন — চেনা হাসপাতাল সুপারিশে আসবে।":
    "Type the first letters — hospitals we know appear as suggestions.",
  "রিপোর্ট নেই? হাসপাতালেই পরীক্ষা করা যায় — জমা দেওয়ার আগে জেনে নিন।":
    "No report yet? The hospital can check it — ask them before you submit.",
  "রোগী, হাসপাতাল, এলাকা": "Patient, hospital, area",
  "রোগীর অবস্থা / রোগ (ঐচ্ছিক)": "Condition / disease (optional)",
  "রোগীর নাম": "Patient name",
  "রোগীর নাম *": "Patient name *",
  "রোগীর বয়স (ঐচ্ছিক)": "Patient age (optional)",
  "রোগীর লিঙ্গ (ঐচ্ছিক)": "Patient gender (optional)",
  লাইভ: "LIVE",
  "লাইভ অনুরোধ": "Live requests",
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
  "স্বেচ্ছাসেবী সংগঠন": "Voluntary society",
  হাসপাতাল: "Hospital",
  "হাসপাতাল *": "Hospital *",
  "হিমোগ্লোবিন (g/dL) *": "Hemoglobin (g/dL) *",
  "হিমোগ্লোবিনের মান লিখুন।": "Enter the hemoglobin value.",
  "০ থেকে ১২০-এর মধ্যে বয়স লিখুন।": "Enter an age from 0 to 120.",
  "হিসাব আনা যায়নি": "The ledger could not be loaded",
  "হোমে ফিরুন": "Back home",
  "হ্যাঁ, রক্ত পেয়েছি": "Yes, we received blood",
  "১ থেকে ১০ ইউনিটের মধ্যে লিখুন।": "Enter between 1 and 10 units.",
  "↺ অটোতে ফিরুন": "↺ Reset to auto",
  "✓ আপনি এখন রক্তদানে প্রস্তুত হতে পারেন।":
    "✓ You may be eligible to donate now.",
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
  "চাঁদার পর্দা": "Dues screen",
  "নাম, রসিদ বা ভাউচার নং…": "Name, receipt or voucher no…",
  "রসিদ খুঁজুন": "Search receipts",
  "কিছু পাওয়া যায়নি": "Nothing found",
  "অন্য নাম, রসিদ কোড বা বছর দিয়ে খুঁজুন।": "Try another name, receipt code or year.",
  "চাঁদার পর্দায় যান": "Go to the dues screen",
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
  "প্রিন্ট ও যাচাই": "Print and verify",
  "সক্রিয় হিসেবে চিহ্নিত": "Marked active",
  "সম্পন্ন হিসেবে চিহ্নিত": "Marked completed",
  "Every seat for this role is taken — no invitation can be sent right now.":
    "এই পদে সব আসন পূর্ণ — বর্তমানে আমন্ত্রণ পাঠানো যাবে না।",

  "সামঞ্জস্যতার chart সরলীকৃত; উপযুক্ততা হাসপাতাল বা blood bank নিশ্চিত করে।":
    "Compatibility charts are simplified; a hospital or blood bank confirms suitability.",
  "সক্রিয় হিসেবে চিহ্নিত অনুরোধ":
    "Requests marked active",
  "এই মুহূর্তে সক্রিয় হিসেবে চিহ্নিত কোনো অনুরোধ তালিকাভুক্ত নেই":
    "No requests marked active are listed right now",
  "ওয়েবসাইটে আপনার অনুরোধ জমা হয়েছে":
    "The website accepted your request submission",
  "এই ফর্মে যোগাযোগের নম্বর আবশ্যক। এর বাইরে সংবেদনশীল তথ্য যোগ করবেন না।":
    "A contact number is required for this form. Please do not add sensitive details beyond it.",
  "এটি সাইটে তালিকাভুক্ত অনুরোধের রেকর্ড। তথ্য, অবস্থা বা যোগাযোগের সুযোগ পুরোনো বা অনুপলভ্য হতে পারে; দাতা পাওয়া বা সাড়া নিশ্চিত নয়। জরুরি প্রয়োজনে সরাসরি হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করুন।":
    "This is a request record listed on the site. Details, status, and contact access may be outdated or unavailable; donor availability and response are not guaranteed. For urgent needs, contact a hospital or blood bank directly.",
  "রক্তের প্রয়োজন হিসেবে তালিকাভুক্ত":
    "Listed as needing blood",
  "এই সাইটে সক্রিয় হিসেবে চিহ্নিত অনুরোধের রেকর্ড — দেখুন →":
    "request records are marked active on this site — view →",
  "অনুরোধের রেকর্ড খুঁজুন":
    "Search for a request record",
  "এই পৃষ্ঠায় শুধু সাইটে থাকা অবস্থা দেখানো হয়; তথ্য পুরোনো হতে পারে, আর সম্পন্ন হিসেবে চিহ্নিত হওয়া রক্ত পাওয়া বা রোগীর ফল নিশ্চিত করে না।":
    "This page shows site-listed status only; details may be outdated, and a completed mark does not confirm blood receipt or patient outcome.",
  "রোগীর নাম, হাসপাতাল বা অনুরোধ আইডি দিয়ে খুঁজুন। ফোন নম্বর দিয়ে এখানে খোঁজা যায় না।":
    "Search by patient name, hospital, or request ID. Phone search is not available here; this does not verify other privacy filters.",
  "মিল থাকা অনুরোধের রেকর্ড পাওয়া যায়নি":
    "No matching request record was found",
  "খোঁজের ফল অসম্পূর্ণ বা দেরিতে আসতে পারে; কোনো ফল না থাকা মানে কারও রক্তের প্রয়োজন নেই—এমন নয়। জরুরি প্রয়োজনে হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করুন।":
    "Search results may be incomplete or delayed; no match does not mean no one needs blood. For urgent needs, contact a hospital or blood bank.",
  "সরলীকৃত ABO/Rh ছক দেখতে গ্রুপ বেছে নিন। এটি সাধারণ ধারণার জন্য, কোনো নির্দিষ্ট রোগীর সিদ্ধান্ত নয়; কোন রক্ত মিলবে তা হাসপাতাল বা ব্লাড ব্যাংকের পরীক্ষাতেই ঠিক হয়।":
    "Choose a group to view a simplified ABO/Rh red-cell chart. It is general educational information, not a compatibility decision for a specific patient; a hospital or blood bank determines suitability and required testing.",
  "সরলীকৃত ছকে O−":
    "O− in simplified red-cell charts",
  "সরলীকৃত ছকে O−-কে অনেক সময় ‘সর্বজনীন দাতা’ বলা হয়; তবে এটি সব ক্ষেত্রে নিয়ম নয়। নির্দিষ্ট রোগীর জন্য কোন রক্ত উপযুক্ত, তা ব্লাড ব্যাংকই ঠিক করে।":
    "O− is often called a universal red-cell donor in simplified ABO/Rh charts; this is not a blanket transfusion rule. A blood bank must assess the specific patient and product.",
  "সরলীকৃত ছকে AB+":
    "AB+ in simplified red-cell charts",
  "এই সরলীকৃত ছকে AB+ সব গ্রুপের রক্ত নিতে পারে বলে দেখানো হয়েছে; নির্দিষ্ট ক্ষেত্রে উপযুক্ততা ব্লাড ব্যাংক নিশ্চিত করে।":
    "AB+ is shown as able to receive red cells from all listed ABO/Rh groups in this simplified chart; a blood bank must confirm specific suitability.",
  "এই গ্রুপের দাতা-রেকর্ড খুঁজুন":
    "Search donor records for this group",
  "সরলীকৃত ABO/Rh ছক":
    "Simplified ABO/Rh red-cell chart",
  "সারিতে দাতার গ্রুপ, কলামে গ্রহীতার গ্রুপ; এই ছক ব্লাড ব্যাংকের পরীক্ষার বিকল্প নয়।":
    "Rows are donor groups and columns are recipient groups; this simplified chart does not replace blood-bank testing.",
  "সরলীকৃত সামঞ্জস্যতার ছক — সারিতে দাতা, কলামে গ্রহীতা; উপযুক্ততা হাসপাতাল বা ব্লাড ব্যাংকে নিশ্চিত করুন।":
    "Simplified red-cell compatibility chart — rows are donors and columns are recipients; confirm suitability with a hospital or blood bank.",
  "প্লাজমার নিয়ম এই ছক থেকে আলাদা। প্লাজমায় AB-কে অনেক সময় ‘সর্বজনীন দাতা’ আর O-কে ‘সর্বজনীন গ্রহীতা’ বলা হয়; তবে কোন উপাদান উপযুক্ত, তা হাসপাতাল বা ব্লাড ব্যাংকের পরীক্ষাই ঠিক করে। অণুচক্রিকার (প্লেটলেট) নিয়মও ভিন্ন।":
    "Plasma rules differ from this red-cell chart. In simplified ABO plasma guidance, group AB is often described as a universal donor and group O as a universal recipient; actual component suitability and testing must be determined by a hospital or blood bank. Platelet rules also differ.",
  "সাম্প্রতিক কার্যকলাপ":
    "Recent activity",
  "নির্দিষ্ট বিরতিতে হালনাগাদ হয়":
    "Refreshes periodically",
  "আমরা শুধু জরুরি মুহূর্তে দাতা ও রোগীর পরিবারের মধ্যে যোগাযোগের পথ করে দিই। দাতা কখন রক্ত দিতে পারবেন এবং রোগীর চিকিৎসার ফল কেমন হবে, তা নির্ভর করে হাসপাতাল ও রক্তদাতার ওপর — চিকিৎসক ও ব্লাড ব্যাংকের পরামর্শ মেনে চলুন।":
    "We help people find each other in an emergency. Whether a donor is free to donate, and how the patient does, depends on the hospital and the donor — please follow the guidance of the doctors and the blood bank.",
  "সাইটের তথ্য চিকিৎসকের পরামর্শ, রক্ত-পরীক্ষা বা চিকিৎসার বিকল্প নয়। উপযুক্ততা ও চিকিৎসা ঠিক করে হাসপাতাল বা ব্লাড ব্যাংক।":
    "The site is not a substitute for clinical assessment, transfusion testing, or treatment. A hospital or blood bank determines suitability and care.",
  "ওয়েবসাইট আপনার স্বেচ্ছাসেবক আবেদন জমা গ্রহণ করেছে। পর্যালোচনা, অনুমোদন বা পরে যোগাযোগ নিশ্চিত নয়।":
    "The website accepted your volunteer application. Review, approval, or follow-up contact is not guaranteed.",
  "স্বেচ্ছাসেবায় অংশগ্রহণ স্থানীয় সমন্বয়ে সহায়তা করতে পারে; ফলাফল বা সাড়া নিশ্চিত নয়।":
    "Volunteer participation may support community coordination; outcomes and responses are not guaranteed.",
  "এই ফর্মে যোগাযোগের তথ্য নেওয়া হয়। শুধু প্রয়োজনীয় তথ্য দিন।":
    "This form collects contact details. Please give only what is necessary.",
  "নিবন্ধন দাতা-তথ্য সমন্বয়ে সহায়তা করতে পারে; দাতা পাওয়া বা রোগীর ফল নিশ্চিত নয়।":
    "Registering may support donor-information coordination; donor availability and patient outcomes are not guaranteed.",
  "এই যোগাযোগের তথ্য সমিতির নিজের রেকর্ড থেকে নেওয়া। ফোন করার সময় ব্যক্তিগত বা চিকিৎসাসংক্রান্ত সংবেদনশীল তথ্য শেয়ার করবেন না।":
    "These contact details come from the society's own records. Please do not share sensitive personal or medical information when you call.",
  "জরুরি নম্বর, দাতা নিবন্ধন, রক্তের সামঞ্জস্যতা, অনুরোধের তালিকা ও SOS বার্তা — সব এক জায়গায়।":
    "Browse links for emergency information, donor registration, compatibility guidance, request records, and SOS sharing. Service availability and response are not guaranteed.",
  "প্রাসঙ্গিক পৃষ্ঠা ও সম্ভাব্য পরবর্তী পদক্ষেপ দেখতে ৩টি প্রশ্নের উত্তর দিন।":
    "Answer 3 questions to see relevant pages and possible next steps.",
  "আপনার দেওয়া প্রতিটি চাঁদার রসিদ এখানে দেখা যায়। কোনো অমিল থাকলে অর্থ সম্পাদকের সঙ্গে যোগাযোগ করুন।":
    "Every subscription receipt you have paid is listed here. If something does not match, talk to the finance officer.",
  "এই বছরের জন্য কোনো রসিদ-রেকর্ড ফেরত আসেনি":
    "No receipt records were returned for this year",
  "এই বছরের জন্য কোনো রসিদ-রেকর্ড ফেরত আসেনি। এতে পরিশোধ হয়েছে কি না নিশ্চিত হয় না; অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে যাচাই করুন।":
    "No receipt record was returned for this year. This does not confirm whether a payment occurred; verify with an authorized finance officer.",
  "বাতিল বা সংশোধিত এন্ট্রি এখানেই বাতিল হিসেবে দেখা যায়। সংশোধনের কারণ জানতে অর্থ সম্পাদকের সঙ্গে কথা বলুন।":
    "A voided or reversed entry stays visible here, marked as void. Ask the finance officer if you need to know why it was corrected.",
  "এখানে দেখানো রসিদ-রেকর্ড অসম্পূর্ণ হতে পারে; অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে পরিশোধ ও ভাউচারের তথ্য নিশ্চিত করুন।":
    "Receipt records shown here may be incomplete; confirm payment and voucher details with an authorized finance officer.",
  "সাইটে নথিভুক্ত যোগদানের মাস ধরে চাঁদা হিসাব করা হয়; সদস্যের রেকর্ড ও প্রযোজ্য হার অনুমোদিত অর্থ-দায়িত্বশীল ব্যক্তির কাছে যাচাই করুন।":
    "The site estimates dues from the recorded join month; verify the member record and applicable rate with an authorized finance officer.",
  "এখানে প্রতিটি রসিদ ও হিসাবের এন্ট্রি দেখা যায়, আর প্রতিটির পেছনের ভাউচার সংরক্ষিত থাকে।":
    "Every receipt and ledger entry is listed here, and the voucher behind each one is kept on file.",
  "অন্য এলাকা বা রক্তের গ্রুপ বেছে দেখুন, অথবা তালিকাভুক্ত অনুরোধ খুঁজুন।":
    "Try a different area or blood group, or search the request listings.",

  "আমি বর্তমানে রক্তদানে সম্ভাব্যভাবে উপলভ্য বলে ইঙ্গিত দিচ্ছি; এটি নিশ্চিত প্রাপ্যতা নয়।":
    "I currently indicate possible availability to donate; this is not confirmed.",
  "তালিকাভুক্ত অনুরোধ":
    "Listed requests",
  "এই ফোন, ইমেইল ও ঠিকানা সমিতির নিজের তালিকা থেকে নেওয়া। ব্যক্তিগত বা চিকিৎসাসংক্রান্ত সংবেদনশীল তথ্য পাঠাবেন না।":
    "These phone, email and address details come from the society's own list. Please do not send sensitive personal or medical information.",
  "ওয়েবসাইট আপনার বার্তা গ্রহণ করেছে; জবাব নিশ্চিত নয়।":
    "The website accepted your message; a reply is not guaranteed.",
  "ফর্মে আপনি নিজেই বেছে নিতে পারেন আপনার তথ্য প্রকাশ্য তালিকায় দেখানো হবে কি না। তালিকায় থাকা মানে এই নয় যে দাতা এখনই রক্ত দিতে প্রস্তুত।":
    "The form lets you choose whether to be listed publicly. A listing does not guarantee the donor is free to donate right now.",
  "তালিকার সারসংক্ষেপ":
    "Directory summary",
  "কিছু অনুরোধের তথ্য প্রকাশ্য তালিকায় দেখা যেতে পারে। পরে যোগাযোগ, দাতা পাওয়া বা সাড়া নিশ্চিত নয়; পরে যোগাযোগ চাইলে আপনার দেওয়া নম্বরটি সচল রাখুন।":
    "Some request details may appear in a public list. Follow-up, donor availability, and response are not guaranteed; if you want follow-up, keep the number you provided reachable.",
  "শুধু প্রয়োজনীয় তথ্য দিন — অনুরোধের কিছু তথ্য প্রকাশ্য তালিকায় দেখা যায়।":
    "Submit only necessary details — some request information appears in the public list.",
  "প্রকাশ্য তথ্য ও গোপনীয়তা যাচাই":
    "Public data and privacy checks",
  "এখানে কেবল সংগঠনের আয়-ব্যয়ের সারাংশ ও এন্ট্রি দেখা যায় — কোনো সদস্যের ব্যক্তিগত তথ্য বা অভ্যন্তরীণ নোট নয়।":
    "Only the society's income and expense summaries and entries are shown here — no member's personal information or internal notes.",
  "আসসালামু আলাইকুম! আমি শান্তি, একটি AI সহকারী। রক্তের অনুরোধ, দাতা ও সাইট সম্পর্কে প্রশ্নের উত্তর দেওয়ার চেষ্টা করতে পারি। শর্টকাটের জন্য / লিখুন।":
    "Assalamu Alaikum! I'm Shanti, an AI helper. I can try to answer questions about blood requests, donors, and the site. Type / for shortcuts.",
  "দাতা-রেকর্ড":
    "Donor records",
  "নথিভুক্ত রক্তের ইউনিট":
    "Recorded blood units",
  "স্বেচ্ছাসেবক-রেকর্ড":
    "Volunteer records",
  "গল্পগুলো সংশ্লিষ্ট ব্যক্তিদের সম্মতি নিয়ে প্রকাশ করা হয়; রোগীর ব্যক্তিগত তথ্য গোপন রাখা হয়।":
    "Stories are published with the consent of the people involved; patients' personal details are kept private.",
  "আপনাকেও ধন্যবাদ! স্বেচ্ছায় রক্তদান রোগীর চিকিৎসায় সহায়তা করতে পারে; চিকিৎসার ফল নিশ্চিত নয়।":
    "You're welcome! Voluntary donation may support patient care; medical outcomes are not guaranteed.",
  "এই সরলীকৃত ছক শুধু সাধারণ ধারণার জন্য; নির্দিষ্ট রোগীর উপযুক্ততা বা পরীক্ষা এটি ঠিক করে না। সিদ্ধান্ত নেয় হাসপাতাল বা ব্লাড ব্যাংক।":
    "This simplified chart is for general education only; it does not determine suitability or required testing for a specific patient. A hospital or blood bank decides.",
  "৩ডি দৃষ্টিকোণ": "3D Perspective",
  "২ডি দৃশ্য": "2D View",
  "এক্সেল/CSV": "Excel/CSV",
  "✓ কিউআর": "✓ QR",
  "অনুমতি পরিবর্তন করা যায়নি।": "Could not change the permission.",
  "অনুমতি হালনাগাদ হয়েছে।": "Permission updated.",
  "অনুরোধ হালনাগাদ করা যায়নি।": "Could not update the request.",
  "অনুরোধ অনুমোদিত হয়েছে।": "Request approved.",
  "অনুরোধ প্রত্যাখ্যান হয়েছে।": "Request rejected.",
  "অনুরোধ তালিকা আনা যায়নি।": "Request list could not be loaded.",
  "দাতার নম্বরের অনুরোধ দেখার অনুমতি নেই": "Donor phone request permission required",
  "শুধু মনোনীত সংগঠনের দায়িত্বশীলরা অনুরোধ দেখতে পারবেন।": "Only designated society officers can view these requests.",
  "দাতার ফোন নম্বরের অনুরোধ": "Donor phone-number requests",
  "আবেদনকারীর সাথে অফলাইনে ফোনে কথা বলে যাচাই করার পরই অনুমোদন দিন।": "Call the requester offline and verify the need before approving.",
  "অপেক্ষমাণ অনুরোধ": "Pending requests",
  "আবেদনকারী": "Requester",
  "অনুমোদিত লিংকের মেয়াদ": "Approved link expires",
  "অফলাইনে যাচাই করে অনুমোদন": "Approve after offline verification",
  "মনোনীত পর্যালোচক": "Designated reviewers",
  "সভাপতি বা প্রতিষ্ঠাতা সক্রিয় সদস্যকে ৯০ দিনের জন্য মনোনীত বা প্রত্যাহার করতে পারেন।": "The president or founder can nominate or remove an active member for 90 days.",
  "মনোনীত করুন": "Nominate",
  "নাম নেই": "No name",
  "মেয়াদ": "Expiry",
  "মেয়াদ শেষ": "Expired",
  "অপেক্ষমাণ": "Pending",
  "অনুমোদিত": "Approved",
  "প্রত্যাখ্যাত": "Rejected",
  "প্রত্যাখ্যান": "Reject",
  "এখনো কোনো অনুরোধ আসেনি।": "There are no requests yet.",
  "অনুমতি বাতিল": "Revoke access",
  "দাতা নম্বর অনুরোধের অবস্থা": "Donor phone request status",
  "ইউনিট সংখ্যা": "Units needed",
  "যোগাযোগকারীর নাম": "Contact name",
  "যোগাযোগকারীর ফোন": "Contact phone",
  "সংরক্ষণ করুন": "Save",
  "উপজেলা, রক্তের গ্রুপ, তারিখ আর লিংক সবসময় যায়। রোগের তথ্য কখনো যায় না।": "Upazila, blood group, date and link are always sent. Illness details are never sent.",
  "বার্তার সেটিং লোড করা যায়নি।": "Could not load the message settings.",
  "সেটিং সংরক্ষণ হয়েছে।": "Settings saved.",
  "সেটিং সংরক্ষণ করা যায়নি।": "Settings could not be saved.",
  "বার্তায় কী দেখাবে (শুধু অ্যাডমিন)": "What the message shows (admins only)",
  "সতর্কতা: নাম বা ফোন চালু করলে Telegram গ্রুপের সবাই সেটা দেখবে। পাঠানো বার্তা ফেরানো যায় না।": "Warning: if name or phone is on, everyone in the Telegram group will see it. A sent message cannot be taken back.",
  "শিরোনাম": "Title",
  "প্রকার": "Type",
  "পদবি": "Position",
  "শ্রেণি": "Category",
  "মেথড নাম": "Method name",
  "অ্যাকাউন্ট নম্বর": "Account number",
  "অ্যাকাউন্ট টাইপ": "Account type",
  "ইভেন্টের নাম": "Event name",
  "প্রশ্ন": "Question",
  "উত্তর": "Answer",
  "সোর্স": "Source",
  "লিংক": "Link",
  "প্রকাশনা তারিখ": "Publication date",
  "নামের তালিকা": "Name list",
  "ভূমিকা": "Role",
  "রেটিং": "Rating",
// ---- phase19: blood community (reverse) ----
  "সম্প্রদায় পরিচালনা": "Community moderation",
  "সদস্যদের জমা দেওয়া রক্তদান রেকর্ড, সদস্যদের রিপোর্ট ও সাম্প্রতিক পোস্ট পর্যালোচনা করুন। এই পেজের প্রতিটি সংখ্যা লাইভ ডেটাবেস রেকর্ড থেকে আসে।": "Review member-submitted donation records, member reports and recent posts. Every count on this page comes from live database records.",
  "প্ল্যাটফর্মের পরিসংখ্যান": "Platform statistics",
  "যাচাইকৃত রক্তদান": "Verified donations",
  "যাচাইকৃত ইউনিট": "Verified units",
  "দাতাদের সাড়া": "Donor responses",
  "সম্প্রদায় পোস্ট": "Community posts",
  "প্রস্তুত দাতা": "Available donors",
  "ক্যাম্পেইন অংশগ্রহণকারী": "Campaign participants",
  "সম্পন্ন অনুরোধ": "Fulfilled requests",
  "প্ল্যাটফর্মের পরিসংখ্যান এখন পাওয়া যাচ্ছে না। সংখ্যা কখনো অনুমান করা হয় না।": "Platform statistics are unavailable right now. Counts are never estimated.",
  "যাচাইয়ের অপেক্ষায় রক্তদান রেকর্ড": "Donation records awaiting verification",
  "যাচাইয়ের অপেক্ষায় কোনো রেকর্ড নেই।": "No records are waiting for verification.",
  "খোলা সদস্য রিপোর্ট": "Open member reports",
  "এখন কোনো খোলা রিপোর্ট নেই।": "No open reports right now.",
  "রিপোর্ট করা পোস্ট দেখুন": "View reported post",
  "সাম্প্রতিক সম্প্রদায় পোস্ট": "Recent community posts",
  "এখনো কোনো সম্প্রদায় পোস্ট নেই।": "No community posts yet.",
  "রক্ত সচেতনতা কেন্দ্র": "Blood awareness center",
  "রক্তের গ্রুপ, যোগ্যতা, প্রস্তুতি, পরবর্তী যত্ন ও ভুল ধারণা সম্পর্কে সাধারণ তথ্য — যাতে নিরাপদে দান করতে পারেন ও আত্মবিশ্বাসের সঙ্গে সাহায্য করতে পারেন।": "General information about blood groups, eligibility, preparation, aftercare and misconceptions — so you can donate safely and help confidently.",
  "এই পেজটি শুধু সাধারণ শিক্ষামূলক তথ্য, চিকিৎসা পরামর্শ নয়। কে রক্ত দিতে বা নিতে পারবেন, তা পরীক্ষার পর যোগ্য চিকিৎসা কর্মীরাই ঠিক করেন।": "This page is general education only, not medical advice. Whether someone may donate or receive blood is decided by qualified medical staff and the blood bank after testing.",
  "রক্তের গ্রুপ সামঞ্জস্য ছক": "Blood group compatibility chart",
  "সাধারণ শিক্ষার জন্য একটি সরল লাল-কণিকা ছক। প্লাজমা ও প্লেটলেটের নিয়ম আলাদা হতে পারে, আর উপযুক্ততা ঠিক করে হাসপাতাল বা ব্লাড ব্যাংক।": "A simplified red-cell chart for general education. Plasma and platelets follow different rules, and a hospital or blood bank decides suitability.",
  "সামঞ্জস্য যাচাইকারী খুলুন": "Open the compatibility checker",
  "রক্তদানের যোগ্যতা যাচাই করুন": "Check donation eligibility",
  "রক্তদান, নিবন্ধন ও অনুরোধ সম্পর্কে আরও উত্তর FAQ-তে আছে।": "More answers about donating, registering and requesting blood are in the FAQ.",
  "FAQ পড়ুন": "Read the FAQ",
  "রক্তদান গাইড ও চেকলিস্ট": "Donation guide and checklist",
  "জরুরি যোগাযোগ": "Emergency contacts",
  "এই পোস্টটি লোড করা যায়নি": "This post could not be loaded",
  "সম্প্রদায় ফিডটি সাময়িকভাবে অনুপলব্ধ। কিছুক্ষণ পর আবার চেষ্টা করুন।": "The community feed is briefly unavailable. Please try again shortly.",
  "রক্ত সম্প্রদায়ে ফিরে যান": "Back to the blood community",
  "রক্ত সম্প্রদায়": "Blood community",
  "সম্প্রদায়ের পোস্ট": "Community post",
  "সদস্যদের রক্তের প্রয়োজন, দানের খবর ও সচেতনতা — শুধু রক্তদান সম্পর্কে। এখানে ফোন নম্বর কখনো পোস্ট হয় না; যোগাযোগ সবসময় অনুরোধের পেজ থেকেই হয়।": "Blood needs, donation news and awareness from members — only about blood donation. Phone numbers are never posted here; contact always goes through the request pages.",
  "জরুরি ভিত্তিতে রক্তের অনুরোধ করুন": "Request blood urgently",
  "এ পর্যন্ত সম্প্রদায়": "Community so far",
  "পোস্ট": "posts",
  "প্রস্তুত হিসেবে চিহ্নিত দাতা": "donors marked available",
  "বিভাগ দিয়ে পোস্ট ফিল্টার করুন": "Filter posts by category",
  "আমার পোস্ট": "My posts",
  "সব পোস্ট": "All posts",
  "রক্ত সম্প্রদায়ের সহায়তা": "Blood community help",
  "এই ফিড কীভাবে সাহায্য করে": "How this feed helps",
  "রক্তের প্রয়োজন দেখে অনুরোধের পেজ থেকে সাড়া দিন — আপনার ফোন নম্বর গোপন থাকে।": "See a blood need and respond from the request page — your phone number stays private.",
  "দাতারা তাঁদের প্রোফাইলে নিজেকে প্রস্তুত চিহ্নিত করতে পারেন, যাতে মিললে তাঁদের কাছে অনুরোধ পৌঁছায়।": "Donors can mark themselves available in their profile so matches can reach them.",
  "ক্যাম্পেইন পেজ থেকে ক্যাম্পেইনে নিবন্ধন করুন বা স্বেচ্ছাসেবক হোন।": "Register for a campaign or volunteer from the campaigns page.",
  "রক্তদান ক্যাম্পেইন": "Blood donation campaigns",
  "আমার সম্প্রদায় প্রোফাইল": "My community profile",
  "নিরাপদ থাকুন": "Stay safe",
  "ভুল তথ্যের পোস্ট ফ্ল্যাগ বোতাম দিয়ে রিপোর্ট করুন। এই ফিডের মাধ্যমে রক্তের প্রতিশ্রুতি দিয়ে কেউ টাকা চাইলে সেটাও রিপোর্ট করুন।": "Report misleading posts with the flag button. Never pay anyone who promises blood through this feed — report that too.",
  "প্রোফাইল কভার ছবি": "Profile cover photo",
  "যাচাইকৃত দাতা": "Verified donor",
  "শেষ রক্তদান": "Last donation",
  "রক্তদান": "donations",
  "রক্তদানের ইতিহাস": "Donation history",
  "এখানে শুধু কর্মীদের যাচাই করা রক্তদান রেকর্ড দেখানো হয়।": "Only staff-verified donation records are shown here.",
  "দেখানোর মতো যাচাইকৃত রক্তদান রেকর্ড এখনো নেই।": "No verified donation records to show yet.",
  "এই দাতার সম্প্রদায় পোস্ট": "Community posts by this donor",
  "সব সম্প্রদায় পোস্ট দেখুন": "See all community posts",
  "শুধু প্রস্তুত দাতা": "Available donors only",
  "যাঁরা নিজেকে রক্ত দিতে প্রস্তুত চিহ্নিত করেছেন": "Donors who marked themselves ready to donate",
  "মাস অনুযায়ী যাচাইকৃত রক্তদান": "Verified donations by month",
  "শুধু কর্মীদের যাচাই করা রেকর্ড থেকে গত ১২ মাসের হিসাব।": "Counted only from staff-verified donation records in the last 12 months.",
  "মাস অনুযায়ী যাচাইকৃত রক্তদান ইউনিটের ছক": "Monthly verified donation units chart",
  "রক্তের অনুরোধে সম্প্রদায়ের সাড়া:": "Community responses to blood requests:",
  "ক্যাম্পেইন অংশগ্রহণকারী:": "Campaign participants:",
  "বিজ্ঞপ্তি সেটিংস": "Notification settings",
  "খুলতে শিরোনামে চাপ দিন": "Tap the title to open",
  "সম্প্রদায়ের সদস্য": "Community member",
  "সম্প্রদায় ফিড দেখুন": "View the community feed",
  "আমার সাম্প্রতিক সম্প্রদায় পোস্ট": "My recent community posts",
  "তথ্যের জন্য দেখানো দাতা": "Donors shown for reference",
  "সামঞ্জস্যপূর্ণ গ্রুপের কাছাকাছি দাতা": "Nearby donors in a compatible group",
  "শুধু তথ্যের জন্য, দাতাদের তালিকাভুক্তির সম্মতি অনুযায়ী। এখানে ফোন নম্বর কখনো দেখানো হয় না; যোগ্যতা ও সামঞ্জস্য নিশ্চিত করে হাসপাতাল বা ব্লাড ব্যাংক।": "Shown for reference only, with the donors' listing consent. Phone numbers are never shown here; eligibility and compatibility are confirmed by the hospital or blood bank.",
  "রক্ত সম্প্রদায়ে শেয়ার করুন": "Share in the blood community",
  "এই রক্তদান রেকর্ড যাচাই করবেন?": "Verify this donation record?",
  "এই রক্তদান রেকর্ড বাতিল করবেন?": "Reject this donation record?",
  "যাচাই করুন": "Verify",
  "রক্তদান রেকর্ড যাচাই হয়েছে।": "Donation record verified.",
  "রক্তদান রেকর্ড যাচাই হয়নি।": "Donation record rejected.",
  "যাচাইকৃত": "Verified",
  "যাচাই হয়নি": "Not verified",
  "রিপোর্ট হালনাগাদ হয়েছে।": "Report updated.",
  "পর্যালোচনা হয়েছে": "Reviewed",
  "সমাধান হিসেবে চিহ্নিত করুন": "Mark resolved",
  "বাতিল করুন": "Dismiss",
  "মেয়াদ পার হওয়া রক্তের অনুরোধ শেষ করবেন?": "Expire past-due blood requests?",
  "যেসব খোলা অনুরোধের প্রয়োজন-তারিখ পার হয়ে গেছে, সেগুলো মেয়াদ শেষ হিসেবে চিহ্নিত হবে।": "Open requests whose needed date has passed will be marked expired.",
  "শেষ করুন": "Expire them",
  "মেয়াদ শেষ অনুরোধ:": "Expired requests:",
  "মেয়াদ পার হওয়া অনুরোধ শেষ করুন": "Expire past-due requests",
  "এই ক্যাম্পেইনে নিবন্ধন হয়েছে।": "Registered for this campaign.",
  "নিবন্ধন বাতিল হয়েছে।": "Registration cancelled.",
  "নিবন্ধন করতে লগইন করুন": "Log in to register",
  "স্বেচ্ছাসেবক হিসেবে নিবন্ধিত": "Registered as volunteer",
  "দাতা হিসেবে নিবন্ধিত": "Registered as donor",
  "নিবন্ধন বাতিল করুন": "Cancel registration",
  "স্বেচ্ছাসেবক হিসেবে যোগ দিন": "Join as volunteer",
  "রক্তদান সম্পর্কে কিছু লিখুন, অথবা ছোট ছোট বাক্যে ভাগ করে লিখুন।": "Write something about blood donation, or separate shorter sentences.",
  "বিভাগ ও রক্তের গ্রুপ যাচাই করুন।": "Please check the category and blood group.",
  "আপনার পোস্ট প্রকাশ হয়েছে।": "Your post has been published.",
  "আপনি সম্প্রতি অনেকবার পোস্ট করেছেন। একটু অপেক্ষা করুন।": "You have posted many times recently. Please wait a little.",
  "রক্তের পোস্ট লিখুন": "Write a blood post",
  "রক্তের প্রয়োজন, দানের খবর বা সচেতনতা জানান…": "Share blood need, donation news or awareness…",
  "পোস্টের বিভাগ": "Post category",
  "রক্তের গ্রুপ (ঐচ্ছিক)": "Blood group (optional)",
  "কোনোটিই নয়": "None",
  "রক্তের অনুরোধ লিংক করুন (ঐচ্ছিক)": "Link a blood request (optional)",
  "ক্যাম্পেইন লিংক করুন (ঐচ্ছিক)": "Link a campaign (optional)",
  "নির্বাচিত ছবি": "Selected photos",
  "নির্বাচিত ছবির পূর্বরূপ": "Selected photo preview",
  "ছবি সরান": "Remove photo",
  "ছবি যোগ করুন": "Add photos",
  "সর্বোচ্চ ৪টি ছবি, প্রতিটি ২০০ কেবির মধ্যে": "Up to 4 photos, each within 200 KB",
  "পোস্ট করুন": "Post",
  "এই মন্তব্য মুছবেন?": "Delete this comment?",
  "মন্তব্যের লেখাটি সরিয়ে দেওয়া হবে।": "The comment text will be removed.",
  "মুছুন": "Delete",
  "এই মন্তব্যটি সরানো হয়েছে": "This comment was removed",
  "মন্তব্য সম্পাদনা করুন": "Edit comment",
  "উত্তর দিন": "Reply",
  "সম্পাদনা করুন": "Edit",
  "সংরক্ষিত": "Saved",
  "সংরক্ষণ থেকে সরানো হয়েছে": "Removed from saved",
  "রক্ত সম্প্রদায় পোস্ট": "Blood community post",
  "লিংক কপি হয়েছে": "Link copied",
  "শেয়ার করতে এই লিংক কপি করুন": "Copy this link to share",
  "আপনি এই পোস্টটি আগেই রিপোর্ট করেছেন। আমাদের দল এটি পর্যালোচনা করবে।": "You have already reported this post. Our team will review it.",
  "রিপোর্ট পাওয়া গেছে। আমাদের দল এটি পর্যালোচনা করবে।": "Report received. Our team will review it.",
  "পোস্ট হালনাগাদ হয়েছে": "Post updated",
  "ছবি আপলোড হয়নি": "Photo upload failed",
  "এই পোস্ট মুছবেন?": "Delete this post?",
  "রক্ত সম্প্রদায় ফিড থেকে পোস্টটি সরিয়ে দেওয়া হবে।": "The post will be removed from the blood community feed.",
  "এই পোস্ট লুকাবেন?": "Hide this post?",
  "এই পোস্ট সরাবেন?": "Remove this post?",
  "লুকান": "Hide",
  "পোস্ট লুকানো হয়েছে": "Post hidden",
  "পোস্ট ফিরিয়ে আনা হয়েছে": "Post restored",
  "যাচাইকৃত সদস্য": "Verified member",
  "লুকানো": "Hidden",
  "সরানো হয়েছে": "Removed",
  "রক্তদান সম্পর্কিত ছবি": "Blood donation related photo",
  "লিংক করা রক্তের অনুরোধ": "Linked blood request",
  "পোস্টের কার্যকলাপ": "Post activity",
  "পছন্দ": "Likes",
  "সমর্থন": "Support",
  "মন্তব্য": "Comments",
  "শেয়ার": "Shares",
  "পছন্দ করুন": "Like",
  "মন্তব্য করুন": "Comment",
  "শেয়ার করুন": "Share",
  "রিপোর্ট করুন": "Report",
  "পর্যালোচনার জন্য লুকান": "Hide for review",
  "পোস্ট ফিরিয়ে আনুন": "Restore post",
  "পোস্ট সম্পাদনা করুন": "Edit post",
  "পোস্টের ছবি": "Post photos",
  "পরিবর্তন সংরক্ষণ করুন": "Save changes",
  "এই পোস্ট রিপোর্ট করছেন কেন?": "Why are you reporting this post?",
  "বিস্তারিত (ঐচ্ছিক)": "Details (optional)",
  "রিপোর্ট পাঠান": "Send report",
  "উত্তর দিচ্ছেন": "Replying to",
  "মন্তব্য লিখুন": "Write a comment",
  "উত্তর লিখুন…": "Write a reply…",
  "মন্তব্য লিখুন…": "Write a comment…",
  "মন্তব্য পাঠান": "Send comment",
  "মন্তব্য করতে লগইন করুন": "Log in to comment",
  "এখনো কোনো মন্তব্য নেই। সদয় উত্তরে প্রথম হোন।": "No comments yet. Be the first to help with a kind reply.",
  "রক্তের প্রয়োজন ও দানের খবর জানান": "Share blood needs and donation news",
  "পোস্ট, প্রতিক্রিয়া ও মন্তব্য করতে লগইন করুন। সবাই ফিড পড়তে পারবে।": "Log in to post, react and comment. Everyone can read the feed.",
  "লগইন করুন": "Log in",
  "এই বিভাগে এখনো কোনো পোস্ট নেই": "No posts in this category yet",
  "সদস্যদের রক্তের প্রয়োজন, দানের গল্প ও ক্যাম্পেইনের খবর এখানে দেখা যাবে।": "Blood needs, donation stories and campaign news from members will appear here.",
  "রক্ত লাগবে? অনুরোধ দিন": "Need blood? Post a request",
  "চূড়ান্ত রক্তের সামঞ্জস্য ও চিকিৎসা যোগ্যতা নিশ্চিত করে হাসপাতাল বা ব্লাড ব্যাংক — এই ফিড কখনো কাউকে যোগ্য ঘোষণা করে না।": "Final blood compatibility and medical eligibility are confirmed by the hospital or blood bank — this feed never declares anyone eligible.",
  "রক্তদাতা": "Blood donors",
  "এটি আপনার অনুরোধ। আগ্রহী দাতাদের সাড়া বিজ্ঞপ্তি হিসেবে এখানে এবং সমিতির মাধ্যমে ফোনে পৌঁছাবে।": "This is your request. Responses from willing donors reach you as notifications here and by phone through the society.",
  "এই অনুরোধের জন্য আপনি রক্ত দিতে পারবেন?": "Can you donate for this request?",
  "সাড়া দিতে লগইন করুন। এই পেজে আপনার ফোন নম্বর কখনো দেখানো হয় না।": "Log in to respond. Your phone number is never shown on this page.",
  "সাড়া দিতে লগইন করুন": "Log in to respond",
  "ধন্যবাদ — আপনার সাড়া পাঠানো হয়েছে।": "Thank you — your response has been sent.",
  "অনুরোধকারী ও সমিতির দলকে জানানো হয়েছে। রক্ত দেওয়ার আগে হাসপাতাল বা ব্লাড ব্যাংকের কাছে উপযুক্ততা নিশ্চিত করুন।": "The requester and the society team are notified. Please confirm suitability with the hospital or blood bank before donating.",
  "আপনার সাড়া পাঠানো হয়েছে।": "Your response has been sent.",
  "আপনার সাড়া ফোন নম্বর না দেখিয়েই অনুরোধকারীকে জানাবে।": "Your response notifies the requester without showing your phone number.",
  "অনুরোধকারীর জন্য সংক্ষিপ্ত বার্তা (ঐচ্ছিক)": "Short note to the requester (optional)",
  "যেমন: আমি O+ গ্রুপের, সন্ধ্যার মধ্যে হাসপাতালে পৌঁছাতে পারব।": "For example: I am O+ and can reach the hospital by evening.",
  "আমি সাহায্য করতে পারি — সাড়া দিন": "I can help — respond",
  "চূড়ান্ত সামঞ্জস্য ও যোগ্যতা নিশ্চিত করে হাসপাতাল বা ব্লাড ব্যাংক।": "Final compatibility and eligibility are confirmed by the hospital or blood bank.",
  "কভার ছবি আপলোড হয়নি": "Cover photo upload failed",
  "প্রোফাইল ছবি আপলোড হয়নি": "Profile photo upload failed",
  "প্রোফাইল সংরক্ষিত হয়েছে।": "Profile saved.",
  "বিজ্ঞপ্তি পছন্দ সংরক্ষিত হয়েছে।": "Notification preferences saved.",
  "আগে দাতা প্রোফাইল সম্পূর্ণ করুন, তারপর রক্তদান রেকর্ড জমা দিন।": "Complete your donor profile first, then submit a donation record.",
  "রক্তদান রেকর্ড যাচাইয়ের জন্য জমা দেওয়া হয়েছে।": "Donation record submitted for verification.",
  "কভার বদলান": "Change cover",
  "কভার ছবি বদলান": "Change cover photo",
  "প্রোফাইল ছবি": "Profile photo",
  "ছবি বদলান": "Change photo",
  "প্রোফাইল ছবি বদলান": "Change profile photo",
  "বায়ো (আপনার সম্প্রদায় পোস্টে দেখানো হয়)": "Bio (shown on your community posts)",
  "আপনার ও আপনার রক্তের গ্রুপ সম্পর্কে এক লাইন…": "A line about you and your blood group…",
  "আমার পোস্টে আমার রক্তের গ্রুপ দেখান": "Show my blood group on my posts",
  "ডিফল্টভাবে বন্ধ। দুভাবেই পোস্টে আপনার ফোন নম্বর কখনো দেখানো হয় না।": "Off by default. Your phone number is never shown on posts either way.",
  "দাতার প্রস্তুতি": "Donor availability",
  "যেসব দাতা নিজেকে প্রস্তুত চিহ্নিত করেন, তাঁরা সামঞ্জস্যপূর্ণ গ্রুপের নতুন অনুরোধের বিজ্ঞপ্তি পেতে পারেন।": "Matching donors who mark themselves available can be notified about new requests in their compatible groups.",
  "আপনার এখনো দাতা প্রোফাইল নেই।": "You do not have a donor profile yet.",
  "প্রস্তুতি নির্ধারণ ও রক্তদান রেকর্ড জমা দিতে।": "to set availability and submit donation records.",
  "সংরক্ষণ হচ্ছে…": "Saving…",
  "প্রোফাইল সংরক্ষণ করুন": "Save profile",
  "বিজ্ঞপ্তি পছন্দ": "Notification preferences",
  "কী কী বিজ্ঞপ্তি পাবেন বেছে নিন। আপনার সামঞ্জস্যপূর্ণ গ্রুপের জরুরি রক্তের অনুরোধ সবচেয়ে সময়-সংবেদনশীল।": "Choose what reaches you. Emergency blood requests in your compatible group are the most time-critical.",
  "বিজ্ঞপ্তি পছন্দ সংরক্ষণ করুন": "Save notification preferences",
  "রক্তদান রেকর্ড জমা দিন": "Submit a donation record",
  "আপনার জমা দেওয়া রেকর্ড কর্মীদের যাচাইয়ের অপেক্ষায় থাকে এবং যাচাইয়ের পরেই গণনা হয়।": "Records you submit wait for staff verification and are counted only after verification.",
  "রক্তদানের তারিখ": "Donation date",
  "এলাকা (ঐচ্ছিক)": "Location (optional)",
  "যেমন: সিলেট সদর": "For example: Sylhet Sadar",
  "হাসপাতাল বা প্রতিষ্ঠান (ঐচ্ছিক)": "Hospital or organization (optional)",
  "কোথায় রক্ত দিয়েছেন": "Where you donated",
  "নোট (ঐচ্ছিক)": "Note (optional)",
  "যাচাইয়ের জন্য জমা দিন": "Submit for verification",
  "রেকর্ড জমা দেওয়ার আগে দাতা প্রোফাইল প্রয়োজন।": "A donor profile is required before submitting records.",
  "আমার রক্তদান রেকর্ড": "My donation records",
  "এখনো কোনো রক্তদান রেকর্ড নেই। যাচাইকৃত রেকর্ড এখানে যাচাইয়ের অবস্থাসহ দেখা যাবে।": "No donation records yet. Verified records will appear here with their verification status.",
// ---- phase20: request response loop + feed discovery (reverse) ----
  "সাহায্যের জন্য এগিয়ে আসা মানুষ": "People who offered to help",
  "এই অনুরোধে আপনার সাড়া": "Your response to this request",
  "এখনো কোনো দাতার সাড়া নেই": "No donor responses yet",
  "এই অনুরোধটি রক্ত সম্প্রদায়ে শেয়ার করুন — সাড়া এলে এখানেই দেখা যাবে। এখানে ফোন নম্বর কখনো দেখানো হয় না।": "Share this request in the blood community — responses will appear here. Phone numbers are never shown here.",
  "যোগাযোগের অনুরোধ করুন": "Mark contact requested",
  "সাহায্য নিশ্চিত করুন": "Confirm help",
  "এই সাড়া নেবেন না": "Decline this response",
  "আমার সাড়া প্রত্যাহার করুন": "Withdraw my response",
  "আবার সাড়া দিন": "Respond again",
  "সাড়ার অবস্থা হালনাগাদ হয়েছে": "Response status updated",
  "সাড়ার অবস্থা": "Response status",
  "আপনি এই অনুরোধে সাড়া দিয়েছেন।": "You have responded to this request.",
  "আপনি আপনার সাড়া প্রত্যাহার করেছেন। এখনো সাহায্য করতে চাইলে আবার সাড়া দিতে পারেন।": "You withdrew your response. You can respond again if you are still willing to help.",
  "দাতাদের সাড়া নিচে দেওয়া আছে — এখানেই প্রতিটি নিশ্চিত বা বাতিল করুন। ফোন নম্বর গোপন থাকে।": "Donor responses are listed below — confirm or decline each one here. Phone numbers stay private.",
  "পোস্ট খুঁজুন": "Search posts",
  "পোস্টের লেখা খুঁজুন": "Search post text",
  "সংরক্ষিত পোস্ট": "Saved posts",
  "আরও পোস্ট দেখুন": "Load more posts",
  "নতুন পোস্ট": "Newer posts",
  "আরও পোস্ট": "More posts",
  "খোঁজা মুছুন": "Clear search",
  "খোঁজার ফল": "Search results for",
  "সাহায্যের জন্য আমার সাড়া": "My help responses",
  "যে অনুরোধগুলোতে আপনি সাহায্যের সাড়া দিয়েছেন": "Requests where you offered to help",
// ---- phase21: campaign participants (reverse) ----
  "ক্যাম্পেইনের নিবন্ধন": "Campaign registrations",
  "এখনো কোনো নিবন্ধন নেই": "No registrations yet",
  "উপস্থিত হিসেবে চিহ্নিত করুন": "Mark attended",
  "উপস্থিতি বাতিল করুন": "Undo attendance",
  "উপস্থিতির অবস্থা হালনাগাদ হয়েছে": "Attendance updated",
  "নিবন্ধনের তালিকা লোড করা যায়নি। আবার চেষ্টা করুন।": "Registrations could not be loaded. Please try again.",
  "জন নিবন্ধন করেছেন": "registered participants",
// ---- phase22: advanced blood features (reverse) ----
  "অনুরোধের অবস্থা আপডেট করুন": "Update request status",
  "ব্যবস্থা হয়েছে হিসেবে চিহ্নিত করুন": "Mark arranged",
  "সম্পন্ন হিসেবে চিহ্নিত করুন": "Mark completed",
  "বাতিল হিসেবে চিহ্নিত করুন": "Mark cancelled",
  "সক্রিয় হিসেবে চিহ্নিত করুন": "Mark approved",
  "সাড়া পাচ্ছে হিসেবে চিহ্নিত করুন": "Mark responding",
  "অপেক্ষমাণ হিসেবে চিহ্নিত করুন": "Mark pending",
  "মেয়াদ শেষ হিসেবে চিহ্নিত করুন": "Mark expired",
  "আপডেট হচ্ছে…": "Updating…",
  "অবস্থা আপডেট হয়েছে": "Status updated",
  "স্টাফ সংশোধন: কোনো অনুরোধ সক্রিয় হিসেবে চিহ্নিত করলে সম্ভাব্য দাতাদের আবার জানানো হবে।": "Staff correction: changing the status also notifies matching donors again when a request is marked approved.",
  "শুধু আপনিই (অনুরোধকারী) এখান থেকে এই অনুরোধ এগিয়ে নিতে পারেন। যাঁরা সাড়া দিয়েছেন তাঁরা আপডেটেড অবস্থা দেখবেন।": "Only you (the requester) can move this request forward here. Donors who responded will see the updated status.",
  "অগ্রগতি দেখুন": "View progress",
  "অগ্রগতি লুকান": "Hide progress",
  "অগ্রগতি লোড হচ্ছে…": "Loading progress…",
  "এখনো কোনো কার্যক্রম নথিভুক্ত হয়নি।": "No recorded activity yet.",
  "দাতার অর্জনসমূহ": "Donor achievements",
  "শুধু যাচাইকৃত রক্তদান ও নথিভুক্ত সম্প্রদায়-সহায়তাই এই ব্যাজগুলো আনলক করে।": "Only verified donations and recorded community help unlock these badges.",
  "অর্জিত": "Earned",
  "অগ্রগতি": "Progress",
  "কাছাকাছি জেলা": "Nearby district",
  "কাছাকাছি উপজেলা": "Nearby upazila",
  "যেকোনো জায়গা": "Anywhere",
  "প্রতি গ্রুপে কাছাকাছি দাতা আগে (শুধু আনুমানিক এলাকা — সঠিক অবস্থান সংরক্ষণ বা প্রদর্শন করা হয় না)।": "Closest donors first within each group (approximate area only — no exact location is stored or shown).",
  "রক্ত পরিসংখ্যান": "Blood analytics",
  "দাতা, অনুরোধ, রক্তদান ও ক্যাম্পেইন রেকর্ড থেকে সরাসরি গণনা। সম্পন্ন সংখ্যা নথিভুক্ত কার্যক্রম-সময়রেখা থেকে আসে।": "Live counts from donor, request, donation and campaign records. Completed counts come from the recorded activity timeline.",
  "সময়কাল": "Period",
  "শেষ ৩০ দিন": "Last 30 days",
  "শেষ ৯০ দিন": "Last 90 days",
  "শেষ ১ বছর": "Last year",
  "পরিসংখ্যান লোড করা যায়নি। পরে আবার চেষ্টা করুন।": "Analytics could not be loaded. Please try again later.",
  "মোট দাতা": "Total donors",
  "এখন প্রস্তুত": "Available now",
  "সক্রিয় জরুরি অনুরোধ": "Emergency requests active",
  "এই সময়ে অনুরোধ": "Requests in period",
  "এই সময়ে সম্পন্ন": "Completed in period",
  "রক্তদানের ইউনিট": "Donation units",
  "সাড়ার প্রস্তাব": "Response offers",
  "মাসভিত্তিক যাচাইকৃত রক্তদান": "Monthly verified donations",
  "এখনো রক্তদানের তথ্য নেই।": "No donation data yet.",
  "প্রতি গ্রুপে নিবন্ধিত দাতা": "Registered donors per group",
  "জেলা অনুযায়ী দাতা": "Donors by district",
  "উপজেলা অনুযায়ী দাতা": "Donors by upazila",
  "এখনো জেলার তথ্য নেই।": "No district data yet.",
  "এখনো উপজেলার তথ্য নেই।": "No upazila data yet.",
  "এখনো কোনো অনুরোধ নেই।": "No requests yet.",
  "এখনো কোনো সাড়া নেই।": "No responses yet.",
  "ক্যাম্পেইনের কর্মক্ষমতা": "Campaign performance",
  "শুরু": "Starts",
  "নিবন্ধিত": "Registered",
  "উপস্থিত ছিলেন": "Attended",
  "এখনো কোনো ক্যাম্পেইন নেই।": "No campaigns yet.",
  "অ্যাডমিন কন্ট্রোল সেন্টার": "Admin control center",
  "প্রতিটি পর্যালোচনা কিউ এক জায়গায়: দাতা ও রক্তদান যাচাই, অনুরোধ যাচাই, জরুরি পর্যবেক্ষণ, ডুপ্লিকেট শনাক্তকরণ, রিপোর্ট ও সন্দেহজনক কার্যক্রমের সংকেত।": "One place for every review queue: donor and donation verification, request verification, emergency monitoring, duplicate detection, reports and suspicious-activity signals.",
  "খোলা কিউসমূহ": "Open queues",
  "রক্তদান-রেকর্ড যাচাই, পোস্ট রিপোর্ট, পুরোনো অনুরোধ": "Donation-record verification, post reports, stale requests",
  "সব নথিভুক্ত রক্তদান ও তাদের যাচাই-অবস্থা": "All recorded donations and their verification state",
  "আর্থিক রিপোর্ট": "Finance reports",
  "অর্থ ও সংগ্রহের রিপোর্ট": "Money and collection reports",
  "দাতার ফোন অনুরোধ": "Donor phone requests",
  "পর্যালোচনার জন্য পাবলিক দাতা-নম্বরের অনুরোধ": "Public donor-number requests to review",
  "পর্যালোচনার জন্য সদস্যের নম্বর-অ্যাক্সেস অনুরোধ": "Member number-access requests to review",
  "অ্যাক্টিভিটি লগ": "Activity log",
  "কে কী করেছেন, অডিটের জন্য": "Who did what, for audit",
  "দাতা, অনুরোধ, রক্তদান ও ক্যাম্পেইনের কর্মক্ষমতা": "Donors, requests, donations and campaign performance",
  "মনোযোগ প্রয়োজন এমন জরুরি অনুরোধ": "Emergency requests needing attention",
  "কোনো সক্রিয় জরুরি অনুরোধ নেই।": "No active emergency requests.",
  "প্রয়োজন": "Needed",
  "সম্ভাব্য ডুপ্লিকেট অনুরোধ": "Duplicate request candidates",
  "একই হাসপাতাল, রক্তের গ্রুপ ও প্রয়োজন-তারিখের খোলা অনুরোধ। কোনোটা বাতিলের আগে পর্যালোচনা করুন।": "Open requests sharing the same hospital, blood group and needed date. Review before cancelling any of them.",
  "কোনো ডুপ্লিকেট প্রার্থী পাওয়া যায়নি": "No duplicate candidates found",
  "সন্দেহজনক কার্যক্রমের সংকেত": "Suspicious activity signals",
  "অস্বাভাবিক পরিমাণ চিহ্নিত করা স্বয়ংক্রিয় গণনা — এগুলো নিজে থেকে কাউকে শাস্তি দেয় না।": "Automatic counts that flag unusual volume for human review — they never punish anyone by themselves.",
  "এই মুহূর্তে সংকেত পাওয়া যাচ্ছে না।": "Signals unavailable right now.",
  "একক সদস্যের সর্বোচ্চ": "Highest single member",
  "শেষ এক ঘণ্টায় ১০+ পোস্ট করা সদস্য": "Members with 10+ posts in the last hour",
  "আজ ২০+ সাড়ার প্রস্তাব দেওয়া সদস্য": "Members with 20+ response offers today",
  "খোলা পোস্ট রিপোর্ট": "Open post reports",
  "৭ দিনের বেশি অপেক্ষমাণ রক্তদান রেকর্ড": "Donation records pending over 7 days",
  "যাচাই অপেক্ষমাণ অনুরোধ": "Requests awaiting verification",
  "অনুমোদন অপেক্ষমাণ দাতা": "Donors awaiting approval",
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
    "Blood and date": "রক্ত ও তারিখ",
    "Type the first letters — hospitals we know appear as suggestions.":
      "হাসপাতালের নামের প্রথম অক্ষর লিখুন — চেনা হাসপাতাল সুপারিশে আসবে।",
    "No report yet? The hospital can check it — ask them before you submit.":
      "রিপোর্ট নেই? হাসপাতালেই পরীক্ষা করা যায় — জমা দেওয়ার আগে জেনে নিন।",
  },
  "components/DonorCard": {
    Request: "অনুরোধ",
  },
  "components/Footer": {
    "Request blood": "রক্তের অনুরোধ",
    Compatibility: "সামঞ্জস্যতা",
    Transparency: "স্বচ্ছতা ও হিসাব",
  },
  "components/RequestCard": {
    "Needed by": "প্রয়োজনের তারিখ",
  },
  "components/RequesterCard": {
    "Requested by": "অনুরোধকারী",
    "Request details": "অনুরোধের বিস্তারিত",
  },
};
