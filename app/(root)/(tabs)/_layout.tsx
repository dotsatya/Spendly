import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '@clerk/expo';
import { BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import { ArrowLeftRight, Home, MessageSquare, PlusCircle } from 'lucide-react-native';
import { RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import { useAppTheme, useNavColors, useThemeColors } from '@/lib/theme';

function TabIconWrap({
  focused,
  indicatorColor,
  children,
}: {
  focused: boolean;
  indicatorColor: string;
  children: React.ReactNode;
}) {
  return (
    <View
      style={[
        {
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: RADIUS.full,
          paddingHorizontal: SPACE.sm,
          paddingVertical: SPACE.tight,
        },
        focused ? { backgroundColor: indicatorColor } : undefined,
      ]}>
      {children}
    </View>
  );
}

export default function TabLayout() {
  const { isDark } = useAppTheme();
  const navColors = useNavColors();
  const themeColors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const initials =
    [user?.firstName, user?.lastName]
      .filter(Boolean)
      .map((name) => name?.[0])
      .join('')
      .toUpperCase() || 'U';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: navColors.active,
        tabBarInactiveTintColor: navColors.inactive,
        tabBarStyle: {
          backgroundColor: 'transparent',
          borderTopColor: navColors.border,
          borderTopWidth: 1,
          height: 64 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, SPACE.xs),
          paddingTop: SPACE.xs,
        },
        tabBarBackground: () => (
          <BlurView
            intensity={isDark ? 40 : 28}
            tint={isDark ? 'dark' : 'light'}
            style={{ flex: 1, backgroundColor: isDark ? 'rgba(12,12,14,0.85)' : 'rgba(255,255,255,0.88)' }}
          />
        ),
        tabBarLabelStyle: {
          fontSize: TYPE_SCALE.caption.fontSize,
          lineHeight: TYPE_SCALE.caption.lineHeight,
          fontWeight: '600',
          marginTop: 2,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrap focused={focused} indicatorColor={navColors.indicator}>
              <Home size={20} color={color} strokeWidth={focused ? 2.4 : 2} />
            </TabIconWrap>
          ),
        }}
      />

      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Transactions',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrap focused={focused} indicatorColor={navColors.indicator}>
              <ArrowLeftRight size={20} color={color} strokeWidth={focused ? 2.4 : 2} />
            </TabIconWrap>
          ),
        }}
      />

      <Tabs.Screen
        name="add-transaction"
        options={{
          title: 'Add',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrap focused={focused} indicatorColor={navColors.indicator}>
              <PlusCircle size={20} color={color} strokeWidth={focused ? 2.4 : 2} />
            </TabIconWrap>
          ),
        }}
      />

      <Tabs.Screen
        name="assistant"
        options={{
          title: 'Assistant',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrap focused={focused} indicatorColor={navColors.indicator}>
              <MessageSquare size={20} color={color} strokeWidth={focused ? 2.4 : 2} />
            </TabIconWrap>
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => (
            <TabIconWrap focused={focused} indicatorColor={navColors.indicator}>
              <View
                className="h-6 w-6 items-center justify-center overflow-hidden rounded-full"
                style={{
                  backgroundColor: themeColors.foreground,
                  borderWidth: focused ? 2 : 0,
                  borderColor: themeColors.foreground,
                }}>
                {user?.imageUrl && user.hasImage && failedAvatarUrl !== user.imageUrl ? (
                  <Image
                    source={{ uri: user.imageUrl }}
                    className="h-full w-full"
                    resizeMode="cover"
                    onError={() => setFailedAvatarUrl(user.imageUrl ?? null)}
                  />
                ) : (
                  <Text
                    style={{
                      color: themeColors.background,
                      fontSize: 10,
                      fontWeight: '800',
                    }}>
                    {initials}
                  </Text>
                )}
              </View>
            </TabIconWrap>
          ),
        }}
      />
    </Tabs>
  );
}
