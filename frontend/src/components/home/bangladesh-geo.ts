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
  isActive?: boolean;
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
    isActive: true,
    statusBn: "১০০% সম্পূর্ণ সক্রিয় (রক্ত সেবা চালু)",
    statusEn: "100% Fully Active Division",
    dx: 12,
    dy: -8,
  },
  {
    id: "dhaka",
    nameBn: "ঢাকা",
    nameEn: "Dhaka",
    coords: [90.4125, 23.8103],
    statusBn: "রাজধানী বিভাগ (পরবর্তী লক্ষ্য)",
    statusEn: "Capital Division (Expansion Target)",
    dx: 10,
    dy: 0,
  },
  {
    id: "chattogram",
    nameBn: "চট্টগ্রাম",
    nameEn: "Chattogram",
    coords: [91.7832, 22.3569],
    statusBn: "চট্টগ্রাম বিভাগ (আসন্ন কভারেজ)",
    statusEn: "Chattogram Division (Coming Soon)",
    dx: 10,
    dy: 4,
  },
  {
    id: "rajshahi",
    nameBn: "রাজশাহী",
    nameEn: "Rajshahi",
    coords: [88.6241, 24.3636],
    statusBn: "রাজশাহী বিভাগ (আসন্ন কভারেজ)",
    statusEn: "Rajshahi Division (Coming Soon)",
    dx: -45,
    dy: 0,
  },
  {
    id: "khulna",
    nameBn: "খুলনা",
    nameEn: "Khulna",
    coords: [89.5403, 22.8456],
    statusBn: "খুলনা বিভাগ (আসন্ন কভারেজ)",
    statusEn: "Khulna Division (Coming Soon)",
    dx: -42,
    dy: 2,
  },
  {
    id: "barishal",
    nameBn: "বরিশাল",
    nameEn: "Barishal",
    coords: [90.3535, 22.701],
    statusBn: "বরিশাল বিভাগ (আসন্ন কভারেজ)",
    statusEn: "Barishal Division (Coming Soon)",
    dx: -15,
    dy: 14,
  },
  {
    id: "rangpur",
    nameBn: "রংপুর",
    nameEn: "Rangpur",
    coords: [89.2752, 25.7439],
    statusBn: "রংপুর বিভাগ (আসন্ন কভারেজ)",
    statusEn: "Rangpur Division (Coming Soon)",
    dx: -15,
    dy: -12,
  },
  {
    id: "mymensingh",
    nameBn: "ময়মনসিংহ",
    nameEn: "Mymensingh",
    coords: [90.4203, 24.7471],
    statusBn: "ময়মনসিংহ বিভাগ (আসন্ন কভারেজ)",
    statusEn: "Mymensingh Division (Coming Soon)",
    dx: -25,
    dy: -12,
  },
];

export const SYLHET_CENTER: [number, number] = [91.62, 24.72];

export const ringToPath = (ring: number[][]) =>
  ring
    .map((p, i) => `${i === 0 ? "M" : "L"}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`)
    .join(" ") + " Z";

export const curve = (a: [number, number], b: [number, number]) => {
  const cx = (sx(a[0]) + sx(b[0])) / 2;
  const cy = (sy(a[1]) + sy(b[1])) / 2 - 16;
  return `M${sx(a[0])},${sy(a[1])} Q${cx.toFixed(1)},${cy.toFixed(1)} ${sx(b[0])},${sy(b[1])}`;
};

export const partialEnd = (a: [number, number], b: [number, number], f: number) =>
  [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] as [number, number];

