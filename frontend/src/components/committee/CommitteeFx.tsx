/**
 * CommitteeFx — কমিটি সেকশনের নিজস্ব সাজ: রক্তের ফোঁটা আর ECG রেখা।
 *
 * শুধু কমিটি সেকশনে বসে (সাইটের বাকি অংশে নয়)। দুটোই inline SVG আর CSS
 * অ্যানিমেশন — নতুন npm প্যাকেজ নেই। সজ্জা হিসেবে `aria-hidden`; আর
 * `prefers-reduced-motion`-এ অ্যানিমেশন বন্ধ থাকে (globals.css)।
 */

/** পটভূমিতে ঝরে পড়া কয়েকটি ফোঁটা। অবস্থান ও দেরি CSS var দিয়ে। */
export function BloodDrops() {
  const drops = [
    { left: "8%", delay: "0s", size: 18 },
    { left: "24%", delay: "1.6s", size: 12 },
    { left: "72%", delay: "0.8s", size: 16 },
    { left: "90%", delay: "2.4s", size: 10 },
  ];
  return (
    <div aria-hidden="true" className="committee-drops pointer-events-none absolute inset-0 overflow-hidden">
      {drops.map((d, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          width={d.size}
          height={d.size}
          className="committee-drop absolute top-0"
          style={{ left: d.left, animationDelay: d.delay }}
        >
          <path
            d="M12 2C12 2 4.5 10.6 4.5 15.2a7.5 7.5 0 0 0 15 0C19.5 10.6 12 2 12 2Z"
            fill="currentColor"
          />
        </svg>
      ))}
    </div>
  );
}

/** ECG রেখা — হৃদস্পন্দনের মতো একবার আঁকা হয়ে বারবার চলে। */
export function EcgLine() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 80"
      preserveAspectRatio="none"
      className="committee-ecg h-12 w-full"
    >
      <path
        pathLength={100}
        d="M0 40H300L320 40L335 14L350 66L365 28L375 40H600L620 40L635 14L650 66L665 28L675 40H900L920 40L935 14L950 66L965 28L975 40H1200"
        fill="none"
        className="committee-ecg__path"
      />
    </svg>
  );
}
