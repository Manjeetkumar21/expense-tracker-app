import React, { useEffect, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, Platform, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { PlatformPressable, useLinkBuilder, useLocale } from 'expo-router/react-navigation';
import { HandCoins, ReceiptText, UserCircle, Wallet } from 'lucide-react-native';
import { COLORS, FONTS } from '@/constants/theme';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';

const INDICATOR_INSET = 3;
const NAV_RADIUS = 14;
const GLIDE_DURATION = 270;
const FRONT_EASING = Easing.out(Easing.quad);
const BACK_EASING = Easing.inOut(Easing.quad);

function useTabGlide(activeIndex: number, width: number, rtl: boolean, enabled: boolean) {
  const [front] = useState(() => new Animated.Value(activeIndex));
  const [back] = useState(() => new Animated.Value(activeIndex));
  const target = useRef(activeIndex);

  const glide = useCallback((index: number) => {
    if (!enabled) {
      target.current = index;
      front.setValue(index);
      back.setValue(index);
      return;
    }
    // Presses start immediately. The route update confirms the same target.
    if (target.current === index) return;
    target.current = index;
    const timing = {
      toValue: index,
      duration: GLIDE_DURATION,
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    };
    // Starting a timing on an existing value continues from its current position.
    Animated.timing(front, { ...timing, easing: FRONT_EASING }).start();
    Animated.timing(back, { ...timing, easing: BACK_EASING }).start();
  }, [back, enabled, front]);

  useLayoutEffect(() => {
    glide(activeIndex);
  }, [activeIndex, glide]);

  // Keep the native animation graph stable when the active screen re-renders.
  const style = useMemo(() => {
    const center = Animated.multiply(Animated.add(front, back), (rtl ? -width : width) / 2);
    const gap = Animated.subtract(front, back);
    const stretch = gap.interpolate({
      inputRange: [-1, -0.33, 0, 0.33, 1],
      outputRange: [1.58, 1.34, 1, 1.34, 1.58],
      extrapolate: 'clamp',
    });
    const squash = gap.interpolate({
      inputRange: [-1, 0, 1],
      outputRange: [0.92, 1, 0.92],
      extrapolate: 'clamp',
    });
    return { transform: [{ translateX: center }, { scaleX: stretch }, { scaleY: squash }] };
  }, [back, front, rtl, width]);

  return { glide, style };
}

function AnimatedTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
  motionEnabled,
}: BottomTabBarProps & { motionEnabled: boolean }) {
  const { buildHref } = useLinkBuilder();
  const { direction } = useLocale();
  const [typing, setTyping] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setTyping(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const [rowWidth, setRowWidth] = useState(0);
  const { index: activeIndex, routes } = state;
  const tabWidth = rowWidth / routes.length;
  const indicatorWidth = tabWidth - 2 * INDICATOR_INSET;
  const { glide, style: indicatorStyle } = useTabGlide(activeIndex, tabWidth, direction === 'rtl', motionEnabled);

  if (typing) return null;

  return (
    <View
      className="bg-surface-primary pt-[9px]"
      style={{
        borderTopLeftRadius: NAV_RADIUS,
        borderTopRightRadius: NAV_RADIUS,
        paddingBottom: Math.max(insets.bottom, 10),
        paddingHorizontal: Math.max(insets.left, insets.right) + 10,
      }}
    >
      {/* Clip a uniform outline below the curves so both arcs keep their full stroke. */}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: NAV_RADIUS, overflow: 'hidden' }}
      >
        <View style={{
          height: NAV_RADIUS * 2,
          borderRadius: NAV_RADIUS,
          borderWidth: 1,
          borderColor: COLORS.border,
        }} />
      </View>
      <View
        className="mx-auto w-full max-w-[520px] flex-row"
        style={{ direction }}
        onLayout={({ nativeEvent }) => setRowWidth(nativeEvent.layout.width)}
        accessibilityRole="tablist"
      >
        {indicatorWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[{
              position: 'absolute',
              top: 0,
              bottom: 0,
              start: INDICATOR_INSET,
              width: indicatorWidth,
              borderRadius: 16,
              backgroundColor: COLORS.brand,
              opacity: 0.15,
            }, indicatorStyle]}
          />
        )}
        {routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const selected = index === activeIndex;
          const label = options.title ?? route.name;
          const color = selected ? COLORS.textPrimary : COLORS.textSecondary;

          return (
            <PlatformPressable
              key={route.key}
              href={buildHref(route.name, route.params)}
              role={Platform.OS === 'ios' ? 'button' : 'tab'}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              accessibilityState={{ selected }}
              pressOpacity={0.65}
              pressColor="transparent"
              testID={options.tabBarButtonTestID}
              style={{ flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, gap: 2 }}
              onPress={() => {
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!selected && !event.defaultPrevented) {
                  glide(index);
                  navigateToTab(route.key);
                }
              }}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
            >
              {options.tabBarIcon?.({ color, focused: selected, size: 22 })}
              <Text style={{ color, fontFamily: FONTS.medium, fontSize: 11, textAlign: 'center' }}>
                {label}
              </Text>
            </PlatformPressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const motionEnabled = useMotionEnabled();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Tabs
        tabBar={(props) => <AnimatedTabBar {...props} motionEnabled={motionEnabled} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: COLORS.background },
          animation: motionEnabled ? 'fade' : 'none',
          transitionSpec: motionEnabled
            ? { animation: 'timing', config: { duration: 220 } }
            : undefined,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Budget',
            tabBarIcon: ({ color }) => (
              <Wallet size={22} color={color} strokeWidth={1.9} />
            ),
          }}
        />
        <Tabs.Screen
          name="expenses"
          options={{
            title: 'Expenses',
            lazy: false,
            tabBarIcon: ({ color }) => (
              <ReceiptText size={22} color={color} strokeWidth={1.9} />
            ),
          }}
        />
        <Tabs.Screen
          name="lend"
          options={{
            title: 'Loans',
            tabBarIcon: ({ color }) => (
              <HandCoins size={22} color={color} strokeWidth={1.9} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Profile',
            tabBarIcon: ({ color }) => (
              <UserCircle size={22} color={color} strokeWidth={1.9} />
            ),
          }}
        />
      </Tabs>
    </GestureHandlerRootView>
  );
}
