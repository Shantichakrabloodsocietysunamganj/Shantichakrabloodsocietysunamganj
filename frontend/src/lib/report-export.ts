/** Defense in depth: export only selected reporting fields from RLS-loaded rows.
 * Never use this projection to authorize a query or bypass RLS.
 */
const DONOR_COLUMNS = ["id", "blood_group", "district", "upazila", "is_available", "approved", "public_visible", "org_id", "created_at"] as const;
const REQUEST_COLUMNS = ["id", "blood_group", "units_needed", "district", "upazila", "needed_date", "status", "created_at"] as const;
function project(rows: readonly object[], columns: readonly string[]) {
  return rows.map(row => {
    const source = row as Record<string, unknown>;
    return Object.fromEntries(columns.map(key => [key, Object.hasOwn(source, key) && ["string", "number", "boolean"].includes(typeof source[key]) ? source[key] : ""]));
  });
}
export const donorReportRows = (rows: readonly object[]) => project(rows, DONOR_COLUMNS);
export const requestReportRows = (rows: readonly object[]) => project(rows, REQUEST_COLUMNS);
