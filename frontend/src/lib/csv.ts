/** Spreadsheet-safe field encoding. Formula-like text is exported as literal text. */
export function escapeCSV(value: unknown): string {
  const raw = value == null ? "" : String(value);
  const text = /^[\s\uFEFF]*[=+@-]/u.test(raw) || /^[\t\r\n]/u.test(raw) ? "'" + raw : raw;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '\"\"')}"` : text;
}

// CSV এক্সপোর্ট হেল্পার — রিপোর্টের জন্য
export function exportCSV(filename: string, rows: Record<string, any>[]) {
  if (!rows.length) {
    // No rows to export: the caller shows the empty state; a native
    // alert() here would fire a modal from a library helper.
    return;
  }
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.map(escapeCSV).join(","),
    ...rows.map((r) => headers.map((h) => escapeCSV(r[h])).join(",")),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
