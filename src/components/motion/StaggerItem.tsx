import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { MOTION } from '@/constants/motion';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';

interface StaggerItemProps {
  /** Position in the sequence. Later items enter slightly after earlier ones. */
  index?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Fades a block in with a small upward drift. Use on dashboard sections so the
 * screen builds up top-down instead of appearing all at once.
 */
export function StaggerItem({ index = 0, children, style }: StaggerItemProps) {
  const motionEnabled = useMotionEnabled();
  const delay = Math.min(index, MOTION.maxStaggerIndex) * MOTION.stagger;

  return (
    <Animated.View
      entering={motionEnabled ? FadeInDown.delay(delay).duration(MOTION.base) : undefined}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
