import type { LendRow } from '../types/database';
import { getLocalDateString, getLocalMonthPrefix } from './date';
import type { ExpenseFilterMode } from './budgetCalculations';

export interface LendGroup {
  date: string;
  total: number;
  lends: LendRow[];
}

export function sortLendsNewestFirst(lends: LendRow[]): LendRow[] {
  return [...lends].sort((a, b) => {
    if (a.lend_date !== b.lend_date) {
      return b.lend_date.localeCompare(a.lend_date);
    }
    return b.created_at.localeCompare(a.created_at);
  });
}

export function groupLendsByDate(lends: LendRow[]): LendGroup[] {
  const map = new Map<string, LendGroup>();

  for (const lend of sortLendsNewestFirst(lends)) {
    const existing = map.get(lend.lend_date);
    if (existing) {
      existing.lends.push(lend);
      existing.total += Number(lend.amount);
    } else {
      map.set(lend.lend_date, {
        date: lend.lend_date,
        total: Number(lend.amount),
        lends: [lend],
      });
    }
  }

  return Array.from(map.values());
}

export interface LendFilterOptions {
  mode: ExpenseFilterMode;
  searchQuery: string;
  customStartDate?: string | null;
  customEndDate?: string | null;
  referenceDate?: Date;
}

export function filterLends(lends: LendRow[], options: LendFilterOptions): LendRow[] {
  const {
    mode,
    searchQuery,
    customStartDate,
    customEndDate,
    referenceDate = new Date(),
  } = options;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const todayStr = getLocalDateString(referenceDate);
  const monthPrefix = getLocalMonthPrefix(referenceDate);

  return lends.filter((lend) => {
    if (normalizedQuery.length > 0) {
      const matchesName = lend.person_name.toLowerCase().includes(normalizedQuery);
      const matchesPlatform = lend.platform.toLowerCase().includes(normalizedQuery);
      if (!matchesName && !matchesPlatform) {
        return false;
      }
    }

    if (mode === 'today') {
      return lend.lend_date === todayStr;
    }

    if (mode === 'month') {
      return lend.lend_date.startsWith(monthPrefix);
    }

    if (mode === 'custom') {
      if (customStartDate && lend.lend_date < customStartDate) {
        return false;
      }
      if (customEndDate && lend.lend_date > customEndDate) {
        return false;
      }
    }

    return true;
  });
}

export const loanLabels = {
  lent: 'Lent', borrowed: 'Borrowed', received: 'Repayment received', repaid: 'Repayment made',
} as const;

export function personBalances(rows: LendRow[]) {
  const people = new Map<string, { receivable: number; payable: number }>();
  for (const row of rows) {
    const balance = people.get(row.person_name) ?? { receivable: 0, payable: 0 };
    const cents = Math.round(row.amount * 100);
    if (row.kind === 'borrowed') balance.payable += cents;
    else if (row.kind === 'repaid') balance.payable -= cents;
    else if (row.kind === 'received') balance.receivable -= cents;
    else balance.receivable += cents;
    people.set(row.person_name, balance);
  }
  return people;
}
