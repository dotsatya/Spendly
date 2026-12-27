import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Fingerprint, Lock } from 'lucide-react-native';
import {
  authenticateDeviceLock,
  getStoredBiometricLock,
  isBiometricLockSuppressed,
} from '@/lib/biometricLock';
import { useThemeColors } from '@/lib/theme';
import { useUserStore } from '@/store/userStore';

export function BiometricLockGate({ children }: { children: React.ReactNode }) {
  const colors = useThemeColors();
  const biometricLockEnabled = useUserStore((s) => s.biometricLockEnabled);
  const setBiometricLockEnabled = useUserStore((s) => s.setBiometricLockEnabled);

  const [initialized, setInitialized] = useState(Platform.OS === 'web');
  const [locked, setLocked] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authenticating, setAuthenticating] = useState(false);

  const isAuthenticatingRef = useRef(false);
  const wasBackgroundedRef = useRef(false);

  const promptUnlock = useCallback(async () => {
    if (isAuthenticatingRef.current) return;
    isAuthenticatingRef.current = true;
    setAuthenticating(true);
    setAuthError(null);

    try {
      const result = await authenticateDeviceLock('Unlock Spendly');
      if (result.success) {
        setLocked(false);
        setAuthError(null);
      } else {
        setAuthError('Authentication required to open Spendly.');
      }
    } finally {
      isAuthenticatingRef.current = false;
      setAuthenticating(false);
    }
  }, []);

  // Load saved lock preference on mount and lock immediately if enabled.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let active = true;

    getStoredBiometricLock().then((enabled) => {
      if (!active) return;
      setBiometricLockEnabled(enabled);
      setInitialized(true);
      if (enabled) {
        setLocked(true);
        void promptUnlock();
      }
    });

    return () => {
      active = false;
    };
  }, [promptUnlock, setBiometricLockEnabled]);

  // Re-lock whenever returning from OS background if lock is enabled.
  useEffect(() => {
    if (Platform.OS === 'web' || !biometricLockEnabled) return;

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background') {
        wasBackgroundedRef.current = true;
        return;
      }

      if (nextState === 'active' && wasBackgroundedRef.current) {
        wasBackgroundedRef.current = false;
        if (isBiometricLockSuppressed()) return;
        setLocked(true);
        void promptUnlock();
      }
    });

    return () => subscription.remove();
  }, [biometricLockEnabled, promptUnlock]);

  if (!initialized) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={colors.chart2} />
      </View>
    );
  }

  return (
    <View className="flex-1">
      {children}

      {locked ? (
        <SafeAreaView
          edges={['top', 'bottom', 'left', 'right']}
          className="absolute inset-0 z-50 items-center justify-between bg-background px-6 py-12">
          <View className="items-center pt-6">
            <Text className="text-[28px] font-extrabold tracking-tight text-foreground">
              Spend<Text className="text-chart-2">ly</Text>
            </Text>
          </View>

          <View className="w-full max-w-sm items-center">
            <View className="h-20 w-20 items-center justify-center rounded-full border border-chart-2/30 bg-chart-2/10">
              <Lock size={34} color={colors.chart2} />
            </View>
            <Text className="mt-6 text-center text-2xl font-extrabold tracking-tight text-foreground">
              App Locked
            </Text>
            <Text className="mt-2 text-center text-sm leading-5 text-muted-foreground">
              Verify with your fingerprint, face, or device screen lock to access your finances.
            </Text>
            {authError ? (
              <Text className="mt-3 text-center text-xs font-medium text-destructive">
                {authError}
              </Text>
            ) : null}
          </View>

          <View className="w-full pb-2">
            <Pressable
              onPress={() => {
                void promptUnlock();
              }}
              disabled={authenticating}
              className={`h-14 flex-row items-center justify-center gap-2.5 rounded-2xl bg-primary active:opacity-90 ${
                authenticating ? 'opacity-70' : ''
              }`}>
              {authenticating ? (
                <ActivityIndicator size="small" color={colors.primaryForeground} />
              ) : (
                <Fingerprint size={20} color={colors.primaryForeground} />
              )}
              <Text className="text-base font-bold text-primary-foreground">
                {authenticating ? 'Verifying…' : 'Unlock Spendly'}
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      ) : null}
    </View>
  );
}
