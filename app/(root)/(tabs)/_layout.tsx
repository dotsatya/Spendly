import React from 'react';
import { Image, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '@clerk/expo';
import { Tabs } from 'expo-router';
import { ArrowLeftRight, Home, MessageSquare, PlusCircle } from 'lucide-react-native';
import { useNavColors, useThemeColors } from '@/lib/theme';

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
      className="items-center justify-center rounded-full px-4 py-1"
      style={focused ? { backgroundColor: indicatorColor } : undefined}>
      {children}
    </View>
  );
}

export default function TabLayout() {
  const navColors = useNavColors();
  const themeColors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { user } = useUser();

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
          backgroundColor: navColors.background,
          borderTopColor: navColors.border,
          borderTopWidth: 1,
          height: 64 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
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
                {user?.imageUrl && user.hasImage ? (
                  <Image
                    source={{ uri: user.imageUrl }}
                    className="h-full w-full"
                    resizeMode="cover"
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
