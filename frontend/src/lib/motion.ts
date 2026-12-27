/** Shared motion helpers keep programmatic scrolling consistent and accessible. */

/** Merge conditional className fragments (filters falsy values). */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function scrollToPageTop(): void {
  if (typeof window === "undefined") return;
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

/** Devices that can actually hover — for hover-only decoration (lift, glow). */
export function canHover(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

/** Motion duration/easing tokens shared by inline-animated components. */
export const MOTION_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
export const MOTION_FAST = 260;
export const MOTION_BASE = 520;
