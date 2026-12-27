"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Droplet, Search } from "lucide-react";
import { BLOOD_GROUPS } from "@/data/constants";
import {
  searchServices,
  serviceDesc,
  serviceTitle,
  type ServiceItem,
} from "@/data/services";
import { OPEN_PALETTE_EVENT } from "@/lib/commandPalette";
import { useTr } from "@/lib/useLang";
import ServiceIcon from "@/components/ui/ServiceIcon";
import { useFocusTrap } from "@/components/ui/useFocusTrap";

export { openCommandPalette, OPEN_PALETTE_EVENT } from "@/lib/commandPalette";

type Row =
  | { kind: "action"; id: string; href: string; icon: string; title: string; desc: string }
  | { kind: "service"; item: ServiceItem }
  | { kind: "group"; group: string; href: string };

const QUICK_ACTIONS = [
  { id: "sos", href: "/sos", icon: "Sparkles", key: "sos" },
  { id: "request", href: "/request-blood", icon: "Heart", key: "request" },
  { id: "donor", href: "/become-donor", icon: "Users", key: "donor" },
  { id: "transparency", href: "/transparency", icon: "ShieldCheck", key: "transparency" },
  { id: "campaigns", href: "/campaigns", icon: "Megaphone", key: "campaigns" },
  { id: "donate", href: "/donate", icon: "Wallet", key: "donate" },
] as const;

const CATEGORY_TONES: Record<string, string> = {
  emergency: "text-blood",
  donor: "text-brand",
  tools: "text-ink-2",
  org: "text-ink-2",
};

export default function CommandPalette() {
  const { t: tx, lang, en } = useTr();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    setQ("");
    setActive(0);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, []);

  useFocusTrap({
    active: open,
    containerRef: panelRef,
    initialFocus: inputRef,
    onEscape: close,
  });

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const rows: Row[] = useMemo(() => {
    const needle = q.trim().toUpperCase();

    const actions = QUICK_ACTIONS.map((a) => ({
      kind: "action" as const,
      id: `action:${a.id}`,
      href: a.href,
      icon: a.icon,
      title:
        {
          sos: en ? "SOS share message" : "SOS শেয়ার বার্তা",
          request: en ? "Request blood" : "রক্তের অনুরোধ",
          donor: en ? "Become a donor" : "রক্তদাতা হোন",
          transparency: en ? "Transparency ledger" : "স্বচ্ছতা ও আর্থিক প্রতিবেদন",
          campaigns: en ? "Campaigns & camps" : "কর্মসূচি ও ক্যাম্প",
          donate: en ? "Financial support" : "আর্থিক সহযোগিতা",
        }[a.key]!,
      desc:
        {
          sos: en ? "One-click WhatsApp, SMS, Facebook" : "WhatsApp, SMS, Facebook এক ক্লিকে",
          request: en ? "Post a blood request" : "রক্তের অনুরোধ পোস্ট করুন",
          donor: en ? "Register as a donor" : "দাতা হিসেবে নিবন্ধন করুন",
          transparency: en ? "Public income & expenses" : "পাবলিক আয়-ব্যয় লেজার",
          campaigns: en ? "See running & upcoming camps" : "চলমান ও আসন্ন ক্যাম্প দেখুন",
          donate: en ? "Send support to the society" : "সমিতিকে সহযোগিতা পাঠান",
        }[a.key]!,
    })).filter(
      (r) =>
        !needle ||
        r.title.toUpperCase().includes(needle) ||
        r.desc.toUpperCase().includes(needle),
    );

    const services = searchServices(q).slice(0, 8).map((item) => ({
      kind: "service" as const,
      item,
    }));

    const groups = BLOOD_GROUPS.filter(
      (g) =>
        !needle ||
        g.includes(needle) ||
        needle.includes(g.replace("+", "").replace("-", "")),
    )
      .slice(0, 4)
      .map((group) => ({
        kind: "group" as const,
        group,
        href: `/donors?group=${encodeURIComponent(group)}`,
      }));

    return [...actions, ...services, ...groups];
  }, [q, en]);

  useEffect(() => {
    setActive(0);
  }, [q]);

  const go = (row: Row) => {
    const href =
      row.kind === "service" ? row.item.href : row.href ?? "";
    close();
    if (href) router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, Math.max(rows.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && rows[active]) {
      e.preventDefault();
      go(rows[active]);
    }
  };

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  // বাইরের কনটেইনার শুধু অবস্থান ঠিক করে — dialog নয়। নইলে পেছনের
  // অন্ধকার পর্দাটাও "ডায়ালগের ভেতরের জিনিস" হিসেবে ঘোষিত হয়।
  return (
    <div className="fixed inset-0 z-panel flex items-start justify-center px-4 pt-[12vh]">
      <button
        type="button"
        className="absolute inset-0 bg-slate-950/50 animate-fade-in"
        aria-label={tx("প্যালেট বন্ধ করুন")}
        onClick={close}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={tx("কমান্ড প্যালেট")}
        tabIndex={-1}
        className="relative w-full max-w-xl origin-top animate-panel-in overflow-hidden rounded-2xl bg-surface shadow-2xl ring-1 ring-black/10"
      >
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
          <input
            ref={inputRef}
            aria-label={tx("সেবা বা পেজ খুঁজুন")}
            aria-describedby="command-palette-hint"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={tx("সেবা, পেজ বা গ্রুপ খুঁজুন…")}
            className="h-14 w-full bg-transparent text-base text-ink outline-none placeholder:text-ink-3"
          />
          <kbd className="hidden rounded-md bg-surface-2 px-1.5 py-0.5 text-xs font-semibold text-ink-3 sm:inline">
            Esc
          </kbd>
        </div>
        <div
          ref={listRef}
          id="command-palette-results"
          className="max-h-[22rem] overflow-y-auto p-2"
        >
          {rows.length === 0 ? (
            <div className="px-3 py-10 text-center">
              <Droplet className="mx-auto mb-2 h-6 w-6 text-ink-3" aria-hidden="true" />
              <p className="text-sm text-ink-3">{tx("কোনো ফলাফল নেই")}</p>
            </div>
          ) : (
            <>
              {/* ---- হটকে / সিগ্নেট অ্যাকশন ---- */}
              {rows.some((r) => r.kind === "action") && (
                <section aria-label={tx("Quick actions")}>
                  <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-ink-3">
                    {tx("Quick actions")}
                  </p>
                  <ul>
                    {rows.map((row, i) =>
                      row.kind === "action" ? (
                        <li key={row.id}>
                          <button
                            type="button"
                            data-idx={i}
                            aria-current={i === active ? "true" : undefined}
                            onMouseEnter={() => setActive(i)}
                            onClick={() => go(row)}
                            className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left ${
                              i === active ? "bg-tint text-brand" : "text-ink"
                            }`}
                          >
                            <span className="mt-0.5 flex shrink-0">
                              <ServiceIcon name={row.icon} className="h-4 w-4 text-ink-3" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold">
                                {row.title}
                              </span>
                              <span className="block truncate text-xs text-ink-3">
                                {row.desc}
                              </span>
                            </span>
                            <span className="mt-0.5 shrink-0 rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-3">
                              ↵
                            </span>
                          </button>
                        </li>
                      ) : null,
                    )}
                  </ul>
                </section>
              )}
              {/* ---- সেবা ---- */}
              {rows.some((r) => r.kind === "service") && (
                <section aria-label={tx("Services")}>
                  <p className="px-3 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wide text-ink-3">
                    {tx("Services")}
                  </p>
                  <ul>
                    {rows.map((row, i) =>
                      row.kind === "service" ? (
                        <li key={row.item.id}>
                          <button
                            type="button"
                            data-idx={i}
                            aria-current={i === active ? "true" : undefined}
                            onMouseEnter={() => setActive(i)}
                            onClick={() => go(row)}
                            className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left ${
                              i === active ? "bg-tint text-brand" : "text-ink"
                            }`}
                          >
                            <span className="mt-0.5 flex shrink-0">
                              <ServiceIcon
                                name={row.item.icon}
                                className={`h-4 w-4 ${CATEGORY_TONES[row.item.category] ?? "text-ink-3"}`}
                              />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold">
                                {serviceTitle(row.item, lang)}
                              </span>
                              <span className="block truncate text-xs text-ink-3">
                                {serviceDesc(row.item, lang)}
                              </span>
                            </span>
                          </button>
                        </li>
                      ) : null,
                    )}
                  </ul>
                </section>
              )}
              {/* ---- রক্ত গ্রুপ ---- */}
              {rows.some((r) => r.kind === "group") && (
                <section aria-label={tx("Blood group")}>
                  <p className="px-3 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wide text-ink-3">
                    {tx("Blood group")}
                  </p>
                  <ul>
                    {rows.map((row, i) =>
                      row.kind === "group" ? (
                        <li key={row.group}>
                          <button
                            type="button"
                            data-idx={i}
                            aria-current={i === active ? "true" : undefined}
                            onMouseEnter={() => setActive(i)}
                            onClick={() => go(row)}
                            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${
                              i === active ? "bg-tint text-brand" : "text-ink"
                            }`}
                          >
                            <span className="flex shrink-0">
                              <Droplet className="h-4 w-4 text-blood" aria-hidden="true" />
                            </span>
                            <span className="flex-1 text-sm font-semibold">
                              {row.group}
                            </span>
                            <span className="text-xs text-ink-3">
                              {en ? `${row.group} donors` : `${row.group} দাতা`}
                            </span>
                          </button>
                        </li>
                      ) : null,
                    )}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
        <p
          id="command-palette-hint"
          className="border-t border-line px-4 py-2 text-xs text-ink-3"
        >
          {tx("নেভিগেট করতে ↑↓, খুলতে Enter, বন্ধ করতে Esc")}{" "}
          <kbd className="ml-2 rounded-md bg-surface-2 px-1.5 py-0.5 font-semibold">
            ⌘K
          </kbd>
        </p>
      </div>
    </div>
  );
}
