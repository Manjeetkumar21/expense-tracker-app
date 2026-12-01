# Minimal Personal Expense Tracker

A dark-themed, mobile-first personal expense tracker built with **React Native**, **Expo**, **Expo Router**, **NativeWind**, **Zustand**, and **Supabase**.

Focuses on three core workflows:
1. Set a fixed daily budget.
2. Set a monthly budget.
3. Record, filter, edit, and delete daily expenses.

---

## Tech Stack

- **Framework:** React Native + Expo (SDK 58) + TypeScript
- **Navigation:** Expo Router (`src/app/`)
- **Styling:** NativeWind (Tailwind CSS) with dark fintech palette & Inter font (`@expo-google-fonts/inter`)
- **Icons:** Lucide React Native
- **Backend & Auth:** Supabase (Auth + PostgreSQL + Row Level Security)
- **Session Persistence:** `expo-secure-store` (chunked adapter)
- **State Management:** Zustand
- **Forms & Validation:** React Hook Form + Zod
- **Dates:** `date-fns` + `@react-native-community/datetimepicker`

---

## Project Structure

```text
src/
├── app/
│   ├── (auth)/
│   │   ├── _layout.tsx         # Auth stack
│   │   └── login.tsx           # Sign in & Sign up screen
│   ├── (tabs)/
│   │   ├── _layout.tsx         # Bottom tab navigator (Budget, Expenses, Lend, Settings, Profile)
│   │   ├── index.tsx           # Budget (Home) screen
│   │   ├── expenses.tsx        # Expenses history, search, filters, grouping
│   │   ├── lend.tsx            # Money lent to people: search, filters, grouping
│   │   └── settings.tsx        # Daily/monthly budget config & account logout
│   ├── _layout.tsx             # Root layout, fonts, auth guard, splash screen
│   ├── expense-form.tsx        # Add & Edit Expense modal screen
│   ├── lend-form.tsx           # Add & Edit Lend modal screen
│   └── index.tsx               # Root redirect
├── components/                 # Reusable UI components
├── constants/                  # Color tokens, typography, categories
├── hooks/                      # Budget & filtered expense calculation hooks
├── lib/                        # Supabase client & SecureStore adapter
├── schemas/                    # Zod validation schemas
├── services/                   # Supabase Auth, Budget, and Expense APIs
├── store/                      # Zustand store
├── types/                      # TypeScript entity & input types
└── utils/                      # Budget math, currency & date helpers
supabase/
└── migrations/
    ├── 001_initial_schema.sql  # Tables, indexes, triggers, and RLS policies
    ├── 002_avatars_storage.sql # Avatar storage bucket
    └── 003_home_petrol_and_lends.sql # Home/Petrol categories + lends table
```

---

## Setup Instructions

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard and run the migration script in [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql).
   - Creates `public.budgets` and `public.expenses`
   - Adds indexes on `user_id` and `expense_date`
   - Enables Row Level Security (RLS) so authenticated users can only read/write their own rows
   - Then run [`supabase/migrations/002_avatars_storage.sql`](./supabase/migrations/002_avatars_storage.sql) and [`supabase/migrations/003_home_petrol_and_lends.sql`](./supabase/migrations/003_home_petrol_and_lends.sql) (adds the Home/Petrol categories and the `lends` table)
3. Copy `.env.example` to `.env` and fill in your project credentials (never put the `service_role` key in `.env`):

```bash
cp .env.example .env
```

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

4. Enable **Google** sign-in (Dashboard → **Authentication** → **Providers** → **Google**):
   - Create a **Web application** OAuth client in [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
   - Add **Authorized redirect URI**: `https://<your-project-ref>.supabase.co/auth/v1/callback` (Project Settings → API → Project URL).
   - Paste the Google **Client ID** and **Client Secret** into the Supabase Google provider and turn the provider on.
5. **Authentication → URL Configuration**:
   - **Site URL**: use `expense-tracker://google-auth` while testing on a phone (avoid `http://localhost:3000` — phones cannot open that after OAuth).
   - **Redirect URLs** (add every line that applies):
     - `exp://**` — **required for Expo Go** on a physical device or emulator
     - `expense-tracker://google-auth` — development build / production APK
     - `http://localhost:8081/**` — only for `npx expo start --web` on your computer (not Expo Go on mobile)

### 3. Run the app

```bash
# Start Expo dev server
npx expo start

# Or launch directly on Android
npx expo start --android
```

> **Note:** If you use native modules beyond Expo Go's bundled set or want a standalone Android test build, create a development build via `npx expo run:android` or `npx eas-cli@latest build --profile development`.

---

## Android APK & over-the-air updates

Install once with **EAS Build** (APK), then ship fixes with **`eas update`** without sending a new file from your laptop.

Full step-by-step: [docs/ANDROID_APK_AND_UPDATES.md](docs/ANDROID_APK_AND_UPDATES.md)

```bash
npm install -g eas-cli
eas login
npx eas-cli@latest init
npm run eas:configure
npm run build:apk        # first install
npm run update:push      # later changes (JS/UI)
```

---

## Verification Commands

```bash
# Typecheck
npx tsc --noEmit

# Lint
npx expo lint

# Run business logic unit tests
npm test
```
