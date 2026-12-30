import type { ReactNode } from 'react';
import { View, type ScrollViewProps } from 'react-native';
import {
  GestureDetector,
  GestureStateManager,
  useManualGesture,
} from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';

const MAX_PULL = 210;
const RETURN_SPRING = { stiffness: 145, damping: 18, mass: 1 };

type EdgeProps = Pick<ScrollViewProps,
  'onScroll' | 'onLayout' | 'onContentSizeChange' | 'scrollEventThrottle' | 'overScrollMode' | 'bounces'
>;

export function ElasticPage({ children }: { children: (props: EdgeProps) => ReactNode }) {
  const enabled = useMotionEnabled();
  const viewport = useSharedValue(0);
  const content = useSharedValue(0);
  const offset = useSharedValue(0);
  const origin = useSharedValue(0);
  const startX = useSharedValue(0);
  const vertical = useSharedValue(false);
  const edge = useSharedValue(0);
  const pull = useSharedValue(0);

  // Observe the drag without claiming taps or horizontal filter scrolling.
  const gesture = useManualGesture({
    enabled,
    shouldCancelWhenOutside: false,
    onTouchesDown(event) {
      'worklet';
      if (event.numberOfTouches !== 1) {
        GestureStateManager.fail(event.handlerTag);
        return;
      }
      const touch = event.allTouches[0];
      if (!touch) return;
      startX.set(touch.absoluteX);
      vertical.set(false);
      edge.set(0);
      // Catch a returning page at its current position, without a jump.
      cancelAnimation(pull);
      const limit = Math.min(MAX_PULL, viewport.get() * 0.32);
      const ratio = limit ? Math.max(-0.999, Math.min(0.999, pull.get() / limit)) : 0;
      origin.set(touch.absoluteY - limit * Math.atanh(ratio) / 0.9);
    },
    onTouchesMove(event) {
      'worklet';
      const touch = event.allTouches[0];
      if (!touch || !viewport.get()) return;
      const y = touch.absoluteY;
      const delta = y - origin.get();
      if (!vertical.get()) {
        const dx = Math.abs(touch.absoluteX - startX.get());
        if (Math.max(dx, Math.abs(delta)) < 4) return;
        if (dx > Math.abs(delta)) {
          GestureStateManager.fail(event.handlerTag);
          return;
        }
        vertical.set(true);
      }
      const end = content.get() - viewport.get();
      const atEdge = delta > 0 ? offset.get() <= 1 : offset.get() >= end - 1;
      if (!edge.get() && !atEdge) {
        origin.set(y);
        pull.set(0);
        return;
      }
      if (!edge.get()) {
        edge.set(delta >= 0 ? 1 : -1);
        GestureStateManager.activate(event.handlerTag);
      }
      // Once stretched, follow the finger even if the list reports a new offset.
      const distance = edge.get() * Math.max(0, edge.get() * delta);
      const limit = Math.min(MAX_PULL, viewport.get() * 0.32);
      pull.set(limit * Math.tanh(distance * 0.9 / limit));
    },
    onTouchesUp(event) {
      'worklet';
      if (edge.get()) GestureStateManager.deactivate(event.handlerTag);
      else GestureStateManager.fail(event.handlerTag);
    },
    onFinalize() {
      'worklet';
      if (pull.get() !== 0) pull.set(withSpring(0, RETURN_SPRING));
    },
  });
  const style = useAnimatedStyle(() => {
    const distance = enabled ? pull.get() : 0;
    const stretch = Math.abs(distance) / Math.max(1, viewport.get());
    return {
      transform: [{ translateY: distance }, { scaleY: 1 + stretch * 0.25 }],
    };
  });

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <Animated.View style={[{ flex: 1 }, style]}>
          {children({
            bounces: false,
            overScrollMode: 'never',
            scrollEventThrottle: 16,
            onLayout: (event) => viewport.set(event.nativeEvent.layout.height),
            onContentSizeChange: (_, height) => content.set(height),
            onScroll: (event) => offset.set(event.nativeEvent.contentOffset.y),
          })}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
