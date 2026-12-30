import React from 'react';
import { View, Text } from 'react-native';

interface ProfileSectionProps {
  title: string;
  children: React.ReactNode;
}

export default function ProfileSection({ title, children }: ProfileSectionProps) {
  return (
    <View className="mt-6" style={{ paddingHorizontal: 20 }}>
      <Text className="mb-2.5 px-1 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
        {title}
      </Text>
      <View className="overflow-hidden rounded-2xl border border-border bg-card">{children}</View>
    </View>
  );
}

