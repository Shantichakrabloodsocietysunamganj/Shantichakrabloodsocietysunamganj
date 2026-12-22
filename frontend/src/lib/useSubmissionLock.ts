"use client";
import { useCallback, useRef } from "react";

/** Synchronous per-mounted-form guard; button disabled state alone races React renders. */
export function useSubmissionLock() {
  const pending = useRef(false);
  const acquire = useCallback(() => {
    if (pending.current) return false;
    pending.current = true;
    return true;
  }, []);
  const release = useCallback(() => { pending.current = false; }, []);
  return { acquire, release };
}
