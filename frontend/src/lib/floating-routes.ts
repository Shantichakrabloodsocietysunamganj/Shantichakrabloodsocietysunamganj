// Dense public feeds already have their own large actions and sticky bars.
// Keep the global AI/back-to-top launchers out of those cards on small screens.
const DENSE_PUBLIC_PATHS = [
  "/requests",
  "/blood-seekers",
  "/donors",
  "/donor",
  "/donors-roster",
] as const;

export function shouldHideFloatingTools(pathname: string | null): boolean {
  if (!pathname) return false;
  return DENSE_PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}
