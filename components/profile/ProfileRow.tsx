import React from 'react';
import { ActivityIndicator, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Pencil } from 'lucide-react-native';
import { CONTROL_HEIGHT, SPACE, TABULAR_NUMS, TYPE_SCALE } from '@/constants/designTokens';
import { useThemeColors } from '@/lib/theme';

export type IconName = keyof typeof Ionicons.glyphMap;

export interface ProfileRowProps {
  icon: IconName;
  title: string;
  value?: string;
  onPress?: () => void;
  onEdit?: () => void;
  destructive?: boolean;
  borderBottom?: boolean;
  showChevron?: boolean;
  disabled?: boolean;
  loading?: boolean;
  rightElement?: React.ReactNode;
}

export default function ProfileRow({
  icon,
  title,
  value,
  onPress,
  onEdit,
  destructive = false,
  borderBottom = true,
  showChevron = true,
  disabled = false,
  loading = false,
  rightElement,
}: ProfileRowProps) {
  const colors = useThemeColors();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress || disabled || loading}
      activeOpacity={0.7}
      style={{
        paddingHorizontal: SPACE.sm,
        paddingVertical: SPACE.sm,
      }}
      className={`flex-row items-center justify-between ${
        borderBottom ? 'border-b border-border' : ''
      } ${disabled || loading ? 'opacity-50' : ''}`}>
      <View className="flex-1 flex-row items-center pr-3">
        <View
          style={{ width: CONTROL_HEIGHT.pill, height: CONTROL_HEIGHT.pill, marginRight: SPACE.xs + SPACE.tight }}
          className="items-center justify-center rounded-full bg-secondary">
          <Ionicons
            name={icon}
            size={16}
            color={destructive ? colors.destructive : colors.mutedForeground}
          />
        </View>

        <View className="flex-1 flex-row items-center">
          <Text
            numberOfLines={1}
            style={[TYPE_SCALE.body, { fontWeight: '600', flexShrink: 1 }]}
            className={destructive ? 'text-destructive' : 'text-card-foreground'}>
            {title}
          </Text>

          {onEdit ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              hitSlop={8}
              className="ml-2 h-6 w-6 items-center justify-center rounded-full bg-secondary active:bg-accent">
              <Pencil size={11} color={colors.foreground} strokeWidth={2.2} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View className="flex-row items-center">
        {loading ? (
          <ActivityIndicator
            size="small"
            color={destructive ? colors.destructive : colors.foreground}
          />
        ) : rightElement ? (
          rightElement
        ) : (
          <>
            {value ? (
              <Text
                style={[TYPE_SCALE.caption, TABULAR_NUMS, { marginRight: SPACE.xs }]}
                className="text-muted-foreground">
                {value}
              </Text>
            ) : null}
            {showChevron && onPress ? (
              <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
            ) : null}
          </>
        )}
      </View>
    </TouchableOpacity>
  );
}
