/** Do not trust partial/malformed RPC results as a successful duplicate check. */
export function importDuplicateRows(data: unknown, expectedRows: number): number[] {
  if (!Array.isArray(data) || data.length !== expectedRows || expectedRows < 1 || expectedRows > 500) throw new Error("Incomplete import review");
  const seen = new Set<number>(); const duplicates: number[] = [];
  for (const value of data) {
    if (!value || typeof value !== "object") throw new Error("Invalid import review");
    const { row_number, already_exists } = value;
    if (!Number.isInteger(row_number) || row_number < 1 || row_number > expectedRows || seen.has(row_number) || typeof already_exists !== "boolean") throw new Error("Invalid import review");
    seen.add(row_number); if (already_exists) duplicates.push(row_number);
  }
  return duplicates.sort((a,b) => a-b);
}
