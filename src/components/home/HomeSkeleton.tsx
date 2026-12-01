import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View, type DimensionValue } from 'react-native';

function Block({
  width = '100%',
  height,
  radius = 10,
}: {
  width?: DimensionValue;
  height: number;
  radius?: number;
}) {
  return (
    <View
      className="bg-surface-secondary"
      style={{ width, height, borderRadius: radius }}
    />
  );
}

function CardShell({
  children,
  height,
}: {
  children: React.ReactNode;
  height?: number;
}) {
  return (
    <View
      className="rounded-3xl border border-border bg-surface-primary p-4"
      style={height ? { height } : undefined}
    >
      {children}
    </View>
  );
}

/**
 * Placeholder that mirrors the Home dashboard layout while data loads.
 * The whole thing pulses together (one animation, not one per block).
 */
export function HomeSkeleton() {
  const [pulse] = useState(() => new Animated.Value(0.55));

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;

    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (cancelled || reduceMotion) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 0.55,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
    });

    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [pulse]);

  return (
    <Animated.View
      style={{ opacity: pulse, gap: 16 }}
      accessible
      accessibilityLabel="Loading your budgets"
      accessibilityState={{ busy: true }}
    >
      {/* Monthly overview */}
      <View
        className="rounded-3xl border border-border bg-surface-primary p-5"
        style={{ height: 168 }}
      >
        <View className="flex-row items-center justify-between">
          <Block width={44} height={44} radius={16} />
          <Block width={52} height={24} radius={12} />
        </View>
        <View className="mt-5 gap-2.5">
          <Block width={120} height={14} />
          <Block width={180} height={32} radius={12} />
          <Block width={100} height={12} />
        </View>
      </View>

      {/* Daily + monthly budget cards */}
      <View className="flex-row gap-3">
        {[0, 1].map((index) => (
          <View key={index} style={{ flex: 1 }}>
            <CardShell height={118}>
              <View className="flex-row items-center gap-2">
                <Block width={16} height={16} radius={6} />
                <Block width={84} height={14} />
              </View>
              <View className="mt-3 gap-2.5">
                <Block width={90} height={24} radius={10} />
                <Block height={8} radius={4} />
                <Block width={64} height={12} />
              </View>
            </CardShell>
          </View>
        ))}
      </View>

      {/* Expenses overview chart */}
      <CardShell height={236}>
        <Block width={140} height={18} />
        <View className="mt-3 flex-row items-center justify-between">
          <Block width={130} height={36} radius={18} />
          <Block width={90} height={26} radius={10} />
        </View>
        <View className="mt-5 flex-row items-end justify-around" style={{ height: 100 }}>
          {[56, 84, 40, 70].map((barHeight, index) => (
            <Block key={index} width={28} height={barHeight} radius={8} />
          ))}
        </View>
      </CardShell>

      {/* Recent expenses */}
      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Block width={130} height={18} />
          <Block width={56} height={14} />
        </View>
        {[0, 1, 2].map((index) => (
          <View
            key={index}
            className="flex-row items-center gap-3 rounded-3xl border border-border bg-surface-primary px-4 py-3.5"
          >
            <Block width={40} height={40} radius={12} />
            <View className="flex-1 gap-2">
              <Block width="55%" height={14} />
              <Block width="30%" height={11} />
            </View>
            <Block width={56} height={16} />
          </View>
        ))}
      </View>
    </Animated.View>
  );
}
