import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { FormField, FormSheetModal, SheetButton } from '@/components/FormSheetModal';
import { CONTROL_HEIGHT, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import {
  useCreateAccount,
  useDeleteAccount,
  useUpdateAccount,
} from '@/hooks/mutation/useAccountMutations';
import { Account, AccountType } from '@/lib/services/accounts';
import { getUserFriendlyError } from '@/lib/utils/network';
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
    if (saving) return;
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
    } catch (err) {
      setError(getUserFriendlyError(err, 'Something went wrong. Please try again.'));
    }
  };

  const handleDelete = async () => {
    if (!account || deleting) return;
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
              } catch (err) {
                Alert.alert(
                  'Error',
                  getUserFriendlyError(err, "Couldn't delete the account.")
                );
              }
            },
          },
        ]
      );
    } catch (err) {
      Alert.alert(
        'Error',
        getUserFriendlyError(err, "Couldn't check the account's transactions.")
      );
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
          style={{
            height: CONTROL_HEIGHT.input,
            borderRadius: RADIUS.md,
            paddingHorizontal: SPACE.sm,
            ...TYPE_SCALE.body,
          }}
          className={`border bg-muted/40 text-foreground ${borderClass}`}
        />
      </FormField>

      <FormField label="Type">
        <View style={{ gap: SPACE.xs }} className="flex-row flex-wrap">
          {ACCOUNT_TYPES.map((t) => {
            const active = type === t;
            return (
              <Pressable
                key={t}
                onPress={() => setType(t)}
                style={{
                  height: CONTROL_HEIGHT.pill,
                  borderRadius: RADIUS.full,
                  paddingHorizontal: SPACE.sm,
                }}
                className={`items-center justify-center border ${
                  active
                    ? 'border-foreground bg-primary'
                    : 'border-border bg-card active:bg-accent'
                }`}>
                <Text
                  style={TYPE_SCALE.caption}
                  className={active ? 'text-primary-foreground' : 'text-muted-foreground'}>
                  {ACCOUNT_TYPE_LABEL[t]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </FormField>

      {isEditing ? (
        <View
          style={{
            flexDirection: 'row',
            gap: SPACE.xs,
            marginBottom: SPACE.xs + SPACE.tight,
          }}>
          {!account.is_default ? (
            <Pressable
              onPress={onMadeDefault}
              disabled={saving || deleting}
              style={{
                flex: 1,
                height: CONTROL_HEIGHT.input,
                borderRadius: RADIUS.md,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: SPACE.tight + 2,
              }}
              className={`border border-border bg-secondary active:bg-accent ${
                saving || deleting ? 'opacity-50' : ''
              }`}>
              <Text style={[TYPE_SCALE.caption, { fontWeight: '700' }]} className="text-foreground">
                Make default
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={handleDelete}
            disabled={saving || deleting}
            style={{
              flex: 1,
              height: CONTROL_HEIGHT.input,
              borderRadius: RADIUS.md,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: SPACE.tight + 2,
            }}
            className={`border border-destructive/30 bg-destructive/10 active:opacity-80 ${
              saving || deleting ? 'opacity-50' : ''
            }`}>
            <Trash2 size={15} color={colors.destructive} strokeWidth={2} />
            <Text style={[TYPE_SCALE.caption, { fontWeight: '700' }]} className="text-destructive">
              {deleting ? 'Deleting…' : 'Delete account'}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <SheetButton
        label={saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add account'}
        onPress={handleSave}
        loading={saving}
        disabled={deleting}
      />
    </>
  );
}
