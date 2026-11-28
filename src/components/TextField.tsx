import React, { useState } from 'react';
import { Pressable, Text, TextInput, TextInputProps, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  /** `raised` — on app background (auth). `inset` — inside a surface card (default). */
  variant?: 'inset' | 'raised';
  /** Shows eye toggle when `secureTextEntry` is enabled. */
  passwordToggle?: boolean;
}

export function TextField({
  label,
  error,
  leftIcon,
  variant = 'inset',
  passwordToggle = false,
  secureTextEntry = false,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const hidePassword = Boolean(secureTextEntry) && !showPassword;

  const borderColor = error
    ? COLORS.danger
    : focused
      ? COLORS.brand
      : COLORS.border;

  return (
    <View>
      {label ? (
        <Text className="mb-2 font-medium text-[13px] text-ink-secondary">
          {label}
        </Text>
      ) : null}
      <View
        className={`flex-row items-center rounded-2xl border px-4 py-3 ${
          variant === 'raised' ? 'bg-surface-primary' : 'bg-surface-secondary'
        }`}
        style={{ borderColor }}
      >
        {leftIcon ? <View className="mr-2.5">{leftIcon}</View> : null}
        <TextInput
          placeholderTextColor={COLORS.textMuted}
          selectionColor={COLORS.brand}
          secureTextEntry={hidePassword}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className="flex-1 font-sans text-[15px] text-ink-primary"
          {...rest}
        />
        {passwordToggle && secureTextEntry ? (
          <Pressable
            onPress={() => setShowPassword((current) => !current)}
            className="ml-2 h-9 w-9 items-center justify-center rounded-full active:opacity-70"
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? (
              <EyeOff size={18} color={COLORS.textMuted} strokeWidth={1.9} />
            ) : (
              <Eye size={18} color={COLORS.textMuted} strokeWidth={1.9} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text className="mt-1.5 font-medium text-[12px] text-danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
