import React from 'react';
import { View, Text } from 'react-native';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';

interface ProfileSectionProps {
  title: string;
  children: React.ReactNode;
}

export default function ProfileSection({ title, children }: ProfileSectionProps) {
  return (
    <View style={{ marginTop: SPACE.md, paddingHorizontal: SPACE.sm }}>
      <Text
        style={[
          TYPE_SCALE.caption,
          {
            marginBottom: SPACE.xs,
            paddingHorizontal: SPACE.tight,
            textTransform: 'uppercase',
            letterSpacing: 1.2,
          },
        ]}
        className="text-muted-foreground">
        {title}
      </Text>
      <GlassSurface tier="elevated" radius={RADIUS.md}>
        {children}
      </GlassSurface>
    </View>
  );
}
