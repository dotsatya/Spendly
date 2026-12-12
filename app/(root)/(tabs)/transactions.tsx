import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// import { TransactionRow } from '@/components/TransactionRow';
import { useAccountsQuery } from '@/hooks/queries/useAccountsQuery';
import { useTransactionsQuery } from '@/hooks/queries/useTransactionsQuery';
import { Transaction, TransactionType } from '@/lib/services/transactions';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';

import { eachDayOfInterval, format, startOfDay, startOfMonth } from 'date-fns';
import { BarChart } from 'react-native-gifted-charts';
import { useDeleteTransaction } from '@/hooks/mutation/useTransactionMutations';
import { exportTransactionsToCsv } from '@/lib/utils/exportTransactions';
import { TransactionRow } from '@/components/home/TransactionRow';
import { useThemeColors } from '@/lib/theme';
import { TransactionsFilters } from '@/components/transactions/TransactionsFilters';
import { DailyChartCard } from '@/components/transactions/DailyChartCard';

const FILTERS = ['All', 'Income', 'Expense'] as const;

function dayKey(date: Date) {
  return format(date, 'yyyy-MM-dd');
}

function currentMonthDays() {
  const today = startOfDay(new Date());
  return eachDayOfInterval({ start: startOfMonth(today), end: today }).map((d) => ({
    key: dayKey(d),
    label: format(d, 'd MMM'),
  }));
}

export default function TransactionsTab() {
  const colors = useThemeColors();
  const router = useRouter();

  const [activeFilter, setActiveFilter] = useState<(typeof FILTERS)[number]>('All');
  const [activeAccountId, setActiveAccountId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [exporting, setExporting] = useState(false);

  const typeFilter: TransactionType | null =
    activeFilter === 'Income' ? 'INCOME' : activeFilter === 'Expense' ? 'EXPENSE' : null;

  const {
    data: transactions = [],
    isLoading: transactionsLoading,
    isRefetching: transactionsRefetching,
    isError: transactionsError,
    refetch: refetchTransactions,
  } = useTransactionsQuery({ type: typeFilter, accountId: activeAccountId });
  const { data: accounts = [], refetch: refetchAccounts } = useAccountsQuery();
  const { mutateAsync: removeTransaction } = useDeleteTransaction();

  const loading = transactionsLoading;
  const refreshing = transactionsRefetching;
  const error = transactionsError;

  const loadData = () => {
    refetchTransactions();
    refetchAccounts();
  };

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter(
      (tx) => tx.description?.toLowerCase().includes(q) || tx.category.toLowerCase().includes(q)
    );
  }, [transactions, search]);

  const dailyIncomeExpense = useMemo(() => {
    const days = currentMonthDays();
    return days.flatMap(({ key, label }) => {
      const income = transactions
        .filter((tx) => tx.type === 'INCOME' && dayKey(new Date(tx.date)) === key)
        .reduce((sum, tx) => sum + tx.amount, 0);
      const expense = transactions
        .filter((tx) => tx.type === 'EXPENSE' && dayKey(new Date(tx.date)) === key)
        .reduce((sum, tx) => sum + tx.amount, 0);
      return [
        { value: income, label, frontColor: '#3DDC84' },
        { value: expense, frontColor: '#FF6B4A' },
      ];
    });
  }, [transactions]);

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const { count } = await exportTransactionsToCsv(transactions);
      if (count === 0) {
        Alert.alert('Nothing to export', 'No transactions in the export window.');
      }
    } catch (err) {
      console.error('Export failed:', err);
      Alert.alert('Error', "Couldn't export transactions.");
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = (tx: Transaction) => {
    Alert.alert('Delete transaction', 'Are you sure you want to delete this transaction?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const { error: deleteError } = await removeTransaction(tx);
          if (deleteError) {
            Alert.alert('Error', "Couldn't delete this transaction.");
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      {/* ===== Title + export ===== */}
      <View className="flex-row items-center justify-between px-5 pb-3 pt-4">
        <Text className="text-2xl font-extrabold tracking-tight text-foreground">Transactions</Text>

        <Pressable
          onPress={handleExport}
          disabled={exporting}
          className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card active:bg-accent">
          {exporting ? (
            <ActivityIndicator size="small" color={colors.mutedForeground} />
          ) : (
            <Feather name="download" size={16} color={colors.foreground} />
          )}
        </Pressable>
      </View>

      <TransactionsFilters
        search={search}
        onSearchChange={setSearch}
        filters={FILTERS}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        accounts={accounts}
        activeAccountId={activeAccountId}
        onAccountChange={setActiveAccountId}
      />



{loading ? (
  <View className="px-5 pt-2">
    {[0, 1, 2, 3].map((i) => (
      <View
        key={i}
        className="mb-2.5 flex-row items-center gap-3 rounded-2xl border border-border bg-card p-4">
        <View className="h-10 w-10 rounded-full bg-muted" />
        <View className="flex-1 gap-2">
          <View className="h-3 w-1/2 rounded-full bg-muted" />
          <View className="h-2.5 w-1/3 rounded-full bg-muted" />
        </View>
        <View className="h-3 w-14 rounded-full bg-muted" />
      </View>
    ))}
  </View>
) : error ? (
  <View className="flex-1 items-center justify-center px-10">
    <View className="h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
      <Feather name="alert-circle" size={24} color={colors.destructive} />
    </View>
    <Text className="mt-4 text-base font-bold text-foreground">Couldn&apos;t load transactions</Text>
    <Text className="mt-1 text-center text-xs leading-5 text-muted-foreground">
      Check your connection and try again.
    </Text>
    <Pressable
      onPress={() => loadData()}
      className="mt-5 h-11 items-center justify-center rounded-full bg-primary px-6 active:opacity-90">
      <Text className="text-sm font-bold text-primary-foreground">Retry</Text>
    </Pressable>
  </View>
) : (
  <FlatList
    data={filteredTransactions}
    keyExtractor={(item) => item.id}
    renderItem={({ item }) => <TransactionRow tx={item} onDelete={() => handleDelete(item)} />}
    contentContainerStyle={{
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 100,
    }}
    refreshControl={
      <RefreshControl
        refreshing={refreshing}
        onRefresh={loadData}
        tintColor={colors.chart2}
        colors={[colors.chart2]}
      />
    }
 ListHeaderComponent={
  transactions.length > 0 ? (
    <DailyChartCard transactions={transactions} type={typeFilter} />
  ) : undefined
}
    ListEmptyComponent={
      <View className="items-center rounded-2xl border border-dashed border-border bg-card px-6 py-10">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-secondary">
          <Feather name="inbox" size={24} color={colors.mutedForeground} />
        </View>
        <Text className="mt-4 text-base font-bold text-foreground">
          {search ? 'No matching transactions' : 'No transactions yet'}
        </Text>
        <Text className="mt-1 text-center text-xs leading-5 text-muted-foreground">
          {search
            ? 'Try a different word, or clear the search.'
            : 'Add your first expense by scan, voice or manual entry.'}
        </Text>
        {!search && (
          <Pressable
            onPress={() => router.push('/(root)/(tabs)/add-transaction')}
            className="mt-5 h-11 items-center justify-center rounded-full bg-primary px-6 active:opacity-90">
            <Text className="text-sm font-bold text-primary-foreground">Add transaction</Text>
          </Pressable>
        )}
      </View>
    }
  />
)}

{/* ===== Add button ===== */}
<TouchableOpacity
  onPress={() => router.push('/(root)/(tabs)/add-transaction')}
  className="absolute right-5 h-14 w-14 items-center justify-center rounded-full bg-primary shadow-lg"
  style={{ bottom: 90 }}
  activeOpacity={0.85}>
  <Feather name="plus" size={24} color={colors.primaryForeground} />
</TouchableOpacity>
    </SafeAreaView>
  );
}
