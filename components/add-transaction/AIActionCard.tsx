import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const CARD_HEIGHT = 104;

export function AIActionCard({
  icon,
  title,
  subtitle,
  badge = 'AI',
  colors,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle: string;
  badge?: string;
  colors: [string, string];
  onPress: () => void;
}) {
  const [width, setWidth] = useState(0);
  const diag = width > 0 ? Math.sqrt(width ** 2 + CARD_HEIGHT ** 2) * 1.4 : 0;
  const translateX = useSharedValue(0);

  useEffect(() => {
    if (diag === 0) return;
    translateX.value = 0;
    translateX.value = withRepeat(
      withTiming(-diag, { duration: 3200, easing: Easing.linear }),
      -1,
      false
    );
  }, [diag, translateX]);

  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.86} style={{ flex: 1 }}>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{
          height: CARD_HEIGHT,
          borderRadius: 20,
          overflow: 'hidden',
          backgroundColor: colors[0],
        }}>
        {diag > 0 && (
          // Oversized and rotated so the -20deg diagonal still fully covers the card.
          <View
            style={{
              position: 'absolute',
              width: diag,
              height: diag,
              top: -(diag - CARD_HEIGHT) / 2,
              left: -(diag - width) / 2,
              transform: [{ rotate: '-20deg' }],
            }}>
            <Animated.View style={[{ width: diag * 2, height: '100%' }, sweepStyle]}>
              <LinearGradient
                colors={[colors[0], colors[1], colors[0], colors[1], colors[0]]}
                locations={[0, 0.25, 0.5, 0.75, 1]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{ width: '100%', height: '100%' }}
              />
            </Animated.View>
          </View>
        )}

        <View className="flex-1 justify-between p-4">
          <View className="flex-row items-center justify-between">
            <View className="h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/20">
              <Feather name={icon} size={16} color="#fff" />
            </View>
            {badge ? (
              <View className="rounded-full border border-white/25 bg-white/15 px-2 py-0.5">
                <Text className="text-[10px] font-bold tracking-wider text-white">{badge}</Text>
              </View>
            ) : null}
          </View>

          <View>
            <Text className="text-sm font-bold text-white">{title}</Text>
            <Text className="mt-0.5 text-[11px] font-medium text-white/75">{subtitle}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}
