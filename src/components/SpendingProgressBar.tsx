import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { COLORS } from '@/constants/theme';
import { MOTION } from '@/constants/motion';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';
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
  const motionEnabled = useMotionEnabled();
  const clampedPercent = Math.min(Math.max(progressRatio, 0), 1) * 100;

  const fillColor =
    status === 'exceeded'
      ? COLORS.danger
      : status === 'warning'
        ? COLORS.warning
        : COLORS.brand;

  // The fill grows from empty to its value instead of jumping into place.
  const progress = useSharedValue(motionEnabled ? 0 : clampedPercent);

  useEffect(() => {
    progress.set(
      motionEnabled
        ? withTiming(clampedPercent, {
            duration: MOTION.slow,
            easing: Easing.out(Easing.cubic),
          })
        : clampedPercent
    );
  }, [clampedPercent, motionEnabled, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${progress.value}%`,
  }));

  return (
    <View
      className="w-full overflow-hidden rounded-full bg-surface-secondary"
      style={{ height }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clampedPercent) }}
    >
      <Animated.View
        style={[
          {
            height: '100%',
            borderRadius: 999,
            backgroundColor: fillColor,
          },
          fillStyle,
        ]}
      />
    </View>
  );
}
