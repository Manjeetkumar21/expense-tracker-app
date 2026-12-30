import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { differenceInCalendarMonths, format, startOfMonth, subMonths } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { ExpenseIndexRow } from '@/types/database';
import { getWeeklySpendingForMonth } from '@/utils/budgetCalculations';
import { formatCurrency } from '@/utils/currency';
import { parseLocalDate } from '@/utils/date';

interface WeeklySpendingChartProps {
  expenses: ExpenseIndexRow[];
  currentTotals: number[];
}

const WEEK_LABELS = ['Week 1', 'Week 2', 'Week 3', 'Week 4'] as const;
const PLOT_HEIGHT = 108;
const LABEL_GAP = 18;

/** Short label that fits under a bar: ₹850, ₹12.4k, ₹1.2L. */
function compactAmount(amount: number): string {
  const value = Math.round(amount);
  if (value >= 100000) {
    const lakhs = value / 100000;
    const text = lakhs >= 10 ? String(Math.round(lakhs)) : lakhs.toFixed(1).replace(/\.0$/, '');
    return `₹${text}L`;
  }
  if (value >= 1000) {
    const thousands = value / 1000;
    const text =
      thousands >= 100
        ? String(Math.round(thousands))
        : thousands.toFixed(1).replace(/\.0$/, '');
    return `₹${text}k`;
  }
  return `₹${value}`;
}

function normalizeWeeklyTotals(weeklyTotals: number[]): number[] {
  if (weeklyTotals.length === 4) {
    return weeklyTotals.map((value) =>
      Number.isFinite(Number(value)) ? Number(value) : 0
    );
  }
  return [0, 0, 0, 0];
}

export function WeeklySpendingChart({ expenses, currentTotals }: WeeklySpendingChartProps) {
  /** 0 = current month, 1 = last month, and so on. */
  const [monthOffset, setMonthOffset] = useState(0);

  const currentMonthStart = startOfMonth(new Date());

  // The expense index is newest first, including after edits.
  const earliestDate = expenses.at(-1)?.expense_date;
  const maxOffset = earliestDate
    ? Math.max(differenceInCalendarMonths(currentMonthStart, parseLocalDate(earliestDate)), 0)
    : 0;

  const effectiveOffset = Math.min(monthOffset, maxOffset);
  const selectedMonth = subMonths(currentMonthStart, effectiveOffset);
  const canGoPrevious = effectiveOffset < maxOffset;
  const canGoNext = effectiveOffset > 0;

  const totals = normalizeWeeklyTotals(
    effectiveOffset === 0 ? currentTotals : getWeeklySpendingForMonth(expenses, selectedMonth)
  );
  const monthTotal = totals.reduce((sum, value) => sum + value, 0);
  const maxValue = Math.max(...totals, 1);
  const monthName = format(selectedMonth, 'MMMM yyyy');

  return (
    <View className="rounded-3xl border border-border bg-surface-primary px-4 pb-4 pt-4">
      <Text className="font-semibold text-[16px] leading-5 text-ink-primary">
        Expenses overview
      </Text>

      <View className="mt-3 flex-row items-center justify-between gap-3">
        <View className="flex-row items-center rounded-full border border-border bg-surface-secondary p-0.5">
          <Pressable
            onPress={() => setMonthOffset(effectiveOffset + 1)}
            disabled={!canGoPrevious}
            hitSlop={6}
            className="h-8 w-8 items-center justify-center rounded-full active:bg-bg"
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            accessibilityState={{ disabled: !canGoPrevious }}
          >
            <ChevronLeft
              size={16}
              color={canGoPrevious ? COLORS.textSecondary : COLORS.textMuted}
              strokeWidth={2.2}
            />
          </Pressable>
          <Text
            className="min-w-[76px] text-center font-semibold text-[13px] leading-4 text-ink-primary"
            accessibilityLiveRegion="polite"
          >
            {format(selectedMonth, 'MMM yyyy')}
          </Text>
          <Pressable
            onPress={() => setMonthOffset(effectiveOffset - 1)}
            disabled={!canGoNext}
            hitSlop={6}
            className="h-8 w-8 items-center justify-center rounded-full active:bg-bg"
            accessibilityRole="button"
            accessibilityLabel="Next month"
            accessibilityState={{ disabled: !canGoNext }}
          >
            <ChevronRight
              size={16}
              color={canGoNext ? COLORS.textSecondary : COLORS.textMuted}
              strokeWidth={2.2}
            />
          </Pressable>
        </View>

        <Text
          className="shrink font-bold text-[22px] leading-7 text-ink-primary"
          style={{ fontVariant: ['tabular-nums'] }}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {formatCurrency(monthTotal)}
        </Text>
      </View>

      {monthTotal === 0 ? (
        <View className="mt-4 items-center justify-center rounded-2xl border border-dashed border-border px-4 py-8">
          <Text className="text-center font-medium text-[13px] leading-5 text-ink-muted">
            No expenses in {monthName}
          </Text>
        </View>
      ) : (
        <View className="mt-5">
          <View className="flex-row items-end" style={{ height: PLOT_HEIGHT }}>
            {totals.map((amount, index) => {
              const barHeight =
                amount > 0
                  ? Math.max((amount / maxValue) * (PLOT_HEIGHT - LABEL_GAP), 6)
                  : 0;

              return (
                <View
                  key={WEEK_LABELS[index]}
                  className="flex-1 items-center justify-end"
                  style={{ height: PLOT_HEIGHT }}
                >
                  {amount > 0 ? (
                    <Text
                      className="mb-1.5 font-medium text-ink-secondary"
                      style={{ fontSize: 11, lineHeight: 14, fontVariant: ['tabular-nums'] }}
                    >
                      {compactAmount(amount)}
                    </Text>
                  ) : null}
                  {amount > 0 ? (
                    <LinearGradient
                      colors={[COLORS.brandSoft, COLORS.brandMuted]}
                      start={{ x: 0.5, y: 0 }}
                      end={{ x: 0.5, y: 1 }}
                      style={{
                        width: 28,
                        height: barHeight,
                        borderTopLeftRadius: 8,
                        borderTopRightRadius: 8,
                        borderBottomLeftRadius: 3,
                        borderBottomRightRadius: 3,
                      }}
                    />
                  ) : (
                    <View className="h-1 w-7 rounded-full bg-border" />
                  )}
                </View>
              );
            })}
          </View>

          <View className="mt-2 h-px bg-border" />

          <View className="mt-2 flex-row">
            {WEEK_LABELS.map((label) => (
              <View key={label} className="flex-1 items-center">
                <Text className="font-medium text-[11px] leading-4 text-ink-muted">{label}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
