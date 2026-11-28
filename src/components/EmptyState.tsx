import React from 'react';
import { Text, View } from 'react-native';
import { PrimaryButton } from './PrimaryButton';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onActionPress,
}: EmptyStateProps) {
  return (
    <View className="items-center rounded-2xl border border-border bg-surface-primary px-6 py-10">
      <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface-secondary">
        {icon}
      </View>
      <Text className="text-center font-semibold text-[17px] text-ink-primary">
        {title}
      </Text>
      <Text className="mt-1.5 text-center font-sans text-[14px] leading-5 text-ink-secondary">
        {description}
      </Text>
      {actionLabel && onActionPress ? (
        <View className="mt-5 w-full max-w-[220px]">
          <PrimaryButton label={actionLabel} onPress={onActionPress} />
        </View>
      ) : null}
    </View>
  );
}
