import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";

export const DIRECTORY_FILTER_KEY = "shantichakra:directory-filter:v1";
export type DirectoryFilter = { group: string; district: string; upazila: string };
/** Only public category choices; never persist names, search, tokens, IDs or rows. */
export function directoryFilter(input: unknown): DirectoryFilter {
  const value = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const group = typeof value.group === "string" && (BLOOD_GROUPS as readonly string[]).includes(value.group) ? value.group : "";
  const district = typeof value.district === "string" && (DISTRICTS as readonly string[]).includes(value.district) ? value.district : "";
  const upazila = district && typeof value.upazila === "string" && upazilasOf(district).includes(value.upazila) ? value.upazila : "";
  return { group, district, upazila };
}
export function directoryFilterHref(input: unknown) {
  const filter = directoryFilter(input);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filter)) if (value) params.set(key, value);
  return "/donors" + (params.size ? `?${params}` : "");
}
export function readDirectoryFilter(storage: Pick<Storage, "getItem">): DirectoryFilter | null {
  try {
    const raw = storage.getItem(DIRECTORY_FILTER_KEY);
    if (!raw) return null;
    const filter = directoryFilter(JSON.parse(raw));
    return Object.values(filter).some(Boolean) ? filter : null;
  } catch { return null; }
}
