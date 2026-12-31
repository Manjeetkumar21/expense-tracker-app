import React, { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { MOTION } from '@/constants/motion';
import { LendFormValues, LEND_PLATFORM_OPTIONS, lendSchema } from '@/schemas/validation';
import { useAppStore } from '@/store/useAppStore';
import { showToast } from '@/store/useToastStore';
import { loanLabels, personBalances } from '@/utils/lendCalculations';
import { formatCurrency } from '@/utils/currency';
import { LoanKind, LendRow, LEND_PLATFORMS, LEND_PLATFORM_OTHER } from '@/types/database';
import { getLocalDateString } from '@/utils/date';
import { AmountInput } from '@/components/AmountInput';
import { DatePickerField } from '@/components/DatePickerField';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { TextField } from '@/components/TextField';

function isPresetPlatform(value: string): boolean {
  return (LEND_PLATFORMS as readonly string[]).includes(value);
}

function getDefaultValues(lend?: LendRow): LendFormValues {
  if (!lend) {
    return {
      person_name: '',
      amount: '',
      platform: 'GPay',
      custom_platform: '',
      lend_date: getLocalDateString(),
    };
  }

  const preset = isPresetPlatform(lend.platform);
  return {
    person_name: lend.person_name,
    amount: String(lend.amount),
    platform: preset ? (lend.platform as LendFormValues['platform']) : LEND_PLATFORM_OTHER,
    custom_platform: preset ? '' : lend.platform,
    lend_date: lend.lend_date,
  };
}

export default function LendFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; person?: string; kind?: LoanKind }>();
  const lendId = typeof params.id === 'string' ? params.id : undefined;

  const lends = useAppStore((state) => state.lends);
  const addLend = useAppStore((state) => state.addLend);
  const editLend = useAppStore((state) => state.editLend);

  const existingLend = useMemo(
    () => (lendId ? lends.find((item) => item.id === lendId) : undefined),
    [lendId, lends]
  );

  const isEditMode = Boolean(lendId);
  const choice: LoanKind = params.kind && Object.hasOwn(loanLabels, params.kind) ? params.kind : 'lent';
  const kind = existingLend?.kind ?? choice;
  const balances = useMemo(() => personBalances(lends.filter(row => row.id !== lendId)), [lends, lendId]);

  const amountInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    if (isEditMode) return undefined;
    // Focus after the slide-up so the keyboard doesn't open mid-transition.
    const timer = setTimeout(() => amountInputRef.current?.focus(), MOTION.formFocusDelay);
    return () => clearTimeout(timer);
  }, [isEditMode]);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<LendFormValues>({
    resolver: zodResolver(lendSchema),
    defaultValues: { ...getDefaultValues(existingLend), person_name: existingLend?.person_name ?? params.person ?? '' },
  });

  useEffect(() => {
    if (existingLend) {
      reset(getDefaultValues(existingLend));
    }
  }, [existingLend, reset]);

  const person = useWatch({ control, name: 'person_name' }).trim();
  const repayment = kind === 'received' || kind === 'repaid';
  const available = (balances.get(person)?.[kind === 'received' ? 'receivable' : 'payable'] ?? 0) / 100;
  const suggestions = [...balances.keys()].filter(name => name !== person && name.toLowerCase().includes(person.toLowerCase())).slice(0, 6);

  const selectedPlatform = useWatch({ control, name: 'platform' });

  const onSubmit = async (values: LendFormValues) => {
    setSubmitError(null);
    setIsSaving(true);

    try {
      if (lendId && !existingLend) throw new Error('This transaction is unavailable.');
      if (!/^\d+(?:\.\d{1,2})?$/.test(values.amount.trim())) throw new Error('Enter an amount with up to two decimal places.');
      if (repayment && Number(values.amount) > available) throw new Error('Repayment exceeds the outstanding balance for this person.');
      const payload = {
        kind,
        person_name: values.person_name.trim(),
        amount: Number(values.amount),
        platform:
          values.platform === LEND_PLATFORM_OTHER
            ? values.custom_platform.trim()
            : values.platform,
        lend_date: values.lend_date,
      };

      if (isEditMode && existingLend) {
        await editLend(existingLend.id, payload);
        showToast('success', 'Transaction updated');
      } else {
        await addLend(payload);
        showToast('success', 'Transaction saved');
      }

      // The toast lives above the navigator, so it stays visible after the form closes.
      router.back();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save lend.';
      setSubmitError(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View className="flex-row items-center justify-between border-b border-border px-5 py-4">
          <Text className="font-semibold text-[20px] text-ink-primary">
            {isEditMode ? 'Edit transaction' : { lent: 'Record money lent', borrowed: 'Record money borrowed', received: 'Receive repayment', repaid: 'Make repayment' }[kind]}
          </Text>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-primary active:bg-surface-secondary"
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <X size={20} color={COLORS.textSecondary} strokeWidth={2} />
          </Pressable>
        </View>

        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ paddingBottom: 36, paddingTop: 20 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="gap-5">
            {submitError ? <FeedbackBanner type="error" message={submitError} /> : null}

            <Controller
              control={control}
              name="amount"
              render={({ field: { onChange, onBlur, value } }) => (
                <AmountInput
                  label="Amount"
                  variant="hero"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="0"
                  inputRef={amountInputRef}
                  editable={!isSaving}
                  error={errors.amount?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="person_name"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label="Person name"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="Saved name, e.g. Ritik (work)"
                  autoCapitalize="words"
                  maxLength={80}
                  editable={!isSaving}
                  error={errors.person_name?.message}
                />
              )}
            />

            <View className="gap-2">
              <Text className="text-ink-secondary">Choose a saved name, or use a distinct label for someone new.</Text>
              <View className="flex-row flex-wrap gap-2">
                {suggestions.map(name => <Pressable key={name} onPress={() => setValue('person_name', name)} className="rounded-xl bg-surface-secondary px-3 py-2">
                  <Text className="text-brand-soft">{name}</Text>
                </Pressable>)}
              </View>
              {repayment && person ? <Text className="font-semibold text-ink-primary">Outstanding: {formatCurrency(available)}</Text> : null}
            </View>
            <Controller
              control={control}
              name="platform"
              render={({ field: { onChange, value } }) => (
                <View>
                  <Text className="mb-2.5 font-medium text-[13px] text-ink-secondary">
                    Platform
                  </Text>
                  <View className="flex-row flex-wrap gap-2.5">
                    {LEND_PLATFORM_OPTIONS.map((option) => {
                      const active = value === option;
                      return (
                        <Pressable
                          key={option}
                          onPress={() => onChange(option)}
                          disabled={isSaving}
                          className={`rounded-xl border px-3.5 py-2.5 ${
                            active
                              ? 'border-brand bg-brand'
                              : 'border-border bg-surface-primary'
                          }`}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                        >
                          <Text
                            className={`font-medium text-[14px] ${
                              active ? 'text-bg' : 'text-ink-primary'
                            }`}
                          >
                            {option}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}
            />

            {selectedPlatform === LEND_PLATFORM_OTHER ? (
              <Controller
                control={control}
                name="custom_platform"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    label="Platform name"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    placeholder="e.g. Amazon Pay, cheque, UPI app..."
                    autoCapitalize="words"
                    maxLength={40}
                    editable={!isSaving}
                    error={errors.custom_platform?.message}
                  />
                )}
              />
            ) : null}

            <Controller
              control={control}
              name="lend_date"
              render={({ field: { onChange, value } }) => (
                <DatePickerField
                  label="Date"
                  value={value}
                  onChange={onChange}
                  error={errors.lend_date?.message}
                />
              )}
            />

            <View className="mt-2 gap-3">
              <PrimaryButton
                label={isEditMode ? 'Update transaction' : 'Save transaction'}
                onPress={handleSubmit(onSubmit)}
                loading={isSaving}
              />
              <SecondaryButton
                label="Cancel"
                onPress={() => router.back()}
                disabled={isSaving}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
