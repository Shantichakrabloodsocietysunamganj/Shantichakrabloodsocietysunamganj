"use client";

import { useEffect, useState } from "react";

/**
 * Countdown — লাইভ তালিকার "আর কতক্ষণে আপডেট" কাউন্টডাউন।
 * `intervalSeconds` = refresh চক্র (যেমন 45)। প্রতি সেকেন্ডে কমে,
 * 0 হলে আবার শুরু। `label` = আগে/পরে বসানোর টেক্সট (i18n-safe)।
 */
export function Countdown({
  intervalSeconds = 45,
  label,
  className = "",
}: {
  intervalSeconds?: number;
  label?: string;
  className?: string;
}) {
  const [left, setLeft] = useState(intervalSeconds);
  useEffect(() => {
    setLeft(intervalSeconds);
    const id = window.setInterval(() => {
      setLeft((v) => (v <= 1 ? intervalSeconds : v - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [intervalSeconds]);

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-ui-xs text-ink-3 ${className}`}
      role="timer"
      aria-label={label ? `${label} ${left}` : String(left)}
    >
      <span
        aria-hidden="true"
        className="relative flex h-2 w-2"
      >
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-50" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
      </span>
      <span>
        {label ? `${label} ` : ""}
        <span className="font-semibold tabular-nums text-ink-2">{left}s</span>
      </span>
    </span>
  );
}

export default Countdown;
