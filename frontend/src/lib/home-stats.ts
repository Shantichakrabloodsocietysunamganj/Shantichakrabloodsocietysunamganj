/** Preserve zero while treating failed or missing query results as unknown. */
export function countOrUnknown(value: number | string | null | undefined, error: unknown): number | null {
  if (error || value == null || value === "") return null;
  const count = Number(value);
  return Number.isFinite(count) && count >= 0 ? count : null;
}

/**
 * Sums per-blood-group counts, keeping "unknown" distinct from zero.
 *
 * `get_donor_group_overview()` is the canonical source and names its column
 * `total_count`; the retired `get_blood_group_counts()` used `donor_count`.
 * The field stays a parameter so callers cannot silently read the wrong
 * column and report 0 donors.
 */
export function groupCountOrUnknown(
  rows: Array<Record<string, number | string>> | null,
  error: unknown,
  field: "total_count" | "donor_count" = "total_count",
): number | null {
  if (error || !rows) return null;
  const counts = rows.map((row) => countOrUnknown(row[field], null));
  return counts.some((count) => count === null) ? null : counts.reduce<number>((total, count) => total + (count ?? 0), 0);
}
