/** Preserve zero while treating failed or missing query results as unknown. */
export function countOrUnknown(value: number | string | null | undefined, error: unknown): number | null {
  if (error || value == null || value === "") return null;
  const count = Number(value);
  return Number.isFinite(count) && count >= 0 ? count : null;
}

export function groupCountOrUnknown(rows: Array<{ donor_count: number | string }> | null, error: unknown): number | null {
  if (error || !rows) return null;
  const counts = rows.map((row) => countOrUnknown(row.donor_count, null));
  return counts.some((count) => count === null) ? null : counts.reduce<number>((total, count) => total + (count ?? 0), 0);
}
