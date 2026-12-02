import React, { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, CheckCircle2 } from 'lucide-react-native';
import { COLORS, FONTS } from '@/constants/theme';
import { MOTION } from '@/constants/motion';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';
import { useToastStore } from '@/store/useToastStore';

const TOAST_DURATION_MS = 2600;

/**
 * Renders the current toast above the whole app, so a message set right before
 * navigating (e.g. "Expense saved" then closing the form) is still visible on
 * the screen you land on. Mount once in the root layout.
 */
export function ToastHost() {
  const insets = useSafeAreaInsets();
  const motionEnabled = useMotionEnabled();
  const toast = useToastStore((state) => state.toast);
  const hide = useToastStore((state) => state.hide);

  const toastId = toast?.id;
  useEffect(() => {
    if (toastId === undefined) return undefined;
    const timer = setTimeout(hide, TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [toastId, hide]);

  if (!toast) return null;

  const isError = toast.type === 'error';
  const accent = isError ? COLORS.danger : COLORS.brand;

  return (
    <Animated.View
      // Keyed by id so a new toast replaces the old one with a fresh animation.
      key={toast.id}
      entering={motionEnabled ? FadeInUp.duration(MOTION.base) : undefined}
      exiting={motionEnabled ? FadeOutUp.duration(MOTION.fast) : undefined}
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: insets.top + 8,
        left: 16,
        right: 16,
        alignItems: 'center',
        zIndex: 1000,
      }}
    >
      <Pressable
        onPress={hide}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        accessibilityLabel={toast.message}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          maxWidth: 460,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: `${accent}66`,
          backgroundColor: COLORS.surfaceElevated,
          paddingHorizontal: 16,
          paddingVertical: 12,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
        }}
      >
        {isError ? (
          <AlertCircle size={18} color={accent} strokeWidth={2} />
        ) : (
          <CheckCircle2 size={18} color={accent} strokeWidth={2} />
        )}
        <Text
          style={{
            flexShrink: 1,
            color: COLORS.textPrimary,
            fontFamily: FONTS.medium,
            fontSize: 14,
            lineHeight: 20,
          }}
          numberOfLines={2}
        >
          {toast.message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
