import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Pencil, Trash2 } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { LendRow } from '@/types/database';
import { loanLabels } from '@/utils/lendCalculations';
import { formatCurrency } from '@/utils/currency';
import { formatShortDate } from '@/utils/date';

interface LendItemProps {
  lend: LendRow;
  onPress?: (lend: LendRow) => void;
  onEdit?: (lend: LendRow) => void;
  onDelete?: (lend: LendRow) => void;
  showDate?: boolean;
}

export function LendItem({
  lend,
  onPress,
  onEdit,
  onDelete,
  showDate = true,
}: LendItemProps) {
  const isRepayment = lend.kind === 'received' || lend.kind === 'repaid';
  const metadata = showDate
    ? `${lend.platform} · ${formatShortDate(lend.lend_date)}`
    : lend.platform;

  return (
    <Pressable
      onPress={() => onPress?.(lend)}
      disabled={!onPress}
      className="flex-row items-center justify-between py-2.5 pr-1 active:bg-surface-secondary"
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${lend.person_name}, ${formatCurrency(lend.amount)}`}
    >
      <View className="flex-1 flex-row items-center gap-3 pr-3">
        <View className="w-6 self-stretch items-center justify-center">
          <View className="absolute bottom-[-10px] top-[-10px] w-px bg-border" />
          <View style={{ backgroundColor: isRepayment ? COLORS.success : COLORS.brand }} className="h-2 w-2 rounded-full" />
        </View>

        <View className="flex-1">
          <Text className="font-medium text-[15px] text-ink-primary" numberOfLines={1}>
            {loanLabels[lend.kind]}
          </Text>
          <Text
            className="mt-0.5 font-medium text-[12px] text-ink-secondary"
            numberOfLines={1}
          >
            {metadata}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-2.5">
        <Text
          className={isRepayment ? "font-semibold text-[15px] text-success" : "font-semibold text-[15px] text-ink-primary"}
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {formatCurrency(lend.amount)}
        </Text>

        <View className="flex-row items-center gap-1">
          {onEdit ? (
            <Pressable
              onPress={() => onEdit(lend)}
              hitSlop={8}
              className="h-9 w-9 items-center justify-center rounded-lg active:bg-surface-secondary"
              accessibilityLabel={`Edit transaction for ${lend.person_name}`}
            >
              <Pencil size={18} color={COLORS.textSecondary} strokeWidth={1.85} />
            </Pressable>
          ) : null}

          {onDelete ? (
            <Pressable
              onPress={() => onDelete(lend)}
              hitSlop={8}
              className="h-9 w-9 items-center justify-center rounded-lg active:bg-surface-secondary"
              accessibilityLabel={`Delete transaction for ${lend.person_name}`}
            >
              <Trash2 size={18} color={COLORS.danger} strokeWidth={1.85} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
