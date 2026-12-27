<p align="center">
  <img src="https://evwoeoshvsjpazonsfms.supabase.co/storage/v1/object/public/Spendly%20logo/spendly.png" alt="Spendly Logo" width="96" />
</p>

<h1 align="center">Spendly</h1>

<p align="center"><strong>Track your spending. Own your savings.</strong></p>

Spendly is an AI-powered personal finance and expense-tracking mobile application built with **React Native**, **Expo SDK 58**, **NativeWind v4 (Tailwind CSS)**, **Clerk**, **Supabase**, and **Google Gemini API**. Designed with a unified Light/Dark design system, Spendly delivers real-time net-worth tracking across accounts, smart monthly budgeting, multimodal transaction capture (AI receipt scanning and voice entry), conversational AI insights, and automated Supabase email alerts & weekly coaching tips.

---

## ✨ Features

### 🌓 Adaptive Theming & Design System

- **Smart System Tracking**: Automatically synchronizes with your device's light or dark mode.
- **3-Way Appearance Toggle**: Switch between **Light**, **Dark**, and **System** mode anytime, persisted via `expo-secure-store`.
- **Dual-Layer Color Architecture**: Powered by **NativeWind v4** HSL CSS variables in `global.css` paired with matching JavaScript color tokens in `lib/theme.ts` for icons, charts, calendars, and native tab bars.

### 🔐 Clerk Authentication & Supabase Synchronization

- **User Authentication & Profile Photo Upload**: Integrated with [Clerk](https://clerk.com/) (`@clerk/expo`) featuring sign-in, sign-up, email verification, avatar cropping & upload (`expo-image-picker`), sign out, and permanent account deletion.
- **Seamless Database Sync**: Automatic user profile upsert and default cash account provisioning (`hooks/useUserSync.ts`) upon first authentication.
- **Clerk-Authenticated Supabase Client**: Signs all Supabase REST and RPC calls with Clerk JWT tokens for PostgreSQL Row-Level Security (`auth.jwt()->>'sub'`).

### 🌍 Multi-Currency & Atomic Onboarding

- **160+ ISO-4217 Currencies**: Searchable currency modal powered by `currency-codes` and `currency-symbol-map` across both Onboarding and Profile Preferences.
- **Atomic Setup via PostgreSQL RPC**: Configures primary currency, creates the default `Cash` account, and records optional starting balances atomically in `supabase/complete_onboarding.sql`.

### 📊 Real-Time Financial Dashboard (`Home`)

- **Consolidated Net Worth**: Aggregates balances across Cash, Bank, Savings, and Credit Card accounts with monthly inflow/outflow and quick-action shortcuts (`AI Receipt Scan`, `Voice Entry`, `Manual Entry`).
- **Smart Monthly Budget**: Progress bar, daily safe-spend allowance, high-pace / overspend warnings, and month-rollover review prompts with a 1-tap suggested target inside `BudgetModal`.
- **Compact Spending by Category**: Side-by-side donut chart (`react-native-gifted-charts`) and category breakdown with a shared **Time Range Selector** (`All time`, `Year + Month grid`, or `Specific day`).

### 📈 Transaction History, Analytics & Export (`Transactions`)

- **Search & Account Filtering**: Instant text search, account chips, **Current Balance** summary card for the selected account, and an `All / Income / Expense` segmented filter bar.
- **Interactive Income & Expense Chart**: Compact daily or all-time monthly bar chart with Peak/Average stats and the shared `TimeRangeModal` (`All time`, `Month`, or `Specific day`).
- **CSV Export & Swipe-to-Delete**: Export the last 30 days of transactions to CSV via `expo-file-system` and `expo-sharing`, or swipe rows to delete with automatic account balance reversal.

### 🤖 Multimodal AI Transaction Logging & Assistant

- **Google Gemini (`gemini-3.1-flash-lite`) Integration**:
  - 📸 **AI Receipt Scan**: Full-screen camera viewfinder with torch toggle, animated scan overlay, and gallery picker (`expo-camera` + `expo-image-picker`) extracting amount, category, merchant, and date.
  - 🎙️ **AI Voice Log**: Bottom-sheet voice recorder (`expo-audio`) with animated equalizer bars and natural-language transcription.
  - 🔍 **Searchable Category Dropdown & Numeric Input**: Filter categories by name, require explicit category selection (`"Choose where you spent"` / `"Choose income source"`), and enforce numeric-only amounts.
  - 💬 **AI Financial Assistant**: Conversational advisor reading live account balances, monthly totals, 30-day category spending, and monthly budget status.

### 📬 Automated Supabase Edge Functions (`supabase/functions/`)

- **`check-budget-alerts`**: Scheduled daily check that emails users via [Resend](https://resend.com/) when monthly spending crosses `80%` or `100%` of their budget (once per threshold per calendar month).
- **`weekly-tips`**: Scheduled weekly recap emailing 7-day income/expense totals, top categories, and personalized Gemini AI savings tips.

---

## 🚀 Tech Stack

| Domain                 | Technology                                                                                                                           | Version                 | Description                                             |
| :--------------------- | :----------------------------------------------------------------------------------------------------------------------------------- | :---------------------- | :------------------------------------------------------ |
| **Framework**          | [Expo](https://expo.dev/)                                                                                                            | `^58.0.0` (SDK 58)      | Universal React Native app framework and tooling        |
| **Mobile Core**        | [React Native](https://reactnative.dev/)                                                                                             | `0.88.0`                | Cross-platform native mobile framework                  |
| **UI Library**         | [React](https://react.dev/)                                                                                                          | `19.3.0`                | Declarative UI component library                        |
| **Language**           | [TypeScript](https://www.typescriptlang.org/)                                                                                        | `~6.0.3`                | Strict type checking across app code                    |
| **Navigation**         | [Expo Router](https://docs.expo.dev/router/introduction/)                                                                            | `~58.0.27`              | File-based routing with `expo-router/native-tabs`       |
| **Styling**            | [NativeWind](https://www.nativewind.dev/) / [Tailwind CSS](https://tailwindcss.com/)                                                 | `v4` / `^3.4.0`         | Utility-first styling engine for React Native           |
| **Authentication**     | [Clerk](https://clerk.com/)                                                                                                          | `^4.14.5`               | Auth, session management, avatars, and JWT issuing      |
| **Backend & Edge**     | [Supabase](https://supabase.com/)                                                                                                    | `^2.119.0`              | PostgreSQL, RLS, RPC functions & Deno Edge Functions    |
| **Server State**       | [TanStack React Query](https://tanstack.com/query/latest)                                                                            | `^5.106.1`              | Server state caching, queries & invalidations           |
| **Client State**       | [Zustand](https://github.com/pmndrs/zustand)                                                                                         | `^5.0.16`               | Global currency, onboarding & sync state                |
| **AI Models**          | [Google Gemini API](https://ai.google.dev/)                                                                                          | `gemini-3.1-flash-lite` | Receipt vision, voice transcription, chat & weekly tips |
| **Email Delivery**     | [Resend](https://resend.com/)                                                                                                        | REST API                | Transactional budget alert & weekly tip emails          |
| **Charts & Dates**     | [Gifted Charts](https://gifted-charts.vercel.app/) / [UI Datepicker](https://github.com/farhoudshapouran/react-native-ui-datepicker) | `^1.4.81` / `^3.3.0`    | Donut/bar visualizations and themed calendar picker     |
| **Camera & Audio**     | `expo-camera`, `expo-image-picker`, `expo-audio`                                                                                     | `~58.0.x`               | Receipt photography, avatar upload & voice recording    |
| **Forms & Validation** | [React Hook Form](https://react-hook-form.com/) / [Zod](https://zod.dev/)                                                            | `^7.91.0` / `^4.6.7`    | Type-safe form state and schema validation              |
| **Export & Storage**   | `expo-file-system`, `expo-sharing`, `expo-secure-store`                                                                              | `~58.0.x`               | CSV export, native share sheet & encrypted persistence  |

---

## 📁 Project Structure

```text
Spendly/
├── app/                                # Expo Router file-based route hierarchy
│   ├── (auth)/                         # Unauthenticated route group
│   │   ├── _layout.tsx                 # Auth stack layout
│   │   ├── sign_in.tsx                 # Sign-in screen with form validation
│   │   └── sign_up.tsx                 # Sign-up & email verification flow
│   ├── (root)/                         # Authenticated application group
│   │   ├── (tabs)/                     # Native bottom tab navigation
│   │   │   ├── _layout.tsx             # NativeTabs layout (SF Symbols & Material icons)
│   │   │   ├── index.tsx               # Home dashboard, smart budget & category breakdown
│   │   │   ├── transactions.tsx        # Balance, chart, filters, CSV export & history
│   │   │   ├── add-transaction.tsx     # Manual, Receipt Scan & Voice transaction entry
│   │   │   ├── assistant.tsx           # Conversational AI financial assistant
│   │   │   └── profile.tsx             # User profile, accounts, preferences & actions
│   │   ├── _layout.tsx                 # Authenticated guard & user sync coordinator
│   │   └── onboarding.tsx              # First-launch currency & starting cash setup
│   └── _layout.tsx                     # Root layout (Clerk, QueryClient, Theme & SafeArea)
├── assets/                             # App icon, adaptive icon, favicon & splash screen
├── components/                         # Modular UI components
│   ├── add-transaction/                # Add Transaction screen components
│   │   ├── AIActionCard.tsx            # Animated shimmer gradient AI shortcut card
│   │   ├── CalendarPicker.tsx          # Theme-aware single-date calendar picker
│   │   ├── GradientIconButton.tsx      # Circular gradient icon CTA button
│   │   ├── PillGroup.tsx               # Scrollable / wrapped selection pills
│   │   ├── ReceiptScannerModal.tsx     # Camera viewfinder, torch, scan line & gallery picker
│   │   └── VoiceRecorderModal.tsx      # Bottom sheet voice recorder with live waveform
│   ├── home/                           # Home tab components
│   │   ├── BudgetModal.tsx             # Monthly budget modal with last-month suggestion
│   │   └── TransactionRow.tsx          # Swipeable transaction row with category badge
│   ├── profile/                        # Profile tab components
│   │   ├── AccountModal.tsx            # Create, edit, set-default & delete account sheet
│   │   ├── AccountsSection.tsx         # Live accounts list linking to account expenses
│   │   ├── PreferencesSection.tsx      # Currency modal, biometric toggle & theme switcher
│   │   ├── ProfileRow.tsx              # Standardized profile row with optional edit button
│   │   ├── ProfileSection.tsx          # Section container with header
│   │   ├── ProfileUserCard.tsx         # Clerk user card with avatar upload & initials
│   │   ├── UserActionsSection.tsx      # Sign out & permanent account deletion
│   │   └── index.ts                    # Barrel export for profile components
│   ├── transactions/                   # Transactions tab components
│   │   ├── DailyChartCard.tsx          # Compact daily/monthly bar chart & stats card
│   │   └── TransactionsFilters.tsx     # Search bar, account chips & type filter bar
│   ├── ui/
│   │   └── InputField.tsx              # Styled form input with icon & validation feedback
│   ├── CurrencyPicker.tsx              # Currency card & searchable CurrencyPickerModal
│   ├── FormSheetModal.tsx              # Reusable themed bottom sheet modal & form helpers
│   ├── SectionHeader.tsx               # Section heading with right action slot
│   ├── ThemeToggle.tsx                 # 3-way Light / Dark / System theme control
│   └── TimeRangeModal.tsx              # Shared All-time / Year-Month / Specific-day picker
├── constants/
│   ├── categories.ts                   # 21 income & expense categories (icons & colors)
│   └── theme.ts                        # Gradient & raw hex color constants
├── hooks/
│   ├── mutation/
│   │   ├── useAccountMutations.ts      # Create, update, delete & set-default mutations
│   │   ├── useBudgetMutations.ts       # Upsert monthly budget mutation
│   │   └── useTransactionMutations.ts  # Create & delete transaction mutations
│   ├── queries/
│   │   ├── useAccountsQuery.ts         # Accounts React Query hook
│   │   ├── useBudgetQuery.ts           # Budget React Query hook
│   │   └── useTransactionsQuery.ts     # Filterable transactions React Query hook
│   ├── useSupabase.ts                  # Clerk JWT-authenticated Supabase client hook
│   └── useUserSync.ts                  # Clerk-to-Supabase user & default account sync
├── lib/
│   ├── query/
│   │   ├── client.ts                   # Configured TanStack QueryClient
│   │   └── keys.ts                     # Query key factories
│   ├── schemas/
│   │   ├── auth.ts                     # Sign-in & sign-up Zod schemas
│   │   ├── onboarding.ts               # Onboarding starting-balance Zod schema
│   │   └── transaction.ts              # Transaction form Zod schema
│   ├── services/
│   │   ├── accounts.ts                 # Accounts CRUD & default account service
│   │   ├── assistant.ts                # Gemini contextual financial assistant service
│   │   ├── budgets.ts                  # Budget query & upsert service
│   │   ├── extractTransaction.ts       # Gemini receipt & voice structured extraction
│   │   └── transactions.ts             # Transactions CRUD & balance update service
│   ├── utils/
│   │   ├── exportTransactions.ts       # 30-day CSV generator & native share trigger
│   │   └── utils.ts                    # Currency formatting & time-of-day greeting
│   ├── supabase.ts                     # Supabase client & Clerk JWT factory
│   └── theme.ts                        # ThemeProvider, tokens, SecureStore persistence
├── scripts/
│   └── patch-css-interop.js            # Postinstall patch for NativeWind compatibility
├── store/
│   └── userStore.ts                    # Zustand store (currency, onboarding, syncError)
├── supabase/                           # Supabase CLI config, SQL RPC & Edge Functions
│   ├── functions/
│   │   ├── _shared/
│   │   │   ├── deno.d.ts               # Deno ambient types for editor support
│   │   │   ├── emailLayout.ts          # Spendly HTML email template, escapeHtml & formatMoney
│   │   │   ├── resend.ts               # Resend transactional email client
│   │   │   └── supabaseAdmin.ts        # Service-role Supabase admin client
│   │   ├── check-budget-alerts/
│   │   │   └── index.ts                # Daily 80% / 100% budget alert Edge Function
│   │   └── weekly-tips/
│   │       └── index.ts                # Weekly Gemini financial tips Edge Function
│   ├── complete_onboarding.sql         # Atomic onboarding RPC & unique default index
│   ├── config.jsonc                    # Supabase project configuration
│   └── README.md                       # Edge Functions deployment & secrets guide
├── types/
│   ├── account.ts                      # Account & AccountType definitions
│   ├── budget.ts                       # Budget definitions
│   ├── index.ts                        # Types barrel export
│   └── transaction.ts                  # Transaction & ExtractedTransaction types
├── app.json                            # Expo manifest & native plugins
├── babel.config.js                     # Babel & NativeWind plugin configuration
├── eslint.config.js                    # Flat ESLint configuration
├── global.css                          # Tailwind CSS variables (:root & .dark:root)
├── metro.config.js                     # Metro bundler config with NativeWind
├── package.json                        # Dependencies & scripts
├── prettier.config.js                  # Prettier & Tailwind plugin config
├── tailwind.config.js                  # Tailwind theme tokens
└── tsconfig.json                       # TypeScript compiler configuration
```

---

## 🗄️ Database Architecture & Edge Functions

Spendly uses Supabase (PostgreSQL) with Row-Level Security (`auth.jwt()->>'sub'`) across all tables:

```mermaid
erDiagram
    users ||--o{ accounts : "owns"
    users ||--o{ budgets : "sets"
    users ||--o{ transactions : "logs"
    accounts ||--o{ transactions : "contains"

    users {
        text clerk_id PK
        text email
        text name
        text image_url
        text currency
        timestamp created_at
    }

    accounts {
        uuid id PK
        text user_id FK
        text name
        text type
        numeric balance
        boolean is_default
        timestamp created_at
    }

    budgets {
        uuid id PK
        text user_id FK
        numeric amount
        timestamp last_alert_sent
        integer last_alert_threshold
        timestamp created_at
        timestamp updated_at
    }

    transactions {
        uuid id PK
        text user_id FK
        uuid account_id FK
        text type
        numeric amount
        text category
        text description
        timestamp date
        text status
        text input_method
        text voice_transcript
        boolean is_flagged
        text flag_reason
        timestamp created_at
        timestamp updated_at
    }
```

### SQL Setup (`supabase/complete_onboarding.sql`)

Run `supabase/complete_onboarding.sql` in your Supabase SQL Editor to:

- Enforce one default account per user (`accounts_one_default_per_user`).
- Create the `complete_onboarding(p_currency, p_starting_balance)` atomic RPC function.

### Edge Functions (`supabase/functions/`)

See [`supabase/README.md`](file:///c:/Users/Asus/OneDrive/Documents/All%20Codes/React%20Native/Spendly/supabase/README.md) for setting secrets (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `GEMINI_API_KEY`, optional `EMAIL_LOGO_URL`) and deploying `check-budget-alerts` and `weekly-tips`.

---

## ⚙️ Environment Variables

Create a `.env` file in the root directory:

```env
# Clerk Authentication
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_key_here

# Supabase Project
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=your_supabase_anon_public_key_here

# Google Gemini AI
EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here
```

---

## 🛠️ Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure `.env`** with your Clerk, Supabase, and Gemini API keys.
3. **Run SQL setup**: Execute [`supabase/complete_onboarding.sql`](file:///c:/Users/Asus/OneDrive/Documents/All%20Codes/React%20Native/Spendly/supabase/complete_onboarding.sql) in the Supabase SQL Editor.
4. **Start the development server**:
   ```bash
   npx expo start -c
   ```
   Press `a` for Android, `i` for iOS, or `w` for Web.

---

## 📜 Available Scripts

| Script     | Command                                  | Purpose                                              |
| :--------- | :--------------------------------------- | :--------------------------------------------------- |
| `start`    | `expo start`                             | Starts the interactive Expo Metro development server |
| `android`  | `expo start --android`                   | Launches on Android emulator or connected device     |
| `ios`      | `expo start --ios`                       | Launches on iOS simulator                            |
| `web`      | `expo start --web`                       | Starts the app in a browser                          |
| `lint`     | `eslint . && prettier -c ...`            | Checks lint rules and Prettier formatting            |
| `format`   | `eslint . --fix && prettier ... --write` | Auto-fixes lint issues and formats code              |
| `prebuild` | `expo prebuild`                          | Generates native `android/` and `ios/` directories   |

---

## 📄 License

This project is private and proprietary. All rights reserved.
