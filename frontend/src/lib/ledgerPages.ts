// Public ledger RPC caps pages at 100 rows and clamps offsets above 100000.
// Never return a partial export when a page fails or records shift mid-read.
export async function ledgerPages<T extends { id: string }>(
  read: (offset: number, size: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  current: () => boolean,
) {
  const data: T[] = [];
  const seen = new Set<string>();
  const size = 100;
  try {
    while (current() && data.length <= 100000) {
      const page = await read(data.length, size);
      if (page.error || !page.data) throw page.error;
      for (const row of page.data) {
        if (!row.id || seen.has(row.id)) throw new Error('Inconsistent ledger');
        seen.add(row.id);
        data.push(row);
      }
      if (page.data.length < size) return { data, error: null };
    }
    throw new Error('Ledger read interrupted or offset limit reached');
  } catch (error) {
    return { data: null, error: error || new Error('Ledger unavailable') };
  }
}
