import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { TrendingDown, TrendingUp, Wallet } from 'lucide-react-native';
import Svg, { Polyline } from 'react-native-svg';
import { COLORS } from '@/constants/theme';
import { formatCurrency } from '@/utils/currency';

interface MonthlyOverviewCardProps {
  monthlySpent: number;
  monthOverMonthPercent: number | null;
  weeklySpending: number[];
}

function MiniSparkline({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  const width = 92;
  const height = 40;
  const step = width / Math.max(values.length - 1, 1);

  const points = values
    .map((value, index) => {
      const x = index * step;
      const y = height - (value / max) * (height - 6) - 3;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <Svg width={width} height={height} accessibilityElementsHidden>
      <Polyline
        points={points}
        fill="none"
        stroke={COLORS.brandSoft}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function MonthlyOverviewCard({
  monthlySpent,
  monthOverMonthPercent,
  weeklySpending,
}: MonthlyOverviewCardProps) {
  const trend = monthOverMonthPercent === null ? null : monthOverMonthPercent;
  const trendUp = trend !== null && trend > 0;
  const showTrend = trend !== null && Math.abs(trend) >= 0.5;

  return (
    <LinearGradient
      colors={[`${COLORS.brand}24`, COLORS.surfaceElevated]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: 24, borderWidth: 1, borderColor: `${COLORS.brand}33` }}
    >
      <View className="overflow-hidden rounded-3xl p-5">
        <View className="flex-row items-center justify-between">
          <View className="h-11 w-11 items-center justify-center rounded-2xl border border-brand/30 bg-brand/15">
            <Wallet size={22} color={COLORS.brandSoft} strokeWidth={1.9} />
          </View>

          {showTrend ? (
            <View
              className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
              style={{
                backgroundColor: trendUp
                  ? 'rgba(217, 139, 134, 0.16)'
                  : 'rgba(108, 184, 150, 0.16)',
              }}
            >
              {trendUp ? (
                <TrendingUp size={13} color={COLORS.danger} strokeWidth={2} />
              ) : (
                <TrendingDown size={13} color={COLORS.success} strokeWidth={2} />
              )}
              <Text
                className="font-semibold text-[12px]"
                style={{ color: trendUp ? COLORS.danger : COLORS.success }}
              >
                {Math.abs(Math.round(trend!))}%
              </Text>
            </View>
          ) : (
            <View className="h-7" />
          )}
        </View>

        <View className="mt-4 flex-row items-end justify-between gap-4">
          <View className="min-w-0 flex-1">
            <Text className="font-medium text-[14px] leading-5 text-ink-secondary">
              Monthly Overview
            </Text>
            <Text
              className="mt-1 font-bold text-[34px] leading-[40px] text-ink-primary"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {formatCurrency(monthlySpent)}
            </Text>
            <Text className="mt-0.5 font-medium text-[13px] leading-5 text-ink-muted">
              Spent this month
            </Text>
          </View>

          <View className="shrink-0 items-end justify-end pb-1">
            <MiniSparkline values={weeklySpending} />
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}