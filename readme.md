# Spendly 💸

> **Track your spending. Own your savings.**

Spendly is an AI-powered, high-performance personal finance and expense-tracking mobile application built with **React Native**, **Expo SDK 58**, **NativeWind v4 (Tailwind CSS)**, **Supabase**, and **Google Gemini API**. Designed with a modern, responsive aesthetic, Spendly delivers real-time net-worth tracking, intelligent budgeting, multimodal transaction capture (receipt scanning and voice entry), conversational AI insights, and seamless automatic dark/light theme switching.

---

## ✨ Features

### 🌓 Adaptive Theming & Design System

- **Smart System Tracking**: Automatically synchronizes with your device's light or dark mode.
- **3-Way Appearance Toggle**: Switch between **Light**, **Dark**, and **System** mode at any time, persisted on-device via `expo-secure-store`.
- **Dual-Layer Color Architecture**: Powered by **NativeWind v4** HSL CSS variables in `global.css` paired with native JavaScript color tokens in `lib/theme.ts` for styling SVG charts, status bars, and icons.

### 🔐 Clerk Authentication & Supabase Synchronization

- **Robust User Authentication**: Integrated with [Clerk](https://clerk.com/) (`@clerk/expo`) supporting passwordless email verification, sign-in, and sign-up flows.
- **Seamless Database Sync**: Automatic user profile upsert and default cash account provisioning (`hooks/useUserSync.ts`) immediately upon first authentication.
- **Clerk-Authenticated Supabase Client**: Signs all Supabase REST & RPC requests with Clerk JWT tokens for secure Row-Level Security (`auth.jwt()->>'sub'`).

### 🌍 Multi-Currency & Atomic Onboarding

- **160+ ISO-4217 Currencies**: Searchable currency selector supporting global fiat currencies and native symbols.
- **Atomic Setup via PostgreSQL RPC**: Configures primary currency, creates default accounts, and records starting balances atomically in a single PostgreSQL transaction (`complete_onboarding.sql`).

### 📊 Real-Time Financial Dashboard

- **Consolidated Net Worth**: Aggregates balances across Cash, Bank, Savings, and Credit Card accounts.
- **Monthly Inflow & Outflow**: Highlights monthly income versus expenditures with visual indicators.
- **Budget Target Progress Bar**: Track monthly spending limits with percentage-based progress, remaining budget calculations, and dynamic alert controls.
- **Category Spending Visualization**: Interactive breakdown of expenditures using `react-native-gifted-charts`.

### 📈 Transaction History & Export

- **Smart Filtering & Search**: Filter transactions by timeframe (All, Income, Expense), specific accounts, and instant text search by category or description.
- **Daily Trend Analytics**: Dual-column daily income vs. expense bar chart for current-month spending analysis.
- **CSV Data Export**: One-tap export of transaction history to CSV, shared directly via native share sheets using `expo-file-system` and `expo-sharing`.
- **Atomic Deletion**: Swipe-to-delete or tap-to-remove transactions with immediate balance reversion.

### 🤖 Multimodal AI Financial Capabilities

- **Google Gemini 3.1 Flash Lite Integration**:
  - 📸 **AI Receipt Scan**: Vision-powered expense extraction from camera or photo library photos (automatically detects amount, merchant, date, and category).
  - 🎙️ **Voice Note Entry**: Natural-language transaction transcription that parses amounts, dates, and spending categories from audio notes.
  - 💬 **AI Financial Assistant**: In-app conversational finance advisor with context-aware access to 30-day transaction history, budget limits, and category metrics.

### ⚡ TanStack React Query v5 State Management

- **Optimized Caching & Invalidation**: Instant UI updates, background data synchronization, query deduplication, and resilient error retry policies (`lib/query/client.ts`).

---

## 🚀 Tech Stack

| Domain                      | Technology                                                                                                                                | Version                 | Description                                                     |
| :-------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------- | :---------------------- | :-------------------------------------------------------------- |
| **Framework**               | [Expo](https://expo.dev/)                                                                                                                 | `^58.0.0` (SDK 58)      | Universal React native app framework and tooling                |
| **Mobile Core**             | [React Native](https://reactnative.dev/)                                                                                                  | `0.88.0`                | Cross-platform native application framework                     |
| **UI Library**              | [React](https://react.dev/)                                                                                                               | `19.3.0`                | Declarative UI component library                                |
| **Language**                | [TypeScript](https://www.typescriptlang.org/)                                                                                             | `~6.0.3`                | Type-safe JavaScript application code                           |
| **Navigation**              | [Expo Router](https://docs.expo.dev/router/introduction/)                                                                                 | `~58.0.27`              | File-based routing with `expo-router/native-tabs`               |
| **Styling**                 | [NativeWind](https://www.nativewind.dev/) / [Tailwind CSS](https://tailwindcss.com/)                                                      | `v4` / `^3.4.0`         | Utility-first styling engine for React Native                   |
| **Authentication**          | [Clerk](https://clerk.com/)                                                                                                               | `^4.14.5`               | User authentication, session management, and JWT issuing        |
| **Database & Auth**         | [Supabase](https://supabase.com/)                                                                                                         | `^2.119.0`              | PostgreSQL database, Row Level Security, and RPC functions      |
| **Server State**            | [TanStack React Query](https://tanstack.com/query/latest)                                                                                 | `^5.106.1`              | Asynchronous state management and caching layer                 |
| **Client State**            | [Zustand](https://github.com/pmndrs/zustand)                                                                                              | `^5.0.16`               | Lightweight reactive store for preferences and sync state       |
| **Artificial Intelligence** | [Google Gemini API](https://ai.google.dev/)                                                                                               | `gemini-3.1-flash-lite` | Multimodal receipt vision, voice transcription & chat assistant |
| **Data Visualization**      | [React Native Gifted Charts](https://gifted-charts.vercel.app/)                                                                           | `^1.4.81`               | Interactive mobile bar charts and pie charts                    |
| **Forms & Validation**      | [React Hook Form](https://react-hook-form.com/) / [Zod](https://zod.dev/)                                                                 | `^7.91.0` / `^4.6.7`    | Type-safe form validation and schema definitions                |
| **File & Share**            | [Expo File System](https://docs.expo.dev/versions/latest/sdk/filesystem/) & [Sharing](https://docs.expo.dev/versions/latest/sdk/sharing/) | `~58.0.13` / `~58.0.23` | Native CSV generation and system sharing integration            |
| **Security Storage**        | [Expo Secure Store](https://docs.expo.dev/versions/latest/sdk/securestore/)                                                               | `~58.0.2`               | Encrypted key-value storage for theme & session persistence     |
| **Icons**                   | [Lucide React Native](https://lucide.dev/) / [Expo Vector Icons](https://icons.expo.fyi/)                                                 | `^1.68.0` / `^15.0.2`   | Clean vector iconography across all screens                     |

---

## 📁 Project Structure

```text
Spendly/
├── app/                                # Expo Router file-based route hierarchy
│   ├── (auth)/                         # Unauthenticated route group
│   │   ├── _layout.tsx                 # Authentication stack layout
│   │   ├── sign_in.tsx                 # Sign-in screen with form validation
│   │   └── sign_up.tsx                 # Sign-up & email verification flow
│   ├── (root)/                         # Authenticated application group
│   │   ├── (tabs)/                     # Native bottom tab navigation
│   │   │   ├── _layout.tsx             # NativeTabs layout (SF Symbols & Material icons)
│   │   │   ├── index.tsx               # Home / Financial overview dashboard
│   │   │   ├── transactions.tsx        # Transaction history, search, chart & CSV export
│   │   │   ├── add-transaction.tsx     # Add transaction (Manual, Receipt Scan, Voice)
│   │   │   ├── assistant.tsx           # AI conversational financial assistant
│   │   │   └── profile.tsx             # User profile, accounts, theme & actions
│   │   ├── _layout.tsx                 # Root authenticated guard & sync coordinator
│   │   └── onboarding.tsx              # First-launch currency & balance setup screen
│   └── _layout.tsx                     # Root app layout (Clerk, Query, Theme & Safe Area)
├── assets/                             # App branding, adaptive icons, and splash screens
├── components/                         # Modular reusable UI components
│   ├── home/                           # Home dashboard components
│   │   ├── BudgetModal.tsx             # Monthly budget configuration modal
│   │   └── TransactionRow.tsx          # Formatted transaction item with category badges
│   ├── profile/                        # Modular profile screen subcomponents
│   │   ├── AccountsSection.tsx         # Account balances & management list
│   │   ├── PreferencesSection.tsx      # Currency & 3-way theme controls
│   │   ├── ProfileRow.tsx              # Standardized row item for profile lists
│   │   ├── ProfileSection.tsx          # Card container with title header
│   │   ├── ProfileUserCard.tsx         # User avatar, name, and email header card
│   │   ├── UserActionsSection.tsx      # Sign out & destructive account deletion
│   │   └── index.ts                    # Profile component barrel export
│   ├── transactions/                   # Transaction list & analytics components
│   │   ├── DailyChartCard.tsx          # Current month daily income vs. expense bar chart
│   │   └── TransactionsFilters.tsx     # Type & account filter pills
│   ├── ui/                             # Base design system inputs
│   │   └── InputField.tsx              # Input container with icons & error labels
│   ├── AppHeader.tsx                   # Top navigation header component
│   ├── CurrencyPicker.tsx              # Searchable modal picker with 160+ ISO currencies
│   ├── FormSheetModal.tsx              # Reusable modal sheet wrapper
│   ├── SectionHeader.tsx               # Section title with optional action link
│   └── ThemeToggle.tsx                 # 3-way segmented theme selector (Light/Dark/System)
├── constants/                          # Global static configurations
│   ├── categories.ts                   # 20 income/expense categories with icons & colors
│   └── theme.ts                        # Theme color definitions and typography
├── hooks/                              # Custom React & React Query hooks
│   ├── mutation/                       # TanStack Query mutations
│   │   ├── useBudgetMutations.ts       # Budget upsert mutation with cache invalidation
│   │   └── useTransactionMutations.ts  # Create/delete transaction mutations
│   ├── queries/                        # TanStack Query queries
│   │   ├── useAccountsQuery.ts         # User financial accounts query
│   │   ├── useBudgetQuery.ts           # Monthly budget query
│   │   └── useTransactionsQuery.ts     # Filterable transactions query
│   ├── useSupabase.ts                  # Clerk JWT-authenticated Supabase client hook
│   └── useUserSync.ts                  # Background Supabase user & default account sync
├── lib/                                # Business logic, API services, and utilities
│   ├── query/                          # TanStack Query client & query key factories
│   │   ├── client.ts                   # QueryClient configuration (stale time, retry)
│   │   └── keys.ts                     # Hierarchical query key definitions
│   ├── schemas/                        # Zod form validation schemas
│   │   ├── auth.ts                     # Sign-in and sign-up schemas
│   │   └── onboarding.ts               # Currency and starting balance schemas
│   ├── services/                       # External API & database services
│   │   ├── accounts.ts                 # Accounts CRUD and balance operations
│   │   ├── assistant.ts                # Gemini AI finance assistant logic & context builder
│   │   ├── budgets.ts                  # Budget retrieval and upsert functions
│   │   ├── extractTransaction.ts       # Multimodal receipt & voice note parser via Gemini
│   │   └── transactions.ts             # Transaction query, insert, and balance adjustment
│   ├── utils/                          # Helper functions
│   │   ├── exportTransactions.ts       # CSV generation and native share trigger
│   │   └── utils.ts                    # Price formatting, greetings, and utility functions
│   ├── supabase.ts                     # Supabase client initializer and Clerk JWT factory
│   └── theme.ts                        # Theme context, SecureStore persistence & tokens
├── scripts/                            # Build and maintenance scripts
│   └── patch-css-interop.js            # Post-install compatibility patch for NativeWind
├── store/                              # Global state stores
│   └── userStore.ts                    # Zustand store for currency, onboarding & sync state
├── supabase/                           # Database migrations & SQL stored procedures
│   └── complete_onboarding.sql         # Atomic onboarding PostgreSQL function
├── types/                              # TypeScript type declarations
│   ├── account.ts                      # Account & AccountType models
│   ├── budget.ts                       # Budget data structure
│   ├── index.ts                        # Barrel export for application types
│   └── transaction.ts                  # Transaction, NewTransaction & ExtractedTransaction
├── app.json                            # Expo application configuration manifest
├── babel.config.js                     # Babel presets & NativeWind plugin configuration
├── global.css                          # Tailwind CSS variables and global theme styles
├── metro.config.js                     # Metro bundler config with NativeWind wrapper
├── package.json                        # Dependencies, package versions, and npm scripts
├── tailwind.config.js                  # Tailwind design tokens and scanned paths
└── tsconfig.json                       # TypeScript compiler paths (`@/*`)
```

---

## 🗄️ Database Architecture & Schema

Spendly leverages Supabase (PostgreSQL) with Row-Level Security (RLS) enabled on all tables. Queries and mutations run securely in the context of the authenticated user's Clerk ID (`auth.jwt()->>'sub'`).

### Tables Overview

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

### PostgreSQL Stored Procedures (`supabase/complete_onboarding.sql`)

Spendly provides an atomic stored function to eliminate race conditions and partial state writes during user setup:

```sql
CREATE OR REPLACE FUNCTION complete_onboarding(
  p_currency TEXT,
  p_starting_balance NUMERIC DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
...
```

This procedure performs three actions inside a single atomic transaction:

1. Updates the user's primary selected currency in `users`.
2. Locates or creates the user's default `Cash` account and updates the balance.
3. Automatically inserts an initial `Starting balance` transaction under `other_income`.

---

## ⚙️ Environment Variables

Create a `.env` file in the root directory and supply the following configuration keys:

```env
# Clerk Authentication (Clerk Dashboard -> API Keys)
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_key_here

# Supabase Project (Supabase Project Settings -> API)
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=your_supabase_anon_public_key_here

# Google Gemini AI (Google AI Studio -> API Keys)
EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here
```

> [!IMPORTANT]
>
> - **Clerk**: Ensure your Clerk instance has JWT templates configured or that the default Clerk session token is used for Supabase integration.
> - **Supabase**: Execute the SQL migration inside `supabase/complete_onboarding.sql` via your Supabase SQL Editor before launching onboarding.
> - **Gemini**: Required for AI Assistant conversations, receipt parsing, and voice note transcription.

---

## 🛠️ Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [Expo Go](https://expo.dev/go) app on your iOS / Android device, or a configured Android Emulator / iOS Simulator.

### Installation

1. Clone the repository and navigate into the project directory:

   ```bash
   git clone https://github.com/your-username/spendly.git
   cd Spendly
   ```

2. Install project dependencies:

   ```bash
   npm install
   ```

3. Setup your environment variables by copying `.env.example` or creating `.env` as documented above.

4. Deploy the Supabase SQL functions:
   - Navigate to the **SQL Editor** in your Supabase dashboard.
   - Paste and execute the contents of [`supabase/complete_onboarding.sql`](file:///c:/Users/Asus/OneDrive/Documents/All%20Codes/React%20Native/Spendly/supabase/complete_onboarding.sql).

### Running the Application

Start the Expo development server:

```bash
npm start
```

Use the terminal interactive controls to target your preferred platform:

- Press <kbd>a</kbd> to open in the **Android Emulator** or physical device.
- Press <kbd>i</kbd> to open in the **iOS Simulator** (macOS only).
- Press <kbd>w</kbd> to open in a **Web Browser**.

---

## 📜 Available Scripts

| Script     | Command                                  | Purpose                                                        |
| :--------- | :--------------------------------------- | :------------------------------------------------------------- |
| `start`    | `expo start`                             | Starts the interactive Expo Metro development server           |
| `android`  | `expo start --android`                   | Launches the project on a connected Android device or emulator |
| `ios`      | `expo start --ios`                       | Launches the project on an iOS simulator                       |
| `web`      | `expo start --web`                       | Starts the app in a local browser session                      |
| `lint`     | `eslint . && prettier -c ...`            | Checks code formatting and lints TypeScript / JSX              |
| `format`   | `eslint . --fix && prettier ... --write` | Automatically fixes lint issues and formats all code           |
| `prebuild` | `expo prebuild`                          | Generates native `android/` and `ios/` build projects          |

---

## 🎨 Theme & Styling Architecture

Spendly uses a dual-layer styling engine designed for maximum consistency:

1. **Tailwind Utilities (`global.css`)**:
   Declares semantic HSL color tokens for `:root` (light) and `.dark:root` (dark) following modern design guidelines. Used in JSX via NativeWind `className` attributes:

   ```tsx
   <View className="rounded-2xl border border-border bg-background p-4">
     <Text className="font-semibold text-foreground">Spendly</Text>
     <Text className="text-sm text-muted-foreground">Track your spending</Text>
   </View>
   ```

2. **JavaScript Color Tokens (`lib/theme.ts`)**:
   Supplies raw hex strings for native props that cannot receive CSS class names, such as chart bars, vector icons, tab indicators, and native status bars:
   ```tsx
   import { useThemeColors, useAppTheme } from '@/lib/theme';

   const colors = useThemeColors();
   const { themePreference, setThemePreference, isDark } = useAppTheme();
   ```

---

## 📄 License

This project is private and proprietary. All rights reserved.
