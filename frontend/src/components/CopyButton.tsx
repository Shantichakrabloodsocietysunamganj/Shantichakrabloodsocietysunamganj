"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useTr } from "@/lib/useLang";

export default function CopyButton({ text, label }: { text: string; label?: string }) {
  const { t: tx } = useTr();
  const [copied, setCopied] = useState(false);
  const buttonLabel = label ?? tx("কপি করুন");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // পুরনো ব্রাউজারের জন্য fallback
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={copy}
      type="button"
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
        copied ? "bg-success-500 text-white" : "bg-brand-600 text-white hover:bg-brand-700"
      }`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" /> {tx("কপি হয়েছে")}
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" /> {buttonLabel}
        </>
      )}
    </button>
  );
}
