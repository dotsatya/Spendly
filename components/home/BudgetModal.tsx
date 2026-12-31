import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { CONTROL_HEIGHT, RADIUS, SPACE, TABULAR_NUMS, TYPE_SCALE } from '@/constants/designTokens';
import { Budget } from '@/lib/services/budgets';
import { useUpsertBudget } from '@/hooks/mutation/useBudgetMutations';
import { useThemeColors } from '@/lib/theme';
import { getUserFriendlyError } from '@/lib/utils/network';
import { formatPrice } from '@/lib/utils/utils';
import { useUserStore } from '@/store/userStore';
import { FormSheetModal, FormField, SheetButton } from '../FormSheetModal';

export function BudgetModal({
  visible,
  budget,
  lastMonthExpense = 0,
  lastMonthName = 'last month',
  onClose,
  onSaved,
}: {
  visible: boolean;
  budget: Budget | null;
  lastMonthExpense?: number;
  lastMonthName?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  return (
    <FormSheetModal
      visible={visible}
      title={budget ? 'Edit monthly budget' : 'Set monthly budget'}
      subtitle="We use this to track your spending pace and monthly remaining budget."
      onClose={onClose}>
      <BudgetForm
        budget={budget}
        lastMonthExpense={lastMonthExpense}
        lastMonthName={lastMonthName}
        onSaved={onSaved}
      />
    </FormSheetModal>
  );
}

function BudgetForm({
  budget,
  lastMonthExpense,
  lastMonthName,
  onSaved,
}: {
  budget: Budget | null;
  lastMonthExpense: number;
  lastMonthName: string;
  onSaved: () => void;
}) {
  const colors = useThemeColors();
  const currency = useUserStore((state) => state.currency);

  const [amount, setAmount] = useState(budget ? String(budget.amount) : '');
  const [error, setError] = useState('');
  const [focused, setFocused] = useState(false);
  const { mutateAsync: upsertBudget, isPending: saving } = useUpsertBudget();

  // Suggest a clean rounded budget based on last month's actual spend.
  const suggestedAmount =
    lastMonthExpense > 0
      ? Math.max(500, Math.ceil((lastMonthExpense * 1.1) / 500) * 500)
      : 0;

  const handleSave = async () => {
    if (saving) return;
    const parsedAmount = parseFloat(amount.replace(/,/g, ''));

    if (!parsedAmount || parsedAmount <= 0) {
      setError('Enter a valid monthly budget.');
      return;
    }

    setError('');
    try {
      await upsertBudget(parsedAmount);
      onSaved();
    } catch (err) {
      console.error('Error saving budget:', err);
      setError(getUserFriendlyError(err, 'Something went wrong. Please try again.'));
    }
  };

  const borderClass = error ? 'border-destructive' : focused ? 'border-chart-2' : 'border-input';

  return (
    <>
      {lastMonthExpense > 0 ? (
        <View
          style={{
            marginBottom: SPACE.sm,
            borderRadius: RADIUS.md,
            paddingHorizontal: SPACE.sm,
            paddingVertical: SPACE.xs + SPACE.tight,
          }}
          className="flex-row items-center justify-between border border-border bg-card">
          <View className="flex-1 pr-3">
            <Text style={[TYPE_SCALE.caption, { fontWeight: '500' }]} className="text-muted-foreground">
              Spent in {lastMonthName}
            </Text>
            <Text style={[TYPE_SCALE.body, TABULAR_NUMS, { fontWeight: '700', marginTop: 2 }]} className="text-foreground">
              {formatPrice(lastMonthExpense, currency)}
            </Text>
          </View>
          {suggestedAmount > 0 ? (
            <Pressable
              onPress={() => {
                setError('');
                setAmount(String(suggestedAmount));
              }}
              style={{
                height: CONTROL_HEIGHT.chip,
                borderRadius: RADIUS.full,
                paddingHorizontal: SPACE.xs + SPACE.tight,
                gap: SPACE.tight,
              }}
              className="flex-row items-center border border-chart-2/40 bg-chart-2/10 active:opacity-80">
              <Sparkles size={12} color={colors.chart2} />
              <Text style={[TYPE_SCALE.caption, TABULAR_NUMS]} className="text-chart-2">
                Use {formatPrice(suggestedAmount, currency)}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <FormField label="Monthly budget" error={error}>
        <View
          style={{
            height: CONTROL_HEIGHT.cta,
            borderRadius: RADIUS.md,
            paddingHorizontal: SPACE.sm,
          }}
          className={`flex-row items-center border bg-muted/40 ${borderClass}`}>
          <Text style={[TYPE_SCALE.body, { fontWeight: '700', marginRight: SPACE.xs }]} className="text-chart-2">
            {currency}
          </Text>
          <TextInput
            value={amount}
            onChangeText={(v) => {
              setError('');
              setAmount(v.replace(/[^0-9.]/g, ''));
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="e.g. 50000"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="numeric"
            autoFocus
            style={[TYPE_SCALE.body, TABULAR_NUMS, { flex: 1, fontWeight: '600', paddingVertical: 0 }]}
            className="text-foreground"
          />
        </View>
      </FormField>

      <SheetButton
        label={saving ? 'Saving…' : 'Save budget'}
        onPress={handleSave}
        loading={saving}
      />
    </>
  );
}
