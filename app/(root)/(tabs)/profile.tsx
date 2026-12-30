import { View, Text, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPACE, TYPE_SCALE } from '@/constants/designTokens';
import {
  ProfileUserCard,
  AccountsSection,
  PreferencesSection,
  UserActionsSection,
} from '@/components/profile';

export default function ProfileTab() {
  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: SPACE.md }}>
        {/* TITLE */}
        <View
          style={{
            paddingHorizontal: SPACE.sm,
            paddingTop: SPACE.sm,
            paddingBottom: SPACE.xs,
          }}>
          <Text style={TYPE_SCALE.title} className="text-foreground">
            Profile
          </Text>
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
