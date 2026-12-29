import React, { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, ToastAndroid } from 'react-native';
import { startOfDay, subDays } from 'date-fns';
import { Calendar } from 'lucide-react-native';
import { FormField, FormSheetModal, SheetButton } from '@/components/FormSheetModal';
import {
  getDefaultMonthPeriod,
  getTimeRangeLabel,
  matchesTimeRange,
  TimeRangeModal,
} from '@/components/TimeRangeModal';
import { TypeFilterBar } from '@/components/transactions/TransactionsFilters';
import { Transaction } from '@/lib/services/transactions';
import { useThemeColors } from '@/lib/theme';
import { exportTransactionsToCsv, exportTransactionsToPdf } from '@/lib/utils/exportTransactions';
import { Account } from '@/types';

type TimingPreset = '7d' | '30d' | 'month' | 'all' | 'custom';
type ExportTypeFilter = 'All' | 'Income' | 'Expense';
type ExportFormat = 'CSV' | 'PDF';

const TIMING_OPTIONS: { key: TimingPreset; label: string }[] = [
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: 'month', label: 'This month' },
  { key: 'all', label: 'All time' },
  { key: 'custom', label: 'Custom' },
];

const TYPE_FILTERS: readonly ExportTypeFilter[] = ['All', 'Income', 'Expense'];
const FORMAT_OPTIONS: readonly ExportFormat[] = ['CSV', 'PDF'];

export function ExportTransactionsModal({
  visible,
  onClose,
  transactions,
  accounts,
  initialAccountId,
  initialType,
}: {
  visible: boolean;
  onClose: () => void;
  transactions: Transaction[];
  accounts: Account[];
  initialAccountId: string | null;
  initialType: ExportTypeFilter;
}) {
  const colors = useThemeColors();
  const [timing, setTiming] = useState<TimingPreset>('30d');
  const [customPeriod, setCustomPeriod] = useState<string>(() => getDefaultMonthPeriod());
  const [customPickerOpen, setCustomPickerOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<ExportTypeFilter>(initialType);
  const [accountId, setAccountId] = useState<string | null>(initialAccountId);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('CSV');
  const [exporting, setExporting] = useState(false);

  const handleOpenReset = () => {
    setTypeFilter(initialType);
    setAccountId(initialAccountId);
  };

  const matchingTransactions = useMemo(() => {
    const todayStart = startOfDay(new Date());
    const cutoff7 = subDays(todayStart, 6);
    const cutoff30 = subDays(todayStart, 29);
    const thisMonthPeriod = getDefaultMonthPeriod();

    return transactions.filter((tx) => {
      if (accountId && tx.account_id !== accountId) return false;
      if (typeFilter === 'Income' && tx.type !== 'INCOME') return false;
      if (typeFilter === 'Expense' && tx.type !== 'EXPENSE') return false;

      const d = new Date(tx.date);
      if (Number.isNaN(d.getTime())) return false;

      if (timing === '7d') return d >= cutoff7;
      if (timing === '30d') return d >= cutoff30;
      if (timing === 'month') return matchesTimeRange(d, thisMonthPeriod);
      if (timing === 'custom') return matchesTimeRange(d, customPeriod);
      return true;
    });
  }, [transactions, accountId, typeFilter, timing, customPeriod]);

  const handleExport = async () => {
    if (exporting) return;
    if (matchingTransactions.length === 0) {
      Alert.alert('Nothing to export', 'No transactions match the selected filters.');
      return;
    }
    setExporting(true);
    try {
      const walletLabel = accountId
        ? (accounts.find((a) => a.id === accountId)?.name ?? 'Wallet')
        : 'All wallets';
      const timingLabel =
        timing === 'custom'
          ? getTimeRangeLabel(customPeriod)
          : (TIMING_OPTIONS.find((t) => t.key === timing)?.label ?? '');
      const summary = `${timingLabel} · ${typeFilter} · ${walletLabel}`;

      if (exportFormat === 'PDF') {
        await exportTransactionsToPdf(matchingTransactions, { subtitle: summary });
      } else {
        await exportTransactionsToCsv(matchingTransactions, { applyDefaultWindow: false });
      }
      const note = `${exportFormat} ready (${matchingTransactions.length} ${matchingTransactions.length === 1 ? 'item' : 'items'})`;
      if (Platform.OS === 'android') {
        ToastAndroid.show(note, ToastAndroid.SHORT);
      } else {
        Alert.alert('Export complete', note);
      }
      onClose();
    } catch (err) {
      console.error('Export failed:', err);
      Alert.alert('Error', "Couldn't export transactions.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <FormSheetModal
        visible={visible}
        title="Export transactions"
        subtitle="Choose the timing, type, and wallet to download."
        onClose={onClose}>
        {/* Timing */}
        <FormField label="Timing">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}>
            {TIMING_OPTIONS.map((opt) => {
              const active = timing === opt.key;
              const label =
                opt.key === 'custom' && active ? getTimeRangeLabel(customPeriod) : opt.label;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => {
                    setTiming(opt.key);
                    if (opt.key === 'custom') {
                      setCustomPickerOpen(true);
                    }
                  }}
                  className={`h-9 flex-row items-center justify-center gap-1.5 rounded-full border px-4 ${
                    active
                      ? 'border-foreground bg-primary'
                      : 'border-border bg-card active:bg-accent'
                  }`}>
                  {opt.key === 'custom' ? (
                    <Calendar
                      size={13}
                      color={active ? colors.primaryForeground : colors.mutedForeground}
                    />
                  ) : null}
                  <Text
                    className={`text-xs font-semibold ${
                      active ? 'text-primary-foreground' : 'text-muted-foreground'
                    }`}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </FormField>

        {/* Income / Expense / All */}
        <FormField label="Type">
          <TypeFilterBar
            filters={TYPE_FILTERS}
            activeFilter={typeFilter}
            onFilterChange={setTypeFilter}
          />
        </FormField>

        {/* Wallet / Account */}
        <FormField label="Wallet">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}>
            <Pressable
              onPress={() => setAccountId(null)}
              className={`h-9 items-center justify-center rounded-full border px-4 ${
                accountId === null
                  ? 'border-foreground bg-primary'
                  : 'border-border bg-card active:bg-accent'
              }`}>
              <Text
                className={`text-xs font-semibold ${
                  accountId === null ? 'text-primary-foreground' : 'text-muted-foreground'
                }`}>
                All wallets
              </Text>
            </Pressable>
            {accounts.map((acc) => {
              const active = accountId === acc.id;
              return (
                <Pressable
                  key={acc.id}
                  onPress={() => setAccountId(acc.id)}
                  className={`h-9 items-center justify-center rounded-full border px-4 ${
                    active
                      ? 'border-foreground bg-primary'
                      : 'border-border bg-card active:bg-accent'
                  }`}>
                  <Text
                    className={`text-xs font-semibold ${
                      active ? 'text-primary-foreground' : 'text-muted-foreground'
                    }`}>
                    {acc.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </FormField>

        {/* Format */}
        <FormField label="Format">
          <TypeFilterBar
            filters={FORMAT_OPTIONS}
            activeFilter={exportFormat}
            onFilterChange={setExportFormat}
          />
        </FormField>

        {/* Summary count */}
        <Text className="mb-3 mt-4 text-center text-xs font-medium text-muted-foreground">
          {matchingTransactions.length}{' '}
          {matchingTransactions.length === 1 ? 'transaction' : 'transactions'} ready to export
        </Text>

        <SheetButton
          label={exporting ? 'Exporting…' : `Export ${exportFormat}`}
          onPress={handleExport}
          loading={exporting}
          disabled={matchingTransactions.length === 0}
        />

        {(accountId !== initialAccountId || typeFilter !== initialType) && (
          <Pressable onPress={handleOpenReset} className="mt-2.5 items-center py-1">
            <Text className="text-xs font-medium text-muted-foreground">
              Reset to current page filters
            </Text>
          </Pressable>
        )}
      </FormSheetModal>

      <TimeRangeModal
        visible={customPickerOpen}
        selectedPeriod={customPeriod}
        onSelect={(period) => {
          setCustomPeriod(period);
          setTiming('custom');
        }}
        onClose={() => setCustomPickerOpen(false)}
        subtitle="Choose a month, all time, or a specific day to export."
      />
    </>
  );
}
