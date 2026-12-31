import { useMemo, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import {
  eachDayOfInterval,
  eachMonthOfInterval,
  endOfMonth,
  format,
  isSameMonth,
  startOfDay,
  startOfMonth,
} from 'date-fns';
import { ChevronDown } from 'lucide-react-native';
import {
  getDefaultMonthPeriod,
  getTimeRangeLabel,
  parseTimeRangePeriod,
  TimeRangeModal,
} from '@/components/TimeRangeModal';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { CONTROL_HEIGHT, RADIUS, SPACE, TABULAR_NUMS, TYPE_SCALE } from '@/constants/designTokens';
import { Transaction, TransactionType } from '@/lib/services/transactions';
import { useThemeColors } from '@/lib/theme';
import { useUserStore } from '@/store/userStore';
import { formatPrice } from '@/lib/utils/utils';

// Charts need hex values. Same shades as Home (green-400 / red-400).
const INCOME_COLOR = '#4ADE80';
const EXPENSE_COLOR = '#F87171';

// Horizontal space around the chart: list padding (16 x 2) + card padding (16 x 2)
const SIDE_SPACE = 64;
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
  const [selectedPeriod, setSelectedPeriod] = useState<string>(() => getDefaultMonthPeriod());
  const [pickerOpen, setPickerOpen] = useState(false);

  const {
    isDay: isDayMode,
    isAllTime,
    dayDate: selectedDayDate,
    monthDate: selectedMonthDate,
  } = useMemo(() => parseTimeRangePeriod(selectedPeriod), [selectedPeriod]);

  const periodLabel = getTimeRangeLabel(selectedPeriod);

  // 1) Totals & buckets for the selected period (day, month, or all time)
  const { daily, totalIncome, totalExpense } = useMemo(() => {
    const today = startOfDay(new Date());

    if (isDayMode) {
      const targetKey = dayKey(selectedDayDate);
      let income = 0;
      let expense = 0;
      for (const tx of transactions) {
        if (dayKey(new Date(tx.date)) !== targetKey) continue;
        if (tx.type === 'INCOME') income += tx.amount;
        else if (tx.type === 'EXPENSE') expense += tx.amount;
      }

      return {
        daily: [
          {
            date: selectedDayDate,
            day: selectedDayDate.getDate(),
            shortLabel: format(selectedDayDate, 'd MMM'),
            income,
            expense,
          },
        ],
        totalIncome: income,
        totalExpense: expense,
      };
    }

    if (isAllTime) {
      const incomeByMonth: Record<string, number> = {};
      const expenseByMonth: Record<string, number> = {};
      let minDate = startOfMonth(today);

      for (const tx of transactions) {
        const d = new Date(tx.date);
        if (Number.isNaN(d.getTime())) continue;
        if (d < minDate) minDate = startOfMonth(d);
        const key = format(d, 'yyyy-MM');
        if (tx.type === 'INCOME') incomeByMonth[key] = (incomeByMonth[key] ?? 0) + tx.amount;
        else if (tx.type === 'EXPENSE') expenseByMonth[key] = (expenseByMonth[key] ?? 0) + tx.amount;
      }

      const months = eachMonthOfInterval({ start: minDate, end: startOfMonth(today) });
      const buckets = months.map((m) => {
        const key = format(m, 'yyyy-MM');
        return {
          date: m,
          day: m.getMonth() + 1,
          shortLabel: format(m, 'MMM'),
          income: incomeByMonth[key] ?? 0,
          expense: expenseByMonth[key] ?? 0,
        };
      });

      return {
        daily: buckets,
        totalIncome: buckets.reduce((sum, b) => sum + b.income, 0),
        totalExpense: buckets.reduce((sum, b) => sum + b.expense, 0),
      };
    }

    const targetMonth = selectedMonthDate;
    const intervalEnd = isSameMonth(targetMonth, today) ? today : endOfMonth(targetMonth);
    const days = eachDayOfInterval({ start: startOfMonth(targetMonth), end: intervalEnd });

    const income: Record<string, number> = {};
    const expense: Record<string, number> = {};
    for (const tx of transactions) {
      const key = dayKey(new Date(tx.date));
      if (tx.type === 'INCOME') income[key] = (income[key] ?? 0) + tx.amount;
      else if (tx.type === 'EXPENSE') expense[key] = (expense[key] ?? 0) + tx.amount;
    }

    const buckets = days.map((d) => {
      const key = dayKey(d);
      return {
        date: d,
        day: d.getDate(),
        shortLabel: String(d.getDate()),
        income: income[key] ?? 0,
        expense: expense[key] ?? 0,
      };
    });

    return {
      daily: buckets,
      totalIncome: buckets.reduce((sum, d) => sum + d.income, 0),
      totalExpense: buckets.reduce((sum, d) => sum + d.expense, 0),
    };
  }, [transactions, isDayMode, selectedDayDate, isAllTime, selectedMonthDate]);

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
    const labelFor = (d: (typeof daily)[number]) => {
      if (isAllTime || isDayMode) return d.shortLabel;
      return daily.length <= 10 || d.day === 1 || d.day % 5 === 0 ? String(d.day) : '';
    };

    if (mode === 'ALL') {
      const daySpacing = Math.max(slot - pairBarWidth * 2 - PAIR_GAP, 1);
      return daily.flatMap((d) => [
        {
          value: d.income,
          frontColor: INCOME_COLOR,
          spacing: PAIR_GAP,
          label: labelFor(d),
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
      label: labelFor(d),
      labelWidth: slot,
    }));
  }, [daily, mode, slot, pairBarWidth, singleBarWidth, isAllTime, isDayMode]);

  // 3) Numbers for the single-type view
  const activeTotal = mode === 'INCOME' ? totalIncome : totalExpense;
  const peak = daily.reduce((best, d) => (valueOf(d) > valueOf(best) ? d : best), daily[0]);
  const average = Math.round(activeTotal / daily.length);

  const title = mode === 'ALL' ? 'Income & expense' : mode === 'INCOME' ? 'Income' : 'Expense';

  return (
    <GlassSurface tier="elevated" radius={RADIUS.md} style={{ marginBottom: SPACE.sm }}>
      <View style={{ padding: SPACE.sm }}>
        {/* Title + period dropdown */}
      <View className="flex-row items-center justify-between">
        <Text style={[TYPE_SCALE.body, { fontWeight: '700' }]} className="text-foreground">
          {title}
        </Text>
        <Pressable
          onPress={() => setPickerOpen(true)}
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
            {periodLabel}
          </Text>
          <ChevronDown size={14} color={colors.mutedForeground} />
        </Pressable>
      </View>

      {/* ===== Period totals ===== */}
      {mode === 'ALL' ? (
        <View style={{ marginTop: SPACE.xs + SPACE.tight }}>
          <Text
            style={[TYPE_SCALE.caption, { marginBottom: SPACE.xs, fontWeight: '500' }]}
            className="text-muted-foreground">
            {isAllTime ? 'All-time total' : `Total in ${periodLabel}`}
          </Text>
          <View style={{ flexDirection: 'row', gap: SPACE.xs + SPACE.tight }}>
            <View
              style={{
                flex: 1,
                borderRadius: RADIUS.md,
                paddingHorizontal: SPACE.xs + SPACE.tight,
                paddingVertical: SPACE.xs,
              }}
              className="bg-secondary">
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-green-400" />
                <Text style={[TYPE_SCALE.caption, { fontWeight: '500' }]} className="text-muted-foreground">
                  Income
                </Text>
              </View>
              <Text
                style={[TYPE_SCALE.body, TABULAR_NUMS, { fontWeight: '700', marginTop: SPACE.tight }]}
                className="text-foreground"
                numberOfLines={1}>
                {formatPrice(totalIncome, currency)}
              </Text>
            </View>
            <View
              style={{
                flex: 1,
                borderRadius: RADIUS.md,
                paddingHorizontal: SPACE.xs + SPACE.tight,
                paddingVertical: SPACE.xs,
              }}
              className="bg-secondary">
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-red-400" />
                <Text style={[TYPE_SCALE.caption, { fontWeight: '500' }]} className="text-muted-foreground">
                  Expense
                </Text>
              </View>
              <Text
                style={[TYPE_SCALE.body, TABULAR_NUMS, { fontWeight: '700', marginTop: SPACE.tight }]}
                className="text-foreground"
                numberOfLines={1}>
                {formatPrice(totalExpense, currency)}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View className="mt-2.5 flex-row items-end justify-between gap-3">
          <View className="flex-1">
            <Text style={[TYPE_SCALE.caption, { fontWeight: '500' }]} className="text-muted-foreground">
              {mode === 'INCOME' ? 'Earned' : 'Spent'} {isAllTime ? 'all time' : `in ${periodLabel}`}
            </Text>
            <Text
              style={[TYPE_SCALE.title, TABULAR_NUMS, { marginTop: 2 }]}
              className="text-foreground"
              numberOfLines={1}
              adjustsFontSizeToFit>
              {formatPrice(activeTotal, currency)}
            </Text>
          </View>

          {!isEmpty ? (
            <View className="flex-row gap-2">
              <View
                style={{
                  borderRadius: RADIUS.md,
                  paddingHorizontal: SPACE.xs + SPACE.tight,
                  paddingVertical: SPACE.tight + 2,
                }}
                className="bg-secondary">
                <Text style={[TYPE_SCALE.caption, { fontWeight: '500' }]} className="text-muted-foreground">
                  Peak ({format(peak.date, isAllTime ? 'MMM' : 'd MMM')})
                </Text>
                <Text
                  style={[TYPE_SCALE.caption, TABULAR_NUMS, { fontWeight: '700' }]}
                  className="text-foreground"
                  numberOfLines={1}>
                  {formatPrice(valueOf(peak), currency)}
                </Text>
              </View>
              <View
                style={{
                  borderRadius: RADIUS.md,
                  paddingHorizontal: SPACE.xs + SPACE.tight,
                  paddingVertical: SPACE.tight + 2,
                }}
                className="bg-secondary">
                <Text style={[TYPE_SCALE.caption, { fontWeight: '500' }]} className="text-muted-foreground">
                  Avg/{isAllTime ? 'mo' : 'day'}
                </Text>
                <Text
                  style={[TYPE_SCALE.caption, TABULAR_NUMS, { fontWeight: '700' }]}
                  className="text-foreground"
                  numberOfLines={1}>
                  {formatPrice(average, currency)}
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      )}

      {isEmpty ? (
        <View
          style={{
            marginTop: SPACE.xs + SPACE.tight,
            borderRadius: RADIUS.md,
            paddingHorizontal: SPACE.sm,
            paddingVertical: SPACE.md,
          }}
          className="items-center border border-dashed border-border">
          <Text style={[TYPE_SCALE.body, { fontWeight: '600' }]} className="text-foreground">
            {mode === 'ALL'
              ? isAllTime
                ? 'No transactions recorded'
                : `No transactions in ${periodLabel}`
              : mode === 'INCOME'
                ? isAllTime
                  ? 'No income recorded'
                  : `No income in ${periodLabel}`
                : isAllTime
                  ? 'No expenses recorded'
                  : `No expenses in ${periodLabel}`}
          </Text>
          <Text
            style={[TYPE_SCALE.caption, { marginTop: SPACE.tight, fontWeight: '500' }]}
            className="text-center text-muted-foreground">
            The chart will appear when you add one.
          </Text>
        </View>
      ) : (
        <>
          {/* ===== Compact Chart ===== */}
          <View className="mt-3 overflow-hidden">
            <BarChart
              data={bars}
              width={chartWidth}
              height={96}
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
        </>
      )}

      <TimeRangeModal
        visible={pickerOpen}
        selectedPeriod={selectedPeriod}
        onSelect={setSelectedPeriod}
        onClose={() => setPickerOpen(false)}
      />
      </View>
    </GlassSurface>
  );
}