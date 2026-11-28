import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '@/constants/theme';
import { formatCurrency } from '@/utils/currency';

interface WeeklySpendingChartProps {
  weeklyTotals: number[];
}

const WEEK_LABELS = ['W1', 'W2', 'W3', 'W4'] as const;
const CHART_HEIGHT = 112;
const Y_AXIS_WIDTH = 56;
const BAR_MAX_WIDTH = 40;

function normalizeWeeklyTotals(weeklyTotals: number[]): number[] {
  if (weeklyTotals.length === 4) {
    return weeklyTotals.map((value) =>
      Number.isFinite(Number(value)) ? Number(value) : 0
    );
  }
  return [0, 0, 0, 0];
}

export function WeeklySpendingChart({ weeklyTotals }: WeeklySpendingChartProps) {
  const totals = normalizeWeeklyTotals(weeklyTotals);
  const maxValue = Math.max(...totals, 1);
  const yTickRatios = [1, 0.75, 0.5, 0.25, 0] as const;

  return (
    <View className="rounded-3xl border border-border bg-surface-primary p-4">
      <View className="mb-4 flex-row items-center justify-between gap-3">
        <Text className="shrink font-semibold text-[16px] leading-5 text-ink-primary">
          Expenses Overview
        </Text>
        <View className="rounded-full border border-border bg-surface-secondary px-3 py-1.5">
          <Text className="font-medium text-[12px] leading-4 text-ink-secondary">This Month</Text>
        </View>
      </View>

      <View className="flex-row" style={{ height: CHART_HEIGHT }}>
        <View
          style={{ width: Y_AXIS_WIDTH, height: CHART_HEIGHT }}
          className="justify-between pr-1"
        >
          {yTickRatios.map((ratio, index) => {
            const tick = Math.round(maxValue * ratio);
            return (
              <Text
                key={`y-${index}`}
                className="text-right font-medium text-ink-muted"
                style={{ fontSize: 10, lineHeight: 12 }}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                {formatCurrency(tick)}
              </Text>
            );
          })}
        </View>

        <View className="flex-1 flex-row items-end justify-between gap-2" style={{ height: CHART_HEIGHT }}>
          {totals.map((amount, index) => {
            const barHeight = Math.max((amount / maxValue) * (CHART_HEIGHT - 4), amount > 0 ? 6 : 3);

            return (
              <View key={WEEK_LABELS[index]} className="flex-1 items-center justify-end" style={{ height: CHART_HEIGHT }}>
                <LinearGradient
                  colors={[`${COLORS.brand}55`, COLORS.brand]}
                  start={{ x: 0.5, y: 1 }}
                  end={{ x: 0.5, y: 0 }}
                  style={{
                    width: '100%',
                    maxWidth: BAR_MAX_WIDTH,
                    height: barHeight,
                    borderRadius: 10,
                  }}
                />
              </View>
            );
          })}
        </View>
      </View>

      <View className="mt-2 flex-row" style={{ paddingLeft: Y_AXIS_WIDTH }}>
        {WEEK_LABELS.map((label) => (
          <View key={label} className="flex-1 items-center">
            <Text className="font-medium text-[11px] leading-4 text-ink-muted">{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}