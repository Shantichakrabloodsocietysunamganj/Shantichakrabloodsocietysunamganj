"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useFocusTrap } from "./useFocusTrap";
import { useTr } from "@/lib/useLang";

/**
 * Sheet — মোবাইলে নিচ থেকে ওঠা প্যানেল, ডেস্কটপে মাঝখানে dialog।
 * Escape, background scroll lock ও focus trap (useFocusTrap) সহ।
 */
export default function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  labelledBy?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { t: tx } = useTr();
  // একই পেজে দুইটা শিট থাকলে `sheet-title` দুইবার বসত — useId তাতে বাধা দেয়
  const titleId = useId();
  const headingId = labelledBy ?? (title ? `sheet-title-${titleId}` : undefined);

  useFocusTrap({ active: open, containerRef: panelRef, onEscape: onClose });

  useEffect(() => {
    if (!open) return;

    const { overflow, paddingRight } = document.body.style;
    // scroll lock (compensate for scrollbar to avoid layout shift)
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;

    return () => {
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-sheet flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-black/45 animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className="relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-line bg-surface shadow-sheet animate-sheet-up sm:max-w-lg sm:rounded-2xl sm:animate-panel-in"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-surface/95 px-5 py-4 backdrop-blur">
          <div className="min-w-0">
            {title && (
              <h2 id={headingId} className="font-display text-title-sm font-bold text-ink">
                {title}
              </h2>
            )}
            {description && <p className="mt-0.5 text-ui-sm text-ink-2">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tx("Close dialog")}
            className="btn-icon -mr-1 -mt-1 h-11 w-11 min-h-11 shrink-0 text-ink-2 hover:bg-surface-2"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 py-4">{children}</div>

        {footer && (
          <div className="sticky bottom-0 border-t border-line bg-surface/95 px-5 py-3 pb-safe backdrop-blur">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
