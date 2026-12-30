import React from 'react';
import { CategoryIconGlyph } from '@/components/CategoryIconGlyph';
import { getCategoryConfig } from '@/constants/categories';
import { CONTROL_HEIGHT, RADIUS, SPACE, TABULAR_NUMS, TYPE_SCALE } from '@/constants/designTokens';
import { Transaction } from '@/lib/services/transactions';
import { useThemeColors } from '@/lib/theme';
import { formatPrice } from '@/lib/utils/utils';
import { useUserStore } from '@/store/userStore';
import { Feather } from '@expo/vector-icons';
import { format, isToday, isYesterday } from 'date-fns';
import { Text, TouchableOpacity, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

const AI_INPUT_ICON: Partial<
  Record<Transaction['input_method'], keyof typeof Feather.glyphMap>
> = {
  RECEIPT_SCAN: 'camera',
  VOICE: 'mic',
};

function formatGroupDateLabel(dateString: string): string {
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return 'UNKNOWN';
  if (isToday(d)) return 'TODAY';
  if (isYesterday(d)) return 'YESTERDAY';
  return format(d, 'EEE, MMM d').toUpperCase();
}

function formatTxSubLabel(tx: Transaction, categoryLabel: string, showDate: boolean): string {
  const d = new Date(tx.date);
  if (!showDate || Number.isNaN(d.getTime())) {
    return categoryLabel;
  }
  const datePart = isToday(d) ? 'Today' : isYesterday(d) ? 'Yesterday' : format(d, 'd MMM');
  return `${categoryLabel} · ${datePart}`;
}

type TransactionDateGroup = {
  key: string;
  label: string;
  totalAmount: number;
  items: Transaction[];
};

/** Groups transactions by calendar day while preserving their incoming order. */
export function groupTransactionsByDate(transactions: Transaction[]): TransactionDateGroup[] {
  const groups: TransactionDateGroup[] = [];
  const byKey = new Map<string, TransactionDateGroup>();

  for (const tx of transactions) {
    const d = new Date(tx.date);
    const key = Number.isNaN(d.getTime()) ? 'unknown' : format(d, 'yyyy-MM-dd');
    let group = byKey.get(key);
    if (!group) {
      group = {
        key,
        label: formatGroupDateLabel(tx.date),
        totalAmount: 0,
        items: [],
      };
      byKey.set(key, group);
      groups.push(group);
    }
    group.items.push(tx);
    group.totalAmount += tx.type === 'INCOME' ? tx.amount : -tx.amount;
  }

  return groups;
}

export function TransactionDateHeader({
  label,
  totalAmount,
}: {
  label: string;
  totalAmount: number;
}) {
  const currency = useUserStore((state) => state.currency);
  const absTotal = Math.abs(totalAmount);
  const prefix = totalAmount > 0 ? '+' : totalAmount < 0 ? '-' : '';

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: SPACE.tight,
        paddingTop: SPACE.sm,
        paddingBottom: SPACE.xs,
      }}>
      <Text
        style={[TYPE_SCALE.caption, { textTransform: 'uppercase', letterSpacing: 1 }]}
        className="text-muted-foreground">
        {label}
      </Text>
      <Text style={[TYPE_SCALE.caption, TABULAR_NUMS]} className="text-muted-foreground">
        {prefix}
        {formatPrice(absTotal, currency)}
      </Text>
    </View>
  );
}

export const TransactionRow = React.memo(function TransactionRow({
  tx,
  onDelete,
  showDate = false,
}: {
  tx: Transaction;
  onDelete?: () => void;
  showDate?: boolean;
}) {
  const colors = useThemeColors();
  const currency = useUserStore((state) => state.currency);

  const config = getCategoryConfig(tx.category);
  const isIncome = tx.type === 'INCOME';
  const aiIcon = AI_INPUT_ICON[tx.input_method];
  const subLabel = formatTxSubLabel(tx, config.label, showDate);

  const row = (
    <View
      style={{
        minHeight: CONTROL_HEIGHT.cta,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SPACE.xs,
        paddingLeft: SPACE.xs,
        paddingRight: SPACE.tight,
      }}
      className="bg-background">
      {/* Monochrome circular icon badge */}
      <View style={{ position: 'relative', marginRight: SPACE.sm }}>
        <View
          style={{
            width: CONTROL_HEIGHT.compact,
            height: CONTROL_HEIGHT.compact,
            borderRadius: RADIUS.full,
          }}
          className="items-center justify-center bg-secondary">
          <CategoryIconGlyph
            category={tx.category}
            size={18}
            color={colors.mutedForeground}
            strokeWidth={1.9}
          />
        </View>
        {aiIcon ? (
          <View
            style={{ width: SPACE.sm, height: SPACE.sm, borderRadius: RADIUS.full }}
            className="absolute -bottom-0.5 -right-0.5 items-center justify-center border border-border bg-background">
            <Feather name={aiIcon} size={8} color={colors.foreground} />
          </View>
        ) : null}
      </View>

      {/* Title & subtle metadata */}
      <View style={{ flex: 1, paddingRight: SPACE.sm }}>
        <Text
          style={[TYPE_SCALE.body, { fontWeight: '600' }]}
          className="text-foreground"
          numberOfLines={1}>
          {tx.description || config.label}
        </Text>
        <View style={{ marginTop: 2, flexDirection: 'row', alignItems: 'center', gap: SPACE.tight }}>
          <Text style={TYPE_SCALE.caption} className="text-muted-foreground" numberOfLines={1}>
            {subLabel}
          </Text>
          {tx.is_flagged ? (
            <View style={{ marginLeft: SPACE.tight, flexDirection: 'row', alignItems: 'center', gap: SPACE.tight }}>
              <Feather name="alert-triangle" size={12} color={colors.destructive} />
              <Text style={TYPE_SCALE.caption} className="text-destructive">
                Flagged
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Amount */}
      <View className="items-end">
        <Text
          style={[TYPE_SCALE.body, TABULAR_NUMS, { fontWeight: '700' }]}
          className={
            isIncome
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-red-500 dark:text-red-400'
          }>
          {isIncome ? '+' : '-'}
          {formatPrice(tx.amount, currency)}
        </Text>
      </View>
    </View>
  );

  if (!onDelete) {
    return row;
  }

  return (
    <Swipeable
      overshootRight={false}
      dragOffsetFromRight={-28}
      dragOffsetFromLeft={9999}
      rightThreshold={40}
      renderRightActions={() => (
        <TouchableOpacity
          onPress={onDelete}
          activeOpacity={0.85}
          className="ml-2 my-1 w-16 items-center justify-center rounded-xl bg-destructive">
          <Feather name="trash-2" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      )}>
      {row}
    </Swipeable>
  );
});
