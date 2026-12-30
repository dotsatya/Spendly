import { Feather } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import { AmbientHeroSurface } from '@/components/ui/GlassSurface';
import { CONTROL_HEIGHT, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import { useAppTheme } from '@/lib/theme';

const CARD_HEIGHT = 72; // 9 * 8pt compact horizontal layout

export function AIActionCard({
  icon,
  title,
  subtitle,
  badge = 'AI',
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle: string;
  badge?: string;
  colors?: [string, string];
  onPress: () => void;
}) {
  const { isDark } = useAppTheme();
  const ink = isDark ? '#0C0A09' : '#FAFAFA';
  const mutedInk = isDark ? 'rgba(12, 10, 9, 0.65)' : 'rgba(250, 250, 250, 0.68)';
  const pillBg = isDark ? 'rgba(12, 10, 9, 0.06)' : 'rgba(255, 255, 255, 0.10)';
  const pillBorder = isDark ? 'rgba(12, 10, 9, 0.14)' : 'rgba(255, 255, 255, 0.18)';

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={{ flex: 1 }}>
      <AmbientHeroSurface
        idPrefix={`ai-${icon}`}
        style={{
          height: CARD_HEIGHT,
          borderRadius: RADIUS.md,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(12, 10, 9, 0.12)' : 'rgba(255, 255, 255, 0.12)',
          borderTopColor: isDark ? 'rgba(255, 255, 255, 0.90)' : 'rgba(255, 255, 255, 0.22)',
        }}>
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: SPACE.xs + SPACE.tight,
            paddingHorizontal: SPACE.xs + SPACE.tight,
          }}>
          <View
            style={{
              width: CONTROL_HEIGHT.compact,
              height: CONTROL_HEIGHT.compact,
              borderRadius: RADIUS.full,
              borderWidth: 1,
              borderColor: pillBorder,
              backgroundColor: pillBg,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Feather name={icon} size={16} color={ink} />
          </View>

          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.tight }}>
              <Text
                style={[
                  TYPE_SCALE.body,
                  { fontSize: 14, lineHeight: 18, fontWeight: '700', color: ink, flexShrink: 1 },
                ]}
                numberOfLines={1}>
                {title}
              </Text>
              {badge ? (
                <View
                  style={{
                    borderRadius: RADIUS.full,
                    borderWidth: 1,
                    borderColor: pillBorder,
                    backgroundColor: pillBg,
                    paddingHorizontal: 6,
                    paddingVertical: 1,
                  }}>
                  <Text
                    style={{
                      fontSize: 9,
                      lineHeight: 12,
                      fontWeight: '700',
                      color: ink,
                    }}>
                    {badge}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              style={[
                TYPE_SCALE.caption,
                { fontSize: 11, lineHeight: 15, marginTop: 2, color: mutedInk },
              ]}
              numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        </View>
      </AmbientHeroSurface>
    </TouchableOpacity>
  );
}
