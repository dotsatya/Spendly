import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { useUser } from '@clerk/expo';
import { useRouter } from 'expo-router';
import { useSetDefaultAccount } from '@/hooks/mutation/useAccountMutations';
import { useAccountsQuery } from '@/hooks/queries/useAccountsQuery';
import { Account, AccountType } from '@/lib/services/accounts';
import { useThemeColors } from '@/lib/theme';
import { formatPrice } from '@/lib/utils/utils';
import { useUserStore } from '@/store/userStore';
import { AccountModal } from './AccountModal';
import ProfileRow, { IconName } from './ProfileRow';
import ProfileSection from './ProfileSection';

const ACCOUNT_ICON: Record<AccountType, IconName> = {
  CASH: 'cash-outline',
  BANK: 'business-outline',
  CREDIT_CARD: 'card-outline',
  SAVINGS: 'shield-checkmark-outline',
};

export default function AccountsSection() {
  const { user } = useUser();
  const router = useRouter();
  const colors = useThemeColors();
  const currency = useUserStore((state) => state.currency);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  const {
    data: accounts = [],
    isLoading: loadingAccounts,
    isError: accountsError,
    refetch: refetchAccounts,
  } = useAccountsQuery();
  const { mutateAsync: setDefaultAccount } = useSetDefaultAccount();

  const closeModal = () => {
    setModalVisible(false);
    setEditingAccount(null);
  };

  const handleMadeDefault = async () => {
    if (!editingAccount) return;
    try {
      await setDefaultAccount(editingAccount.id);
      closeModal();
    } catch {
      Alert.alert('Error', "Couldn't set this as the default account.");
    }
  };

  const handleOpenAccountExpenses = (account: Account) => {
    router.push({
      pathname: '/(root)/(tabs)/transactions',
      params: { accountId: account.id, type: 'Expense' },
    });
  };

  return (
    <>
      <ProfileSection title="Accounts">
        {loadingAccounts ? (
          <View className="items-center border-b border-border py-5">
            <ActivityIndicator size="small" color={colors.mutedForeground} />
          </View>
        ) : accountsError ? (
          <View className="items-center border-b border-border px-4 py-4">
            <Text className="text-xs text-muted-foreground">Couldn&apos;t load your accounts.</Text>
            <Pressable
              onPress={() => refetchAccounts()}
              className="mt-2 rounded-full bg-secondary px-3.5 py-1.5">
              <Text className="text-xs font-semibold text-foreground">Retry</Text>
            </Pressable>
          </View>
        ) : (
          accounts.map((account) => (
            <ProfileRow
              key={account.id}
              icon={ACCOUNT_ICON[account.type]}
              title={account.name + (account.is_default ? ' (default)' : '')}
              value={formatPrice(account.balance, currency)}
              onPress={() => handleOpenAccountExpenses(account)}
              onEdit={() => {
                setEditingAccount(account);
                setModalVisible(true);
              }}
            />
          ))
        )}

        <ProfileRow
          icon="add"
          title="Add account"
          borderBottom={false}
          onPress={() => {
            setEditingAccount(null);
            setModalVisible(true);
          }}
        />
      </ProfileSection>

      {user ? (
        <AccountModal
          visible={modalVisible}
          account={editingAccount}
          onClose={closeModal}
          onSaved={closeModal}
          onDeleted={closeModal}
          onMadeDefault={handleMadeDefault}
        />
      ) : null}
    </>
  );
}
