import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ReceiptText } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { formatCurrency } from '@/utils/currency';

interface ExpensesSummaryCardProps {
  totalAmount: number;
  expenseCount: number;
  /** Singular noun for the count line. Defaults to "expense". */
  itemLabel?: string;
  icon?: React.ReactNode;
}

export function ExpensesSummaryCard({
  totalAmount,
  expenseCount,
  itemLabel = 'expense',
  icon,
}: ExpensesSummaryCardProps) {
  return (
    <LinearGradient
      colors={[`${COLORS.brand}1F`, COLORS.surfacePrimary]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: 24, borderWidth: 1, borderColor: `${COLORS.brand}2E` }}
    >
      <View className="flex-row items-center justify-between gap-3 overflow-hidden rounded-3xl p-4">
        <View className="min-w-0 flex-1">
          <Text className="font-medium text-[13px] leading-5 text-ink-secondary">
            Total shown
          </Text>
          <Text
            className="mt-0.5 font-bold text-[28px] leading-9 text-ink-primary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {formatCurrency(totalAmount)}
          </Text>
          <Text className="mt-0.5 font-medium text-[12px] leading-4 text-ink-muted">
            {expenseCount === 0
              ? 'No transactions in this view'
              : `${expenseCount} ${itemLabel}${expenseCount === 1 ? '' : 's'}`}
          </Text>
        </View>

        <View className="h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-brand/30 bg-brand/12">
          {icon ?? <ReceiptText size={22} color={COLORS.brandSoft} strokeWidth={1.85} />}
        </View>
      </View>
    </LinearGradient>
  );
}