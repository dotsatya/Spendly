import React from 'react';
import { ActivityIndicator, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Pencil } from 'lucide-react-native';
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
      className={`flex-row items-center justify-between px-4 py-3.5 ${
        borderBottom ? 'border-b border-border' : ''
      } ${disabled || loading ? 'opacity-50' : ''}`}>
      <View className="flex-1 flex-row items-center pr-3">
        <View className="mr-3 h-8 w-8 items-center justify-center rounded-full border border-border bg-background">
          <Ionicons
            name={icon}
            size={16}
            color={destructive ? colors.destructive : colors.foreground}
          />
        </View>

        <View className="flex-1 flex-row items-center">
          <Text
            numberOfLines={1}
            className={`shrink text-[15px] font-semibold tracking-tight ${
              destructive ? 'text-destructive' : 'text-card-foreground'
            }`}>
            {title}
          </Text>

          {onEdit ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              hitSlop={8}
              className="ml-2 h-6 w-6 items-center justify-center rounded-full bg-chart-2/10 active:bg-chart-2/20">
              <Pencil size={11} color={colors.chart2} strokeWidth={2.4} />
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
                style={{ fontVariant: ['tabular-nums'] }}
                className="mr-2 text-sm font-semibold text-muted-foreground">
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
