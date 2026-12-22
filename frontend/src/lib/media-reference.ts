export type MediaReference = { id: string; source: string; url: string };
const TARGETS: Record<string, { table: string; column: string | null }> = {
  gallery: { table: "gallery", column: null },
  donor: { table: "donors", column: "photo_url" },
  blog: { table: "blogs", column: "cover_url" },
  event: { table: "events", column: "cover_url" },
  committee: { table: "committee_members", column: "photo_url" },
};
export function mediaTarget(source: string) {
  return Object.hasOwn(TARGETS, source) ? TARGETS[source] : null;
}
export function sameMediaReference(a: MediaReference, b: MediaReference) {
  return a.id === b.id && a.source === b.source;
}
/** Only the currently loaded authorized index, not a complete storage scan. */
export function loadedMediaReferences(items: MediaReference[], url: string) {
  return items.filter(item => item.url === url).length;
}
