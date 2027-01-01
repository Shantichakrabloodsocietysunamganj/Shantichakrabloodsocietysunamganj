"use client";

// Public-safe polling only: raw-table Realtime would expose private data.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PublicBloodRequest } from "@/lib/types";
import { newRequestIds } from "@/lib/request-feed";

export const LIVE_STATUSES = ["pending", "approved", "responding"] as const;

export type UseLiveRequestsOptions = {
  /** কত গুলো অনুরোধ দেখানো হবে */
  limit?: number;
  /** নির্দিষ্ট রক্তের গ্রুপ ফিল্টার */
  group?: string;
  /** নির্দিষ্ট উপজেলা ফিল্টার */
  upazila?: string;
  /** সম্পন্ন/বাতিল অনুরোধও দেখাবে কি না */
  includeClosed?: boolean;
  /** fallback polling interval (ms) — 0 দিলে বন্ধ */
  pollMs?: number;
};

export type LiveRequestsState = {
  requests: PublicBloodRequest[];
  loading: boolean;
  error: string | null;
  /** সদ্য আসা অনুরোধের id — কার্ডে "নতুন" হাইলাইট দেখানোর জন্য */
  freshIds: Set<string>;
  /** সত্যিকারের realtime connection আছে কি না (polling-এ false) */
  live: boolean;
  /** সর্বশেষ আপডেটের সময় */
  lastUpdated: number;
  /** প্রথম সফল poll-এর পরে শনাক্ত নতুন অনুরোধের সংখ্যা */
  newCount: number;
  /** নতুন-অনুরোধ কাউন্টার রিসেট (ইউজার দেখার পর) */
  resetNew: () => void;
  refresh: () => Promise<void>;
};

const FRESH_MS = 25000; // ২৫ সেকেন্ড পর্যন্ত "নতুন" ব্যাজ

export function useLiveRequests(options: UseLiveRequestsOptions = {}): LiveRequestsState {
  const { limit = 60, group = "", upazila = "", includeClosed = false, pollMs = 45000 } = options;

  // Supabase ক্লায়েন্ট চাহিদা-অনুযায়ী লোড হয়: প্রথম পেইন্টে শুধু স্কেলিটন,
  // তারপর ডেটা-লেয়ার। এতে তালিকা পেজের প্রাথমিক JS বান্ডল হালকা থাকে।
  const getClient = useMemo(
    () => async () => {
      const { createClient } = await import("@/lib/supabase/client");
      return createClient();
    },
    [],
  );
  const [requests, setRequests] = useState<PublicBloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [freshIds, setFreshIds] = useState<Set<string>>(new Set());
  const live = false; // Polling is not a realtime connection.
  const [lastUpdated, setLastUpdated] = useState(0);
  const [newCount, setNewCount] = useState(0);
  const previousRef = useRef<{ key: string; startedAt: number; seen: Set<string> } | null>(null);
  const sequenceRef = useRef(0);

  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const optsRef = useRef({ limit, group, upazila, includeClosed });
  optsRef.current = { limit, group, upazila, includeClosed };

  const markFresh = useCallback((id: string) => {
    setFreshIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    clearTimeout(timersRef.current[id]);
    timersRef.current[id] = setTimeout(() => {
      setFreshIds((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, FRESH_MS);
  }, []);

  const sortList = (list: PublicBloodRequest[]) =>
    [...list].sort((a, b) => {
      const an = new Date(a.needed_date).getTime();
      const bn = new Date(b.needed_date).getTime();
      if (an !== bn) return an - bn;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  const load = useCallback(async () => {
    const o = optsRef.current;
    const key = JSON.stringify(o);
    const sequence = ++sequenceRef.current;
    const startedAt = Date.now();

    try {
      const supabase = await getClient();
      let query = supabase
        .from("public_blood_requests")
        .select(
          "id, patient_name, blood_group, units_needed, hospital, district, upazila, needed_date, contact_name, message, blood_component, request_type, status, created_at",
        )
        .order("needed_date", { ascending: true })
        .order("created_at", { ascending: false });
      if (!o.includeClosed) query = query.in("status", LIVE_STATUSES as unknown as string[]);
      if (o.group) query = query.eq("blood_group", o.group);
      if (o.upazila) query = query.eq("upazila", o.upazila);
      const result = await query.limit(o.limit);
      if (result.error) throw result.error;

      if (sequence !== sequenceRef.current) return;
      const rows = (result.data as PublicBloodRequest[]) ?? [];
      const previous = previousRef.current;
      if (previous?.key === key) {
        const ids = newRequestIds(rows, previous.seen, previous.startedAt);
        ids.forEach(markFresh);
        if (ids.length) setNewCount((count) => count + ids.length);
        rows.forEach((row) => previous.seen.add(row.id));
        previous.startedAt = startedAt;
      } else {
        previousRef.current = { key, startedAt, seen: new Set(rows.map((row) => row.id)) };
        setFreshIds(new Set());
        setNewCount(0);
      }
      setRequests(sortList(rows));
      setError(null);
      setLastUpdated(Date.now());
    } catch {
      if (sequence !== sequenceRef.current) return;
      // Never present a cached individual request as a complete live feed.
      setError("load_failed");
    } finally {
      if (sequence === sequenceRef.current) setLoading(false);
    }
  }, [getClient, markFresh]);

  // প্রথম লোড + ফিল্টার বদলালে রিলোড
  useEffect(() => {
    setLoading(true);
    load();
  }, [load, group, upazila, includeClosed, limit]);

  // ---- Fallback polling (realtime না থাকলেও ডেটা তাজা থাকে) ----
  useEffect(() => {
    if (!pollMs) return;
    const id = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      load();
    }, pollMs);
    return () => clearInterval(id);
  }, [load, pollMs]);

  // ট্যাবে ফিরলেই রিফ্রেশ
  useEffect(() => {
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [load]);

  // Ignore responses after unmount and clear badge timers.
  useEffect(() => {
    const timers = timersRef.current;
    const sequence = sequenceRef;
    return () => {
      sequence.current++;
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  return {
    requests,
    loading,
    error,
    freshIds,
    live,
    lastUpdated,
    newCount,
    resetNew: () => setNewCount(0),
    refresh: load,
  };
}
