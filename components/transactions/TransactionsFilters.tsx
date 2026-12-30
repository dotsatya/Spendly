import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react-native';
import { CONTROL_HEIGHT, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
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
    <View style={{ paddingBottom: SPACE.xs }}>
      {/* Search */}
      <View
        style={{
          marginHorizontal: SPACE.sm,
          height: CONTROL_HEIGHT.input,
          borderRadius: RADIUS.md,
          paddingHorizontal: SPACE.sm,
          gap: SPACE.xs,
        }}
        className={`flex-row items-center border bg-muted/40 ${
          searchFocused ? 'border-foreground/40' : 'border-input'
        }`}>
        <Feather name="search" size={16} color={colors.mutedForeground} />
        <TextInput
          value={search}
          onChangeText={onSearchChange}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          placeholder="Search transactions"
          placeholderTextColor={colors.mutedForeground}
          style={[TYPE_SCALE.body, { flex: 1, paddingVertical: 0 }]}
          className="text-foreground"
        />
        {search.length > 0 && (
          <TouchableOpacity
            onPress={() => onSearchChange('')}
            hitSlop={10}
            style={{ width: SPACE.md, height: SPACE.md, borderRadius: RADIUS.full }}
            className="items-center justify-center bg-muted-foreground/20">
            <Feather name="x" size={12} color={colors.foreground} />
          </TouchableOpacity>
        )}
      </View>

      {/* Account chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginTop: SPACE.xs, flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: SPACE.sm, gap: SPACE.xs }}>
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
  const colors = useThemeColors();

  return (
    <View
      style={{
        marginBottom: SPACE.sm,
        borderRadius: RADIUS.md,
        padding: SPACE.tight,
        flexDirection: 'row',
      }}
      className="bg-secondary">
      {filters.map((filter) => {
        const active = activeFilter === filter;
        return (
          <Pressable
            key={filter}
            onPress={() => onFilterChange(filter)}
            style={{
              flex: 1,
              height: CONTROL_HEIGHT.compact,
              borderRadius: RADIUS.sm + SPACE.tight,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: SPACE.tight,
            }}
            className={active ? 'bg-primary' : ''}>
            {filter === 'Income' ? (
              <ArrowUpRight size={14} color={active ? '#34D399' : colors.mutedForeground} />
            ) : filter === 'Expense' ? (
              <ArrowDownRight size={14} color={active ? '#F87171' : colors.mutedForeground} />
            ) : null}
            <Text
              style={TYPE_SCALE.caption}
              className={active ? 'text-primary-foreground' : 'text-muted-foreground'}>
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
      style={{
        height: CONTROL_HEIGHT.chip,
        borderRadius: RADIUS.full,
        paddingHorizontal: SPACE.sm,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      className={`border ${
        active ? 'border-foreground/30 bg-primary' : 'border-border bg-card active:bg-accent'
      }`}>
      <Text
        style={TYPE_SCALE.caption}
        className={active ? 'text-primary-foreground' : 'text-muted-foreground'}>
        {label}
      </Text>
    </Pressable>
  );
}
