import React, { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, PiggyBank } from 'lucide-react-native';
import { format, parse } from 'date-fns';
import { COLORS } from '@/constants/theme';
import { useAppStore } from '@/store/useAppStore';
import { formatCurrency } from '@/utils/currency';
import { getMonthlySavingsHistory } from '@/utils/monthlyBudget';
import { StaggerItem } from '@/components/motion/StaggerItem';

function monthLabel(month: string): string {
  return format(parse(month, 'yyyy-MM', new Date()), 'MMMM yyyy');
}

export default function SavingsScreen() {
  const router = useRouter();
  const expenses = useAppStore((state) => state.expenseIndex);
  const monthlyBudgets = useAppStore((state) => state.monthlyBudgets);

  const history = useMemo(
    () => getMonthlySavingsHistory(expenses, monthlyBudgets),
    [expenses, monthlyBudgets]
  );

  // History only contains completed months, so this is a final figure.
  const totalSaved = history
    .filter((row) => row.limit > 0)
    .reduce((sum, row) => sum + row.saved, 0);
  const totalIsDebt = totalSaved < 0;

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <View className="flex-row items-center gap-3 border-b border-border px-5 py-4">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-primary active:bg-surface-secondary"
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ArrowLeft size={20} color={COLORS.textSecondary} strokeWidth={2} />
        </Pressable>
        <Text className="font-semibold text-[20px] text-ink-primary">Savings</Text>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 20, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        <StaggerItem index={0}>
          <View className="rounded-3xl border border-border bg-surface-primary p-5">
            <View className="flex-row items-center gap-2">
              <PiggyBank size={18} color={COLORS.brandSoft} strokeWidth={1.9} />
              <Text className="font-medium text-[13px] text-ink-secondary">
                {totalIsDebt ? 'Debt from past months' : 'Saved in past months'}
              </Text>
            </View>
            <Text
              className="mt-2 font-bold text-[28px] leading-9"
              style={{
                color: totalIsDebt ? COLORS.danger : COLORS.textPrimary,
                fontVariant: ['tabular-nums'],
              }}
            >
              {formatCurrency(Math.abs(totalSaved))}
            </Text>
            <Text className="mt-1 font-medium text-[12px] text-ink-muted">
              Budget minus spending, for finished months that had a limit.
            </Text>
          </View>
        </StaggerItem>

        {history.length === 0 ? (
          <Text className="mt-6 text-center font-medium text-[14px] text-ink-muted">
            Your savings will appear here once a month with a budget has finished.
          </Text>
        ) : null}

        {history.map((row, index) => {
          const hasLimit = row.limit > 0;
          const over = hasLimit && row.saved < 0;
          return (
            <StaggerItem key={row.month} index={index + 1}>
              <View className="rounded-3xl border border-border bg-surface-primary p-4">
                <View className="flex-row items-center justify-between">
                  <Text className="font-semibold text-[15px] text-ink-primary">
                    {monthLabel(row.month)}
                  </Text>
                  {hasLimit ? (
                    <Text
                      className="font-bold text-[15px]"
                      style={{
                        color: over ? COLORS.danger : COLORS.success,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {over ? `${formatCurrency(Math.abs(row.saved))} debt` : `${formatCurrency(row.saved)} saved`}
                    </Text>
                  ) : (
                    <Text className="font-medium text-[12px] text-ink-muted">No limit</Text>
                  )}
                </View>
                <Text
                  className="mt-1.5 font-medium text-[12px] text-ink-secondary"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  Spent {formatCurrency(row.spent)}
                  {hasLimit ? ` of ${formatCurrency(row.limit)}` : ''}
                </Text>
              </View>
            </StaggerItem>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
