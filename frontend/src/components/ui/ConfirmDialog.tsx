"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Sheet from "./Sheet";

/**
 * Design-system confirm — replaces the browser's native `confirm()` / `alert()`
 * / `prompt()`.
 *
 * Native dialogs are a major reason the admin area felt amateur: they render
 * as the OS's 2005-era box, cannot be translated in place, cannot show a
 * danger state, and `window.prompt()` is blocked outright in some in-app
 * browsers. This reuses `Sheet` so we inherit the focus trap, Escape
 * handling, scroll lock and focus restore that were already built there.
 *
 * Destructive actions are confirmed; plain notices use the `alert` variant
 * (a single "ঠিক আছে" button). Nothing here calls `window.*`.
 *
 *   const confirm = useConfirm();            // in a client component
 *   ...
 *   const ok = await confirm({
 *     title: tx("দাতা মুছবেন?"),
 *     description: tx("এটি আর ফেরত আনা যাবে না।"),
 *     confirmLabel: tx("মুছুন"),
 *     tone: "danger",
 *   });
 *   if (!ok) return;
 */

export type ConfirmOptions = {
  title: ReactNode;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** `danger` paints the primary button blood-red. */
  tone?: "default" | "danger";
  /** `alert` shows only one button — use for notices. */
  variant?: "confirm" | "alert";
  /**
   * Ask for text instead of just a yes/no (replaces `window.prompt()`).
   * Resolves with the trimmed value, or `null` when cancelled.
   */
  prompt?: {
    label: string;
    placeholder?: string;
    hint?: string;
    minLength?: number;
    maxLength?: number;
    multiline?: boolean;
  };
};

export type ConfirmResult = boolean & { value?: string };

type Resolver = (ok: boolean, value?: string) => void;

const ConfirmContext = {
  current: null as ((o: ConfirmOptions) => Promise<{ ok: boolean; value: string }>) | null,
};

/** Provided by <ConfirmProvider>; safe to call from any client component. */
export function useConfirm() {
  const [fn] = useState(() => (opts: ConfirmOptions) => {
    const handler = ConfirmContext.current;
    // A missing provider in a stray client tree must not break the page:
    // fall back to a non-destructive "no" rather than window.confirm().
    if (!handler) return Promise.resolve({ ok: false, value: "" });
    return handler(opts);
  });
  return fn;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const [text, setText] = useState("");
  const resolver = useRef<Resolver | null>(null);

  const open = useCallback((o: ConfirmOptions) => {
    setOpts(o);
    setText("");
    return new Promise<{ ok: boolean; value: string }>((resolve) => {
      resolver.current = (ok, value) => resolve({ ok, value: value ?? "" });
    });
  }, []);

  useEffect(() => {
    ConfirmContext.current = open;
    return () => {
      if (ConfirmContext.current === open) ConfirmContext.current = null;
    };
  }, [open]);

  const settle = useCallback(
    (ok: boolean) => {
      resolver.current?.(ok, text.trim());
      resolver.current = null;
      setOpts(null);
    },
    [text],
  );

  const isAlert = opts?.variant === "alert";
  const danger = opts?.tone === "danger";

  return (
    <>
      {children}
      <Sheet
        open={Boolean(opts)}
        onClose={() => settle(false)}
        title={opts?.title}
        description={opts?.description}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {!isAlert && (
              <button
                type="button"
                onClick={() => settle(false)}
                className="btn-outline btn-sm justify-center"
              >
                {opts?.cancelLabel ?? "বাতিল"}
              </button>
            )}
            <button
              type="button"
              disabled={Boolean(
                opts?.prompt && text.trim().length < (opts.prompt.minLength ?? 0),
              )}
              onClick={() => settle(true)}
              className={`btn-sm justify-center ${
                danger ? "btn-blood" : "btn-primary"
              }`}
            >
              {opts?.confirmLabel ?? (isAlert ? "ঠিক আছে" : "নিশ্চিত করুন")}
            </button>
          </div>
        }
      >
        {opts?.prompt ? (
          <label className="block">
            <span className="mb-1.5 block text-ui-sm font-medium text-ink-2">
              {opts.prompt.label}
            </span>
            {opts.prompt.multiline ? (
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={opts.prompt.placeholder}
                maxLength={opts.prompt.maxLength ?? 500}
                rows={3}
                autoFocus
                className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-ui-base text-ink outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
              />
            ) : (
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={opts.prompt.placeholder}
                maxLength={opts.prompt.maxLength ?? 500}
                autoFocus
                className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-ui-base text-ink outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
              />
            )}
            <span className="mt-1 block text-ui-xs text-ink-3">
              {opts.prompt.hint ??
                `${text.trim().length} / ${opts.prompt.maxLength ?? 500}`}
            </span>
          </label>
        ) : null}
      </Sheet>
    </>
  );
}

/**
 * `window.prompt()` replacement.
 *
 *   const askReason = usePrompt();
 *   const reason = await askReason({ title: …, label: …, minLength: 8 });
 *   if (!reason) return;              // cancelled
 */
export function usePrompt() {
  const confirm = useConfirm();
  return useCallback(
    async (o: ConfirmOptions & { prompt: NonNullable<ConfirmOptions["prompt"]> }) => {
      const res = await confirm(o);
      if (!res.ok) return null;
      return res.value;
    },
    [confirm],
  );
}
