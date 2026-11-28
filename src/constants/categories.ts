import { EXPENSE_CATEGORIES, ExpenseCategory } from '@/types/database';

export interface CategoryMeta {
  id: ExpenseCategory;
  label: string;
}

export const CATEGORIES: CategoryMeta[] = EXPENSE_CATEGORIES.map((category) => ({
  id: category,
  label: category,
}));
