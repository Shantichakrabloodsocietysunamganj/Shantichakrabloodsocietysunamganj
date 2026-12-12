// বাংলাদেশের মানচিত্রের ভৌগোলিক তথ্য ও প্রজেকশন — সুনামগঞ্জকে কেন্দ্র করে
// অক্ষাংশ-সংশোধিত (latitude-corrected) স্কেলিং, জেলার স্থানাঙ্ক, রেখা আঁকার
// ছোট হেল্পার। components/home/BangladeshMapSVG.tsx থেকে আলাদা করা।

export const LNG0 = 88.02,
  LNG1 = 92.64,
  LAT0 = 20.74,
  LAT1 = 26.62,
  CLAT = 23.7;
export const COS = Math.cos((CLAT * Math.PI) / 180);
export const LNG_SPAN = (LNG1 - LNG0) * COS; // east-west corrected
export const LAT_SPAN = LAT1 - LAT0;
export const VB_W = 360,
  PAD = 16;
export const VB_H = Math.round(VB_W * (LAT_SPAN / LNG_SPAN));
export const sx = (lng: number) => PAD + (((lng - LNG0) * COS) / LNG_SPAN) * (VB_W - 2 * PAD);
export const sy = (lat: number) => VB_H - (PAD + ((lat - LAT0) / LAT_SPAN) * (VB_H - 2 * PAD));

export const ORIGIN: [number, number] = [91.3951, 25.0657]; // Sunamganj

export const SYLHET_DISTRICTS: [number, number][] = [
  [91.8687, 24.8949], // Sylhet
  [91.4147, 24.3758], // Habiganj
  [91.7833, 24.4833], // Moulvibazar
  [91.3951, 25.0657], // Sunamganj
  [91.32, 24.78],
  [91.16, 25.12],
  [91.18, 24.85],
  [90.97, 25.06],
  [91.36, 24.77],
  [91.82, 24.78],
  [91.7, 24.82],
  [91.88, 25.01],
  [91.51, 24.56],
  [91.63, 24.41],
  [91.73, 24.31],
  [91.83, 24.3],
  [91.97, 24.52],
  [91.58, 24.38],
];

export interface DivisionInfo {
  id: string;
  nameBn: string;
  nameEn: string;
  coords: [number, number];
  isListed?: boolean;
  statusBn: string;
  statusEn: string;
  dx: number; // label x offset in SVG space
  dy: number; // label y offset in SVG space
}

export const ALL_DIVISIONS: DivisionInfo[] = [
  {
    id: "sylhet",
    nameBn: "সিলেট",
    nameEn: "Sylhet",
    coords: [91.8687, 24.8949],
    isListed: true,
    statusBn: "সাইটে সিলেট বিভাগের জন্য রক্ত-অনুরোধ সমন্বয়ের তথ্য তালিকাভুক্ত; বর্তমান কার্যক্রম ও কভারেজ স্বাধীনভাবে যাচাই করা হয়নি।",
    statusEn: "The site lists blood-request coordination information for Sylhet Division; current operations and coverage have not been independently verified.",
    dx: 12,
    dy: -8,
  },
  {
    id: "dhaka",
    nameBn: "ঢাকা",
    nameEn: "Dhaka",
    coords: [90.4125, 23.8103],
    statusBn: "এই সাইটে ঢাকা বিভাগের জন্য রক্ত-অনুরোধ সমন্বয়ের তথ্য তালিকাভুক্ত নেই; এটি সেবার উপস্থিতি বা অনুপস্থিতি নিশ্চিত করে না।",
    statusEn: "This site lists no blood-request coordination information for Dhaka Division; this does not confirm whether services are available elsewhere.",
    dx: 10,
    dy: 0,
  },
  {
    id: "chattogram",
    nameBn: "চট্টগ্রাম",
    nameEn: "Chattogram",
    coords: [91.7832, 22.3569],
    statusBn: "এই সাইটে চট্টগ্রাম বিভাগের জন্য রক্ত-অনুরোধ সমন্বয়ের তথ্য তালিকাভুক্ত নেই; এটি সেবার উপস্থিতি বা অনুপস্থিতি নিশ্চিত করে না।",
    statusEn: "This site lists no blood-request coordination information for Chattogram Division; this does not confirm whether services are available elsewhere.",
    dx: 10,
    dy: 4,
  },
  {
    id: "rajshahi",
    nameBn: "রাজশাহী",
    nameEn: "Rajshahi",
    coords: [88.6241, 24.3636],
    statusBn: "এই সাইটে রাজশাহী বিভাগের জন্য রক্ত-অনুরোধ সমন্বয়ের তথ্য তালিকাভুক্ত নেই; এটি সেবার উপস্থিতি বা অনুপস্থিতি নিশ্চিত করে না।",
    statusEn: "This site lists no blood-request coordination information for Rajshahi Division; this does not confirm whether services are available elsewhere.",
    dx: -45,
    dy: 0,
  },
  {
    id: "khulna",
    nameBn: "খুলনা",
    nameEn: "Khulna",
    coords: [89.5403, 22.8456],
    statusBn: "এই সাইটে খুলনা বিভাগের জন্য রক্ত-অনুরোধ সমন্বয়ের তথ্য তালিকাভুক্ত নেই; এটি সেবার উপস্থিতি বা অনুপস্থিতি নিশ্চিত করে না।",
    statusEn: "This site lists no blood-request coordination information for Khulna Division; this does not confirm whether services are available elsewhere.",
    dx: -42,
    dy: 2,
  },
  {
    id: "barishal",
    nameBn: "বরিশাল",
    nameEn: "Barishal",
    coords: [90.3535, 22.701],
    statusBn: "এই সাইটে বরিশাল বিভাগের জন্য রক্ত-অনুরোধ সমন্বয়ের তথ্য তালিকাভুক্ত নেই; এটি সেবার উপস্থিতি বা অনুপস্থিতি নিশ্চিত করে না।",
    statusEn: "This site lists no blood-request coordination information for Barishal Division; this does not confirm whether services are available elsewhere.",
    dx: -15,
    dy: 14,
  },
  {
    id: "rangpur",
    nameBn: "রংপুর",
    nameEn: "Rangpur",
    coords: [89.2752, 25.7439],
    statusBn: "এই সাইটে রংপুর বিভাগের জন্য রক্ত-অনুরোধ সমন্বয়ের তথ্য তালিকাভুক্ত নেই; এটি সেবার উপস্থিতি বা অনুপস্থিতি নিশ্চিত করে না।",
    statusEn: "This site lists no blood-request coordination information for Rangpur Division; this does not confirm whether services are available elsewhere.",
    dx: -15,
    dy: -12,
  },
  {
    id: "mymensingh",
    nameBn: "ময়মনসিংহ",
    nameEn: "Mymensingh",
    coords: [90.4203, 24.7471],
    statusBn: "এই সাইটে ময়মনসিংহ বিভাগের জন্য রক্ত-অনুরোধ সমন্বয়ের তথ্য তালিকাভুক্ত নেই; এটি সেবার উপস্থিতি বা অনুপস্থিতি নিশ্চিত করে না।",
    statusEn: "This site lists no blood-request coordination information for Mymensingh Division; this does not confirm whether services are available elsewhere.",
    dx: -25,
    dy: -12,
  },
];

export const SYLHET_CENTER: [number, number] = [91.62, 24.72];

export const ringToPath = (ring: number[][]) =>
  ring
    .map((p, i) => `${i === 0 ? "M" : "L"}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`)
    .join(" ") + " Z";
