"use client";

// চ্যাটের নিচে প্রস্তাবিত প্রশ্নের চিপ। AIAssistant.tsx থেকে আলাদা করা।
import { tr, type Lang } from "@/lib/i18n";

type Props = {
  items: string[];
  lang: Lang;
  onPick: (reply: string) => void;
};

export default function QuickReplies({ items, lang, onPick }: Props) {
  return (
    <div className="flex flex-wrap gap-1.5 border-t border-line bg-surface px-2.5 pt-2">
      {items.map((item) => (
        <button
          key={item}
          onClick={() => onPick(item)}
          className="rounded-full bg-brand-50 dark:bg-brand-950 px-2.5 py-1 text-xs font-medium text-brand dark:text-brand-300 hover:bg-brand-100"
        >
          {tr(item, lang)}
        </button>
      ))}
    </div>
  );
}
