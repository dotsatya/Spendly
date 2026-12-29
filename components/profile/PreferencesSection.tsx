import React, { useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { useUser } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { CurrencyEntry, CurrencyPickerModal } from '@/components/CurrencyPicker';
import ThemeToggle from '@/components/ThemeToggle';
import { useSupabase } from '@/hooks/useSupabase';
import {
  authenticateDeviceLock,
  canUseDeviceLock,
  setStoredBiometricLock,
} from '@/lib/biometricLock';
import { useAppTheme, useThemeColors } from '@/lib/theme';
import { useUserStore } from '@/store/userStore';
import ProfileRow from './ProfileRow';
import ProfileSection from './ProfileSection';

export default function PreferencesSection() {
  const { user } = useUser();
  const supabase = useSupabase();
  const { themePreference, resolvedTheme, isDark } = useAppTheme();
  const colors = useThemeColors();
  const currency = useUserStore((state) => state.currency);
  const setCurrency = useUserStore((state) => state.setCurrency);
  const biometricLockEnabled = useUserStore((state) => state.biometricLockEnabled);
  const setBiometricLockEnabled = useUserStore((state) => state.setBiometricLockEnabled);

  const [currencyPickerOpen, setCurrencyPickerOpen] = useState(false);
  const [updatingCurrency, setUpdatingCurrency] = useState(false);
  const [togglingLock, setTogglingLock] = useState(false);

  const handleCurrencySelect = async (selected: CurrencyEntry) => {
    setCurrencyPickerOpen(false);
    if (!user || selected.code === currency) return;

    setUpdatingCurrency(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({ currency: selected.code })
        .eq('clerk_id', user.id);

      if (error) throw error;
      setCurrency(selected.code);
    } catch {
      Alert.alert('Error', "Couldn't update your currency.");
    } finally {
      setUpdatingCurrency(false);
    }
  };

  const handleToggleBiometricLock = async (nextValue: boolean) => {
    if (togglingLock) return;
    setTogglingLock(true);

    try {
      if (nextValue) {
        const supported = await canUseDeviceLock();
        if (!supported) {
          Alert.alert(
            'Screen lock required',
            'Set up a fingerprint, face unlock, or device PIN in your phone Settings before enabling app lock.'
          );
          return;
        }

        const auth = await authenticateDeviceLock('Enable Spendly app lock');
        if (!auth.success) return;

        await setStoredBiometricLock(true);
        setBiometricLockEnabled(true);
      } else {
        const auth = await authenticateDeviceLock('Disable Spendly app lock');
        if (!auth.success) return;

        await setStoredBiometricLock(false);
        setBiometricLockEnabled(false);
      }
    } finally {
      setTogglingLock(false);
    }
  };

  return (
    <>
      <ProfileSection title="Preferences">
        <ProfileRow
          icon="cash-outline"
          title="Currency"
          value={currency || 'INR'}
          loading={updatingCurrency}
          onPress={() => setCurrencyPickerOpen(true)}
          borderBottom={true}
        />

        <ProfileRow
          icon="lock-closed-outline"
          title="Biometric lock"
          showChevron={false}
          disabled={togglingLock}
          borderBottom={true}
          rightElement={
            <Switch
              value={biometricLockEnabled}
              disabled={togglingLock}
              onValueChange={(value) => {
                void handleToggleBiometricLock(value);
              }}
              trackColor={{ false: colors.muted, true: colors.primary }}
              thumbColor={biometricLockEnabled ? colors.primaryForeground : '#FFFFFF'}
            />
          }
        />

        {/* THEME TOGGLE: Light, Dark, System */}
        <View className="p-4">
          <View className="mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center">
              <View className="mr-3 h-9 w-9 items-center justify-center rounded-full bg-secondary">
                <Ionicons
                  name={
                    themePreference === 'system'
                      ? 'phone-portrait-outline'
                      : isDark
                        ? 'moon-outline'
                        : 'sunny-outline'
                  }
                  size={16}
                  color={colors.mutedForeground}
                />
              </View>
              <View>
                <Text className="text-[15px] font-semibold tracking-tight text-card-foreground">
                  Theme
                </Text>
                <Text className="text-xs text-muted-foreground">
                  {themePreference === 'system'
                    ? `Follows device appearance (${resolvedTheme})`
                    : `${themePreference.charAt(0).toUpperCase() + themePreference.slice(1)} mode active`}
                </Text>
              </View>
            </View>
          </View>

          <ThemeToggle />
        </View>
      </ProfileSection>

      <CurrencyPickerModal
        visible={currencyPickerOpen}
        selectedCode={currency || 'INR'}
        onSelect={handleCurrencySelect}
        onClose={() => setCurrencyPickerOpen(false)}
      />
    </>
  );
}
