import type { ExpenseIndexRow, ExpenseRow } from '../types/database';

export const EXPENSE_PAGE_SIZE = 25;

export function summarizeExpenses(
  index: ExpenseIndexRow[],
  start?: string | null,
  end?: string | null,
  matches?: Set<string>
) {
  const totals = new Map<string, number>();
  const ids: string[] = [];
  let amount = 0;
  for (const row of index) {
    const date = row.expense_date;
    if ((start && date < start) || (end && date > end)) continue;
    if (matches && !matches.has(row.id)) continue;
    ids.push(row.id);
    amount += Number(row.amount);
    totals.set(date, (totals.get(date) ?? 0) + Number(row.amount));
  }
  return { ids, totals, amount };
}

// Keep the list in index order even if the server returns IDs out of order.
// A date can span multiple pages, so use the full filtered daily total.
export function buildExpensePage(
  summary: ReturnType<typeof summarizeExpenses>,
  limit: number,
  cache: Map<string, ExpenseRow>
) {
  const sections: { key: string; date: string; total: number; data: ExpenseRow[] }[] = [];
  const missing: string[] = [];
  for (const id of summary.ids.slice(0, limit)) {
    const row = cache.get(id);
    if (!row) {
      missing.push(id);
      if (missing.length === EXPENSE_PAGE_SIZE) break;
      continue;
    }
    if (missing.length) continue;
    const date = row.expense_date;
    if (sections.at(-1)?.date !== date) {
      sections.push({ key: date, date, total: summary.totals.get(date) ?? 0, data: [] });
    }
    sections[sections.length - 1].data.push(row);
  }
  return { sections, missing };
}
