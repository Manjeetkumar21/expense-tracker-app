import React, { useMemo, useState } from 'react';
import {
  SectionList,
  Pressable,
  Text,
  View,
} from 'react-native';
import Animated, { FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronDown, HandCoins, Search } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { ElasticPage } from '@/components/motion/ElasticPage';
import { useAppStore } from '@/store/useAppStore';
import { showToast } from '@/store/useToastStore';
import { LendRow } from '@/types/database';
import { ExpenseFilterMode } from '@/utils/budgetCalculations';
import { formatCurrency } from '@/utils/currency';
import {
  getCurrentMonthBounds,
  getLocalDateString,
} from '@/utils/date';
import { filterLends, personBalances } from '@/utils/lendCalculations';
import { ConfirmationDialog } from '@/components/ConfirmationDialog';
import { DatePickerField } from '@/components/DatePickerField';
import { EmptyState } from '@/components/EmptyState';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { FloatingAddButton } from '@/components/FloatingAddButton';
import { LendItem } from '@/components/LendItem';
import { SearchFilters } from '@/components/SearchFilters';

function HistoryChevron({ open, motion }: { open: boolean; motion: boolean }) {
  const style = useAnimatedStyle(() => {
    const angle = open ? '180deg' : '0deg';
    return { transform: [{ rotate: motion ? withTiming(angle, { duration: 190 }) : angle }] };
  });
  return (
    <View className="h-9 w-9 items-center justify-center">
      <Animated.View style={style}><ChevronDown size={18} color={COLORS.brandSoft} /></Animated.View>
    </View>
  );
}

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

  const balances = useMemo(() => personBalances(allLends), [allLends]);
  const totals = useMemo(() => {
    const result = { receivable: 0, payable: 0 };
    for (const balance of balances.values()) {
      result.receivable += balance.receivable;
      result.payable += balance.payable;
    }
    return result;
  }, [balances]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [side, setSide] = useState<"lent" | "borrowed">("lent");
  const motion = useMotionEnabled();
  const [toggleWidth, setToggleWidth] = useState(0);
  const position = useSharedValue(0);
  const stretch = useSharedValue(0);
  const thumb = useAnimatedStyle(() => ({
    transform: [
      { translateX: position.get() * toggleWidth / 2 },
      { scaleX: 1 + stretch.get() * 0.12 },
      { scaleY: 1 - stretch.get() * 0.14 },
    ],
  }));
  function selectSide(option: 'lent' | 'borrowed') {
    if (option === side) return;
    setSide(option);
    setExpanded(null);
    const next = option === 'lent' ? 0 : 1;
    position.set(motion ? withTiming(next, { duration: 260 }) : next);
    stretch.set(motion ? withSequence(withTiming(1, { duration: 95 }), withTiming(0, { duration: 165 })) : 0);
  }

  const repayment = side === "lent" ? "received" : "repaid";
  const balanceKey = side === "lent" ? "receivable" : "payable";
  const addLabel = side === "lent" ? "Record money lent" : "Record money borrowed";
  const sections = useMemo(() => {
    const filtered = filterLends(allLends.filter(row => row.kind === side || row.kind === repayment), {
      mode: filterMode,
      searchQuery,
      customStartDate: filterMode === 'custom' ? customStartDate : null,
      customEndDate: filterMode === 'custom' ? customEndDate : null,
    });

    const groups = new Map<string, LendRow[]>();
    for (const row of filtered) {
      const group = groups.get(row.person_name);
      if (group) group.push(row);
      else groups.set(row.person_name, [row]);
    }
    return Array.from(groups, ([name, history]) => ({
      key: name, name, count: history.length, history, data: [],
    }));
  }, [allLends, filterMode, searchQuery, customStartDate, customEndDate, side, repayment]);

  const handleOpenAddLend = () => {
    router.push({ pathname: '/lend-form', params: { kind: side } });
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
      showToast('success', 'Transaction deleted');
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
          <Text className="font-bold text-[30px] leading-9 text-ink-primary">Loans</Text>
          <Text className="mt-1 font-medium text-[14px] leading-5 text-ink-secondary">
            Lending, borrowing and repayments
          </Text>
        </View>
      </View>

      <View className="flex-row overflow-hidden rounded-2xl bg-surface-primary"
        style={{ direction: 'ltr' }}
        onLayout={event => setToggleWidth(event.nativeEvent.layout.width)}>
        <Animated.View pointerEvents="none" className="absolute bottom-1 left-1 top-1 rounded-xl bg-brand"
          style={[{ width: Math.max(0, toggleWidth / 2 - 8) }, thumb]} />
        {(['lent', 'borrowed'] as const).map(option => (
          <Pressable key={option} accessibilityRole="tab" accessibilityState={{ selected: side === option }}
            onPress={() => selectSide(option)}
            className="m-1 min-h-[44px] flex-1 items-center justify-center rounded-xl px-2 active:opacity-75">
            <Text className={side === option ? 'font-semibold text-bg' : 'font-medium text-ink-secondary'}>
              {option === 'lent' ? 'Lending' : 'Borrowing'}
            </Text>
          </Pressable>
        ))}
      </View>

      <View className="flex-row items-center justify-between gap-3 rounded-2xl border border-border bg-surface-primary p-4">
        <Text className="font-medium text-ink-secondary">{side === 'lent' ? 'Total owed to you' : 'Total you owe'}</Text>
        <Text className="shrink font-bold text-[21px] text-ink-primary">{formatCurrency(totals[balanceKey] / 100)}</Text>
      </View>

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
            stickySectionHeadersEnabled={false}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={listHeader}
            contentContainerStyle={{ paddingBottom: 108, flexGrow: 1 }}
            renderSectionHeader={({ section }) => (
              <Animated.View layout={motion ? LinearTransition.duration(240) : undefined} className="mb-2 mt-3 gap-2 border-b border-border px-1 py-3">
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded === section.name }}
                  accessibilityHint={expanded === section.name ? "Collapse transaction history" : "Expand transaction history"}
                  onPress={() => setExpanded(expanded === section.name ? null : section.name)}>
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="flex-1 font-semibold text-[18px] text-ink-primary">{section.name}</Text>
                    <HistoryChevron open={expanded === section.name} motion={motion} />
                  </View>
                  <Text className="mt-2 text-ink-secondary">
                    {formatCurrency((balances.get(section.name)?.[balanceKey] ?? 0) / 100)} outstanding
                  </Text>
                </Pressable>
                <Animated.View
                  layout={motion ? LinearTransition.duration(240) : undefined}
                  className="overflow-hidden"
                >
                  {expanded === section.name && (
                    <Animated.View exiting={motion ? FadeOut.duration(220) : undefined} className="gap-2 pt-2">
                      <Text accessibilityRole="header" className="font-semibold text-ink-secondary">Transaction history</Text>
                      {section.history.map(item => (
                        <LendItem key={item.id} lend={item} onPress={handleEditLend}
                          onEdit={handleEditLend} onDelete={setLendToDelete} showDate />
                      ))}
                      <View className="gap-2 border-t border-border px-1 py-3">
                    <Text className="font-medium text-ink-secondary">Record a transaction</Text>
                    <View className="flex-row flex-wrap gap-2">
                    {[side, ...((balances.get(section.name)?.[balanceKey] ?? 0) > 0 ? [repayment] : [])].map(kind => <Pressable key={kind} accessibilityRole="button"
                      className={kind === repayment
                        ? "min-h-[36px] justify-center rounded-lg border border-brand bg-brand px-2.5 active:opacity-75"
                        : "min-h-[36px] justify-center rounded-lg border border-brand/40 bg-surface-secondary px-2.5 active:opacity-75"}
                      onPress={() => router.push({ pathname: '/lend-form', params: { person: section.name, kind } })}>
                      <Text className={kind === repayment ? "text-xs font-semibold text-bg" : "text-xs font-semibold text-brand-soft"}>{{ lent: 'Lend', borrowed: 'Borrow', received: 'Receive repayment', repaid: 'Make repayment' }[kind]}</Text>
                    </Pressable>)}
                    </View>
                      </View>
                    </Animated.View>
                  )}
                </Animated.View>
              </Animated.View>
            )}
            renderItem={() => null}
            ListEmptyComponent={
              <View className="mt-6">
                {!hasActiveFilters ? (
                  <EmptyState
                    icon={<HandCoins size={24} color={COLORS.brand} strokeWidth={1.8} />}
                    title={side === "lent" ? "No lending activity yet" : "No borrowing activity yet"}
                    description="Record a transaction to start a history for that person."
                    actionLabel={addLabel}
                    onActionPress={handleOpenAddLend}
                  />
                ) : (
                  <EmptyState
                    icon={<Search size={24} color={COLORS.textSecondary} strokeWidth={1.8} />}
                    title="No matching transactions"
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

      <FloatingAddButton onPress={handleOpenAddLend} accessibilityLabel={addLabel} />

      <ConfirmationDialog
        visible={Boolean(lendToDelete)}
        title="Delete transaction?"
        message={
          lendToDelete
            ? `Remove the ${formatCurrency(lendToDelete.amount)} transaction for "${lendToDelete.person_name}"?`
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