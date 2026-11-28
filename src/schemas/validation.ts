import { z } from 'zod';
import { EXPENSE_CATEGORIES } from '@/types/database';

export const authSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email address'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters'),
});

export type AuthFormValues = z.infer<typeof authSchema>;

export const profileNameSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(1, 'Enter your name')
    .max(80, 'Name is too long'),
});

export type ProfileNameFormValues = z.infer<typeof profileNameSchema>;

export const emailFormSchema = authSchema.extend({
  full_name: z
    .string()
    .trim()
    .max(80, 'Name is too long')
    .optional(),
});

export const signUpSchema = emailFormSchema.extend({
  full_name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(80, 'Name is too long'),
});

export type SignUpFormValues = z.infer<typeof signUpSchema>;
export type EmailAuthFormValues = z.infer<typeof emailFormSchema>;

export const expenseSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, 'Enter an amount')
    .refine((val) => {
      const parsed = Number(val);
      return Number.isFinite(parsed) && parsed > 0;
    }, 'Amount must be greater than 0')
    .refine((val) => {
      const parsed = Number(val);
      return parsed <= 10000000;
    }, 'Amount is too large'),
  description: z
    .string()
    .trim()
    .min(1, 'Enter a description')
    .max(120, 'Description must be 120 characters or less'),
  category: z.enum(EXPENSE_CATEGORIES),
  expense_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid date'),
});

export type ExpenseFormValues = z.infer<typeof expenseSchema>;

export const budgetSettingsSchema = z.object({
  daily_limit: z
    .string()
    .trim()
    .min(1, 'Enter a daily budget')
    .refine((val) => {
      const parsed = Number(val);
      return Number.isFinite(parsed) && parsed >= 0;
    }, 'Daily budget must be 0 or greater')
    .refine((val) => {
      const parsed = Number(val);
      return parsed <= 100000000;
    }, 'Daily budget is too large'),
  monthly_limit: z
    .string()
    .trim()
    .min(1, 'Enter a monthly budget')
    .refine((val) => {
      const parsed = Number(val);
      return Number.isFinite(parsed) && parsed >= 0;
    }, 'Monthly budget must be 0 or greater')
    .refine((val) => {
      const parsed = Number(val);
      return parsed <= 1000000000;
    }, 'Monthly budget is too large'),
});

export type BudgetSettingsFormValues = z.infer<typeof budgetSettingsSchema>;
