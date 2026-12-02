import React, { useState, type ComponentRef, type Ref } from 'react';
import { Text, TextInput, View } from 'react-native';
import { COLORS } from '@/constants/theme';
import { CURRENCY_SYMBOL } from '@/utils/currency';

interface AmountInputProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  error?: string;
  variant?: 'hero' | 'standard';
  autoFocus?: boolean;
  editable?: boolean;
  /** Lets a parent focus the field after a screen transition finishes. */
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
}

export function sanitizeDecimalInput(text: string): string {
  const cleaned = text.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) {
    return cleaned;
  }
  const integerPart = parts[0] ?? '';
  const decimalPart = parts.slice(1).join('').slice(0, 2);
  return `${integerPart}.${decimalPart}`;
}

export function AmountInput({
  label,
  value,
  onChangeText,
  onBlur,
  placeholder = '0',
  error,
  variant = 'standard',
  autoFocus = false,
  editable = true,
  inputRef,
}: AmountInputProps) {
  const [focused, setFocused] = useState(false);

  const handleChange = (raw: string) => {
    onChangeText(sanitizeDecimalInput(raw));
  };

  const borderColor = error
    ? COLORS.danger
    : focused
      ? COLORS.brand
      : COLORS.border;

  if (variant === 'hero') {
    return (
      <View>
        {label ? (
          <Text className="mb-2 font-medium text-[13px] text-ink-secondary">
            {label}
          </Text>
        ) : null}
        <View
          className="min-h-[56px] flex-row items-center rounded-full border bg-surface-primary px-5 py-2.5"
          style={{ borderColor }}
        >
          <Text
            className="mr-2 font-bold text-[32px] text-brand"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {CURRENCY_SYMBOL}
          </Text>
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={handleChange}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              onBlur?.();
            }}
            placeholder={placeholder}
            placeholderTextColor={COLORS.textMuted}
            keyboardType="decimal-pad"
            autoFocus={autoFocus}
            editable={editable}
            selectionColor={COLORS.brand}
            className="flex-1 font-bold text-[34px] text-ink-primary"
            style={{ fontVariant: ['tabular-nums'], paddingVertical: 0 }}
          />
        </View>
        {error ? (
          <Text className="mt-1.5 font-medium text-[12px] text-danger">
            {error}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View>
      {label ? (
        <Text className="mb-2 font-medium text-[13px] text-ink-secondary">
          {label}
        </Text>
      ) : null}
      <View
        className="min-h-[52px] flex-row items-center rounded-full border bg-surface-secondary px-5 py-2.5"
        style={{ borderColor }}
      >
        <Text
          className="mr-2 font-semibold text-[16px] text-brand"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {CURRENCY_SYMBOL}
        </Text>
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          keyboardType="decimal-pad"
          autoFocus={autoFocus}
          editable={editable}
          selectionColor={COLORS.brand}
          className="flex-1 font-semibold text-[16px] text-ink-primary"
          style={{ fontVariant: ['tabular-nums'], paddingVertical: 0 }}
        />
      </View>
      {error ? (
        <Text className="mt-1.5 font-medium text-[12px] text-danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
