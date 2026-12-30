# Expense Tracker overview

Expense Tracker is a personal budgeting app for tracking spending in Indian rupees. The main workflow is to set daily and monthly budgets, log purchases as they happen, and check how much is left to spend. Android is the current product focus.

## Using the app

1. **Sign in** with email or Google.
2. **Set your limits** in Settings. Open it from the gear on the Budget tab or from Profile. A monthly limit carries forward until you set a new one.
3. **Record an expense** with **+** on Budget or Expenses. Enter the amount, description, category, and date. For a Home expense, turn off **Counts toward my budget** to keep the entry in your spending history while excluding it from daily and monthly budget calculations.
4. **Check your spending** on Budget. It shows daily and monthly balances, spending charts, and recent expenses that count toward your budget. Use Expenses to search, filter, edit, or delete entries.
5. **Review lending and savings.** Use Lend to record money lent to someone and manage past entries. Open Savings history from Profile or Settings to see how much you were under or over budget for completed months.

## How the code fits together

The app uses TypeScript, React Native, and Expo SDK 58. Expo Router handles navigation, NativeWind handles styling, and Supabase provides authentication, PostgreSQL, and avatar storage.

| Where to look | What it does |
| --- | --- |
| [Routes and screens](src/app/) | Contains the sign-in flow, four bottom tabs (Budget, Expenses, Lend, and Profile), and separate screens for settings, savings, and entry forms. |
| [App store](src/store/useAppStore.ts) | Uses Zustand to hold the session, budgets, expenses, and lending records. It loads data and updates the state that screens read after a successful save or delete. |
| [Services](src/services/) and [Supabase client](src/lib/supabase.ts) | Handle sign-in, profile and avatar updates, and database reads and writes. The client persists native sessions in SecureStore. |
| [Budget calculations](src/utils/budgetCalculations.ts) and [monthly budget logic](src/utils/monthlyBudget.ts) | Calculate spending and remaining balances, apply the budget in effect for each month, and compute savings history. [useBudgetMetrics](src/hooks/useBudgetMetrics.ts) feeds these calculations into the Budget tab. |
| [Form validation](src/schemas/validation.ts) and [UI components](src/components/) | Define Zod schemas for React Hook Form and provide reusable inputs, budget cards, and feedback. |
| [Database migrations](supabase/migrations/) | Define the budget, monthly budget, expense, and lending tables. Row-level security restricts access to each user's own records. |

For example, saving an expense runs through form validation, the Zustand store, and the expense service. After Supabase saves it, the store updates and the Budget and Expenses screens reflect the new entry.

## Run locally

1. Run `npm ci` to install dependencies from the lockfile.
2. Copy [`.env.example`](.env.example) to `.env` and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` for your Supabase project.
3. For a fresh Supabase project, apply all five [database migrations](supabase/migrations/) in numeric order. To enable Google sign-in, follow the provider and redirect setup in the [README](README.md#2-configure-supabase).
4. Run `npm start` to start Expo.

Use `npm run lint`, `npm run typecheck`, and `npm test` to check changes. See the [Android build and update guide](docs/ANDROID_APK_AND_UPDATES.md) for APK distribution and over-the-air updates.
