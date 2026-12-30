import React from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronRight, ReceiptText, Settings } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { useBudgetMetrics } from '@/hooks/useBudgetMetrics';
import { ElasticPage } from '@/components/motion/ElasticPage';
import { useAppStore } from '@/store/useAppStore';
import { EmptyState } from '@/components/EmptyState';
import { ExpenseItem } from '@/components/ExpenseItem';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { FloatingAddButton } from '@/components/FloatingAddButton';
import { HomeBudgetMiniCard } from '@/components/home/HomeBudgetMiniCard';
import { HomeSkeleton } from '@/components/home/HomeSkeleton';
import { MonthlyOverviewCard } from '@/components/home/MonthlyOverviewCard';
import { WeeklySpendingChart } from '@/components/home/WeeklySpendingChart';
import { StaggerItem } from '@/components/motion/StaggerItem';

function BudgetHomeScreen() {
  const [selectedWeek, setSelectedWeek] = React.useState<number | null>(null);
  const weekAtTouchStart = React.useRef<number | null>(null);
  const isLoadingData = useAppStore((state) => state.isLoadingData);
  const dataError = useAppStore((state) => state.dataError);
  const expenses = useAppStore((state) => state.expenseIndex);

  const {
    dailySummary,
    monthlySummary,
    monthlySpent,
    recentExpenses,
    weeklySpending,
    monthOverMonthPercent,
    greeting,
    todayDateLabel,
  } = useBudgetMetrics();

  const handleOpenAddExpense = () => {
    router.push('/expense-form');
  };

  const handleEditExpense = (expenseId: string) => {
    router.push({ pathname: '/expense-form', params: { id: expenseId } });
  };

  const openSettings = () => router.push('/settings');

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <View
        style={{ flex: 1 }}
        collapsable={false}
        onStartShouldSetResponderCapture={() => {
          weekAtTouchStart.current = selectedWeek;
          if (selectedWeek !== null) setSelectedWeek(null);
          return false;
        }}
      >
      <ElasticPage>
        {(edgeProps) => (
          <ScrollView
            {...edgeProps}
            className="flex-1 px-5"
            contentContainerStyle={{ paddingBottom: 108, paddingTop: 8 }}
          >
            <View className="flex-row items-start justify-between pb-4 pt-2">
              <View className="flex-1 pr-3">
                <Text className="font-bold text-[30px] leading-9 text-ink-primary">{greeting}</Text>
                <Text className="mt-1 font-medium text-[14px] text-ink-secondary">
                  {todayDateLabel}
                </Text>
              </View>
              <Pressable
                onPress={openSettings}
                className="h-11 w-11 items-center justify-center rounded-full border border-border bg-surface-primary active:bg-surface-secondary"
                accessibilityRole="button"
                accessibilityLabel="Open Settings"
              >
                <Settings size={20} color={COLORS.brandSoft} strokeWidth={1.85} />
              </Pressable>
            </View>

            {dataError ? (
              <View className="mb-4">
                <FeedbackBanner type="error" message={dataError} />
              </View>
            ) : null}

            {isLoadingData && recentExpenses.length === 0 ? (
              <HomeSkeleton />
            ) : (
              <View className="gap-4">
                <StaggerItem index={0}>
                  <MonthlyOverviewCard
                    monthlySpent={monthlySpent}
                    monthOverMonthPercent={monthOverMonthPercent}
                    weeklySpending={weeklySpending}
                  />
                </StaggerItem>

                <StaggerItem index={1}>
                  <View className="flex-row items-stretch gap-3">
                    <HomeBudgetMiniCard
                      title="Daily Budget"
                      summary={dailySummary}
                      onConfigurePress={openSettings}
                    />
                    <HomeBudgetMiniCard
                      title="Monthly Budget"
                      summary={monthlySummary}
                      onConfigurePress={openSettings}
                    />
                  </View>
                </StaggerItem>

                <StaggerItem index={2}>
                  <WeeklySpendingChart expenses={expenses} currentTotals={weeklySpending}
                    week={selectedWeek} setWeek={setSelectedWeek}
                    onWeekPress={index => {
                      const previous = selectedWeek ?? weekAtTouchStart.current;
                      weekAtTouchStart.current = null;
                      setSelectedWeek(previous === index ? null : index);
                    }} />
                </StaggerItem>

                <StaggerItem index={3} style={{ marginTop: 4 }}>
                  <View className="mb-3 flex-row items-center justify-between">
                    <Text className="font-semibold text-[17px] text-ink-primary">Recent Expenses</Text>
                    <Pressable
                      onPress={() => router.push('/(tabs)/expenses')}
                      hitSlop={8}
                      className="flex-row items-center gap-0.5 active:opacity-70"
                    >
                      <Text className="font-medium text-[13px] text-brand-soft">View all</Text>
                      <ChevronRight size={16} color={COLORS.brandSoft} strokeWidth={2} />
                    </Pressable>
                  </View>

                  {recentExpenses.length === 0 ? (
                    <EmptyState
                      icon={<ReceiptText size={24} color={COLORS.brand} strokeWidth={1.8} />}
                      title="No expenses yet"
                      description="Tap + to record your first expense."
                      actionLabel="Add Expense"
                      onActionPress={handleOpenAddExpense}
                    />
                  ) : (
                    <View className="gap-2.5">
                      {recentExpenses.map((expense) => (
                        <ExpenseItem
                          key={expense.id}
                          expense={expense}
                          onPress={(item) => handleEditExpense(item.id)}
                          showDate
                        />
                      ))}
                    </View>
                  )}
                </StaggerItem>
              </View>
            )}
          </ScrollView>
        )}
      </ElasticPage>

      <FloatingAddButton onPress={handleOpenAddExpense} />
      </View>
    </SafeAreaView>
  );
}

export default React.memo(BudgetHomeScreen);
