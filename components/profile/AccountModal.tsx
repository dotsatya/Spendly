import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { FormField, FormSheetModal, SheetButton } from '@/components/FormSheetModal';
import {
  useCreateAccount,
  useDeleteAccount,
  useUpdateAccount,
} from '@/hooks/mutation/useAccountMutations';
import { Account, AccountType } from '@/lib/services/accounts';
import { useThemeColors } from '@/lib/theme';

const ACCOUNT_TYPES: AccountType[] = ['CASH', 'BANK', 'CREDIT_CARD', 'SAVINGS'];

const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  CASH: 'Cash',
  BANK: 'Bank',
  CREDIT_CARD: 'Credit card',
  SAVINGS: 'Savings',
};

export function AccountModal({
  visible,
  account,
  onClose,
  onSaved,
  onDeleted,
  onMadeDefault,
}: {
  visible: boolean;
  account: Account | null;
  onClose: () => void;
  onSaved: () => void;
  onDeleted: () => void;
  onMadeDefault: () => void;
}) {
  return (
    <FormSheetModal
      visible={visible}
      title={account ? 'Edit account' : 'Add account'}
      subtitle={
        account
          ? 'Update account details, set as default, or remove it.'
          : 'Create a new cash, bank, savings, or card account.'
      }
      onClose={onClose}>
      <AccountForm
        key={account?.id ?? 'new'}
        account={account}
        onSaved={onSaved}
        onDeleted={onDeleted}
        onMadeDefault={onMadeDefault}
      />
    </FormSheetModal>
  );
}

function AccountForm({
  account,
  onSaved,
  onDeleted,
  onMadeDefault,
}: {
  account: Account | null;
  onSaved: () => void;
  onDeleted: () => void;
  onMadeDefault: () => void;
}) {
  const colors = useThemeColors();
  const isEditing = !!account;

  const [name, setName] = useState(account?.name ?? '');
  const [type, setType] = useState<AccountType>(account?.type ?? 'CASH');
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState('');

  const { mutateAsync: createAccount, isPending: creating } = useCreateAccount();
  const { mutateAsync: updateAccount, isPending: updating } = useUpdateAccount();
  const { mutateAsync: deleteAccount, isPending: deleting } = useDeleteAccount();

  const saving = creating || updating;

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Please enter an account name.');
      return;
    }
    setError('');
    try {
      if (isEditing) {
        await updateAccount({ accountId: account.id, payload: { name: name.trim(), type } });
      } else {
        await createAccount({ name: name.trim(), type });
      }
      onSaved();
    } catch {
      setError('Something went wrong. Please try again.');
    }
  };

  const handleDelete = async () => {
    if (!account) return;
    try {
      const result = await deleteAccount({ accountId: account.id });
      if (result.deleted) {
        onDeleted();
        return;
      }

      Alert.alert(
        'Delete account',
        `This will also delete ${result.transactionCount} transaction${
          result.transactionCount === 1 ? '' : 's'
        }. This can't be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                await deleteAccount({ accountId: account.id, force: true });
                onDeleted();
              } catch {
                Alert.alert('Error', "Couldn't delete the account.");
              }
            },
          },
        ]
      );
    } catch {
      Alert.alert('Error', "Couldn't check the account's transactions.");
    }
  };

  const borderClass = error ? 'border-destructive' : focused ? 'border-foreground' : 'border-input';

  return (
    <>
      <FormField label="Name" error={error}>
        <TextInput
          value={name}
          onChangeText={(v) => {
            setError('');
            setName(v);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="e.g. HDFC Savings"
          placeholderTextColor={colors.mutedForeground}
          className={`h-12 rounded-2xl border bg-muted/40 px-4 text-sm font-medium text-foreground ${borderClass}`}
        />
      </FormField>

      <FormField label="Type">
        <View className="flex-row flex-wrap gap-2">
          {ACCOUNT_TYPES.map((t) => {
            const active = type === t;
            return (
              <Pressable
                key={t}
                onPress={() => setType(t)}
                className={`h-9 items-center justify-center rounded-full border px-4 ${
                  active
                    ? 'border-foreground bg-primary'
                    : 'border-border bg-card active:bg-accent'
                }`}>
                <Text
                  className={`text-xs font-semibold ${
                    active ? 'text-primary-foreground' : 'text-muted-foreground'
                  }`}>
                  {ACCOUNT_TYPE_LABEL[t]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </FormField>

      <SheetButton
        label={saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add account'}
        onPress={handleSave}
        loading={saving}
        disabled={deleting}
      />

      {isEditing && !account.is_default ? (
        <Pressable
          onPress={onMadeDefault}
          disabled={saving || deleting}
          className="mt-3 h-11 items-center justify-center rounded-2xl border border-border bg-secondary active:bg-accent">
          <Text className="text-sm font-semibold text-foreground">Make default</Text>
        </Pressable>
      ) : null}

      {isEditing ? (
        <Pressable
          onPress={handleDelete}
          disabled={saving || deleting}
          className="mt-2.5 h-11 items-center justify-center rounded-2xl active:bg-destructive/10">
          <Text className="text-sm font-semibold text-destructive">
            {deleting ? 'Deleting…' : 'Delete account'}
          </Text>
        </Pressable>
      ) : null}
    </>
  );
}
