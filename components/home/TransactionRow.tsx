import { getCategoryConfig } from '@/constants/categories';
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

function formatTxDate(dateString: string): string {
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return '';
  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'd MMM');
}

export function TransactionRow({ tx, onDelete }: { tx: Transaction; onDelete?: () => void }) {
  const colors = useThemeColors();
  const currency = useUserStore((state) => state.currency);

  const config = getCategoryConfig(tx.category);
  const isIncome = tx.type === 'INCOME';
  const aiIcon = AI_INPUT_ICON[tx.input_method];
  const dateLabel = formatTxDate(tx.date);

  const row = (
    <View className="flex-row items-center rounded-2xl border border-border bg-card px-4 py-3.5">
      {/* Squircle category emblem */}
      <View className="relative mr-3.5">
        <View
          className="h-11 w-11 items-center justify-center rounded-xl"
          style={{
            backgroundColor: `${config.color}14`,
            borderWidth: 1,
            borderColor: `${config.color}28`,
          }}>
          <Text className="text-lg">{config.icon}</Text>
        </View>
        {aiIcon ? (
          <View className="absolute -bottom-1 -right-1 h-4 w-4 items-center justify-center rounded-full border border-border bg-background">
            <Feather name={aiIcon} size={9} color={colors.chart2} />
          </View>
        ) : null}
      </View>

      {/* Title & subtle category metadata */}
      <View className="flex-1 pr-3">
        <Text className="text-[15px] font-semibold tracking-tight text-foreground" numberOfLines={1}>
          {tx.description || config.label}
        </Text>
        <View className="mt-1 flex-row items-center gap-1.5">
          <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: config.color }} />
          <Text className="text-xs font-medium text-muted-foreground" numberOfLines={1}>
            {config.label}
          </Text>
          {tx.is_flagged ? (
            <View className="ml-1 flex-row items-center gap-1">
              <Feather name="alert-triangle" size={11} color={colors.destructive} />
              <Text className="text-[11px] font-medium text-destructive">Flagged</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Amount & date */}
      <View className="items-end">
        <Text
          style={{ fontVariant: ['tabular-nums'] }}
          className={`text-[15px] font-bold tracking-tight ${
            isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
          }`}>
          {isIncome ? '+' : '-'}
          {formatPrice(tx.amount, currency)}
        </Text>
        {dateLabel ? (
          <Text className="mt-1 text-[11px] font-medium text-muted-foreground">{dateLabel}</Text>
        ) : null}
      </View>
    </View>
  );

  if (!onDelete) {
    return <View className="mb-2.5">{row}</View>;
  }

  return (
    <View className="mb-2.5">
      <Swipeable
        overshootRight={false}
        renderRightActions={() => (
          <TouchableOpacity
            onPress={onDelete}
            activeOpacity={0.85}
            className="ml-2 w-16 items-center justify-center rounded-2xl bg-destructive">
            <Feather name="trash-2" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        )}>
        {row}
      </Swipeable>
    </View>
  );
}
