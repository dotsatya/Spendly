import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CONTROL_HEIGHT, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import { useAppTheme, useThemeColors, ThemePreference } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;

interface ThemeOption {
  key: ThemePreference;
  label: string;
  icon: IconName;
  activeIcon: IconName;
}

const THEME_OPTIONS: ThemeOption[] = [
  { key: 'light', label: 'Light', icon: 'sunny-outline', activeIcon: 'sunny' },
  { key: 'dark', label: 'Dark', icon: 'moon-outline', activeIcon: 'moon' },
  { key: 'system', label: 'System', icon: 'phone-portrait-outline', activeIcon: 'phone-portrait' },
];

interface ThemeToggleProps {
  className?: string;
}

export default function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { themePreference, setThemePreference } = useAppTheme();
  const colors = useThemeColors();

  return (
    // Track: gray rounded box that holds the options
    <View
      style={{ borderRadius: RADIUS.md, padding: SPACE.tight }}
      className={`flex-row items-center bg-secondary ${className}`}>
      {THEME_OPTIONS.map((option) => {
        const isSelected = themePreference === option.key;

        return (
          <Pressable
            key={option.key}
            onPress={() => {
              void setThemePreference(option.key);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${option.label} theme`}
            accessibilityState={{ selected: isSelected }}
            style={{
              flex: 1,
              height: CONTROL_HEIGHT.segment,
              borderRadius: RADIUS.md - SPACE.tight,
              paddingHorizontal: SPACE.xs,
              gap: SPACE.tight,
            }}
            className={`flex-row items-center justify-center active:opacity-80 ${
              isSelected ? 'bg-primary' : ''
            }`}>
            <Ionicons
              name={isSelected ? option.activeIcon : option.icon}
              size={15}
              color={isSelected ? colors.primaryForeground : colors.mutedForeground}
            />
            <Text
              style={TYPE_SCALE.caption}
              className={isSelected ? 'text-primary-foreground' : 'text-muted-foreground'}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
