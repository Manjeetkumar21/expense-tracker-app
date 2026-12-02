import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Pencil, Trash2 } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { ExpenseRow } from '@/types/database';
import { formatCurrency } from '@/utils/currency';
import { formatShortDate } from '@/utils/date';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseItemProps {
  expense: ExpenseRow;
  onPress?: (expense: ExpenseRow) => void;
  onEdit?: (expense: ExpenseRow) => void;
  onDelete?: (expense: ExpenseRow) => void;
  showActions?: boolean;
  showDate?: boolean;
}

export function ExpenseItem({
  expense,
  onPress,
  onEdit,
  onDelete,
  showActions = false,
  showDate = true,
}: ExpenseItemProps) {
  const baseMetadata = showDate
    ? `${expense.category} · ${formatShortDate(expense.expense_date)}`
    : expense.category;
  const excludedFromBudget = expense.counts_toward_budget === false;
  const metadata = excludedFromBudget ? `${baseMetadata} · Not in budget` : baseMetadata;

  return (
    <Pressable
      onPress={() => onPress?.(expense)}
      disabled={!onPress}
      className="flex-row items-center justify-between rounded-3xl border border-border bg-surface-primary px-4 py-3.5 active:bg-surface-secondary"
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${expense.description}, ${formatCurrency(expense.amount)}`}
    >
      <View className="flex-1 flex-row items-center gap-3 pr-3">
        <CategoryIcon category={expense.category} size={20} />

        <View className="flex-1">
          <Text
            className="font-medium text-[15px] text-ink-primary"
            numberOfLines={1}
          >
            {expense.description}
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
          className="font-semibold text-[15px] text-ink-primary"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {formatCurrency(expense.amount)}
        </Text>

        {showActions ? (
          <View className="flex-row items-center gap-1">
            {onEdit ? (
              <Pressable
                onPress={() => onEdit(expense)}
                hitSlop={8}
                className="h-9 w-9 items-center justify-center rounded-xl bg-surface-secondary active:opacity-75"
                accessibilityLabel={`Edit ${expense.description}`}
              >
                <Pencil size={18} color={COLORS.textSecondary} strokeWidth={1.85} />
              </Pressable>
            ) : null}

            {onDelete ? (
              <Pressable
                onPress={() => onDelete(expense)}
                hitSlop={8}
                className="h-9 w-9 items-center justify-center rounded-xl bg-surface-secondary active:opacity-75"
                accessibilityLabel={`Delete ${expense.description}`}
              >
                <Trash2 size={18} color={COLORS.danger} strokeWidth={1.85} />
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
