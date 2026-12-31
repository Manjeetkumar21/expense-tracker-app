import { personBalances } from '../lendCalculations';
import type { LoanKind, LendRow , ExpenseRow } from '../../types/database';
import { buildExpensePage, summarizeExpenses } from '../expensePages';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBudgetSummary,
  calculateDailySpent,
  calculateMonthlySpent,
  filterExpenses,
  groupExpensesByDate,
  getWeeklySpendingForMonth,
} from '../budgetCalculations';

const makeExpense = (overrides: Partial<ExpenseRow>): ExpenseRow => ({
  id: overrides.id ?? 'exp-1',
  user_id: overrides.user_id ?? 'user-1',
  amount: overrides.amount ?? 100,
  description: overrides.description ?? 'Coffee',
  category: overrides.category ?? 'Food',
  expense_date: overrides.expense_date ?? '2026-11-26',
  created_at: overrides.created_at ?? '2026-11-26T10:00:00.000Z',
  counts_toward_budget: overrides.counts_toward_budget ?? true,
});

describe('calculateBudgetSummary', () => {
  it('computes normal progress and remaining balance', () => {
    const summary = calculateBudgetSummary(500, 320);
    assert.equal(summary.limit, 500);
    assert.equal(summary.spent, 320);
    assert.equal(summary.remaining, 180);
    assert.equal(summary.overage, 0);
    assert.equal(summary.percentage, 64);
    assert.equal(summary.isExceeded, false);
    assert.equal(summary.status, 'normal');
  });

  it('flags warning state at or above 80% consumed', () => {
    const summary = calculateBudgetSummary(1000, 850);
    assert.equal(summary.status, 'warning');
    assert.equal(summary.remaining, 150);
    assert.equal(summary.isExceeded, false);
  });

  it('never returns positive remaining when spending exceeds limit', () => {
    const summary = calculateBudgetSummary(500, 680);
    assert.equal(summary.remaining, 0);
    assert.equal(summary.overage, 180);
    assert.equal(summary.isExceeded, true);
    assert.equal(summary.status, 'exceeded');
    assert.equal(summary.progressRatio, 1);
  });

  it('handles unconfigured budget safely', () => {
    const empty = calculateBudgetSummary(0, 0);
    assert.equal(empty.isConfigured, false);
    assert.equal(empty.status, 'unconfigured');

    const spentWithoutLimit = calculateBudgetSummary(0, 200);
    assert.equal(spentWithoutLimit.isConfigured, false);
    assert.equal(spentWithoutLimit.remaining, 0);
    assert.equal(spentWithoutLimit.isExceeded, true);
  });
});

describe('daily and monthly spending calculations', () => {
  const refDate = new Date(2026, 10, 26, 14, 0, 0); // 2026-11-26 local
  const sample: ExpenseRow[] = [
    makeExpense({ id: '1', amount: 120, expense_date: '2026-11-26' }),
    makeExpense({ id: '2', amount: 200, expense_date: '2026-11-26' }),
    makeExpense({ id: '3', amount: 500, expense_date: '2026-11-10' }),
    makeExpense({ id: '4', amount: 900, expense_date: '2026-10-31' }),
  ];

  it('calculates daily spent using local calendar date only', () => {
    assert.equal(calculateDailySpent(sample, refDate), 320);
  });

  it('calculates monthly spent using current calendar month only', () => {
    assert.equal(calculateMonthlySpent(sample, refDate), 820);
  });

  it('resets daily spending at midnight next day', () => {
    const nextDay = new Date(2026, 10, 27, 0, 1, 0); // 2026-11-27
    assert.equal(calculateDailySpent(sample, nextDay), 0);
    assert.equal(calculateMonthlySpent(sample, nextDay), 820);
  });

  it('resets monthly spending on the first day of the next month', () => {
    const nextMonth = new Date(2026, 11, 1, 0, 1, 0); // 2026-12-01
    assert.equal(calculateDailySpent(sample, nextMonth), 0);
    assert.equal(calculateMonthlySpent(sample, nextMonth), 0);
  });
});

describe('grouping and filtering expenses', () => {
  const refDate = new Date(2026, 10, 26, 14, 0, 0);
  const sample: ExpenseRow[] = [
    makeExpense({
      id: '1',
      amount: 150,
      description: 'Metro Card',
      category: 'Travel',
      expense_date: '2026-11-26',
      created_at: '2026-11-26T09:00:00Z',
    }),
    makeExpense({
      id: '2',
      amount: 250,
      description: 'Lunch Bowl',
      category: 'Food',
      expense_date: '2026-11-26',
      created_at: '2026-11-26T13:00:00Z',
    }),
    makeExpense({
      id: '3',
      amount: 1200,
      description: 'Electricity Bill',
      category: 'Bills',
      expense_date: '2026-11-15',
      created_at: '2026-11-15T12:00:00Z',
    }),
  ];

  it('groups expenses by date newest first with daily subtotals', () => {
    const groups = groupExpensesByDate(sample);
    assert.equal(groups.length, 2);
    assert.equal(groups[0]?.date, '2026-11-26');
    assert.equal(groups[0]?.total, 400);
    assert.equal(groups[0]?.expenses[0]?.id, '2');
    assert.equal(groups[1]?.date, '2026-11-15');
    assert.equal(groups[1]?.total, 1200);
  });

  it('filters by search query, today, month, and custom range', () => {
    assert.equal(
      filterExpenses(sample, {
        mode: 'all',
        searchQuery: 'metro',
        referenceDate: refDate,
      }).length,
      1
    );

    assert.equal(
      filterExpenses(sample, {
        mode: 'today',
        searchQuery: '',
        referenceDate: refDate,
      }).length,
      2
    );

    assert.equal(
      filterExpenses(sample, {
        mode: 'custom',
        searchQuery: '',
        customStartDate: '2026-11-01',
        customEndDate: '2026-11-20',
        referenceDate: refDate,
      }).length,
      1
    );
  });
});

describe('expense pagination', () => {
  const rows = Array.from({ length: 61 }, (_, i) => makeExpense({
    id: String(i),
    expense_date: i < 30 ? '2026-11-26' : '2026-11-25',
  }));
  const summary = summarizeExpenses(rows);

  it('uses the full totals even when a day spans pages', () => {
    const cache = new Map(rows.slice(0, 25).map(row => [row.id, row]));
    const first = buildExpensePage(summary, 25, cache);
    assert.equal(summary.amount, 6100);
    assert.equal(first.sections[0].total, 3000);
    assert.equal(first.sections[0].data.length, 25);
    assert.deepEqual(first.missing, []);
    const next = buildExpensePage(summary, 50, cache);
    assert.deepEqual(next.missing, rows.slice(25, 50).map(row => row.id));
    for (const row of rows.slice(25, 50).reverse()) cache.set(row.id, row);
    const loaded = buildExpensePage(summary, 50, cache);
    assert.deepEqual(loaded.sections.flatMap(section => section.data), rows.slice(0, 50));
    assert.equal(buildExpensePage(summary, 75, cache).missing.length, 11);
  });

  it('finds older search results and limits uncached requests to one batch', () => {
    const hits = summarizeExpenses(rows, '2026-11-25', '2026-11-25', new Set(['2', '58']));
    assert.deepEqual(hits.ids, ['58']);
    assert.equal(hits.amount, 100);
    assert.deepEqual(buildExpensePage(hits, 25, new Map()).missing, ['58']);
    assert.equal(buildExpensePage(summary, 75, new Map()).missing.length, 25);
  });
});

describe('monthly spending ranges', () => {
  for (const [year, month, lastDay] of [[2026, 2, 28], [2028, 2, 29], [2026, 4, 30], [2026, 12, 31]]) {
    it('counts each day once in a ' + lastDay + '-day month', () => {
      const rows = Array.from({ length: lastDay }, (_, day) => makeExpense({
        amount: 1,
        expense_date: [year, month, day + 1].map(value => String(value).padStart(2, '0')).join('-'),
      }));
      const expected = [7, 7, 7, 7];
      if (lastDay > 28) expected.push(lastDay - 28);
      assert.deepEqual(getWeeklySpendingForMonth(rows, new Date(year, month - 1, 1)), expected);
    });
  }
});

describe('person loan balances', () => {
  function entry(person: string, kind: LoanKind, amount: number): LendRow {
    return { id: 'entry', user_id: 'owner', person_name: person, kind, amount,
      lend_date: '2026-12-01', created_at: '2026-12-01', platform: 'Cash' };
  }
  it('tracks repeated loans and independent partial repayments in both directions', () => {
    const history = [
      entry('Ritik', 'lent', 500), entry('Ritik', 'lent', 200.25),
      entry('Ritik', 'received', 300), entry('Ritik', 'received', 0.25),
      entry('Ritik', 'borrowed', 100), entry('Ritik', 'borrowed', 30),
      entry('Ritik', 'repaid', 20), entry('Ritik (work)', 'lent', 90),
    ];
    const accounts = personBalances(history);
    assert.deepEqual(accounts.get('Ritik'), { receivable: 40000, payable: 11000 });
    assert.deepEqual(accounts.get('Ritik (work)'), { receivable: 9000, payable: 0 });
    const settled = personBalances([...history, entry('Ritik', 'received', 400), entry('Ritik', 'repaid', 110)]);
    assert.deepEqual(settled.get('Ritik'), { receivable: 0, payable: 0 });
  });
});
