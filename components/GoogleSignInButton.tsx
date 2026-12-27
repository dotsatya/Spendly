import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useSSO } from '@clerk/expo';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { useThemeColors } from '@/lib/theme';

function GoogleLogo({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <Path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </Svg>
  );
}

export function GoogleSignInButton({
  label = 'Continue with Google',
  disabled = false,
  onError,
}: {
  label?: string;
  disabled?: boolean;
  onError?: (message: string) => void;
}) {
  const { startSSOFlow } = useSSO();
  const router = useRouter();
  const colors = useThemeColors();
  const [loading, setLoading] = useState(false);

  const handleGoogleAuth = async () => {
    if (loading || disabled) return;
    setLoading(true);
    try {
      const { createdSessionId, setActive, signUp } = await startSSOFlow({
        strategy: 'oauth_google',
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        router.replace('/(root)/(tabs)');
        return;
      }

      if (signUp?.status === 'missing_requirements') {
        onError?.('Additional account details are required to finish Google sign-up.');
      }
    } catch (err: unknown) {
      console.error('Google SSO error:', err);
      const message =
        err instanceof Error ? err.message : 'Google sign-in failed. Please try again.';
      onError?.(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Pressable
      onPress={() => {
        void handleGoogleAuth();
      }}
      disabled={loading || disabled}
      className={`h-[54px] flex-row items-center justify-center gap-3 rounded-2xl border border-border bg-card active:bg-accent ${
        loading || disabled ? 'opacity-60' : ''
      }`}>
      {loading ? (
        <ActivityIndicator size="small" color={colors.foreground} />
      ) : (
        <>
          <GoogleLogo size={20} />
          <Text className="text-[15px] font-semibold text-foreground">{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function AuthDivider() {
  return (
    <View className="my-5 flex-row items-center gap-3">
      <View className="h-px flex-1 bg-border" />
      <Text className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        or
      </Text>
      <View className="h-px flex-1 bg-border" />
    </View>
  );
}
