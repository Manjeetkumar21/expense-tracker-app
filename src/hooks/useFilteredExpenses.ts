import { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { EXPENSE_PAGE_SIZE, buildExpensePage, summarizeExpenses } from '@/utils/expensePages';
import { fetchExpenseDetails, searchExpenseIds } from '@/services/expenseService';
import type { ExpenseFilterMode } from '@/utils/budgetCalculations';
import { getCurrentMonthBounds, getLocalDateString } from '@/utils/date';

interface UseFilteredExpensesParams {
  mode: ExpenseFilterMode;
  searchQuery: string;
  customStartDate?: string | null;
  customEndDate?: string | null;
}

export function useFilteredExpenses({
  mode, searchQuery, customStartDate, customEndDate,
}: UseFilteredExpensesParams) {
  const userId = useAppStore(state => state.session?.user.id);
  const index = useAppStore(state => state.expenseIndex);
  const rows = useAppStore(state => state.expenses);
  const query = searchQuery.trim();
  const today = getLocalDateString();
  const month = getCurrentMonthBounds();
  const start = mode === 'today' ? today : mode === 'month' ? month.startDate : customStartDate;
  const end = mode === 'today' ? today : mode === 'month' ? month.endDate : customEndDate;
  const filter = JSON.stringify([userId, query, start, end]);
  const [page, setPage] = useState({ filter, limit: EXPENSE_PAGE_SIZE });
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [matches, setMatches] = useState<{ query: string; ids: Set<string>; index: typeof index }>();
  const searching = !!query && (matches?.query !== query || matches.index !== index);
  const limit = page.filter === filter ? page.limit : EXPENSE_PAGE_SIZE;

  if (page.filter !== filter) {
    setPage({ filter, limit: EXPENSE_PAGE_SIZE });
    setError(null);
  }

  useEffect(() => {
    if (!query || !userId) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchExpenseIds(userId, query, controller.signal).then(ids => {
        if (!controller.signal.aborted) setMatches({ query, ids, index });
      }).catch(() => {
        if (!controller.signal.aborted) setError('Could not search expenses.');
      });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [userId, index, query, retry]);

  const summary = useMemo(
    () => summarizeExpenses(searching ? [] : index, start, end, query ? matches?.ids : undefined),
    [index, searching, query, matches, start, end]
  );
  const cache = useMemo(() => new Map(rows.map(row => [row.id, row])), [rows]);
  const { sections, missing } = useMemo(
    () => buildExpensePage(summary, limit, cache),
    [summary, limit, cache]
  );

  useEffect(() => {
    if (!userId || !missing.length) return;
    const controller = new AbortController();
    fetchExpenseDetails(userId, missing, controller.signal).then(details => {
      if (controller.signal.aborted) return;
      if (details.length !== missing.length) throw new Error('Missing expense');
      useAppStore.setState(state =>
        state.session?.user.id === userId && state.expenseIndex === index
          ? { expenses: [...state.expenses, ...details] }
          : state
      );
    }).catch(() => {
      if (!controller.signal.aborted) setError('Could not load more expenses.');
    });
    return () => controller.abort();
  }, [missing, userId, index, retry]);

  const loading = searching || missing.length > 0;
  return {
    sections, loading, error,
    hasMore: limit < summary.ids.length,
    totalFilteredAmount: summary.amount,
    totalCount: summary.ids.length,
    loadMore() {
      if (!loading && !error && limit < summary.ids.length) {
        setPage({ filter, limit: limit + EXPENSE_PAGE_SIZE });
      }
    },
    retryPage() {
      setError(null);
      setRetry(value => value + 1);
    },
  };
}
