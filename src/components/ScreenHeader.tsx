import React from 'react';
import { Text, View } from 'react-native';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  rightElement?: React.ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  rightElement,
}: ScreenHeaderProps) {
  return (
    <View className="flex-row items-center justify-between pb-4 pt-2">
      <View className="flex-1 pr-3">
        <Text className="font-semibold text-[26px] leading-[32px] text-ink-primary">
          {title}
        </Text>
        {subtitle ? (
          <Text className="mt-1 font-medium text-[13px] text-ink-secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {rightElement ? <View>{rightElement}</View> : null}
    </View>
  );
}
