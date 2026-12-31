import { Alert, Pressable, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { FlatList } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAccountsQuery } from '@/hooks/queries/useAccountsQuery';
import { useTransactionsQuery } from '@/hooks/queries/useTransactionsQuery';
import { Transaction, TransactionType } from '@/lib/services/transactions';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';

import { useDeleteTransaction } from '@/hooks/mutation/useTransactionMutations';
import {
  TransactionDateHeader,
  TransactionRow,
  groupTransactionsByDate,
} from '@/components/home/TransactionRow';
import { useThemeColors } from '@/lib/theme';
import { getUserFriendlyError } from '@/lib/utils/network';
import { formatPrice } from '@/lib/utils/utils';
import { useUserStore } from '@/store/userStore';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { CONTROL_HEIGHT, RADIUS, SPACE, TABULAR_NUMS, TYPE_SCALE } from '@/constants/designTokens';
import { ExportTransactionsModal } from '@/components/transactions/ExportTransactionsModal';
import { TransactionsFilters, TypeFilterBar } from '@/components/transactions/TransactionsFilters';
import { DailyChartCard } from '@/components/transactions/DailyChartCard';

const FILTERS = ['All', 'Income', 'Expense'] as const;

export default function TransactionsTab() {
  const colors = useThemeColors();
  const currency = useUserStore((state) => state.currency);
  const router = useRouter();
  const params = useLocalSearchParams<{ accountId?: string; type?: string }>();

  const activeFilter: (typeof FILTERS)[number] =
    params.type === 'Income' || params.type === 'Expense' || params.type === 'All'
      ? params.type
      : 'All';
  const activeAccountId = params.accountId || null;

  const [search, setSearch] = useState('');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const deletingIdsRef = useRef<Set<string>>(new Set());

  const typeFilter: TransactionType | null =
    activeFilter === 'Income' ? 'INCOME' : activeFilter === 'Expense' ? 'EXPENSE' : null;

  const {
    data: transactions = [],
    isLoading: transactionsLoading,
    isRefetching: transactionsRefetching,
    isError: transactionsError,
    refetch: refetchTransactions,
  } = useTransactionsQuery({ type: typeFilter, accountId: activeAccountId });
  const { data: allTransactions = [] } = useTransactionsQuery();
  const { data: accounts = [], refetch: refetchAccounts } = useAccountsQuery();
  const { mutateAsync: removeTransaction } = useDeleteTransaction();

  const loading = transactionsLoading;
  const refreshing = transactionsRefetching;
  const error = transactionsError;

  const loadData = () => {
    refetchTransactions();
    refetchAccounts();
  };

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === activeAccountId) ?? null,
    [accounts, activeAccountId]
  );

  const currentBalance = selectedAccount
    ? selectedAccount.balance
    : accounts.reduce((sum, a) => sum + (a.balance ?? 0), 0);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter(
      (tx) => tx.description?.toLowerCase().includes(q) || tx.category.toLowerCase().includes(q)
    );
  }, [transactions, search]);

  const groupedEntries = useMemo(
    () =>
      groupTransactionsByDate(filteredTransactions).flatMap((group) => [
        {
          kind: 'header' as const,
          id: `h-${group.key}`,
          label: group.label,
          totalAmount: group.totalAmount,
        },
        ...group.items.map((tx) => ({ kind: 'item' as const, id: tx.id, tx })),
      ]),
    [filteredTransactions]
  );

  const handleDelete = (tx: Transaction) => {
    if (deletingIdsRef.current.has(tx.id)) return;
    Alert.alert('Delete transaction', 'Are you sure you want to delete this transaction?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (deletingIdsRef.current.has(tx.id)) return;
          deletingIdsRef.current.add(tx.id);
          try {
            const { error: deleteError } = await removeTransaction(tx);
            if (deleteError) {
              Alert.alert(
                'Error',
                getUserFriendlyError(deleteError, "Couldn't delete this transaction.")
              );
            }
          } catch (err) {
            Alert.alert(
              'Error',
              getUserFriendlyError(err, "Couldn't delete this transaction.")
            );
          } finally {
            deletingIdsRef.current.delete(tx.id);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      {/* ===== Title + export ===== */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: SPACE.sm,
          paddingTop: SPACE.sm,
          paddingBottom: SPACE.xs,
        }}>
        <Text style={TYPE_SCALE.title} className="text-foreground">
          Transactions
        </Text>

        <Pressable
          onPress={() => setExportModalOpen(true)}
          style={{
            width: CONTROL_HEIGHT.compact,
            height: CONTROL_HEIGHT.compact,
            borderRadius: RADIUS.full,
          }}
          className="items-center justify-center border border-border bg-card active:bg-accent">
          <Feather name="download" size={16} color={colors.foreground} />
        </Pressable>
      </View>

      <TransactionsFilters
        search={search}
        onSearchChange={setSearch}
        accounts={accounts}
        activeAccountId={activeAccountId}
        onAccountChange={(id) => router.setParams({ accountId: id ?? '' })}
      />

      {loading ? (
        <View style={{ paddingHorizontal: SPACE.sm, paddingTop: SPACE.xs }}>
          {/* Current balance card skeleton */}
          <View
            style={{ borderRadius: RADIUS.md, padding: SPACE.sm, marginBottom: SPACE.sm }}
            className="flex-row items-center justify-between border border-border bg-card">
            <View className="gap-2">
              <View className="h-3 w-24 rounded-full bg-muted" />
              <View className="h-7 w-32 rounded-full bg-muted" />
            </View>
            <View className="h-6 w-16 rounded-full bg-muted" />
          </View>

          {/* Income & expense chart card skeleton */}
          <View
            style={{ borderRadius: RADIUS.md, padding: SPACE.sm, marginBottom: SPACE.sm }}
            className="border border-border bg-card">
            <View className="flex-row items-center justify-between">
              <View className="h-4 w-32 rounded-full bg-muted" />
              <View className="h-7 w-24 rounded-full bg-muted" />
            </View>
            <View className="mt-3 flex-row gap-3">
              <View style={{ borderRadius: RADIUS.md }} className="h-14 flex-1 bg-muted" />
              <View style={{ borderRadius: RADIUS.md }} className="h-14 flex-1 bg-muted" />
            </View>
            <View style={{ borderRadius: RADIUS.md }} className="mt-3 h-24 bg-muted" />
          </View>

          {/* Type filter bar skeleton */}
          <View style={{ borderRadius: RADIUS.md, marginBottom: SPACE.sm, height: 44 }} className="bg-muted" />

          {/* Transaction rows skeleton */}
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={{ borderRadius: RADIUS.md, padding: SPACE.sm, marginBottom: SPACE.xs }}
              className="flex-row items-center gap-3 border border-border bg-card">
              <View
                style={{ width: CONTROL_HEIGHT.compact, height: CONTROL_HEIGHT.compact, borderRadius: RADIUS.full }}
                className="bg-muted"
              />
              <View className="flex-1 gap-2">
                <View className="h-3 w-1/2 rounded-full bg-muted" />
                <View className="h-2.5 w-1/3 rounded-full bg-muted" />
              </View>
              <View className="h-3 w-14 rounded-full bg-muted" />
            </View>
          ))}
        </View>
      ) : error ? (
        <View style={{ paddingHorizontal: SPACE.lg }} className="flex-1 items-center justify-center">
          <View
            style={{ width: CONTROL_HEIGHT.cta, height: CONTROL_HEIGHT.cta, borderRadius: RADIUS.full }}
            className="items-center justify-center bg-destructive/10">
            <Feather name="alert-circle" size={24} color={colors.destructive} />
          </View>
          <Text style={[TYPE_SCALE.title, { marginTop: SPACE.sm }]} className="text-foreground">
            Couldn&apos;t load transactions
          </Text>
          <Text
            style={[TYPE_SCALE.caption, { marginTop: SPACE.tight, fontWeight: '500' }]}
            className="text-center text-muted-foreground">
            Check your connection and try again.
          </Text>
          <Pressable
            onPress={() => loadData()}
            style={{
              marginTop: SPACE.md,
              height: CONTROL_HEIGHT.compact,
              borderRadius: RADIUS.full,
              paddingHorizontal: SPACE.md,
            }}
            className="items-center justify-center bg-primary active:opacity-90">
            <Text style={[TYPE_SCALE.caption, { fontWeight: '700' }]} className="text-primary-foreground">
              Retry
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={groupedEntries}
          keyExtractor={(entry) => entry.id}
          keyboardShouldPersistTaps="handled"
          removeClippedSubviews
          initialNumToRender={14}
          maxToRenderPerBatch={10}
          windowSize={7}
          renderItem={({ item: entry }) =>
            entry.kind === 'header' ? (
              <TransactionDateHeader label={entry.label} totalAmount={entry.totalAmount} />
            ) : (
              <TransactionRow tx={entry.tx} onDelete={() => handleDelete(entry.tx)} />
            )
          }
          contentContainerStyle={{
            paddingHorizontal: SPACE.sm,
            paddingTop: SPACE.xs,
            paddingBottom: SPACE.xxl + SPACE.lg,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={loadData}
              tintColor={colors.foreground}
              colors={[colors.foreground]}
              progressBackgroundColor={colors.popover}
            />
          }
          ListHeaderComponent={
            <View>
              {/* ===== Current Balance Card ===== */}
              {accounts.length > 0 ? (
                <GlassSurface tier="elevated" radius={RADIUS.md} style={{ marginBottom: SPACE.sm }}>
                  <View
                    style={{
                      padding: SPACE.sm,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}>
                    <View>
                      <Text
                        style={[
                          TYPE_SCALE.caption,
                          { textTransform: 'uppercase', letterSpacing: 1 },
                        ]}
                        className="text-muted-foreground">
                        {selectedAccount ? `${selectedAccount.name} balance` : 'Total balance'}
                      </Text>
                      <Text
                        style={[TYPE_SCALE.title, TABULAR_NUMS, { marginTop: SPACE.tight }]}
                        className={currentBalance < 0 ? 'text-destructive' : 'text-foreground'}>
                        {formatPrice(currentBalance, currency)}
                      </Text>
                    </View>
                    <View
                      style={{
                        height: CONTROL_HEIGHT.chip,
                        borderRadius: RADIUS.full,
                        paddingHorizontal: SPACE.sm,
                        justifyContent: 'center',
                      }}
                      className="border border-border bg-secondary">
                      <Text style={TYPE_SCALE.caption} className="text-muted-foreground">
                        {selectedAccount
                          ? selectedAccount.type.replace('_', ' ')
                          : `${accounts.length} ${accounts.length === 1 ? 'account' : 'accounts'}`}
                      </Text>
                    </View>
                  </View>
                </GlassSurface>
              ) : null}

              {transactions.length > 0 ? (
                <DailyChartCard transactions={transactions} type={typeFilter} />
              ) : null}

              <TypeFilterBar
                filters={FILTERS}
                activeFilter={activeFilter}
                onFilterChange={(filter) => router.setParams({ type: filter })}
              />
            </View>
          }
          ListEmptyComponent={
            <View
              style={{ borderRadius: RADIUS.md, paddingHorizontal: SPACE.md, paddingVertical: SPACE.lg }}
              className="items-center border border-dashed border-border bg-card">
              <View
                style={{ width: CONTROL_HEIGHT.cta, height: CONTROL_HEIGHT.cta, borderRadius: RADIUS.full }}
                className="items-center justify-center bg-secondary">
                <Feather name="inbox" size={24} color={colors.mutedForeground} />
              </View>
              <Text style={[TYPE_SCALE.title, { marginTop: SPACE.sm }]} className="text-foreground">
                {search ? 'No matching transactions' : 'No transactions yet'}
              </Text>
              <Text
                style={[TYPE_SCALE.caption, { marginTop: SPACE.tight, fontWeight: '500' }]}
                className="text-center text-muted-foreground">
                {search
                  ? 'Try a different word, or clear the search.'
                  : 'Add your first expense by scan, voice or manual entry.'}
              </Text>
              {!search && (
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
              )}
            </View>
          }
        />
      )}

      {/* ===== Add FAB ===== */}
      <TouchableOpacity
        onPress={() => router.push('/(root)/(tabs)/add-transaction')}
        className="items-center justify-center bg-primary shadow-lg"
        style={{
          position: 'absolute',
          bottom: SPACE.sm,
          right: SPACE.sm,
          width: CONTROL_HEIGHT.cta,
          height: CONTROL_HEIGHT.cta,
          borderRadius: RADIUS.full,
          zIndex: 20,
        }}
        activeOpacity={0.85}>
        <Feather name="plus" size={24} color={colors.primaryForeground} />
      </TouchableOpacity>

      <ExportTransactionsModal
        visible={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        transactions={allTransactions}
        accounts={accounts}
        initialAccountId={activeAccountId}
        initialType={activeFilter}
      />
    </SafeAreaView>
  );
}
