/** Identify newly created rows without mistaking a filter/limit change for new requests. */
export function newRequestIds(
  rows: ReadonlyArray<{ id: string; created_at: string }>,
  seen: ReadonlySet<string>,
  lastStartedAt: number,
): string[] {
  return rows
    .filter((row) => !seen.has(row.id) && Number.isFinite(Date.parse(row.created_at)) && Date.parse(row.created_at) >= lastStartedAt)
    .map((row) => row.id);
}
