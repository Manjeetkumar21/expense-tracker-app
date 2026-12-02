import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';
import { MOTION } from '@/constants/motion';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';

interface AnimatedListRowProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Wraps a list row so that when rows are added, filtered or deleted the
 * remaining rows glide into place and the removed row fades out.
 */
export function AnimatedListRow({ children, style }: AnimatedListRowProps) {
  const motionEnabled = useMotionEnabled();

  return (
    <Animated.View
      layout={motionEnabled ? LinearTransition.duration(MOTION.base) : undefined}
      exiting={motionEnabled ? FadeOut.duration(MOTION.fast) : undefined}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
