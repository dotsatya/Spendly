import React, { useEffect } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { GLASS_SURFACE, GlassTier, RADIUS } from '@/constants/designTokens';
import { useAppTheme } from '@/lib/theme';

/**
 * Layered glass surface with top-down directional luminance,
 * 1px hairline border, and top-edge specular highlight.
 */
export function GlassSurface({
  tier = 'elevated',
  radius = RADIUS.md,
  style,
  children,
}: {
  tier?: GlassTier;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const { isDark } = useAppTheme();
  const palette = isDark ? GLASS_SURFACE.dark : GLASS_SURFACE.light;
  const spec = palette[tier];

  return (
    <View
      style={[
        {
          borderRadius: radius,
          borderWidth: 1,
          borderColor: spec.border,
          borderTopColor: spec.specularTop,
          overflow: 'hidden',
        },
        tier === 'elevated' || tier === 'overlay' ? palette.shadow : undefined,
        style,
      ]}>
      <LinearGradient
        colors={spec.gradient}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{ width: '100%' }}>
        {children}
      </LinearGradient>
    </View>
  );
}

/**
 * Deep obsidian surface with dual animated diffused radial ambient light glows
 * (warm copper-amber + cool slate-violet) running on the UI thread via Reanimated.
 */
export function AmbientHeroSurface({
  idPrefix = 'hero',
  style,
  children,
}: {
  idPrefix?: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const { isDark } = useAppTheme();
  const warmId = `${idPrefix}-warm`;
  const coolId = `${idPrefix}-cool`;
  const reducedMotion = useReducedMotion();
  const baseColor = isDark ? '#F4F4F6' : '#0A0A0D';

  const warmProgress = useSharedValue(0);
  const coolProgress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    warmProgress.value = withRepeat(
      withTiming(1, { duration: 6500, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    coolProgress.value = withRepeat(
      withTiming(1, { duration: 8500, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
  }, [reducedMotion, warmProgress, coolProgress]);

  const warmStyle = useAnimatedStyle(() => ({
    opacity: 0.85 + warmProgress.value * 0.15,
    transform: [
      { translateX: -12 + warmProgress.value * 24 },
      { translateY: -8 + warmProgress.value * 16 },
      { scale: 1 + warmProgress.value * 0.08 },
    ],
  }));

  const coolStyle = useAnimatedStyle(() => ({
    opacity: 0.8 + (1 - coolProgress.value) * 0.2,
    transform: [
      { translateX: 12 - coolProgress.value * 24 },
      { translateY: 8 - coolProgress.value * 16 },
      { scale: 1.06 - coolProgress.value * 0.08 },
    ],
  }));

  return (
    <View
      style={[
        {
          backgroundColor: baseColor,
          overflow: 'hidden',
          position: 'relative',
        },
        style,
      ]}>
      {/* Animated warm radial ambient light */}
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: -24, left: -24, right: -24, bottom: -24 }, warmStyle]}>
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id={warmId} cx="24%" cy="16%" rx="64%" ry="62%">
              <Stop offset="0%" stopColor="#FF6900" stopOpacity={isDark ? '0.22' : '0.30'} />
              <Stop offset="45%" stopColor="#F59E0B" stopOpacity={isDark ? '0.10' : '0.13'} />
              <Stop offset="100%" stopColor={baseColor} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${warmId})`} />
        </Svg>
      </Animated.View>

      {/* Animated cool radial ambient light */}
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: -24, left: -24, right: -24, bottom: -24 }, coolStyle]}>
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id={coolId} cx="78%" cy="86%" rx="62%" ry="58%">
              <Stop offset="0%" stopColor="#60A5FA" stopOpacity={isDark ? '0.20' : '0.22'} />
              <Stop offset="48%" stopColor="#6366F1" stopOpacity={isDark ? '0.09' : '0.10'} />
              <Stop offset="100%" stopColor={baseColor} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${coolId})`} />
        </Svg>
      </Animated.View>

      {children}
    </View>
  );
}
