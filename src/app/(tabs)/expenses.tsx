import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ReceiptText, Search, X } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { useFilteredExpenses } from '@/hooks/useFilteredExpenses';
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
const FILTER_OPTIONS: { id: ExpenseFilterMode; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'month', label: 'This Month' },
  { id: 'custom', label: 'Custom' },
];

export default function ExpensesScreen() {
  const router = useRouter();

  const isRefreshing = useAppStore((state) => state.isRefreshing);
  const dataError = useAppStore((state) => state.dataError);
  const loadUserData = useAppStore((state) => state.loadUserData);
  const removeExpense = useAppStore((state) => state.removeExpense);
  const allExpenses = useAppStore((state) => state.expenses);

  const [filterMode, setFilterMode] = useState<ExpenseFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const initialBounds = useMemo(() => getCurrentMonthBounds(), []);
  const [customStartDate, setCustomStartDate] = useState(initialBounds.startDate);
  const [customEndDate, setCustomEndDate] = useState(getLocalDateString());

  const [expenseToDelete, setExpenseToDelete] = useState<ExpenseRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { groupedExpenses, totalFilteredAmount, totalCount } = useFilteredExpenses({
    mode: filterMode,
    searchQuery,
    customStartDate: filterMode === 'custom' ? customStartDate : null,
    customEndDate: filterMode === 'custom' ? customEndDate : null,
  });

  const sections = useMemo(
    () =>
      groupedExpenses.map((group) => ({
        title: formatExpenseDateHeader(group.date),
        date: group.date,
        total: group.total,
        data: group.expenses,
      })),
    [groupedExpenses]
  );

  const handleOpenAddExpense = () => {
    router.push('/expense-form');
  };

  const handleEditExpense = (expense: ExpenseRow) => {
    router.push({ pathname: '/expense-form', params: { id: expense.id } });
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

      <View className="min-h-[48px] flex-row items-center rounded-full border border-border bg-surface-primary px-4">
        <Search size={18} color={COLORS.textMuted} strokeWidth={1.85} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search description or category..."
          placeholderTextColor={COLORS.textMuted}
          selectionColor={COLORS.brand}
          returnKeyType="search"
          className="ml-2.5 flex-1 font-sans text-[15px] leading-5 text-ink-primary"
        />
        {searchQuery.length > 0 ? (
          <Pressable
            onPress={() => setSearchQuery('')}
            hitSlop={8}
            className="h-8 w-8 items-center justify-center rounded-full bg-surface-secondary"
            accessibilityLabel="Clear search"
          >
            <X size={16} color={COLORS.textSecondary} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingRight: 4 }}
      >
        {FILTER_OPTIONS.map((option) => {
          const active = filterMode === option.id;
          return (
            <Pressable
              key={option.id}
              onPress={() => setFilterMode(option.id)}
              className={`rounded-full border px-4 py-2.5 ${
                active
                  ? 'border-brand bg-brand'
                  : 'border-border bg-surface-primary'
              }`}
            >
              <Text
                className={`font-semibold text-[13px] leading-4 ${
                  active ? 'text-bg' : 'text-ink-secondary'
                }`}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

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
      <SectionList
        className="flex-1 px-5"
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={listHeader}
        contentContainerStyle={{ paddingBottom: 108, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadUserData({ isRefresh: true })}
            tintColor={COLORS.brand}
            colors={[COLORS.brand]}
            progressBackgroundColor={COLORS.surfacePrimary}
          />
        }
        renderSectionHeader={({ section }) => (
          <View className="mb-2 mt-5 flex-row items-center justify-between gap-3">
            <Text className="shrink font-semibold text-[15px] leading-5 text-ink-primary">
              {section.title}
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
          <AnimatedListRow style={{ marginBottom: 10 }}>
            <ExpenseItem
              expense={item}
              onPress={handleEditExpense}
              onEdit={handleEditExpense}
              onDelete={(target) => setExpenseToDelete(target)}
              showActions
              showDate={false}
            />
          </AnimatedListRow>
        )}
        ListEmptyComponent={
          <View className="mt-6">
            {allExpenses.length === 0 && !hasActiveFilters ? (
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