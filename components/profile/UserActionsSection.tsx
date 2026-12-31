import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { useAuth, useUser } from '@clerk/expo';
import { useRouter } from 'expo-router';
import { LogOut, Trash2 } from 'lucide-react-native';
import { FormSheetModal } from '@/components/FormSheetModal';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { CONTROL_HEIGHT, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import { useSupabase } from '@/hooks/useSupabase';
import { setStoredBiometricLock } from '@/lib/biometricLock';
import { useThemeColors } from '@/lib/theme';
import { useUserStore } from '@/store/userStore';
import ProfileRow from './ProfileRow';
import ProfileSection from './ProfileSection';

export default function UserActionsSection() {
  const { signOut } = useAuth();
  const { user } = useUser();
  const router = useRouter();
  const authSupabase = useSupabase();
  const colors = useThemeColors();

  const [confirmMode, setConfirmMode] = useState<'signout' | 'delete' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const email = user?.primaryEmailAddress?.emailAddress;

  const handleConfirmSignOut = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      useUserStore.getState().setNeedsOnboarding(null);
      useUserStore.getState().setSyncError(null);
      useUserStore.getState().setBiometricLockEnabled(false);
      await setStoredBiometricLock(false);
      await signOut();
      setConfirmMode(null);
      router.replace('/(auth)/sign_in');
    } catch (error) {
      console.error('Sign out failed:', error);
      Alert.alert('Error', 'Unable to sign out. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (!user || isSubmitting) return;
    setIsSubmitting(true);
    try {
      // 1. Clean up user data in Supabase first while auth session is still valid
      try {
        await authSupabase.from('transactions').delete().eq('user_id', user.id);
        await authSupabase.from('accounts').delete().eq('user_id', user.id);
        await authSupabase.from('users').delete().eq('clerk_id', user.id);
      } catch (dbError) {
        console.warn('Supabase data cleanup warning:', dbError);
      }

      // 2. Delete Clerk user account
      await user.delete();

      // 3. Clear user store state
      useUserStore.getState().setNeedsOnboarding(null);
      useUserStore.getState().setSyncError(null);
      useUserStore.getState().setBiometricLockEnabled(false);
      await setStoredBiometricLock(false);

      // 4. Sign out and redirect
      await signOut();
      setConfirmMode(null);
      router.replace('/(auth)/sign_in');
    } catch (error: unknown) {
      console.error('Delete account failed:', error);
      const err = error as {
        errors?: { longMessage?: string; message?: string }[];
        message?: string;
      };
      const message =
        err?.errors?.[0]?.longMessage ||
        err?.errors?.[0]?.message ||
        err?.message ||
        'Unable to delete account. Please try again.';
      Alert.alert('Error', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isDelete = confirmMode === 'delete';

  return (
    <>
      <ProfileSection title="User actions">
        <ProfileRow
          icon="log-out-outline"
          title="Sign out"
          destructive
          showChevron={false}
          borderBottom={true}
          disabled={isSubmitting}
          onPress={() => setConfirmMode('signout')}
        />
        <ProfileRow
          icon="trash-outline"
          title="Delete account"
          destructive
          showChevron={false}
          borderBottom={false}
          disabled={isSubmitting}
          onPress={() => setConfirmMode('delete')}
        />
      </ProfileSection>

      <FormSheetModal
        visible={confirmMode !== null}
        title={isDelete ? 'Delete account' : 'Sign out'}
        subtitle={
          isDelete
            ? 'This permanently removes your account and all synced transactions.'
            : email
              ? `You are currently signed in as ${email}.`
              : 'Are you sure you want to sign out of Spendly?'
        }
        onClose={() => {
          if (!isSubmitting) setConfirmMode(null);
        }}>
        <GlassSurface tier="recessed" radius={RADIUS.md} style={{ marginTop: SPACE.xs, marginBottom: SPACE.sm }}>
          <View style={{ padding: SPACE.md }} className="items-center">
            <View
              style={{ width: CONTROL_HEIGHT.input, height: CONTROL_HEIGHT.input, borderRadius: RADIUS.full }}
              className="items-center justify-center bg-destructive/10">
              {isDelete ? (
                <Trash2 size={22} color={colors.destructive} strokeWidth={1.9} />
              ) : (
                <LogOut size={22} color={colors.destructive} strokeWidth={1.9} />
              )}
            </View>
            <Text style={[TYPE_SCALE.body, { marginTop: SPACE.xs + SPACE.tight, fontWeight: '600' }]} className="text-center text-foreground">
              {isDelete ? 'All your data will be erased' : 'Sign out of this device?'}
            </Text>
            <Text style={[TYPE_SCALE.caption, { marginTop: SPACE.tight, fontWeight: '500' }]} className="text-center text-muted-foreground">
              {isDelete
                ? 'This action cannot be undone. Your accounts, budgets, and transactions will be permanently deleted.'
                : 'Your data stays safely synced. You can sign back in anytime.'}
            </Text>
          </View>
        </GlassSurface>

        <View style={{ flexDirection: 'row', gap: SPACE.xs }}>
          <Pressable
            onPress={() => setConfirmMode(null)}
            disabled={isSubmitting}
            style={{
              flex: 1,
              height: CONTROL_HEIGHT.input,
              borderRadius: RADIUS.md,
            }}
            className="items-center justify-center border border-border bg-secondary active:bg-accent">
            <Text style={[TYPE_SCALE.caption, { fontWeight: '700' }]} className="text-foreground">
              Cancel
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              if (isDelete) {
                void handleConfirmDeleteAccount();
              } else {
                void handleConfirmSignOut();
              }
            }}
            disabled={isSubmitting}
            style={{
              flex: 1,
              height: CONTROL_HEIGHT.input,
              borderRadius: RADIUS.md,
            }}
            className={`items-center justify-center bg-destructive active:opacity-85 ${
              isSubmitting ? 'opacity-60' : ''
            }`}>
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={[TYPE_SCALE.caption, { fontWeight: '700' }]} className="text-white">
                {isDelete ? 'Delete account' : 'Sign out'}
              </Text>
            )}
          </Pressable>
        </View>
      </FormSheetModal>
    </>
  );
}
