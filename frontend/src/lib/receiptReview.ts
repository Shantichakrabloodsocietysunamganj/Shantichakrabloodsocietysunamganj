type Payment = {
  id: string; member_id: string; dues_year: number; dues_month: number;
  voided: boolean; voucher_no: string | null;
};

// Review hints, not evidence of a missing or fraudulent payment.
export function reviewReceipts(rows: Payment[]) {
  const flags = new Set<string>();
  const periods = new Map<string, string>();
  for (const row of rows) {
    if (row.voided) continue;
    if (!row.voucher_no?.trim()) flags.add(row.id);
    const key = `${row.member_id}/${row.dues_year}/${row.dues_month}`;
    const previous = periods.get(key);
    if (previous) {
      flags.add(previous);
      flags.add(row.id);
    }
    periods.set(key, row.id);
  }
  return flags;
}
