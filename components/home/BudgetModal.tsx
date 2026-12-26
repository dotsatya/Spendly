import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { Budget } from '@/lib/services/budgets';
import { useUpsertBudget } from '@/hooks/mutation/useBudgetMutations';
import { useThemeColors } from '@/lib/theme';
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
      setError('Something went wrong. Please try again.');
    }
  };

  const borderClass = error ? 'border-destructive' : focused ? 'border-chart-2' : 'border-input';

  return (
    <>
      {lastMonthExpense > 0 ? (
        <View className="mb-4 flex-row items-center justify-between rounded-2xl border border-border bg-card px-4 py-3">
          <View className="flex-1 pr-3">
            <Text className="text-[11px] font-medium text-muted-foreground">
              Spent in {lastMonthName}
            </Text>
            <Text className="mt-0.5 text-sm font-bold text-foreground">
              {formatPrice(lastMonthExpense, currency)}
            </Text>
          </View>
          {suggestedAmount > 0 ? (
            <Pressable
              onPress={() => {
                setError('');
                setAmount(String(suggestedAmount));
              }}
              className="flex-row items-center gap-1.5 rounded-full border border-chart-2/40 bg-chart-2/10 px-3 py-1.5 active:opacity-80">
              <Sparkles size={12} color={colors.chart2} />
              <Text className="text-xs font-semibold text-chart-2">
                Use {formatPrice(suggestedAmount, currency)}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <FormField label="Monthly budget" error={error}>
        <View
          className={`h-14 flex-row items-center rounded-2xl border bg-muted/40 px-4 ${borderClass}`}>
          <Text className="mr-2 text-sm font-extrabold text-chart-2">{currency}</Text>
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
            className="flex-1 text-base font-semibold text-foreground"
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
