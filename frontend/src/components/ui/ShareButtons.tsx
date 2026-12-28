"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";
import { useTr } from "@/lib/useLang";

/**
 * ShareButtons — WhatsApp / Facebook / কপি শেয়ার।
 * `text` = শেয়ার-বার্তা, `url` = লিংক (না দিলে বর্তমান পেজ)।
 * কপি-তে "কপি হয়েছে" ফিডব্যাক (২ সেকেন্ড)।
 */
export function ShareButtons({
  text,
  url,
  className = "",
}: {
  text: string;
  url?: string;
  className?: string;
}) {
  const { en } = useTr();
  const [copied, setCopied] = useState(false);
  const shareUrl = url ?? (typeof window !== "undefined" ? window.location.href : "");
  const encodedText = encodeURIComponent(text);
  const encodedUrl = encodeURIComponent(shareUrl);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard অনুপলব্ধ — নীরবে উপেক্ষা */
    }
  };

  const btn =
    "inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-ui-sm font-semibold text-ink transition-colors hover:border-line-strong hover:bg-surface-2 active:scale-[0.99]";

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      <a
        href={`https://wa.me/?text=${encodedText}%20${encodedUrl}`}
        target="_blank"
        rel="noreferrer"
        className={btn}
      >
        <MessageCircle className="h-4 w-4 text-success" aria-hidden="true" />
        {en ? "Share on WhatsApp" : "WhatsApp-এ শেয়ার"}
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noreferrer"
        className={btn}
      >
        <Share2 className="h-4 w-4 text-brand" aria-hidden="true" />
        {en ? "Share on Facebook" : "Facebook-এ শেয়ার"}
      </a>
      <button type="button" onClick={copy} className={btn} aria-live="polite">
        {copied ? (
          <Check className="h-4 w-4 text-success" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4 text-ink-2" aria-hidden="true" />
        )}
        {copied
          ? en
            ? "Copied"
            : "কপি হয়েছে"
          : en
            ? "Copy link"
            : "কপি করুন"}
      </button>
    </div>
  );
}

export default ShareButtons;
