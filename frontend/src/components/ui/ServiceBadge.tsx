/**
 * সেবা কার্ডের ছোট ট্যাগ (যেমন "নতুন", "২৪/৭")।
 *
 * আগে দুই জায়গায় আলাদা করে লেখা হতো এবং রক্তলাল (blood) রঙে আঁকা হতো —
 * ফলে জরুরি রক্তের অনুরোধের মতোই চোখে পড়ত এবং "নতুন" লেখাটা কয়েক মাস
 * পরেও নতুন দেখাত। এখন একটাই নিরপেক্ষ, শান্ত চিপ।
 */
export default function ServiceBadge({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-tint px-2 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-line">
      {label}
    </span>
  );
}
