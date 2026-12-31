import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CONTROL_HEIGHT, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import { useThemeColors } from '@/lib/theme';

interface InputFieldProps {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  placeholder?: string;
  error?: string;
  children: React.ReactNode;
}

export default function InputField({ label, icon, error, children }: InputFieldProps) {
  const colors = useThemeColors();

  return (
    <View className="flex-1">
      {/* LABEL */}
      <Text
        style={[
          TYPE_SCALE.caption,
          { marginBottom: SPACE.xs, textTransform: 'uppercase', letterSpacing: 1.2 },
        ]}
        className="text-muted-foreground">
        {label}
      </Text>

      {/* INPUT CONTAINER */}
      <View
        style={{
          height: CONTROL_HEIGHT.input,
          borderRadius: RADIUS.md,
          paddingHorizontal: SPACE.sm,
        }}
        className={`flex-row items-center border bg-muted/40 ${
          error ? 'border-destructive' : 'border-input'
        }`}>
        <Ionicons name={icon} size={18} color={colors.mutedForeground} />

        {children}
      </View>

      {/* ERROR MESSAGE */}
      {error ? (
        <Text style={[TYPE_SCALE.caption, { marginTop: SPACE.tight }]} className="text-destructive">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
