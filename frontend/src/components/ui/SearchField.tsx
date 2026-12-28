"use client";

import type { KeyboardEventHandler } from "react";
import { Search, X } from "lucide-react";
import { useTr } from "@/lib/useLang";

/**
 * SearchField — সার্চ বক্স সব পেজে একই দেখতে পারেন।
 * সার্চ আইকন বাঁ-দিকে, খালি হলে X দিয়ে ক্লিয়ার, min-height অবশ্যই 44px (touch target)।
 */
export function SearchField({
  value,
  onChange,
  placeholder,
  className = "",
  ariaLabel,
  id,
  maxLength,
  onKeyDown,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
  id?: string;
  maxLength?: number;
  /** কীবোর্ড হ্যান্ডলার — সার্চ থেকে ↑↓ দিয়ে ফলাফলে যাওয়ার জন্য। */
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
}) {
  const { t } = useTr();
  return (
    <div className={`relative ${className}`}>
      <Search
        className="pointer-events-none absolute inset-y-0 left-0 my-auto h-4 w-4 text-ink-3"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        id={id}
        className="input pl-10 pr-9"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute inset-y-0 right-0 my-auto flex h-7 w-7 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-surface-3 hover:text-ink"
          aria-label={t("ক্লিয়ার করুন")}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default SearchField;
