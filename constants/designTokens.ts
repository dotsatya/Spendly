import { TextStyle } from 'react-native';

/**
 * Strict 8-point spatial grid.
 * 4pt (`tight`) is reserved solely for tight icon-to-label pairing.
 */
export const SPACE = {
  tight: 4,
  xs: 8,
  sm: 16,
  md: 24,
  lg: 32,
  xl: 40,
  xxl: 48,
} as const;

export const RADIUS = {
  sm: 8,
  md: 16,
  lg: 24,
  full: 9999,
} as const;

export const CONTROL_HEIGHT = {
  chip: 32,
  pill: 36,
  segment: 36,
  compact: 40,
  input: 48,
  cta: 56,
} as const;

/**
 * Strict four-size semantic type scale.
 * All text elements across screens must map to one of these four tokens.
 */
export const TYPE_SCALE: Record<'display' | 'title' | 'body' | 'caption', TextStyle> = {
  display: {
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -0.8,
    fontWeight: '800',
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.4,
    fontWeight: '700',
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.1,
    fontWeight: '500',
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.4,
    fontWeight: '600',
  },
} as const;

export const TABULAR_NUMS: TextStyle = {
  fontVariant: ['tabular-nums'],
};

export type GlassTier = 'recessed' | 'elevated' | 'overlay';

export const GLASS_SURFACE = {
  dark: {
    recessed: {
      gradient: ['rgba(255, 255, 255, 0.03)', 'rgba(255, 255, 255, 0.01)'] as const,
      border: 'rgba(255, 255, 255, 0.08)',
      specularTop: 'rgba(255, 255, 255, 0.12)',
    },
    elevated: {
      gradient: ['rgba(255, 255, 255, 0.07)', 'rgba(255, 255, 255, 0.02)'] as const,
      border: 'rgba(255, 255, 255, 0.10)',
      specularTop: 'rgba(255, 255, 255, 0.18)',
    },
    overlay: {
      gradient: ['rgba(28, 28, 30, 0.92)', 'rgba(18, 18, 20, 0.96)'] as const,
      border: 'rgba(255, 255, 255, 0.12)',
      specularTop: 'rgba(255, 255, 255, 0.22)',
    },
    shadow: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.35,
      shadowRadius: 16,
      elevation: 6,
    },
  },
  light: {
    recessed: {
      gradient: ['rgba(0, 0, 0, 0.03)', 'rgba(0, 0, 0, 0.01)'] as const,
      border: 'rgba(0, 0, 0, 0.06)',
      specularTop: 'rgba(255, 255, 255, 0.70)',
    },
    elevated: {
      gradient: ['rgba(255, 255, 255, 0.96)', 'rgba(245, 245, 247, 0.92)'] as const,
      border: 'rgba(0, 0, 0, 0.08)',
      specularTop: 'rgba(255, 255, 255, 1)',
    },
    overlay: {
      gradient: ['rgba(255, 255, 255, 0.96)', 'rgba(248, 248, 250, 0.98)'] as const,
      border: 'rgba(0, 0, 0, 0.10)',
      specularTop: 'rgba(255, 255, 255, 1)',
    },
    shadow: {
      shadowColor: '#0C0A09',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
      elevation: 3,
    },
  },
} as const;
