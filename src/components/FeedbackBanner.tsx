import React from 'react';
import { Text, View } from 'react-native';
import { AlertCircle, CheckCircle2 } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';

interface FeedbackBannerProps {
  type: 'error' | 'success';
  message: string;
}

export function FeedbackBanner({ type, message }: FeedbackBannerProps) {
  const isError = type === 'error';

  return (
    <View
      className={`flex-row items-center gap-2.5 rounded-xl border px-3.5 py-3 ${
        isError
          ? 'border-danger/40 bg-danger/10'
          : 'border-brand/40 bg-brand/10'
      }`}
    >
      {isError ? (
        <AlertCircle size={18} color={COLORS.danger} strokeWidth={2} />
      ) : (
        <CheckCircle2 size={18} color={COLORS.brand} strokeWidth={2} />
      )}
      <Text
        className={`flex-1 font-medium text-[13px] leading-[18px] ${
          isError ? 'text-danger' : 'text-brand'
        }`}
      >
        {message}
      </Text>
    </View>
  );
}
