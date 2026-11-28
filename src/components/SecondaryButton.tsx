import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { COLORS } from '@/constants/theme';

interface SecondaryButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'default' | 'danger';
  icon?: React.ReactNode;
}

export function SecondaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'default',
  icon,
}: SecondaryButtonProps) {
  const isDisabled = disabled || loading;
  const isDanger = variant === 'danger';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`min-h-[52px] w-full flex-row items-center justify-center rounded-full border px-5 py-3.5 ${
        isDanger
          ? 'border-danger/40 bg-danger/10'
          : 'border-border bg-surface-secondary'
      } ${isDisabled ? 'opacity-50' : 'active:opacity-80'}`}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={isDanger ? COLORS.danger : COLORS.textPrimary}
        />
      ) : (
        <View className="flex-row items-center gap-2">
          {icon}
          <Text
            className={`font-semibold text-[15px] ${
              isDanger ? 'text-danger' : 'text-ink-primary'
            }`}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
