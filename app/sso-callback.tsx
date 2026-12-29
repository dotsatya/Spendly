import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '@clerk/expo';
import { useThemeColors } from '@/lib/theme';

export default function SSOCallbackScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const colors = useThemeColors();
  const [timedOut, setTimedOut] = useState(false);

  // Give startSSOFlow a moment to finish setActive before falling back to sign-in.
  useEffect(() => {
    if (!isLoaded || isSignedIn) return;
    const timer = setTimeout(() => setTimedOut(true), 2500);
    return () => clearTimeout(timer);
  }, [isLoaded, isSignedIn]);

  if (isLoaded && isSignedIn) {
    return <Redirect href="/(root)/(tabs)" />;
  }

  if (isLoaded && !isSignedIn && timedOut) {
    return <Redirect href="/(auth)/sign_in" />;
  }

  return (
    <View className="flex-1 items-center justify-center bg-background px-6">
      <ActivityIndicator size="large" color={colors.foreground} />
      <Text className="mt-4 text-sm font-medium text-muted-foreground">
        Completing sign in...
      </Text>
    </View>
  );
}
