import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme, useThemeColors } from '@/lib/theme';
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
import { AmbientHeroSurface, GlassSurface } from '@/components/ui/GlassSurface';
import { CONTROL_HEIGHT, RADIUS, SPACE, TABULAR_NUMS, TYPE_SCALE } from '@/constants/designTokens';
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
};

const QuickActions: QuickAction[] = [
  {
    icon: Camera,
    label: 'Scan Receipt',
    action: 'Scan',
  },
  {
    icon: Mic,
    label: 'Voice Entry',
    action: 'Talk',
  },
  {
    icon: Plus,
    label: 'Manual Entry',
    action: 'Add',
  },
];

function QuickActionTile({
  action,
  lightSurface,
  onPress,
}: {
  action: QuickAction;
  lightSurface: boolean;
  onPress: () => void;
}) {
  const tileBorder = lightSurface ? 'rgba(12, 10, 9, 0.10)' : 'rgba(255, 255, 255, 0.12)';
  const tileTopBorder = lightSurface ? 'rgba(255, 255, 255, 0.90)' : 'rgba(255, 255, 255, 0.22)';
  const tileBg = lightSurface ? 'rgba(12, 10, 9, 0.05)' : 'rgba(255, 255, 255, 0.06)';
  const badgeBorder = lightSurface ? 'rgba(12, 10, 9, 0.14)' : 'rgba(255, 255, 255, 0.16)';
  const badgeBg = lightSurface ? 'rgba(12, 10, 9, 0.07)' : 'rgba(255, 255, 255, 0.10)';
  const ink = lightSurface ? '#0C0A09' : '#FAFAFA';

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={{
        flex: 1,
        minHeight: 80,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: tileBorder,
        borderTopColor: tileTopBorder,
        backgroundColor: tileBg,
        paddingHorizontal: SPACE.xs,
        paddingVertical: SPACE.sm,
      }}>
      <View
        style={{
          width: CONTROL_HEIGHT.compact,
          height: CONTROL_HEIGHT.compact,
          borderRadius: RADIUS.full,
          borderWidth: 1,
          borderColor: badgeBorder,
          backgroundColor: badgeBg,
          marginBottom: SPACE.xs,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {React.createElement(action.icon, { size: 18, color: ink, strokeWidth: 2 })}
      </View>
      <Text
        style={[TYPE_SCALE.caption, { color: ink, textAlign: 'center' }]}
        numberOfLines={1}>
        {action.label}
      </Text>
    </TouchableOpacity>
  );
}

export default function HomeTab() {
  const colors = useThemeColors(); // for icons, placeholder, switch
  const { isDark } = useAppTheme();
  const heroInk = isDark ? '#0C0A09' : '#FAFAFA';
  const heroMuted = isDark ? 'rgba(12, 10, 9, 0.62)' : 'rgba(250, 250, 250, 0.65)';
  const heroLabel = isDark ? 'rgba(12, 10, 9, 0.56)' : 'rgba(250, 250, 250, 0.60)';
  const heroHairline = isDark ? 'rgba(12, 10, 9, 0.10)' : 'rgba(255, 255, 255, 0.10)';
  const heroAvatarBorder = isDark ? 'rgba(12, 10, 9, 0.22)' : 'rgba(255, 255, 255, 0.28)';
  const heroAvatarBg = isDark ? 'rgba(12, 10, 9, 0.08)' : 'rgba(255, 255, 255, 0.12)';
  const heroIncomeColor = isDark ? '#15803D' : '#4ADE80';
  const heroExpenseColor = isDark ? '#B91C1C' : '#F87171';
  const { user } = useUser();
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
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
        <AmbientHeroSurface
          idPrefix="home-hero"
          style={{
            borderBottomLeftRadius: RADIUS.lg,
            borderBottomRightRadius: RADIUS.lg,
            borderBottomWidth: 1,
            borderColor: heroHairline,
            paddingHorizontal: SPACE.sm,
          }}>
          {/* Top Bar */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: SPACE.sm,
              paddingBottom: SPACE.sm,
            }}>
            <View>
              <Text
                className="text-[28px] font-extrabold tracking-tight"
                style={{ color: heroInk }}>
                Spend<Text className="text-chart-2">ly</Text>
              </Text>
              <View className="mt-2 h-1 w-10 rounded-full bg-chart-2" />
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.xs }}>
              <View className="items-end">
                <Text style={[TYPE_SCALE.caption, { color: heroMuted }]}>
                  {getGreeting()}
                </Text>
                <Text style={[TYPE_SCALE.body, { fontWeight: '700', color: heroInk }]}>
                  {user?.firstName ?? 'User'}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push('/(root)/(tabs)/profile')}
                style={{
                  width: CONTROL_HEIGHT.compact,
                  height: CONTROL_HEIGHT.compact,
                  borderRadius: RADIUS.full,
                  borderWidth: 1,
                  borderColor: heroAvatarBorder,
                  backgroundColor: heroAvatarBg,
                }}
                className="items-center justify-center overflow-hidden">
                {user?.imageUrl && user.hasImage && failedAvatarUrl !== user.imageUrl ? (
                  <Image
                    source={{ uri: user.imageUrl }}
                    className="h-full w-full"
                    resizeMode="cover"
                    onError={() => setFailedAvatarUrl(user.imageUrl ?? null)}
                  />
                ) : (
                  <Text style={[TYPE_SCALE.caption, { color: heroInk }]}>{initials}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Balance Overview */}
          <View style={{ paddingVertical: SPACE.sm }}>
            <Text
              style={[
                TYPE_SCALE.caption,
                { textTransform: 'uppercase', letterSpacing: 1, color: heroLabel },
              ]}>
              Total balance
            </Text>

            <Text
              style={[
                TYPE_SCALE.display,
                TABULAR_NUMS,
                { marginTop: SPACE.tight, color: heroInk },
              ]}>
              {formatPrice(totalBalance, currency)}
            </Text>

            {/* Income & Expense */}
            <View
              style={{
                marginTop: SPACE.xs,
                flexDirection: 'row',
                alignItems: 'center',
                gap: SPACE.sm,
              }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.tight }}>
                <ArrowUpRight size={16} color={heroIncomeColor} />
                <Text style={[TYPE_SCALE.caption, TABULAR_NUMS, { color: heroIncomeColor }]}>
                  {formatPrice(monthlyIncome, currency)}
                </Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.tight }}>
                <ArrowDownRight size={16} color={heroExpenseColor} />
                <Text style={[TYPE_SCALE.caption, TABULAR_NUMS, { color: heroExpenseColor }]}>
                  {formatPrice(monthlyExpense, currency)}
                </Text>
              </View>
            </View>

            {/* Quick Actions */}
            <View
              style={{
                marginTop: SPACE.sm,
                flexDirection: 'row',
                gap: SPACE.xs,
                paddingBottom: SPACE.xs,
              }}>
              {QuickActions.map((action) => (
                <QuickActionTile
                  key={action.label}
                  action={action}
                  lightSurface={isDark}
                  onPress={() =>
                    router.push({
                      pathname: '/(root)/(tabs)/add-transaction',
                      params: { action: action.action },
                    })
                  }
                />
              ))}
            </View>
          </View>
        </AmbientHeroSurface>

        {/* ===== BODY ===== */}

        <View style={{ marginTop: SPACE.md, gap: SPACE.md, paddingHorizontal: SPACE.sm }}>
          {/* ===== AI ASSISTANT (slim row) ===== */}
          <GlassSurface tier="elevated" radius={RADIUS.md}>
            <Pressable
              onPress={() => router.push('/(root)/(tabs)/assistant')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: SPACE.sm,
                padding: SPACE.sm,
              }}
              className="active:bg-accent">
              <View
                style={{
                  width: CONTROL_HEIGHT.compact,
                  height: CONTROL_HEIGHT.compact,
                  borderRadius: RADIUS.full,
                }}
                className="items-center justify-center bg-secondary">
                <Sparkles size={18} color={colors.foreground} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[TYPE_SCALE.body, { fontWeight: '600' }]} className="text-foreground">
                  Ask AI about your money
                </Text>
                <Text
                  style={[TYPE_SCALE.caption, { marginTop: 2 }]}
                  className="text-muted-foreground">
                  Get answers on spending, savings and budgets.
                </Text>
              </View>
              <ChevronRight size={18} color={colors.mutedForeground} />
            </Pressable>
          </GlassSurface>

          {/* ===== MONTHLY BUDGET (main card) ===== */}
          <View>
            <SectionHeader
              title="Monthly budget"
              right={
                <Pressable
                  onPress={() => setBudgetModalOpen(true)}
                  style={{
                    height: CONTROL_HEIGHT.chip,
                    borderRadius: RADIUS.full,
                    paddingHorizontal: SPACE.xs + SPACE.tight,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: SPACE.tight,
                  }}
                  className="border border-border bg-secondary active:opacity-80">
                  <Pencil size={12} color={colors.foreground} strokeWidth={2.2} />
                  <Text style={TYPE_SCALE.caption} className="text-foreground">
                    Edit
                  </Text>
                </Pressable>
              }
            />
            <GlassSurface tier="elevated" radius={RADIUS.md}>
              <View style={{ padding: SPACE.sm }}>
                {hasBudget ? (
                  <>
                    <View className="flex-row items-end justify-between">
                      <View className="flex-1 flex-row items-baseline gap-2 pr-2">
                        <Text
                          style={[
                            TYPE_SCALE.display,
                            TABULAR_NUMS,
                            { marginTop: SPACE.tight },
                          ]}
                          className={remaining >= 0 ? 'text-foreground' : 'text-destructive'}
                          numberOfLines={1}
                          adjustsFontSizeToFit>
                          {formatPrice(Math.abs(remaining), currency)}
                        </Text>
                        <Text
                          style={TYPE_SCALE.caption}
                          className={remaining >= 0 ? 'text-muted-foreground' : 'text-destructive'}>
                          {remaining >= 0 ? 'Available to spend' : 'Overspent'}
                        </Text>
                      </View>
                      <View className="items-end pb-1">
                        <Text style={[TYPE_SCALE.caption, { fontWeight: '500' }]} className="text-muted-foreground">
                          Spent
                        </Text>
                        <Text style={[TYPE_SCALE.body, TABULAR_NUMS, { fontWeight: '700', marginTop: 2 }]} className="text-foreground">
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
                      <View
                        style={{
                          borderRadius: RADIUS.full,
                          paddingHorizontal: SPACE.xs + SPACE.tight,
                          paddingVertical: SPACE.tight,
                        }}
                        className="bg-secondary">
                        <Text style={[TYPE_SCALE.caption, { fontWeight: '500' }]} className="text-muted-foreground">
                          Monthly budget -{' '}
                          <Text style={[TYPE_SCALE.caption, TABULAR_NUMS, { fontWeight: '700' }]} className="text-foreground">
                            {formatPrice(budgetAmount, currency)}
                          </Text>
                        </Text>
                      </View>
                      <View
                        style={{
                          borderRadius: RADIUS.full,
                          paddingHorizontal: SPACE.xs + SPACE.tight,
                          paddingVertical: SPACE.tight,
                        }}
                        className="flex-row items-center gap-1.5 bg-secondary">
                        <View
                          className={`h-1.5 w-1.5 rounded-full ${BUDGET_STATE[budgetState].bar}`}
                        />
                        <Text style={[TYPE_SCALE.caption, TABULAR_NUMS]} className="text-foreground">
                          {BUDGET_STATE[budgetState].label} · {spentPercent}%
                        </Text>
                      </View>
                    </View>

                    {budgetTip ? (
                      <View
                        style={{
                          marginTop: SPACE.xs + SPACE.tight,
                          borderRadius: RADIUS.md,
                          paddingHorizontal: SPACE.xs + SPACE.tight,
                          paddingVertical: SPACE.xs,
                        }}
                        className={`flex-row items-center gap-2 border ${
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
                          style={[TYPE_SCALE.caption, { flex: 1, fontWeight: '500' }]}
                          className={
                            budgetTip.tone === 'over'
                              ? 'text-destructive'
                              : budgetTip.tone === 'warn'
                                ? 'text-chart-2'
                                : 'text-muted-foreground'
                          }>
                          {budgetTip.text}
                        </Text>
                      </View>
                    ) : null}
                  </>
                ) : (
                  <Pressable
                    onPress={() => setBudgetModalOpen(true)}
                    style={{ borderRadius: RADIUS.md, padding: SPACE.sm, gap: SPACE.sm }}
                    className="flex-row items-center border border-dashed border-border active:bg-accent">
                    <View
                      style={{
                        width: CONTROL_HEIGHT.compact,
                        height: CONTROL_HEIGHT.compact,
                        borderRadius: RADIUS.full,
                      }}
                      className="items-center justify-center bg-secondary">
                      <Target size={18} color={colors.foreground} />
                    </View>
                    <View className="flex-1">
                      <Text
                        style={[TYPE_SCALE.body, { fontWeight: '600' }]}
                        className="text-foreground">
                        Set a monthly budget
                      </Text>
                      <Text
                        style={[TYPE_SCALE.caption, { marginTop: 2 }]}
                        className="text-muted-foreground">
                        See how much you can still spend this month.
                      </Text>
                    </View>
                    <ChevronRight size={18} color={colors.mutedForeground} />
                  </Pressable>
                )}
              </View>
            </GlassSurface>
          </View>

          {/* ===== SPENDING BY CATEGORY ===== */}
          {(hasAnyExpense || expensesBreakdown.length > 0) && (
            <View>
              <SectionHeader
                title="Spending by category"
                right={
                  <Pressable
                    onPress={() => setCategoryPickerOpen(true)}
                    style={{
                      height: CONTROL_HEIGHT.chip,
                      borderRadius: RADIUS.full,
                      paddingHorizontal: SPACE.xs + SPACE.tight,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: SPACE.tight,
                    }}
                    className="border border-border bg-secondary active:opacity-80">
                    <Text style={TYPE_SCALE.caption} className="text-foreground">
                      {categoryPeriodLabel}
                    </Text>
                    <ChevronDown size={14} color={colors.mutedForeground} />
                  </Pressable>
                }
              />
              <GlassSurface tier="elevated" radius={RADIUS.md}>
                <View style={{ padding: SPACE.sm }}>
                  {expensesBreakdown.length === 0 ? (
                    <View
                      style={{ borderRadius: RADIUS.md, paddingHorizontal: SPACE.sm, paddingVertical: SPACE.lg }}
                      className="items-center border border-dashed border-border">
                      <Text style={[TYPE_SCALE.body, { fontWeight: '600' }]} className="text-foreground">
                        No expenses in {categoryPeriodLabel}
                      </Text>
                      <Text
                        style={[TYPE_SCALE.caption, { marginTop: SPACE.tight }]}
                        className="text-center text-muted-foreground">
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
                            <Text style={[TYPE_SCALE.caption, { fontSize: 10 }]} className="text-muted-foreground">
                              Total
                            </Text>
                            <Text
                              style={[TYPE_SCALE.caption, TABULAR_NUMS, { fontWeight: '700' }]}
                              className="text-foreground"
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
                              style={[TYPE_SCALE.caption, { fontWeight: '500', flex: 1, paddingRight: SPACE.xs }]}
                              className="text-foreground"
                              numberOfLines={1}>
                              {getCategoryConfig(c.category).label}
                            </Text>
                            <Text style={[TYPE_SCALE.caption, TABULAR_NUMS]} className="text-foreground">
                              {formatPrice(c.amount, currency)}
                            </Text>
                            <Text
                              style={[TYPE_SCALE.caption, TABULAR_NUMS, { width: 40, textAlign: 'right', fontWeight: '500' }]}
                              className="text-muted-foreground">
                              {expenseTotal > 0 ? Math.round((c.amount / expenseTotal) * 100) : 0}%
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}
                </View>
              </GlassSurface>
            </View>
          )}

          {/* ===== RECENT TRANSACTIONS ===== */}
          <View>
            <SectionHeader
              title="Recent transactions"
              right={
                <Pressable onPress={() => router.push('/(root)/(tabs)/transactions')} hitSlop={10}>
                  <Text style={TYPE_SCALE.caption} className="text-foreground">
                    See all
                  </Text>
                </Pressable>
              }
            />

            {loading ? (
              <View style={{ borderRadius: RADIUS.md }} className="overflow-hidden border border-border bg-card">
                {[0, 1, 2].map((i) => (
                  <View key={i}>
                    {i > 0 && <View className="mx-4 h-px bg-border" />}
                    <View style={{ padding: SPACE.sm, gap: SPACE.xs + SPACE.tight }} className="flex-row items-center">
                      <View
                        style={{ width: CONTROL_HEIGHT.compact, height: CONTROL_HEIGHT.compact, borderRadius: RADIUS.md }}
                        className="bg-muted"
                      />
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
              <View
                style={{ borderRadius: RADIUS.md, paddingHorizontal: SPACE.md, paddingVertical: SPACE.lg }}
                className="items-center border border-dashed border-border bg-card">
                <View
                  style={{ width: CONTROL_HEIGHT.cta, height: CONTROL_HEIGHT.cta, borderRadius: RADIUS.full }}
                  className="items-center justify-center bg-secondary">
                  <Receipt size={24} color={colors.mutedForeground} />
                </View>
                <Text style={[TYPE_SCALE.title, { marginTop: SPACE.sm }]} className="text-foreground">
                  No transactions yet
                </Text>
                <Text
                  style={[TYPE_SCALE.caption, { marginTop: SPACE.tight, fontWeight: '500' }]}
                  className="text-center text-muted-foreground">
                  Add your first expense by scan, voice or manual entry.
                </Text>
                <Pressable
                  onPress={() => router.push('/(root)/(tabs)/add-transaction')}
                  style={{
                    marginTop: SPACE.md,
                    height: CONTROL_HEIGHT.compact,
                    borderRadius: RADIUS.full,
                    paddingHorizontal: SPACE.md,
                  }}
                  className="items-center justify-center bg-primary active:opacity-90">
                  <Text style={[TYPE_SCALE.caption, { fontWeight: '700' }]} className="text-primary-foreground">
                    Add transaction
                  </Text>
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
