# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

Expense Tracker serves individuals who track their own everyday spending in Indian rupees. They need to record an expense quickly and see how much they have left to spend today and this month.

## Product Purpose

Expense Tracker turns manually recorded expenses into daily and monthly budget balances. A successful session lets someone record a purchase quickly and understand what it means for both limits. Spending history and lending records support later review.

## Positioning

By default, an expense dated today counts toward both the daily and monthly limits. A Home expense can stay in the spending record even when the user chooses to exclude it from budget totals.

## Operating Context

Users set daily and monthly limits in Settings, check balances on the Budget tab, and review or correct past entries in Expenses. They record money lent to others in the separate Lend tab. The Savings screen shows the difference between the limit and spending for completed months with a budget.

## Capabilities and Constraints

- Android is the current product scope.
- Users can add, edit, delete, search, and filter expenses. Expenses are grouped by date and amounts use Indian digit grouping.
- Monthly limits carry forward until the user sets a new one. Savings uses the limit that applied to each completed month.
- The Home category offers a “Counts toward my budget” switch. An excluded Home expense stays in Expenses and Profile spending totals.
- Users sign in with email or Google. Supabase row-level security scopes budgets, expenses, and lending records to the signed-in user.

## Brand Commitments

The app name is Expense Tracker. The configured app icon is [assets/expense-icon.png](assets/expense-icon.png).

## Evidence on Hand

- The [README](README.md) describes the core budgeting and expense workflows. The [Android distribution guide](docs/ANDROID_APK_AND_UPDATES.md) documents APK builds and updates.
- The [budget calculation tests](src/utils/__tests__/budgetCalculations.test.ts) and [database migrations](supabase/migrations/) record current budget and data behavior.

## Product Principles

1. Make routine expense entry quick.
2. Make today's and this month's remaining balances easy to understand as spending changes.
3. Keep spending history useful for review, including Home expenses excluded from budget totals.

## Accessibility & Inclusion

Respect the Android system reduced-motion preference for decorative animation. Give icon-only actions descriptive accessibility labels.
