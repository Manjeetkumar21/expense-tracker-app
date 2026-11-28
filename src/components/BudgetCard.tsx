import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { AlertTriangle, ChevronRight } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { BudgetSummary } from '@/utils/budgetCalculations';
import { formatCurrency, formatPercentage } from '@/utils/currency';
import { SpendingProgressBar } from './SpendingProgressBar';

interface BudgetCardProps {
  title: string;
  subtitle?: string;
  summary: BudgetSummary;
  onConfigurePress?: () => void;
}

export function BudgetCard({
  title,
  subtitle,
  summary,
  onConfigurePress,
}: BudgetCardProps) {
  const isExceeded = summary.isExceeded;
  const isWarning = summary.status === 'warning';

  const statusTextColor = isExceeded
    ? COLORS.danger
    : isWarning
      ? COLORS.warning
      : COLORS.brand;

  return (
    <View className="rounded-2xl border border-border bg-surface-primary p-5">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="font-semibold text-[16px] text-ink-primary">
            {title}
          </Text>
          {subtitle ? (
            <Text className="mt-0.5 font-medium text-[12px] text-ink-secondary">
              {subtitle}
            </Text>
          ) : null}
        </View>

        {summary.isConfigured ? (
          <View
            className="flex-row items-center gap-1.5 rounded-full px-2.5 py-1"
            style={{
              backgroundColor: isExceeded
                ? 'rgba(225, 124, 118, 0.14)'
                : isWarning
                  ? 'rgba(229, 184, 108, 0.14)'
                  : 'rgba(123, 156, 200, 0.14)',
            }}
          >
            {isExceeded ? (
              <AlertTriangle size={13} color={COLORS.danger} strokeWidth={2} />
            ) : null}
            <Text
              className="font-medium text-[12px]"
              style={{
                color: statusTextColor,
                fontVariant: ['tabular-nums'],
              }}
            >
              {isExceeded
                ? 'Over budget'
                : isWarning
                  ? 'Near limit'
                  : formatPercentage(summary.percentage)}
            </Text>
          </View>
        ) : null}
      </View>

      {summary.isConfigured ? (
        <>
          <Text
            className="mt-3 font-bold text-[32px] leading-[38px] text-ink-primary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {formatCurrency(summary.limit)}
          </Text>

          <View className="mt-4">
            <SpendingProgressBar
              progressRatio={summary.progressRatio}
              status={summary.status}
              height={8}
            />
          </View>

          <View className="mt-4 flex-row items-end justify-between">
            <View>
              <Text className="font-medium text-[12px] text-ink-muted">
                Spent
              </Text>
              <Text
                className="mt-0.5 font-semibold text-[15px] text-ink-primary"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {formatCurrency(summary.spent)}
              </Text>
            </View>

            <View className="items-center">
              <Text className="font-medium text-[12px] text-ink-muted">
                Progress
              </Text>
              <Text
                className="mt-0.5 font-semibold text-[15px]"
                style={{
                  color: statusTextColor,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {formatPercentage(summary.percentage)}
              </Text>
            </View>

            <View className="items-end">
              <Text className="font-medium text-[12px] text-ink-muted">
                {isExceeded ? 'Over by' : 'Remaining'}
              </Text>
              <Text
                className="mt-0.5 font-semibold text-[15px]"
                style={{
                  color: isExceeded ? COLORS.danger : COLORS.brand,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {isExceeded
                  ? formatCurrency(summary.overage)
                  : formatCurrency(summary.remaining)}
              </Text>
            </View>
          </View>
        </>
      ) : (
        <View className="mt-4">
          <Text className="font-sans text-[14px] leading-5 text-ink-secondary">
            {summary.spent > 0
              ? `Spent ${formatCurrency(summary.spent)} with no limit set yet.`
              : 'No limit configured yet.'}
          </Text>
          {onConfigurePress ? (
            <Pressable
              onPress={onConfigurePress}
              className="mt-3 flex-row items-center self-start rounded-xl border border-border bg-surface-secondary px-3.5 py-2 active:opacity-80"
            >
              <Text className="font-medium text-[13px] text-brand">
                Set limit in Settings
              </Text>
              <ChevronRight size={16} color={COLORS.brand} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  );
}
