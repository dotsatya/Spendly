import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const BIOMETRIC_LOCK_KEY = 'spendly_biometric_lock';

let suppressLockUntil = 0;

/**
 * Temporarily skips the next background->active relock (e.g. while returning
 * from the system photo picker for receipts or avatars).
 */
export function suppressNextBiometricLock(durationMs = 60_000) {
  suppressLockUntil = Date.now() + durationMs;
}

export function isBiometricLockSuppressed(): boolean {
  if (Date.now() <= suppressLockUntil) {
    suppressLockUntil = 0;
    return true;
  }
  return false;
}

export async function getStoredBiometricLock(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const val = await SecureStore.getItemAsync(BIOMETRIC_LOCK_KEY);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function setStoredBiometricLock(enabled: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await SecureStore.setItemAsync(BIOMETRIC_LOCK_KEY, enabled ? 'true' : 'false');
  } catch {}
}

export async function canUseDeviceLock(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    return level !== LocalAuthentication.SecurityLevel.NONE;
  } catch {
    return false;
  }
}

export async function authenticateDeviceLock(
  promptMessage = 'Unlock Spendly'
): Promise<{ success: boolean; error?: string }> {
  if (Platform.OS === 'web') return { success: true };
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      promptSubtitle: 'Verify with fingerprint, face, or device PIN',
      fallbackLabel: 'Use passcode',
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });
    if (result.success) return { success: true };
    return { success: false, error: result.error };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Authentication failed',
    };
  }
}
