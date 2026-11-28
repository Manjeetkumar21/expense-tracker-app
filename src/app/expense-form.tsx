import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react-native';
import { CATEGORIES } from '@/constants/categories';
import { COLORS } from '@/constants/theme';
import { ExpenseFormValues, expenseSchema } from '@/schemas/validation';
import { useAppStore } from '@/store/useAppStore';
import { getLocalDateString } from '@/utils/date';
import { AmountInput } from '@/components/AmountInput';
import { CategoryIcon } from '@/components/CategoryIcon';
import { DatePickerField } from '@/components/DatePickerField';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { TextField } from '@/components/TextField';

export default function ExpenseFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const expenseId = typeof params.id === 'string' ? params.id : undefined;

  const expenses = useAppStore((state) => state.expenses);
  const addExpense = useAppStore((state) => state.addExpense);
  const editExpense = useAppStore((state) => state.editExpense);
  const loadUserData = useAppStore((state) => state.loadUserData);

  const existingExpense = useMemo(
    () => (expenseId ? expenses.find((item) => item.id === expenseId) : undefined),
    [expenseId, expenses]
  );

  const isEditMode = Boolean(existingExpense);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      amount: existingExpense ? String(existingExpense.amount) : '',
      description: existingExpense ? existingExpense.description : '',
      category: existingExpense ? existingExpense.category : 'Food',
      expense_date: existingExpense
        ? existingExpense.expense_date
        : getLocalDateString(),
    },
  });

  useEffect(() => {
    if (existingExpense) {
      reset({
        amount: String(existingExpense.amount),
        description: existingExpense.description,
        category: existingExpense.category,
        expense_date: existingExpense.expense_date,
      });
    }
  }, [existingExpense, reset]);

  const onSubmit = async (values: ExpenseFormValues) => {
    setSubmitError(null);
    setSubmitSuccess(null);
    setIsSaving(true);

    try {
      const payload = {
        amount: Number(values.amount),
        description: values.description.trim(),
        category: values.category,
        expense_date: values.expense_date,
      };

      if (isEditMode && existingExpense) {
        await editExpense(existingExpense.id, payload);
        setSubmitSuccess('Expense updated.');
      } else {
        await addExpense(payload);
        setSubmitSuccess('Expense saved.');
      }

      // Immediately refresh calculations from backend in the background
      void loadUserData({ silent: true });

      setTimeout(() => {
        router.back();
      }, 250);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to save expense.';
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
            {isEditMode ? 'Edit Expense' : 'Add Expense'}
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
            {submitError ? (
              <FeedbackBanner type="error" message={submitError} />
            ) : null}

            {submitSuccess ? (
              <FeedbackBanner type="success" message={submitSuccess} />
            ) : null}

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
                  autoFocus={!isEditMode}
                  editable={!isSaving}
                  error={errors.amount?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label="Description"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="Coffee, metro ticket, groceries..."
                  autoCapitalize="sentences"
                  maxLength={120}
                  editable={!isSaving}
                  error={errors.description?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="category"
              render={({ field: { onChange, value } }) => (
                <View>
                  <Text className="mb-2.5 font-medium text-[13px] text-ink-secondary">
                    Category
                  </Text>
                  <View className="flex-row flex-wrap gap-2.5">
                    {CATEGORIES.map((item) => {
                      const active = value === item.id;
                      return (
                        <Pressable
                          key={item.id}
                          onPress={() => onChange(item.id)}
                          disabled={isSaving}
                          className={`flex-row items-center gap-2 rounded-xl border px-3.5 py-2.5 ${
                            active
                              ? 'border-brand bg-brand'
                              : 'border-border bg-surface-primary'
                          }`}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                        >
                          <CategoryIcon
                            category={item.id}
                            size={18}
                            active={active}
                            showBackground={false}
                          />
                          <Text
                            className={`font-medium text-[14px] ${
                              active ? 'text-bg' : 'text-ink-primary'
                            }`}
                          >
                            {item.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {errors.category?.message ? (
                    <Text className="mt-1.5 font-medium text-[12px] text-danger">
                      {errors.category.message}
                    </Text>
                  ) : null}
                </View>
              )}
            />

            <Controller
              control={control}
              name="expense_date"
              render={({ field: { onChange, value } }) => (
                <DatePickerField
                  label="Date"
                  value={value}
                  onChange={onChange}
                  error={errors.expense_date?.message}
                />
              )}
            />

            <View className="mt-2 gap-3">
              <PrimaryButton
                label={isEditMode ? 'Update Expense' : 'Save Expense'}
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
