import React, { useMemo } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { eachDayOfInterval, format, startOfDay, startOfMonth } from 'date-fns';
import { Transaction, TransactionType } from '@/lib/services/transactions';
import { useThemeColors } from '@/lib/theme';
import { useUserStore } from '@/store/userStore';
import { formatPrice } from '@/lib/utils/utils';

// Charts need hex values. Same shades as Home (green-400 / red-400).
const INCOME_COLOR = '#4ADE80';
const EXPENSE_COLOR = '#F87171';

// Horizontal space around the chart: list padding (20 x 2) + card padding (20 x 2)
const SIDE_SPACE = 80;
const Y_AXIS_WIDTH = 34;
const INITIAL_SPACING = 4;
const PAIR_GAP = 1;

const dayKey = (d: Date) => format(d, 'yyyy-MM-dd');

/** 85984 -> "86k" / "86k"; INR uses k, L, Cr. Others use k, M, B. */
function compact(n: number, currency: string) {
  const units: [number, string][] =
    currency === 'INR'
      ? [[1e7, 'Cr'], [1e5, 'L'], [1e3, 'k']]
      : [[1e9, 'B'], [1e6, 'M'], [1e3, 'k']];
  for (const [size, suffix] of units) {
    if (Math.abs(n) >= size) {
      const v = n / size;
      return `${Number.isInteger(v) ? v : v.toFixed(1)}${suffix}`;
    }
  }
  return String(Math.round(n));
}

/** Round the top of the scale to a clean number, split into 3 equal steps. */
function niceScale(maxValue: number) {
  if (maxValue <= 0) return { max: 3 };
  const raw = maxValue / 3;
  const exp = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((f) => f * exp).find((s) => s >= raw) ?? 10 * exp;
  return { max: step * 3 };
}

export function DailyChartCard({
  transactions,
  type,
}: {
  transactions: Transaction[];
  /** Pass your typeFilter: 'INCOME' | 'EXPENSE' | null (null = show both) */
  type: TransactionType | null;
}) {
  const colors = useThemeColors();
  const currency = useUserStore((state) => state.currency);
  const { width: screenWidth } = useWindowDimensions();

  const mode: 'ALL' | 'INCOME' | 'EXPENSE' = type ?? 'ALL';
  const monthName = format(new Date(), 'MMMM');

  // 1) Daily totals for the current month (one pass over the transactions)
  const { daily, totalIncome, totalExpense } = useMemo(() => {
    const today = startOfDay(new Date());
    const days = eachDayOfInterval({ start: startOfMonth(today), end: today });

    const income: Record<string, number> = {};
    const expense: Record<string, number> = {};
    for (const tx of transactions) {
      const key = dayKey(new Date(tx.date));
      if (tx.type === 'INCOME') income[key] = (income[key] ?? 0) + tx.amount;
      else if (tx.type === 'EXPENSE') expense[key] = (expense[key] ?? 0) + tx.amount;
    }

    const daily = days.map((d) => {
      const key = dayKey(d);
      return { date: d, day: d.getDate(), income: income[key] ?? 0, expense: expense[key] ?? 0 };
    });

    return {
      daily,
      totalIncome: daily.reduce((sum, d) => sum + d.income, 0),
      totalExpense: daily.reduce((sum, d) => sum + d.expense, 0),
    };
  }, [transactions]);

  const valueOf = (d: (typeof daily)[number]) => (mode === 'INCOME' ? d.income : d.expense);

  const isEmpty =
    mode === 'ALL'
      ? totalIncome === 0 && totalExpense === 0
      : (mode === 'INCOME' ? totalIncome : totalExpense) === 0;

  // 2) Scale and bar sizes: the whole month fits in the card, no scrolling
  const maxData =
    mode === 'ALL'
      ? Math.max(...daily.map((d) => Math.max(d.income, d.expense)), 0)
      : Math.max(...daily.map(valueOf), 0);
  const { max: scaleMax } = niceScale(maxData);

  const chartWidth = Math.max(screenWidth - SIDE_SPACE - Y_AXIS_WIDTH, 160);
  const slot = Math.floor((chartWidth - INITIAL_SPACING) / daily.length); // width per day

  const pairBarWidth = Math.min(Math.max(Math.floor(slot * 0.34), 3), 12);
  const singleBarWidth = Math.min(Math.max(Math.floor(slot * 0.6), 3), 16);
  const barWidth = mode === 'ALL' ? pairBarWidth : singleBarWidth;

  const bars = useMemo(() => {
    const labelFor = (day: number) =>
      daily.length <= 10 || day === 1 || day % 5 === 0 ? String(day) : '';

    if (mode === 'ALL') {
      const daySpacing = Math.max(slot - pairBarWidth * 2 - PAIR_GAP, 1);
      return daily.flatMap((d) => [
        {
          value: d.income,
          frontColor: INCOME_COLOR,
          spacing: PAIR_GAP,
          label: labelFor(d.day),
          labelWidth: pairBarWidth * 2 + PAIR_GAP,
        },
        { value: d.expense, frontColor: EXPENSE_COLOR, spacing: daySpacing },
      ]);
    }

    const color = mode === 'INCOME' ? INCOME_COLOR : EXPENSE_COLOR;
    const spacing = Math.max(slot - singleBarWidth, 1);
    return daily.map((d) => ({
      value: mode === 'INCOME' ? d.income : d.expense,
      frontColor: color,
      spacing,
      label: labelFor(d.day),
      labelWidth: slot,
    }));
  }, [daily, mode, slot, pairBarWidth, singleBarWidth]);

  // 3) Numbers for the single-type view
  const activeTotal = mode === 'INCOME' ? totalIncome : totalExpense;
  const peak = daily.reduce((best, d) => (valueOf(d) > valueOf(best) ? d : best), daily[0]);
  const average = Math.round(activeTotal / daily.length);

  const title = mode === 'ALL' ? 'Income & expense' : mode === 'INCOME' ? 'Income' : 'Expense';

  return (
    <View className="mb-4 rounded-2xl border border-border bg-card p-5">
      {/* Title + month */}
      <View className="flex-row items-baseline justify-between">
        <Text className="text-base font-bold text-foreground">{title}</Text>
        <Text className="text-sm font-semibold text-muted-foreground">{monthName}</Text>
      </View>

      {/* ===== Month totals ===== */}
      {mode === 'ALL' ? (
        <View className="mt-3">
          <Text className="mb-2 text-xs text-muted-foreground">Total in {monthName}</Text>
          <View className="flex-row gap-3">
            <View className="flex-1 rounded-xl bg-secondary px-3 py-2.5">
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-green-400" />
                <Text className="text-[11px] font-medium text-muted-foreground">Income</Text>
              </View>
              <Text className="mt-1 text-sm font-bold text-foreground" numberOfLines={1}>
                {formatPrice(totalIncome, currency)}
              </Text>
            </View>
            <View className="flex-1 rounded-xl bg-secondary px-3 py-2.5">
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-red-400" />
                <Text className="text-[11px] font-medium text-muted-foreground">Expense</Text>
              </View>
              <Text className="mt-1 text-sm font-bold text-foreground" numberOfLines={1}>
                {formatPrice(totalExpense, currency)}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View className="mt-3">
          <Text className="text-xs text-muted-foreground">
            {mode === 'INCOME' ? 'Total earned' : 'Total spent'} in {monthName}
          </Text>
          <Text
            className="mt-1 text-[28px] font-extrabold tracking-tight text-foreground"
            numberOfLines={1}
            adjustsFontSizeToFit>
            {formatPrice(activeTotal, currency)}
          </Text>
        </View>
      )}

      {isEmpty ? (
        <View className="mt-5 items-center rounded-xl border border-dashed border-border px-4 py-8">
          <Text className="text-sm font-semibold text-foreground">
            {mode === 'ALL'
              ? `No transactions in ${monthName}`
              : mode === 'INCOME'
                ? `No income in ${monthName}`
                : `No expenses in ${monthName}`}
          </Text>
          <Text className="mt-1 text-center text-xs text-muted-foreground">
            The chart will appear when you add one.
          </Text>
        </View>
      ) : (
        <>
          {/* ===== Chart ===== */}
          <View className="mt-5 flex-row items-start justify-between">
            <View>
              <Text className="text-sm font-bold text-foreground">Day by day</Text>
              <Text className="mt-0.5 text-[11px] text-muted-foreground">Each bar is one day</Text>
            </View>
            {mode === 'ALL' && (
              <View className="flex-row gap-3 pt-0.5">
                <View className="flex-row items-center gap-1.5">
                  <View className="h-2 w-2 rounded-full bg-green-400" />
                  <Text className="text-[11px] text-muted-foreground">Income</Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <View className="h-2 w-2 rounded-full bg-red-400" />
                  <Text className="text-[11px] text-muted-foreground">Expense</Text>
                </View>
              </View>
            )}
          </View>

          <View className="mt-4 overflow-hidden">
            <BarChart
              data={bars}
              width={chartWidth}
              height={120}
              barWidth={barWidth}
              initialSpacing={INITIAL_SPACING}
              endSpacing={0}
              maxValue={scaleMax}
              noOfSections={3}
              disableScroll
              yAxisLabelWidth={Y_AXIS_WIDTH}
              yAxisThickness={0}
              yAxisTextStyle={{ color: colors.mutedForeground, fontSize: 9 }}
              formatYLabel={(label: string) => compact(Number(label), currency)}
              xAxisColor={colors.border}
              rulesColor={colors.border}
              rulesType="solid"
              xAxisLabelTextStyle={{ color: colors.mutedForeground, fontSize: 9 }}
              isThreeD={false}
              roundedTop
            />
          </View>
          <Text className="mt-1 text-center text-[10px] text-muted-foreground">Day of the month</Text>

          {/* ===== Highlights (single type only) ===== */}
          {mode !== 'ALL' && (
            <View className="mt-4 flex-row gap-3">
              <View className="flex-1 rounded-xl bg-secondary px-3 py-2.5">
                <Text className="text-[11px] font-medium text-muted-foreground">Highest day</Text>
                <Text className="mt-1 text-sm font-bold text-foreground" numberOfLines={1}>
                  {formatPrice(valueOf(peak), currency)}
                </Text>
                <Text className="mt-0.5 text-[11px] text-muted-foreground">
                  {format(peak.date, 'd MMM')}
                </Text>
              </View>
              <View className="flex-1 rounded-xl bg-secondary px-3 py-2.5">
                <Text className="text-[11px] font-medium text-muted-foreground">Average per day</Text>
                <Text className="mt-1 text-sm font-bold text-foreground" numberOfLines={1}>
                  {formatPrice(average, currency)}
                </Text>
                <Text className="mt-0.5 text-[11px] text-muted-foreground">
                  over {daily.length} {daily.length === 1 ? 'day' : 'days'}
                </Text>
              </View>
            </View>
          )}
        </>
      )}
    </View>
  );
}