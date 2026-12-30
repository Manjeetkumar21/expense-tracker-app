import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CalendarDays, ChevronRight, PiggyBank, SlidersHorizontal, Wallet } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '@/constants/theme';
import {
  BudgetSettingsFormValues,
  budgetSettingsSchema,
} from '@/schemas/validation';
import { useAppStore } from '@/store/useAppStore';
import { formatCurrency } from '@/utils/currency';
import { getLocalMonthPrefix } from '@/utils/date';
import { getEffectiveMonthlyLimit } from '@/utils/monthlyBudget';
import { AmountInput } from '@/components/AmountInput';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { PrimaryButton } from '@/components/PrimaryButton';
function CurrentLimitsCard({
  dailyLimit,
  monthlyLimit,
}: {
  dailyLimit: number;
  monthlyLimit: number;
}) {
  return (
    <LinearGradient
      colors={[`${COLORS.brand}1F`, COLORS.surfacePrimary]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: 24, borderWidth: 1, borderColor: `${COLORS.brand}2E` }}
    >
      <View className="overflow-hidden rounded-3xl p-4">
        <View className="flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text className="font-medium text-[13px] leading-5 text-ink-secondary">
              Current limits
            </Text>
            <Text className="mt-1 font-sans text-[12px] leading-4 text-ink-muted">
              Updates apply to your budget cards on Home.
            </Text>
          </View>
          <View className="h-11 w-11 items-center justify-center rounded-2xl border border-brand/30 bg-brand/12">
            <SlidersHorizontal size={20} color={COLORS.brandSoft} strokeWidth={1.9} />
          </View>
        </View>

        <View className="mt-4 flex-row gap-3">
          <View className="flex-1 rounded-2xl border border-border bg-surface-secondary/80 px-3 py-3">
            <View className="mb-2 flex-row items-center gap-1.5">
              <CalendarDays size={14} color={COLORS.brand} strokeWidth={2} />
              <Text className="font-medium text-[11px] text-ink-muted">Daily</Text>
            </View>
            <Text
              className="font-bold text-[18px] leading-6 text-ink-primary"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {dailyLimit > 0 ? formatCurrency(dailyLimit) : 'Not set'}
            </Text>
          </View>

          <View className="flex-1 rounded-2xl border border-border bg-surface-secondary/80 px-3 py-3">
            <View className="mb-2 flex-row items-center gap-1.5">
              <Wallet size={14} color={COLORS.brand} strokeWidth={2} />
              <Text className="font-medium text-[11px] text-ink-muted">Monthly</Text>
            </View>
            <Text
              className="font-bold text-[18px] leading-6 text-ink-primary"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {monthlyLimit > 0 ? formatCurrency(monthlyLimit) : 'Not set'}
            </Text>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const budget = useAppStore((state) => state.budget);
  const monthlyBudgets = useAppStore((state) => state.monthlyBudgets);
  const saveBudget = useAppStore((state) => state.saveBudget);

  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const currentMonthlyLimit = getEffectiveMonthlyLimit(
    monthlyBudgets,
    getLocalMonthPrefix()
  );

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BudgetSettingsFormValues>({
    resolver: zodResolver(budgetSettingsSchema),
    defaultValues: {
      daily_limit: budget ? String(budget.daily_limit) : '',
      monthly_limit: String(currentMonthlyLimit || ''),
    },
  });

  useEffect(() => {
    if (budget) {
      reset({
        daily_limit: String(budget.daily_limit),
        monthly_limit: String(currentMonthlyLimit || ''),
      });
    }
  }, [budget, currentMonthlyLimit, reset]);

  const onSaveBudget = async (values: BudgetSettingsFormValues) => {
    setSaveError(null);
    setSaveSuccess(null);
    setIsSaving(true);

    try {
      await saveBudget({
        daily_limit: Number(values.daily_limit),
        monthly_limit: Number(values.monthly_limit),
      });
      setSaveSuccess('Budget limits saved.');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to save budget settings.';
      setSaveError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const currentDaily = budget?.daily_limit ?? 0;
  const currentMonthly = currentMonthlyLimit;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <KeyboardAvoidingView className="flex-1" behavior="padding">
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ paddingBottom: 40, paddingTop: 8 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row items-start gap-3 pb-4 pt-2">
            <Pressable
              onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}
              className="h-[48px] w-[48px] items-center justify-center rounded-xl border border-border bg-surface-primary active:bg-surface-secondary"
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <ArrowLeft size={20} color={COLORS.textSecondary} strokeWidth={2} />
            </Pressable>
            <View className="flex-1">
              <Text accessibilityRole="header" className="font-bold text-[30px] leading-9 text-ink-primary">
                Settings
              </Text>
              <Text className="mt-1 font-medium text-[14px] leading-5 text-ink-secondary">
                Set daily and monthly spending limits
              </Text>
            </View>
          </View>

          <View className="gap-4">
            <CurrentLimitsCard dailyLimit={currentDaily} monthlyLimit={currentMonthly} />

            <Pressable
              onPress={() => router.push('/savings')}
              className="flex-row items-center justify-between rounded-3xl border border-border bg-surface-primary p-5 active:bg-surface-secondary"
              accessibilityRole="button"
            >
              <View className="flex-row items-center gap-3">
                <PiggyBank size={20} color={COLORS.brandSoft} strokeWidth={1.9} />
                <View>
                  <Text className="font-semibold text-[16px] text-ink-primary">Savings history</Text>
                  <Text className="mt-0.5 font-medium text-[12px] text-ink-muted">See how much you saved each month</Text>
                </View>
              </View>
              <ChevronRight size={18} color={COLORS.textSecondary} strokeWidth={2} />
            </Pressable>

            <View className="rounded-3xl border border-border bg-surface-primary p-5">
              <Text className="font-semibold text-[17px] leading-6 text-ink-primary">
                Edit limits
              </Text>
              <Text className="mt-1 font-sans text-[13px] leading-5 text-ink-secondary">
                The monthly limit applies to this month. Changing it doesn&apos;t affect past months.
              </Text>

              <View className="mt-4 gap-4">
                {saveError ? <FeedbackBanner type="error" message={saveError} /> : null}
                {saveSuccess ? <FeedbackBanner type="success" message={saveSuccess} /> : null}

                <Controller
                  control={control}
                  name="daily_limit"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <AmountInput
                      label="Daily budget"
                      value={value}
                      onChangeText={(text) => {
                        setSaveSuccess(null);
                        onChange(text);
                      }}
                      onBlur={onBlur}
                      placeholder="500"
                      editable={!isSaving}
                      error={errors.daily_limit?.message}
                    />
                  )}
                />

                <Controller
                  control={control}
                  name="monthly_limit"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <AmountInput
                      label="Monthly budget"
                      value={value}
                      onChangeText={(text) => {
                        setSaveSuccess(null);
                        onChange(text);
                      }}
                      onBlur={onBlur}
                      placeholder="15000"
                      editable={!isSaving}
                      error={errors.monthly_limit?.message}
                    />
                  )}
                />

                <PrimaryButton
                  label="Save changes"
                  onPress={handleSubmit(onSaveBudget)}
                  loading={isSaving}
                />
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
