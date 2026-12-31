import { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import cc from 'currency-codes';
import getSymbol from 'currency-symbol-map';
import { Check, ChevronDown, Coins, Search, X } from 'lucide-react-native';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { CONTROL_HEIGHT, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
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
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [focused, setFocused] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      const selected = ALL_CURRENCIES.find((c) => c.code === selectedCode);
      if (!selected) return ALL_CURRENCIES;
      return [selected, ...ALL_CURRENCIES.filter((c) => c.code !== selectedCode)];
    }
    return ALL_CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q)
    );
  }, [search, selectedCode]);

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
      <View
        className="flex-1 bg-background"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
        {/* Header */}
        <View
          className="flex-row items-center justify-between border-b border-border"
          style={{
            paddingHorizontal: SPACE.sm,
            paddingTop: SPACE.sm,
            paddingBottom: SPACE.xs + SPACE.tight,
          }}>
          <View>
            <Text style={TYPE_SCALE.title} className="text-foreground">
              Select Currency
            </Text>
            <Text style={[TYPE_SCALE.caption, { marginTop: 2, fontWeight: '500' }]} className="text-muted-foreground">
              {ALL_CURRENCIES.length} currencies available
            </Text>
          </View>
          <Pressable
            onPress={handleClose}
            hitSlop={8}
            style={{ width: CONTROL_HEIGHT.compact, height: CONTROL_HEIGHT.compact, borderRadius: RADIUS.full }}
            className="items-center justify-center bg-secondary active:bg-accent">
            <X size={16} color={colors.foreground} strokeWidth={2.4} />
          </Pressable>
        </View>

        {/* Search */}
        <View style={{ paddingHorizontal: SPACE.sm, paddingVertical: SPACE.xs + SPACE.tight }}>
          <View
            style={{
              height: CONTROL_HEIGHT.input,
              borderRadius: RADIUS.md,
              paddingHorizontal: SPACE.sm,
              gap: SPACE.xs,
            }}
            className={`flex-row items-center border bg-muted/40 ${
              focused ? 'border-foreground/40' : 'border-input'
            }`}>
            <Search size={16} color={colors.mutedForeground} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="Search by code, name, or symbol…"
              placeholderTextColor={colors.mutedForeground}
              style={[TYPE_SCALE.body, { flex: 1, paddingVertical: 0 }]}
              className="text-foreground"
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
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1">
          <FlatList
          data={filtered}
          keyExtractor={(item) => item.code}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: SPACE.sm, paddingBottom: SPACE.lg }}
          ListEmptyComponent={
            <View style={{ paddingVertical: SPACE.xxl }} className="items-center">
              <Text style={[TYPE_SCALE.body, { fontWeight: '600' }]} className="text-foreground">
                No matching currencies
              </Text>
              <Text style={[TYPE_SCALE.caption, { marginTop: SPACE.tight, fontWeight: '500' }]} className="text-muted-foreground">
                Try searching by ISO code like USD, INR, or EUR.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const active = item.code === selectedCode;
            const rowContent = (
              <View style={{ paddingHorizontal: SPACE.sm, paddingVertical: SPACE.xs + SPACE.tight }} className="flex-row items-center">
                <View
                  style={{
                    marginRight: SPACE.xs + SPACE.tight,
                    width: CONTROL_HEIGHT.compact,
                    height: CONTROL_HEIGHT.compact,
                    borderRadius: RADIUS.full,
                  }}
                  className={`items-center justify-center ${
                    active ? 'bg-primary' : 'bg-secondary'
                  }`}>
                  <Text
                    style={[TYPE_SCALE.body, { fontWeight: '700' }]}
                    className={active ? 'text-primary-foreground' : 'text-foreground'}>
                    {item.symbol}
                  </Text>
                </View>

                <View className="flex-1 pr-2">
                  <Text style={[TYPE_SCALE.body, { fontWeight: '600' }]} className="text-foreground">
                    {item.code}
                  </Text>
                  <Text style={[TYPE_SCALE.caption, { marginTop: 2, fontWeight: '500' }]} className="text-muted-foreground" numberOfLines={1}>
                    {item.name}
                  </Text>
                </View>

                {active ? <Check size={18} color={colors.foreground} strokeWidth={2.5} /> : null}
              </View>
            );

            return (
              <TouchableOpacity
                onPress={() => {
                  onSelect(item);
                  setSearch('');
                }}
                activeOpacity={0.75}
                className="mb-1.5">
                {active ? (
                  <GlassSurface tier="elevated" radius={RADIUS.md}>
                    {rowContent}
                  </GlassSurface>
                ) : (
                  rowContent
                )}
              </TouchableOpacity>
            );
          }}
          />
        </KeyboardAvoidingView>
      </View>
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
      <GlassSurface tier="elevated" radius={RADIUS.md}>
        <View style={{ padding: SPACE.sm }}>
          <View style={{ marginBottom: SPACE.tight, gap: SPACE.xs }} className="flex-row items-center">
            <Coins size={18} color={colors.foreground} />
            <Text style={TYPE_SCALE.title} className="text-card-foreground">Primary Currency</Text>
          </View>
          <Text style={[TYPE_SCALE.caption, { marginBottom: SPACE.sm, fontWeight: '500' }]} className="text-muted-foreground">
            Choose the currency used across your dashboard and accounts.
          </Text>

          <Pressable
            onPress={() => setModalOpen(true)}
            style={{
              minHeight: CONTROL_HEIGHT.cta,
              borderRadius: RADIUS.md,
              paddingHorizontal: SPACE.sm,
              paddingVertical: SPACE.xs + SPACE.tight,
            }}
            className="flex-row items-center justify-between border border-input bg-background active:bg-accent">
            <View style={{ gap: SPACE.xs + SPACE.tight }} className="flex-1 flex-row items-center">
              <View
                style={{ width: CONTROL_HEIGHT.pill, height: CONTROL_HEIGHT.pill }}
                className="items-center justify-center rounded-full bg-secondary">
                <Text style={[TYPE_SCALE.body, { fontWeight: '800' }]} className="text-foreground">{current.symbol}</Text>
              </View>
              <View className="flex-1">
                <Text style={[TYPE_SCALE.body, { fontWeight: '700' }]} className="text-foreground">{current.code}</Text>
                <Text style={[TYPE_SCALE.caption, { fontWeight: '500' }]} className="text-muted-foreground" numberOfLines={1}>
                  {current.name}
                </Text>
              </View>
            </View>
            <ChevronDown size={18} color={colors.mutedForeground} />
          </Pressable>
        </View>
      </GlassSurface>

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
