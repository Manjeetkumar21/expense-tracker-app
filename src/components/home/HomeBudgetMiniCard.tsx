import React from 'react';
import { Text, View } from 'react-native';
import { CalendarDays } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { BudgetSummary } from '@/utils/budgetCalculations';
import { formatCurrency } from '@/utils/currency';
import { AnimatedCurrencyText } from '@/components/AnimatedCurrencyText';
import { SpendingProgressBar } from '@/components/SpendingProgressBar';

interface HomeBudgetMiniCardProps {
  title: string;
  summary: BudgetSummary;
  onConfigurePress?: () => void;
}

export function HomeBudgetMiniCard({ title, summary }: HomeBudgetMiniCardProps) {
  const isExceeded = summary.isConfigured && summary.isExceeded;

  return (
    // The card sizes to its content. Do not put `flex-1` on the inner wrapper:
    // with no fixed card height it collapses to 0 on relayout and clips the text.
    <View
      className="flex-1 rounded-3xl border border-border bg-surface-primary p-4"
      style={isExceeded ? { borderColor: COLORS.danger } : undefined}
      accessibilityLabel={
        summary.isConfigured
          ? `${title}: ${formatCurrency(summary.spent)} of ${formatCurrency(summary.limit)}${isExceeded ? ', budget exceeded' : ''}`
          : `${title}: ${formatCurrency(summary.spent)}, no limit set`
      }
    >
      <View>
        <View className="flex-row items-center gap-1">
          <View className="h-4 w-4 shrink-0 items-center justify-center rounded-xl bg-brand/12">
            <CalendarDays size={16} color={COLORS.brand} strokeWidth={2} />
          </View>
          <Text className="flex-1 font-semibold text-sm text-ink-primary" numberOfLines={1}>
            {title}
          </Text>
        </View>

        <AnimatedCurrencyText
          value={summary.spent}
          className={`mt-2.5 font-bold text-[22px] leading-7 ${isExceeded ? 'text-danger' : 'text-ink-primary'}`}
        />
        {summary.isConfigured ? (
          <>
            <View className="mt-3">
              <SpendingProgressBar
                progressRatio={summary.progressRatio}
                status={summary.status}
              />
            </View>
            <Text
              className="mt-1.5 font-medium text-xs leading-4"
              style={{
                color: isExceeded ? COLORS.danger : COLORS.textSecondary,
                fontVariant: ['tabular-nums'],
              }}
              numberOfLines={1}
            >
              {isExceeded
                ? `${formatCurrency(summary.overage)} over`
                : `${formatCurrency(summary.remaining)} left`}
            </Text>
          </>
        ) : (
          <Text className="mt-1 font-medium text-xs leading-4 text-ink-muted">No limit</Text>
        )}
      </View>
    </View>
  );
}
