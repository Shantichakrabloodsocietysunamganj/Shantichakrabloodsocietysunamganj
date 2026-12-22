/** Review diagnostics only: never include input rows, names or phone numbers. */
export function importReviewReport(errors: readonly string[], validRows: number) {
  return JSON.stringify({ version: 1, scope: "file-validation-only; not a database duplicate or permission check", validRows, errors: [...errors] }, null, 2);
}
export function downloadImportReview(errors: readonly string[], validRows: number) {
  const url = URL.createObjectURL(new Blob([importReviewReport(errors, validRows)], { type: "application/json;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = "donor-import-review.json";
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
