import React, { useMemo, useState } from 'react';
import {
  SectionList,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { HandCoins, Search } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { ElasticPage } from '@/components/motion/ElasticPage';
import { useAppStore } from '@/store/useAppStore';
import { showToast } from '@/store/useToastStore';
import { LendRow } from '@/types/database';
import { ExpenseFilterMode } from '@/utils/budgetCalculations';
import { formatCurrency } from '@/utils/currency';
import {
  formatExpenseDateHeader,
  getCurrentMonthBounds,
  getLocalDateString,
} from '@/utils/date';
import { filterLends, groupLendsByDate } from '@/utils/lendCalculations';
import { ConfirmationDialog } from '@/components/ConfirmationDialog';
import { DatePickerField } from '@/components/DatePickerField';
import { EmptyState } from '@/components/EmptyState';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { FloatingAddButton } from '@/components/FloatingAddButton';
import { LendItem } from '@/components/LendItem';
import { ExpensesSummaryCard } from '@/components/home/ExpensesSummaryCard';
import { AnimatedListRow } from '@/components/motion/AnimatedListRow';
import { SearchFilters } from '@/components/SearchFilters';

export default function LendScreen() {
  const router = useRouter();

  const dataError = useAppStore((state) => state.dataError);
  const removeLend = useAppStore((state) => state.removeLend);
  const allLends = useAppStore((state) => state.lends);

  const [filterMode, setFilterMode] = useState<ExpenseFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const initialBounds = useMemo(() => getCurrentMonthBounds(), []);
  const [customStartDate, setCustomStartDate] = useState(initialBounds.startDate);
  const [customEndDate, setCustomEndDate] = useState(getLocalDateString());

  const [lendToDelete, setLendToDelete] = useState<LendRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { sections, totalAmount, shownCount } = useMemo(() => {
    const filtered = filterLends(allLends, {
      mode: filterMode,
      searchQuery,
      customStartDate: filterMode === 'custom' ? customStartDate : null,
      customEndDate: filterMode === 'custom' ? customEndDate : null,
    });

    return {
      sections: groupLendsByDate(filtered).map((group) => ({
        title: formatExpenseDateHeader(group.date),
        date: group.date,
        total: group.total,
        data: group.lends,
      })),
      totalAmount: filtered.reduce((sum, item) => sum + Number(item.amount), 0),
      shownCount: filtered.length,
    };
  }, [allLends, filterMode, searchQuery, customStartDate, customEndDate]);

  const handleOpenAddLend = () => {
    router.push('/lend-form');
  };

  const handleEditLend = (lend: LendRow) => {
    router.push({ pathname: '/lend-form', params: { id: lend.id } });
  };

  const handleConfirmDelete = async () => {
    if (!lendToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await removeLend(lendToDelete.id);
      setLendToDelete(null);
      showToast('success', 'Lend deleted');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete lend.';
      setDeleteError(message);
      setLendToDelete(null);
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
          <Text className="font-bold text-[30px] leading-9 text-ink-primary">Lend</Text>
          <Text className="mt-1 font-medium text-[14px] leading-5 text-ink-secondary">
            Money you have lent to other people
          </Text>
        </View>
      </View>

      <ExpensesSummaryCard
        totalAmount={totalAmount}
        expenseCount={shownCount}
        itemLabel="lend"
        icon={<HandCoins size={22} color={COLORS.brandSoft} strokeWidth={1.85} />}
      />

      <SearchFilters
        query={searchQuery}
        onQueryChange={setSearchQuery}
        placeholder="Search person or platform..."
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
            keyboardShouldPersistTaps="handled"
            keyExtractor={(item) => item.id}
            stickySectionHeadersEnabled={false}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={listHeader}
            contentContainerStyle={{ paddingBottom: 108, flexGrow: 1 }}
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
                <LendItem
                  lend={item}
                  onPress={handleEditLend}
                  onEdit={handleEditLend}
                  onDelete={(target) => setLendToDelete(target)}
                  showDate={false}
                />
              </AnimatedListRow>
            )}
            ListEmptyComponent={
              <View className="mt-6">
                {allLends.length === 0 && !hasActiveFilters ? (
                  <EmptyState
                    icon={<HandCoins size={24} color={COLORS.brand} strokeWidth={1.8} />}
                    title="No lends recorded"
                    description="Money you lend to others will appear here grouped by day."
                    actionLabel="Add first lend"
                    onActionPress={handleOpenAddLend}
                  />
                ) : (
                  <EmptyState
                    icon={<Search size={24} color={COLORS.textSecondary} strokeWidth={1.8} />}
                    title="No matching lends"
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

      <FloatingAddButton onPress={handleOpenAddLend} accessibilityLabel="Add Lend" />

      <ConfirmationDialog
        visible={Boolean(lendToDelete)}
        title="Delete lend?"
        message={
          lendToDelete
            ? `Remove the ${formatCurrency(lendToDelete.amount)} lent to "${lendToDelete.person_name}"?`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        loading={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setLendToDelete(null)}
      />
    </SafeAreaView>
  );
}