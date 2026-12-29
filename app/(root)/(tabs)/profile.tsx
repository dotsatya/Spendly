import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ProfileUserCard,
  AccountsSection,
  PreferencesSection,
  UserActionsSection,
} from '@/components/profile';

export default function ProfileTab() {
  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        {/* TITLE */}
        <View className="pb-3 pt-4" style={{ paddingHorizontal: 20 }}>
          <Text className="text-2xl font-extrabold tracking-tight text-foreground">Profile</Text>
        </View>

        {/* USER CARD */}
        <ProfileUserCard />

        {/* ACCOUNTS */}
        <AccountsSection />

        {/* PREFERENCES */}
        <PreferencesSection />

        {/* USER ACTIONS */}
        <UserActionsSection />
      </ScrollView>
    </SafeAreaView>
  );
}
