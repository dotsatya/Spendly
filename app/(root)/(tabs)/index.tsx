import { useMemo, useState } from 'react';
import { View, Text, Pressable, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColors } from '@/lib/theme';
import {
  ArrowUpRight,
  ArrowDownRight,
  Camera,
  Mic,
  Plus,
  LucideIcon,
  Sparkles,
  Pencil,
  Target,
  ChevronDown,
  ChevronRight,
  Receipt,
} from 'lucide-react-native';
import { useUser } from '@clerk/expo';
import { router } from 'expo-router';
import { useUserStore } from '@/store/userStore';
import { useAccountsQuery } from '@/hooks/queries/useAccountsQuery';
import { useTransactionsQuery } from '@/hooks/queries/useTransactionsQuery';
import { useBudgetQuery } from '@/hooks/queries/useBudgetQuery';
import { differenceInCalendarDays, endOfMonth, format, isSameMonth, subMonths } from 'date-fns';
import { Transaction } from '@/types';
import { getCategoryConfig } from '@/constants/categories';
import { RefreshControl, ScrollView } from 'react-native-gesture-handler';
import { formatPrice, getGreeting } from '@/lib/utils/utils';
import { PieChart } from 'react-native-gifted-charts';
import {
  TransactionDateHeader,
  TransactionRow,
  groupTransactionsByDate,
} from '@/components/home/TransactionRow';
import { BudgetModal } from '@/components/home/BudgetModal';
import SectionHeader from '@/components/SectionHeader';
import {
  getDefaultMonthPeriod,
  getTimeRangeLabel,
  matchesTimeRange,
  TimeRangeModal,
} from '@/components/TimeRangeModal';

type QuickAction = {
  icon: LucideIcon;
  label: string;
  action: string;
  color: string;
  borderColor: string;
  bgColor: string;
};

const QuickActions: QuickAction[] = [
  {
    icon: Camera,
    label: 'AI Receipt Scan',
    action: 'Scan',
    color: '#38BDF8',
    borderColor: 'border-sky-400/30',
    bgColor: 'bg-sky-500/20',
  },
  {
    icon: Mic,
    label: 'Voice Entry',
    action: 'Talk',
    color: '#FB923C',
    borderColor: 'border-amber-400/30',
    bgColor: 'bg-amber-500/20',
  },
  {
    icon: Plus,
    label: 'Manual Entry',
    action: 'Add',
    color: '#34D399',
    borderColor: 'border-emerald-400/30',
    bgColor: 'bg-emerald-500/20',
  },
];

export default function HomeTab() {
  const colors = useThemeColors(); // for icons, placeholder, switch
  const { user } = useUser();
  const currency = useUserStore((state) => state.currency);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [categoryPeriod, setCategoryPeriod] = useState<string>(() => getDefaultMonthPeriod());
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);

  const {
    data: accounts = [],
    isLoading: accountsLoading,
    isRefetching: accountsRefetching,
    refetch: refetchAccounts,
  } = useAccountsQuery();

  const {
    data: transactions = [],
    isLoading: transactionsLoading,
    isRefetching: transactionsRefetching,
    refetch: transactionsRefetch,
  } = useTransactionsQuery();

  const { data: budget, refetch: refetchBudget } = useBudgetQuery();

  const loading = accountsLoading || transactionsLoading;
  const refetching = accountsRefetching || transactionsRefetching;

  const onRefresh = () => {
    refetchAccounts();
    transactionsRefetch();
    refetchBudget();
  };

  const totalBalance = useMemo(
    () => accounts.reduce((sum, account) => sum + account.balance, 0),
    [accounts]
  );

  const monthTransactions = useMemo(() => {
    const today = new Date();
    return transactions.filter((tx) => isSameMonth(new Date(tx.date), today));
  }, [transactions]);

  const lastMonthDate = useMemo(() => subMonths(new Date(), 1), []);
  const lastMonthName = format(lastMonthDate, 'MMMM');

  const lastMonthExpense = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === 'EXPENSE' && isSameMonth(new Date(tx.date), lastMonthDate))
        .reduce((sum, tx) => sum + tx.amount, 0),
    [transactions, lastMonthDate]
  );

  const monthlyIncome = useMemo(
    () =>
      monthTransactions
        .filter((tx) => tx.type === 'INCOME')
        .reduce((sum, tx) => sum + tx.amount, 0),
    [monthTransactions]
  );
  const monthlyExpense = useMemo(
    () =>
      monthTransactions
        .filter((tx) => tx.type === 'EXPENSE')
        .reduce((sum, tx) => sum + tx.amount, 0),
    [monthTransactions]
  );

  const recentTransactions = useMemo(() => {
    return transactions.slice(0, 5);
  }, [transactions]);

  const categoryPeriodLabel = getTimeRangeLabel(categoryPeriod);

  const hasAnyExpense = useMemo(
    () => transactions.some((tx) => tx.type === 'EXPENSE'),
    [transactions]
  );

  const expensesBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    transactions
      .filter((tx) => tx.type === 'EXPENSE' && matchesTimeRange(tx.date, categoryPeriod))
      .forEach((tx) => {
        map[tx.category] = (map[tx.category] ?? 0) + tx.amount;
      });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => ({
        category: category as Transaction['category'],
        amount,
        color: getCategoryConfig(category as Transaction['category']).color,
      }));
  }, [transactions, categoryPeriod]);

  const initials =
    [user?.firstName, user?.lastName]
      .filter(Boolean)
      .map((name) => name?.[0])
      .join('')
      .toUpperCase() || 'U';

  //////////////////////////////////////
  // Budget calculations

  const budgetAmount = Number(budget?.amount ?? 0);
  const hasBudget = budgetAmount > 0;
  const spentRatio = hasBudget ? monthlyExpense / budgetAmount : 0;
  const spentPercent = Math.min(Math.round(spentRatio * 100), 100);
  const remaining = budgetAmount - monthlyExpense;

  const now = useMemo(() => new Date(), []);
  const daysInMonth = endOfMonth(now).getDate();
  const daysLeftInMonth = Math.max(1, differenceInCalendarDays(endOfMonth(now), now) + 1);
  const monthElapsedRatio = now.getDate() / daysInMonth;
  const dailySafeSpend = remaining > 0 ? Math.floor(remaining / daysLeftInMonth) : 0;

  const topMonthCategory = useMemo(() => {
    const totals: Record<string, number> = {};
    monthTransactions
      .filter((tx) => tx.type === 'EXPENSE')
      .forEach((tx) => {
        totals[tx.category] = (totals[tx.category] ?? 0) + tx.amount;
      });
    const top = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
    return top ? getCategoryConfig(top[0] as Transaction['category']) : null;
  }, [monthTransactions]);

  const budgetNeedsMonthReview =
    hasBudget && !!budget?.updated_at && !isSameMonth(new Date(budget.updated_at), now);

  const budgetTip: { text: string; tone: 'info' | 'warn' | 'over' } | null = useMemo(() => {
    if (!hasBudget) return null;

    if (budgetNeedsMonthReview) {
      if (lastMonthExpense > budgetAmount) {
        return {
          tone: 'warn',
          text: `${lastMonthName} ended over budget (${formatPrice(lastMonthExpense, currency)}). Tap to adjust target.`,
        };
      }
      if (lastMonthExpense > 0 && lastMonthExpense <= budgetAmount * 0.8) {
        return {
          tone: 'info',
          text: `Saved ${formatPrice(budgetAmount - lastMonthExpense, currency)} in ${lastMonthName}. Review or keep target?`,
        };
      }
      return {
        tone: 'info',
        text: `New month started — tap to confirm or update your ${format(now, 'MMMM')} budget.`,
      };
    }

    if (spentRatio >= 1) {
      return {
        tone: 'over',
        text: `Overspent by ${formatPrice(Math.abs(remaining), currency)}${
          topMonthCategory ? ` · Top: ${topMonthCategory.label}` : ''
        }. Tap to adjust.`,
      };
    }

    if (spentRatio >= 0.7 || (spentRatio > 0.25 && spentRatio > monthElapsedRatio + 0.15)) {
      return {
        tone: 'warn',
        text: `Spending pace is high · Keep under ${formatPrice(dailySafeSpend, currency)}/day (${daysLeftInMonth}d left).`,
      };
    }

    return {
      tone: 'info',
      text: `Safe spend: ${formatPrice(dailySafeSpend, currency)}/day · ${daysLeftInMonth} ${
        daysLeftInMonth === 1 ? 'day' : 'days'
      } left`,
    };
  }, [
    hasBudget,
    budgetNeedsMonthReview,
    lastMonthExpense,
    budgetAmount,
    lastMonthName,
    currency,
    now,
    spentRatio,
    remaining,
    topMonthCategory,
    monthElapsedRatio,
    dailySafeSpend,
    daysLeftInMonth,
  ]);

  const budgetState: 'ok' | 'warn' | 'over' =
    spentRatio >= 1 ? 'over' : spentRatio >= 0.7 ? 'warn' : 'ok';

  // Full class strings so NativeWind can see them at build time.
  const BUDGET_STATE = {
    ok: { label: 'On track', bar: 'bg-green-400' },
    warn: { label: 'Close to limit', bar: 'bg-amber-400' },
    over: { label: 'Over budget', bar: 'bg-red-400' },
  } as const;

  const expenseTotal = useMemo(
    () => expensesBreakdown.reduce((sum, c) => sum + c.amount, 0),
    [expensesBreakdown]
  );

  //////////////////////////////////////
  return (
    // 1. Screen background
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={refetching}
            onRefresh={onRefresh}
            tintColor={colors.foreground}
            colors={[colors.foreground]}
            progressBackgroundColor={colors.popover}
          />
        }>
        {/* ===== HEADER ===== */}

        <View
          className="overflow-hidden rounded-b-3xl bg-foreground"
          style={{ paddingHorizontal: 20 }}>
          {/* Header */}
          <View className="flex-row items-center justify-between  pb-5 pt-4">
            {/* App Logo */}
            <View>
              <Text className="text-[28px] font-extrabold tracking-tight text-background">
                Spend<Text className="text-chart-2">ly</Text>
              </Text>
              <View className="mt-2.5 h-1 w-10 rounded-full bg-chart-2" />
            </View>

            {/* Greeting + Profile */}

            <View className="flex-row items-center gap-3">
              <View className="items-end">
                <Text className="text-[11px] font-medium text-background/60">{getGreeting()}</Text>

                <Text className="text-lg font-bold text-chart-2">{user?.firstName ?? 'User'}</Text>
              </View>

              {/* Avatar */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push('/(root)/(tabs)/profile')}
                className="h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-background/25 bg-background">
                {user?.imageUrl && user.hasImage ? (
                  <Image
                    source={{ uri: user.imageUrl }}
                    className="h-full w-full"
                    resizeMode="cover"
                  />
                ) : (
                  <Text className="text-sm font-bold text-foreground">{initials}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Balance Overview */}
          <View className=" py-5">
            <Text className="text-xs font-medium text-background/50">Total balance</Text>

            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-[32px] font-extrabold tracking-tight text-background">
              {formatPrice(totalBalance, currency)}
            </Text>

            {/* Income & Expense */}
            <View className="mt-2 flex-row items-center gap-4">
              <View className="flex-row items-center gap-1">
                <ArrowUpRight size={15} color="#4ADE80" />
                <Text className="text-xs font-semibold text-green-400">
                  {formatPrice(monthlyIncome, currency)}
                </Text>
              </View>

              <View className="flex-row items-center gap-1">
                <ArrowDownRight size={15} color="#F87171" />
                <Text className="text-xs font-semibold text-red-400">
                  {formatPrice(monthlyExpense, currency)}
                </Text>
              </View>
            </View>

            {/* Quick Actions */}
            <View className="mt-2 flex-row gap-2.5 py-4">
              {QuickActions.map((action) => {
                const Icon = action.icon;

                return (
                  <TouchableOpacity
                    key={action.label}
                    activeOpacity={0.8}
                    onPress={() =>
                      router.push({
                        pathname: '/(root)/(tabs)/add-transaction',
                        params: { action: action.action },
                      })
                    }
                    className="min-h-[84px] flex-1 items-center justify-center rounded-2xl border border-muted-foreground/20 bg-muted-foreground/15 px-1 py-3 active:bg-background/20 ">
                    <View
                      className={`mb-2 h-11 w-11 items-center justify-center rounded-full border ${action.borderColor} ${action.bgColor}`}>
                      <Icon size={20} color={action.color} strokeWidth={2.2} />
                    </View>

                    <Text className="text-center text-[11px] font-semibold leading-tight text-background">
                      {action.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* ===== BODY ===== */}

        <View className="mt-6 gap-6" style={{ paddingHorizontal: 20 }}>
          {/* ===== AI ASSISTANT (slim row) ===== */}
          <Pressable
            onPress={() => router.push('/(root)/(tabs)/assistant')}
            className="flex-row items-center gap-3 rounded-2xl border border-border bg-card p-4 active:bg-accent">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-secondary">
              <Sparkles size={18} color={colors.foreground} />
            </View>
            <View className="flex-1">
              <Text className="text-[15px] font-semibold tracking-tight text-foreground">
                Ask AI about your money
              </Text>
              <Text className="mt-0.5 text-xs text-muted-foreground">
                Get answers on spending, savings and budgets.
              </Text>
            </View>
            <ChevronRight size={18} color={colors.mutedForeground} />
          </Pressable>

          {/* ===== MONTHLY BUDGET (main card) ===== */}
          <View>
            <SectionHeader
              title="Monthly budget"
              right={
                <Pressable
                  onPress={() => setBudgetModalOpen(true)}
                  className="flex-row items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 active:opacity-80">
                  <Pencil size={12} color={colors.foreground} strokeWidth={2.2} />
                  <Text className="text-xs font-semibold text-foreground">Edit</Text>
                </Pressable>
              }
            />
            <View className="rounded-2xl border border-border bg-card p-4">
              {hasBudget ? (
                <>
                  <View className="flex-row items-end justify-between">
                    <View className="flex-row items-baseline gap-1.5">
                      <Text
                        style={{ fontVariant: ['tabular-nums'] }}
                        className={`mt-1 text-[28px] font-extrabold tracking-tight ${
                          remaining >= 0 ? 'text-foreground' : 'text-destructive'
                        }`}>
                        {formatPrice(Math.abs(remaining), currency)}
                      </Text>
                      <Text
                        className={`text-[11px] font-semibold ${
                          remaining >= 0 ? 'text-muted-foreground' : 'text-destructive'
                        }`}>
                        {remaining >= 0 ? 'Available to spend' : 'Overspent'}
                      </Text>
                    </View>
                    <View className="items-end pb-1">
                      <Text className="text-xs font-medium text-muted-foreground">Spent</Text>
                      <Text className="mt-1 text-base font-bold text-foreground">
                        {formatPrice(monthlyExpense, currency)}
                      </Text>
                    </View>
                  </View>
                  {/* Progress */}
                  <View className="mt-3 h-2.5 overflow-hidden rounded-full bg-secondary">
                    <View
                      className={`h-full rounded-full ${BUDGET_STATE[budgetState].bar}`}
                      style={{ width: `${Math.max(spentPercent, 2)}%` }}
                    />
                  </View>

                  <View className="mt-3 flex-row items-center justify-between">
                    <Text className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                      Monthly budget -{' '}
                      <Text className="font-bold text-foreground">
                        {formatPrice(budgetAmount, currency)}
                      </Text>
                    </Text>
                    <View className="flex-row items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1">
                      <View
                        className={`h-1.5 w-1.5 rounded-full ${BUDGET_STATE[budgetState].bar}`}
                      />
                      <Text className="text-[11px] font-semibold text-foreground">
                        {BUDGET_STATE[budgetState].label} · {spentPercent}%
                      </Text>
                    </View>
                  </View>

                  {budgetTip ? (
                    <View
                      className={`mt-3 flex-row items-center gap-2 rounded-xl border px-3 py-2 ${
                        budgetTip.tone === 'over'
                          ? 'border-destructive/30 bg-destructive/10'
                          : budgetTip.tone === 'warn'
                            ? 'border-chart-2/30 bg-chart-2/10'
                            : 'border-border bg-secondary/60'
                      }`}>
                      <Sparkles
                        size={13}
                        color={
                          budgetTip.tone === 'over'
                            ? colors.destructive
                            : budgetTip.tone === 'warn'
                              ? colors.chart2
                              : colors.mutedForeground
                        }
                      />
                      <Text
                        className={`flex-1 text-[11px] font-medium leading-4 ${
                          budgetTip.tone === 'over'
                            ? 'text-destructive'
                            : budgetTip.tone === 'warn'
                              ? 'text-chart-2'
                              : 'text-muted-foreground'
                        }`}>
                        {budgetTip.text}
                      </Text>
                    </View>
                  ) : null}
                </>
              ) : (
                <Pressable
                  onPress={() => setBudgetModalOpen(true)}
                  className="flex-row items-center gap-3 rounded-2xl border border-dashed border-border p-4 active:bg-accent">
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-secondary">
                    <Target size={18} color={colors.foreground} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-foreground">
                      Set a monthly budget
                    </Text>
                    <Text className="mt-0.5 text-xs text-muted-foreground">
                      See how much you can still spend this month.
                    </Text>
                  </View>
                  <ChevronRight size={18} color={colors.mutedForeground} />
                </Pressable>
              )}
            </View>
          </View>

          {/* ===== SPENDING BY CATEGORY ===== */}
          {(hasAnyExpense || expensesBreakdown.length > 0) && (
            <View>
              <SectionHeader
                title="Spending by category"
                right={
                  <Pressable
                    onPress={() => setCategoryPickerOpen(true)}
                    className="flex-row items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 active:opacity-80">
                    <Text className="text-xs font-semibold text-foreground">
                      {categoryPeriodLabel}
                    </Text>
                    <ChevronDown size={14} color={colors.mutedForeground} />
                  </Pressable>
                }
              />
              <View className="rounded-2xl border border-border bg-card p-4">
                {expensesBreakdown.length === 0 ? (
                  <View className="items-center rounded-xl border border-dashed border-border px-4 py-8">
                    <Text className="text-sm font-semibold text-foreground">
                      No expenses in {categoryPeriodLabel}
                    </Text>
                    <Text className="mt-1 text-center text-xs text-muted-foreground">
                      Choose another month, day, or All time to see spending.
                    </Text>
                  </View>
                ) : (
                  <View className="flex-row items-center gap-4">
                    {/* Donut on the left */}
                    <PieChart
                      donut
                      data={expensesBreakdown.map((c) => ({ value: c.amount, color: c.color }))}
                      radius={50}
                      innerRadius={35}
                      innerCircleColor={colors.card}
                      centerLabelComponent={() => (
                        <View className="items-center" style={{ width: 62 }}>
                          <Text className="text-[9px] text-muted-foreground">Total</Text>
                          <Text
                            className="text-[11px] font-bold text-foreground"
                            numberOfLines={1}
                            adjustsFontSizeToFit>
                            {formatPrice(expenseTotal, currency)}
                          </Text>
                        </View>
                      )}
                    />

                    {/* Categories on the right */}
                    <View className="flex-1 gap-2">
                      {expensesBreakdown.slice(0, 5).map((c) => (
                        <View key={c.category} className="flex-row items-center">
                          <View
                            className="mr-2 h-2 w-2 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          <Text
                            className="flex-1 pr-2 text-xs font-medium text-foreground"
                            numberOfLines={1}>
                            {getCategoryConfig(c.category).label}
                          </Text>
                          <Text className="text-xs font-semibold text-foreground">
                            {formatPrice(c.amount, currency)}
                          </Text>
                          <Text className="w-9 text-right text-[11px] text-muted-foreground">
                            {expenseTotal > 0 ? Math.round((c.amount / expenseTotal) * 100) : 0}%
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* ===== RECENT TRANSACTIONS ===== */}
          <View>
            <SectionHeader
              title="Recent transactions"
              right={
                <Pressable onPress={() => router.push('/(root)/(tabs)/transactions')} hitSlop={10}>
                  <Text className="text-xs font-semibold text-foreground">See all</Text>
                </Pressable>
              }
            />

            {loading ? (
              <View className="overflow-hidden rounded-2xl border border-border bg-card">
                {[0, 1, 2].map((i) => (
                  <View key={i}>
                    {i > 0 && <View className="mx-4 h-px bg-border" />}
                    <View className="flex-row items-center gap-3 p-4">
                      <View className="h-11 w-11 rounded-2xl bg-muted" />
                      <View className="flex-1 gap-2">
                        <View className="h-3 w-1/2 rounded-full bg-muted" />
                        <View className="h-2.5 w-1/3 rounded-full bg-muted" />
                      </View>
                      <View className="h-3 w-16 rounded-full bg-muted" />
                    </View>
                  </View>
                ))}
              </View>
            ) : recentTransactions.length === 0 ? (
              <View className="items-center rounded-2xl border border-dashed border-border bg-card px-6 py-8">
                <View className="h-14 w-14 items-center justify-center rounded-full bg-secondary">
                  <Receipt size={24} color={colors.mutedForeground} />
                </View>
                <Text className="mt-4 text-base font-bold text-foreground">
                  No transactions yet
                </Text>
                <Text className="mt-1 text-center text-xs leading-5 text-muted-foreground">
                  Add your first expense by scan, voice or manual entry.
                </Text>
                <Pressable
                  onPress={() => router.push('/(root)/(tabs)/add-transaction')}
                  className="mt-5 h-11 items-center justify-center rounded-full bg-primary px-6 active:opacity-90">
                  <Text className="text-sm font-bold text-primary-foreground">Add transaction</Text>
                </Pressable>
              </View>
            ) : (
              <View>
                {groupTransactionsByDate(recentTransactions).map((group) => (
                  <View key={group.key}>
                    <TransactionDateHeader label={group.label} totalAmount={group.totalAmount} />
                    {group.items.map((tx) => (
                      <TransactionRow key={tx.id} tx={tx} />
                    ))}
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
      {user && (
        <BudgetModal
          visible={budgetModalOpen}
          budget={budget ?? null}
          lastMonthExpense={lastMonthExpense}
          lastMonthName={lastMonthName}
          onClose={() => setBudgetModalOpen(false)}
          onSaved={() => setBudgetModalOpen(false)}
        />
      )}
      <TimeRangeModal
        visible={categoryPickerOpen}
        selectedPeriod={categoryPeriod}
        onSelect={setCategoryPeriod}
        onClose={() => setCategoryPickerOpen(false)}
        subtitle="View category spending for a month, all time, or a specific day."
      />
    </SafeAreaView>
  );
}
