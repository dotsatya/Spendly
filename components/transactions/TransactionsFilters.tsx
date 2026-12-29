import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useThemeColors } from '@/lib/theme';
import { Account } from '@/types';

type Props = {
  search: string;
  onSearchChange: (value: string) => void;
  accounts: Account[];
  activeAccountId: string | null;
  onAccountChange: (id: string | null) => void;
};

export function TransactionsFilters({
  search,
  onSearchChange,
  accounts,
  activeAccountId,
  onAccountChange,
}: Props) {
  const colors = useThemeColors();
  const [searchFocused, setSearchFocused] = useState(false);

  return (
    <View className="pb-2">
      {/* ===== Search ===== */}
      <View
        style={{ marginHorizontal: 20 }}
        className={`h-12 flex-row items-center gap-2.5 rounded-2xl border bg-muted/40 px-4 ${
          searchFocused ? 'border-foreground' : 'border-input'
        }`}>
        <Feather name="search" size={16} color={colors.mutedForeground} />
        <TextInput
          value={search}
          onChangeText={onSearchChange}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          placeholder="Search transactions"
          placeholderTextColor={colors.mutedForeground}
          className="flex-1 text-sm text-foreground"
        />
        {search.length > 0 && (
          <TouchableOpacity
            onPress={() => onSearchChange('')}
            hitSlop={10}
            className="h-6 w-6 items-center justify-center rounded-full bg-muted-foreground/20">
            <Feather name="x" size={12} color={colors.foreground} />
          </TouchableOpacity>
        )}
      </View>

      {/* ===== Account chips (horizontal scroll) ===== */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mt-3 grow-0"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        <Chip
          label="All accounts"
          active={activeAccountId === null}
          onPress={() => onAccountChange(null)}
        />
        {accounts.map((account) => (
          <Chip
            key={account.id}
            label={account.name}
            active={activeAccountId === account.id}
            onPress={() => onAccountChange(account.id)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

export function TypeFilterBar<T extends string>({
  filters,
  activeFilter,
  onFilterChange,
}: {
  filters: readonly T[];
  activeFilter: T;
  onFilterChange: (filter: T) => void;
}) {
  return (
    <View className="mb-4 flex-row rounded-2xl bg-secondary p-1">
      {filters.map((filter) => {
        const active = activeFilter === filter;
        return (
          <Pressable
            key={filter}
            onPress={() => onFilterChange(filter)}
            className={`flex-1 items-center rounded-xl py-2.5 ${active ? 'bg-primary' : ''}`}>
            <Text
              className={`text-xs font-semibold ${
                active ? 'text-primary-foreground' : 'text-muted-foreground'
              }`}>
              {filter}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      className={`h-9 items-center justify-center rounded-full border px-4 ${
        active ? 'border-foreground bg-primary' : 'border-border bg-card active:bg-accent'
      }`}>
      <Text
        className={`text-xs font-semibold ${
          active ? 'text-primary-foreground' : 'text-muted-foreground'
        }`}>
        {label}
      </Text>
    </Pressable>
  );
}
