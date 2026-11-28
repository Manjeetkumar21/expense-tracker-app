import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CalendarDays, ChevronRight } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { BudgetSummary } from '@/utils/budgetCalculations';
import { formatCurrency } from '@/utils/currency';
import { AnimatedCurrencyText } from '@/components/AnimatedCurrencyText';
import { SpendingProgressBar } from '@/components/SpendingProgressBar';

const CARD_MIN_HEIGHT = 168;
const FOOTER_MIN_HEIGHT = 28;

interface HomeBudgetMiniCardProps {
  title: string;
  summary: BudgetSummary;
  onConfigurePress?: () => void;
}

export function HomeBudgetMiniCard({
  title,
  summary,
  onConfigurePress,
}: HomeBudgetMiniCardProps) {
  const limitLabel = summary.isConfigured
    ? formatCurrency(summary.limit)
    : 'No limit';

  return (
    <View
      className="flex-1 rounded-3xl border border-border bg-surface-primary p-4 b"
    >
      <View className="flex-1">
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
          className="mt-2.5 font-bold text-[22px] leading-7 text-ink-primary"
        />
        <Text
          className="mt-1 font-medium text-xs leading-4 text-ink-muted"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          / {limitLabel}
        </Text>
      </View>
    </View>
  );
}