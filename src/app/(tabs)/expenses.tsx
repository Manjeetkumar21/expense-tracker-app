import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SectionList,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ReceiptText, Search } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { useFilteredExpenses } from '@/hooks/useFilteredExpenses';
import { ElasticPage } from '@/components/motion/ElasticPage';
import { useAppStore } from '@/store/useAppStore';
import { showToast } from '@/store/useToastStore';
import { ExpenseRow } from '@/types/database';
import { ExpenseFilterMode } from '@/utils/budgetCalculations';
import { formatCurrency } from '@/utils/currency';
import {
  formatExpenseDateHeader,
  getCurrentMonthBounds,
  getLocalDateString,
} from '@/utils/date';
import { ConfirmationDialog } from '@/components/ConfirmationDialog';
import { DatePickerField } from '@/components/DatePickerField';
import { EmptyState } from '@/components/EmptyState';
import { ExpenseItem } from '@/components/ExpenseItem';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { FloatingAddButton } from '@/components/FloatingAddButton';
import { ExpensesSummaryCard } from '@/components/home/ExpensesSummaryCard';
import { AnimatedListRow } from '@/components/motion/AnimatedListRow';
import { SearchFilters } from '@/components/SearchFilters';

function handleEditExpense(expense: ExpenseRow) {
  router.push({ pathname: '/expense-form', params: { id: expense.id } });
}

const ExpenseListRow = React.memo(function ExpenseListRow({
  item,
  onDelete,
}: {
  item: ExpenseRow;
  onDelete: (expense: ExpenseRow) => void;
}) {
  return (
    <AnimatedListRow style={{ marginBottom: 10 }}>
      <ExpenseItem
        expense={item}
        onPress={handleEditExpense}
        onEdit={handleEditExpense}
        onDelete={onDelete}
        showActions
        showDate={false}
      />
    </AnimatedListRow>
  );
});

function ExpensesScreen() {
  const dataError = useAppStore((state) => state.dataError);
  const removeExpense = useAppStore((state) => state.removeExpense);
  const syncing = useAppStore((state) => state.isLoadingData);

  const lastOffset = useRef(0);
  const [filterMode, setFilterMode] = useState<ExpenseFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const initialBounds = useMemo(() => getCurrentMonthBounds(), []);
  const [customStartDate, setCustomStartDate] = useState(initialBounds.startDate);
  const [customEndDate, setCustomEndDate] = useState(getLocalDateString());

  const [expenseToDelete, setExpenseToDelete] = useState<ExpenseRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { sections, totalFilteredAmount, totalCount, loading, error, hasMore, loadMore, retryPage } = useFilteredExpenses({
    mode: filterMode,
    searchQuery,
    customStartDate: filterMode === 'custom' ? customStartDate : null,
    customEndDate: filterMode === 'custom' ? customEndDate : null,
  });

  const handleOpenAddExpense = () => {
    router.push('/expense-form');
  };

  const handleConfirmDelete = async () => {
    if (!expenseToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await removeExpense(expenseToDelete.id);
      setExpenseToDelete(null);
      showToast('success', 'Expense deleted');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to delete expense.';
      setDeleteError(message);
      setExpenseToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStartDateChange = (nextStart: string) => {
    setCustomStartDate(nextStart);
    if (nextStart > customEndDate) {
      setCustomEndDate(nextStart);
    }
  };

  const handleEndDateChange = (nextEnd: string) => {
    setCustomEndDate(nextEnd);
    if (nextEnd < customStartDate) {
      setCustomStartDate(nextEnd);
    }
  };

  const hasActiveFilters = filterMode !== 'all' || searchQuery.trim().length > 0;

  const listHeader = (
    <View className="gap-4 pb-2">
      <View className="flex-row items-end justify-between pt-2">
        <View className="flex-1 pr-2">
          <Text className="font-bold text-[30px] leading-9 text-ink-primary">Expenses</Text>
          <Text className="mt-1 font-medium text-[14px] leading-5 text-ink-secondary">
            Search and filter your spending history
          </Text>
        </View>
      </View>

      <ExpensesSummaryCard totalAmount={totalFilteredAmount} expenseCount={totalCount} />

      <SearchFilters
        query={searchQuery}
        onQueryChange={setSearchQuery}
        placeholder="Search description or category..."
        mode={filterMode}
        onModeChange={setFilterMode}
      />

      {filterMode === 'custom' ? (
        <View className="flex-row gap-3 rounded-3xl border border-border bg-surface-primary p-4">
          <View className="flex-1">
            <DatePickerField
              label="From"
              value={customStartDate}
              onChange={handleStartDateChange}
              compact
            />
          </View>
          <View className="flex-1">
            <DatePickerField
              label="To"
              value={customEndDate}
              onChange={handleEndDateChange}
              compact
            />
          </View>
        </View>
      ) : null}

      {dataError ? <FeedbackBanner type="error" message={dataError} /> : null}
      {deleteError ? <FeedbackBanner type="error" message={deleteError} /> : null}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <ElasticPage>
        {(edgeProps) => (
          <SectionList
            {...edgeProps}
            className="flex-1 px-5"
            sections={sections}
            onScroll={event => {
              edgeProps.onScroll?.(event);
              const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
              const y = Math.max(0, contentOffset.y);
              // Only a forward scroll should request history, never a tab layout change.
              const remaining = contentSize.height - layoutMeasurement.height - y;
              if (y > lastOffset.current && remaining < layoutMeasurement.height * 0.45) {
                loadMore();
              }
              lastOffset.current = y;
            }}
            keyboardShouldPersistTaps="handled"
            ListFooterComponent={
              error ? (
                <Pressable accessibilityRole="button" onPress={retryPage} className="py-4">
                  <Text className="text-center font-medium text-brand-soft">{error} Tap to retry.</Text>
                </Pressable>
              ) : loading || syncing ? (
                <ActivityIndicator color={COLORS.brandSoft} style={{ marginVertical: 16 }} />
              ) : hasMore ? (
                <Pressable accessibilityRole="button" onPress={loadMore} className="py-4">
                  <Text className="text-center font-medium text-brand-soft">Load more expenses</Text>
                </Pressable>
              ) : undefined
            }
            windowSize={5}
            maxToRenderPerBatch={5}
            keyExtractor={(item) => item.id}
            stickySectionHeadersEnabled={false}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={listHeader}
            contentContainerStyle={{ paddingBottom: 108, flexGrow: 1 }}
            renderSectionHeader={({ section }) => (
              <View className="mb-2 mt-5 flex-row items-center justify-between gap-3">
                <Text className="shrink font-semibold text-[15px] leading-5 text-ink-primary">
                  {formatExpenseDateHeader(section.date)}
                </Text>
                <View className="rounded-full border border-border bg-surface-secondary px-2.5 py-1">
                  <Text
                    className="font-semibold text-[12px] leading-4 text-ink-secondary"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatCurrency(section.total)}
                  </Text>
                </View>
              </View>
            )}
            renderItem={({ item }) => (
              <ExpenseListRow item={item} onDelete={setExpenseToDelete} />
            )}
            ListEmptyComponent={loading || syncing || error || dataError ? undefined :
              <View className="mt-6">
                {!hasActiveFilters ? (
                  <EmptyState
                    icon={<ReceiptText size={24} color={COLORS.brand} strokeWidth={1.8} />}
                    title="No expenses recorded"
                    description="Your expenses will appear here grouped by day."
                    actionLabel="Add first expense"
                    onActionPress={handleOpenAddExpense}
                  />
                ) : (
                  <EmptyState
                    icon={<Search size={24} color={COLORS.textSecondary} strokeWidth={1.8} />}
                    title="No matching expenses"
                    description="Try another search or date filter."
                    actionLabel="Reset filters"
                    onActionPress={() => {
                      setFilterMode('all');
                      setSearchQuery('');
                    }}
                  />
                )}
              </View>
            }
          />
        )}
      </ElasticPage>

      <FloatingAddButton onPress={handleOpenAddExpense} />

      <ConfirmationDialog
        visible={Boolean(expenseToDelete)}
        title="Delete expense?"
        message={
          expenseToDelete
            ? `Remove "${expenseToDelete.description}" (${formatCurrency(
                expenseToDelete.amount
              )})? Your daily and monthly budgets will update automatically.`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        loading={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setExpenseToDelete(null)}
      />
    </SafeAreaView>
  );
}

export default React.memo(ExpensesScreen);
