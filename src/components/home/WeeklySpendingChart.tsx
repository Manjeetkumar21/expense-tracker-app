import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';
import { differenceInCalendarMonths, format, getDaysInMonth, startOfMonth, subMonths } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { ExpenseIndexRow } from '@/types/database';
import { getWeeklySpendingForMonth } from '@/utils/budgetCalculations';
import { formatCurrency } from '@/utils/currency';
import { parseLocalDate } from '@/utils/date';

interface WeeklySpendingChartProps {
  expenses: ExpenseIndexRow[];
  currentTotals: number[];
  week: number | null;
  setWeek: (value: number | null) => void;
  onWeekPress: (index: number) => void;
}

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

export function WeeklySpendingChart({ expenses, currentTotals, week, setWeek, onWeekPress }: WeeklySpendingChartProps) {
  /** 0 = current month, 1 = last month, and so on. */
  const [monthOffset, setMonthOffset] = useState(0);
  const motion = useMotionEnabled();
  function changeMonth(offset: number) {
    setWeek(null);
    setMonthOffset(offset);
  }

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

  const totals = effectiveOffset === 0 ? currentTotals : getWeeklySpendingForMonth(expenses, selectedMonth);
  const daysInMonth = getDaysInMonth(selectedMonth);
  const monthTotal = totals.reduce((sum, value) => sum + value, 0);
  const maxValue = Math.max(...totals, 1);
  const monthName = format(selectedMonth, 'MMMM yyyy');
  const first = (week ?? 0) * 7 + 1;
  const last = Math.min(first + 6, daysInMonth);
  const days = last - first + 1;
  const range = first === last ? String(first) : first + '–' + last;

  return (
    <View className="rounded-3xl border border-border bg-surface-primary px-4 pb-4 pt-4">
      <Text className="font-semibold text-[16px] leading-5 text-ink-primary">
        Weekly spending
      </Text>

      <View className="mt-3 flex-row items-center justify-between gap-3">
        <View className="flex-row items-center rounded-full border border-border bg-surface-secondary p-0.5">
          <Pressable
            onPress={() => changeMonth(effectiveOffset + 1)}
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
            onPress={() => changeMonth(effectiveOffset - 1)}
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

      <Animated.View key={monthName} entering={motion ? FadeIn.duration(250) : undefined}
        exiting={motion ? FadeOut.duration(120) : undefined}>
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
                <Pressable
                  key={index}
                  accessibilityRole="button"
                  accessibilityLabel={`Week ${index + 1}, ${formatCurrency(amount)}. Show dates`}
                  accessibilityState={{ expanded: week === index }}
                  onPress={() => onWeekPress(index)}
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
                </Pressable>
              );
            })}
          </View>

          <View className="mt-2 h-px bg-border" />

          <View className="mt-2 flex-row">
            {totals.map((_, index) => (
              <Pressable key={index} className="flex-1 items-center" accessibilityRole="button"
                onPress={() => onWeekPress(index)}>
                <Text className="font-medium text-[12px] text-ink-secondary">Week {index + 1}</Text>
              </Pressable>
            ))}
          </View>
          {week !== null && week < totals.length && (
            <Animated.View entering={motion ? FadeIn.duration(150) : undefined}
              style={{ position: 'absolute', top: 0, alignSelf: week < totals.length / 2 ? 'flex-start' : 'flex-end' }}>
              <Pressable onPress={() => setWeek(null)} accessibilityRole="button"
                accessibilityHint="Dismiss week details"
                className="rounded-xl border border-border bg-surface-elevated px-3 py-2">
                <Text className="font-semibold text-[13px] text-ink-primary">
                  {range} {monthName} · {days} {days === 1 ? 'day' : 'days'}
                </Text>
                <Text className="font-medium text-[13px] text-brand-soft">{formatCurrency(totals[week])} spent</Text>
              </Pressable>
            </Animated.View>
          )}
        </View>
      )}
      </Animated.View>
    </View>
  );
}
