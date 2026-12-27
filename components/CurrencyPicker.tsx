import React, { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import cc from 'currency-codes';
import getSymbol from 'currency-symbol-map';
import { Check, ChevronDown, Coins, Search, X } from 'lucide-react-native';
import { useThemeColors } from '@/lib/theme';

export type CurrencyEntry = {
  code: string;
  name: string;
  symbol: string;
};

// Non-circulating test, supranational, and precious-metal ISO 4217 codes.
const EXCLUDED_CURRENCY_CODES = new Set([
  'XAU',
  'XAG',
  'XPT',
  'XPD',
  'XBA',
  'XBB',
  'XBC',
  'XBD',
  'XDR',
  'XSU',
  'XTS',
  'XUA',
  'XXX',
]);

export const ALL_CURRENCIES: CurrencyEntry[] = cc
  .codes()
  .filter((code) => !EXCLUDED_CURRENCY_CODES.has(code))
  .map((code) => ({
    code,
    name: cc.code(code)?.currency ?? code,
    symbol: getSymbol(code) ?? code,
  }))
  .sort((a, b) => a.code.localeCompare(b.code));

export const DEFAULT_CURRENCY: CurrencyEntry =
  ALL_CURRENCIES.find((c) => c.code === 'INR') ?? {
    code: 'INR',
    name: 'Indian Rupee',
    symbol: '₹',
  };

export function CurrencyPickerModal({
  visible,
  selectedCode,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selectedCode: string;
  onSelect: (currency: CurrencyEntry) => void;
  onClose: () => void;
}) {
  const colors = useThemeColors();
  const [search, setSearch] = useState('');
  const [focused, setFocused] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ALL_CURRENCIES;
    return ALL_CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q)
    );
  }, [search]);

  const handleClose = () => {
    setSearch('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}>
      <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
        {/* Header */}
        <View className="flex-row items-center justify-between border-b border-border px-5 pb-3 pt-4">
          <View>
            <Text className="text-xl font-extrabold tracking-tight text-foreground">
              Select Currency
            </Text>
            <Text className="mt-0.5 text-xs text-muted-foreground">
              {ALL_CURRENCIES.length} currencies available
            </Text>
          </View>
          <Pressable
            onPress={handleClose}
            hitSlop={8}
            className="h-9 w-9 items-center justify-center rounded-full bg-secondary active:bg-accent">
            <X size={16} color={colors.foreground} strokeWidth={2.4} />
          </Pressable>
        </View>

        {/* Search */}
        <View className="px-5 py-3">
          <View
            className={`h-12 flex-row items-center gap-2.5 rounded-2xl border bg-muted/40 px-4 ${
              focused ? 'border-chart-2' : 'border-input'
            }`}>
            <Search size={16} color={colors.mutedForeground} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="Search by code, name, or symbol…"
              placeholderTextColor={colors.mutedForeground}
              className="flex-1 text-sm text-foreground"
            />
            {search.length > 0 ? (
              <Pressable
                onPress={() => setSearch('')}
                hitSlop={8}
                className="h-6 w-6 items-center justify-center rounded-full bg-muted-foreground/20">
                <X size={12} color={colors.foreground} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Currency list */}
        <KeyboardAvoidingView behavior="padding" className="flex-1">
          <FlatList
          data={filtered}
          keyExtractor={(item) => item.code}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
          ListEmptyComponent={
            <View className="items-center py-12">
              <Text className="text-sm font-semibold text-foreground">No matching currencies</Text>
              <Text className="mt-1 text-xs text-muted-foreground">
                Try searching by ISO code like USD, INR, or EUR.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const active = item.code === selectedCode;
            return (
              <TouchableOpacity
                onPress={() => {
                  onSelect(item);
                  setSearch('');
                }}
                activeOpacity={0.75}
                className={`mb-2 flex-row items-center rounded-2xl border px-4 py-3.5 ${
                  active ? 'border-chart-2 bg-chart-2/10' : 'border-border bg-card'
                }`}>
                <View
                  className={`mr-3 h-10 w-10 items-center justify-center rounded-full border ${
                    active ? 'border-chart-2/40 bg-chart-2/15' : 'border-border bg-background'
                  }`}>
                  <Text
                    className={`text-sm font-bold ${
                      active ? 'text-chart-2' : 'text-foreground'
                    }`}>
                    {item.symbol}
                  </Text>
                </View>

                <View className="flex-1 pr-2">
                  <Text
                    className={`text-sm font-bold ${
                      active ? 'text-chart-2' : 'text-foreground'
                    }`}>
                    {item.code}
                  </Text>
                  <Text className="mt-0.5 text-xs text-muted-foreground" numberOfLines={1}>
                    {item.name}
                  </Text>
                </View>

                {active ? <Check size={18} color={colors.chart2} strokeWidth={2.5} /> : null}
              </TouchableOpacity>
            );
          }}
          />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

/**
 * Inline currency selector card used on Onboarding.
 */
export default function CurrencyPicker({
  selectedCurrency,
  onSelect,
}: {
  selectedCurrency: string;
  onSelect: (currency: CurrencyEntry) => void;
}) {
  const colors = useThemeColors();
  const [modalOpen, setModalOpen] = useState(false);

  const current =
    ALL_CURRENCIES.find((c) => c.code === selectedCurrency) ?? DEFAULT_CURRENCY;

  return (
    <>
      <View className="rounded-2xl border border-border bg-card p-4">
        <View className="mb-1 flex-row items-center gap-2">
          <Coins size={18} color={colors.chart2} />
          <Text className="text-lg font-bold text-card-foreground">Primary Currency</Text>
        </View>
        <Text className="mb-3.5 text-xs text-muted-foreground">
          Choose the currency used across your dashboard and accounts.
        </Text>

        <Pressable
          onPress={() => setModalOpen(true)}
          className="flex-row items-center justify-between rounded-xl border border-input bg-background px-4 py-3.5 active:bg-accent">
          <View className="flex-1 flex-row items-center gap-3">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-chart-2/15">
              <Text className="text-sm font-extrabold text-chart-2">{current.symbol}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-foreground">{current.code}</Text>
              <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                {current.name}
              </Text>
            </View>
          </View>
          <ChevronDown size={18} color={colors.mutedForeground} />
        </Pressable>
      </View>

      <CurrencyPickerModal
        visible={modalOpen}
        selectedCode={current.code}
        onSelect={(currency) => {
          onSelect(currency);
          setModalOpen(false);
        }}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
