import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { MOTION } from '@/constants/motion';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ScalePressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
}

/**
 * Pressable that gently shrinks while held and springs back on release.
 * Gives primary actions a tactile response. Pass layout via `style`, not
 * `className`, so the press transform is applied predictably.
 */
export function ScalePressable({ style, onPressIn, onPressOut, ...rest }: ScalePressableProps) {
  const motionEnabled = useMotionEnabled();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      {...rest}
      style={[style, animatedStyle]}
      onPressIn={(event) => {
        if (motionEnabled) {
          scale.set(withSpring(MOTION.pressScale, MOTION.spring));
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        if (motionEnabled) {
          scale.set(withSpring(1, MOTION.spring));
        }
        onPressOut?.(event);
      }}
    />
  );
}
