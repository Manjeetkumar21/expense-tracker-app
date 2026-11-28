import React from 'react';
import { View } from 'react-native';
import { COLORS } from '@/constants/theme';
import { BudgetStatus } from '@/utils/budgetCalculations';

interface SpendingProgressBarProps {
  progressRatio: number; // 0 to 1
  status: BudgetStatus;
  height?: number;
}

export function SpendingProgressBar({
  progressRatio,
  status,
  height = 8,
}: SpendingProgressBarProps) {
  const clampedPercent = Math.min(Math.max(progressRatio, 0), 1) * 100;

  const fillColor =
    status === 'exceeded'
      ? COLORS.danger
      : status === 'warning'
        ? COLORS.warning
        : COLORS.brand;

  return (
    <View
      className="w-full overflow-hidden rounded-full bg-surface-secondary"
      style={{ height }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clampedPercent) }}
    >
      <View
        className="h-full rounded-full"
        style={{
          width: `${clampedPercent}%`,
          backgroundColor: fillColor,
        }}
      />
    </View>
  );
}
