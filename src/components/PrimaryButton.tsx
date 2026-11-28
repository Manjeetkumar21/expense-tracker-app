import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { COLORS } from '@/constants/theme';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export function PrimaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  icon,
}: PrimaryButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`min-h-[52px] w-full flex-row items-center justify-center rounded-full px-5 py-3.5 ${
        isDisabled ? 'bg-brand/50' : 'bg-brand active:opacity-85'
      }`}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={COLORS.background} />
      ) : (
        <View className="flex-row items-center gap-2">
          {icon}
          <Text className="font-semibold text-[15px] text-bg">
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
