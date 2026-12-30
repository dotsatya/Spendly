import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { X } from 'lucide-react-native';
import { CONTROL_HEIGHT, GLASS_SURFACE, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import { useAppTheme, useThemeColors } from '@/lib/theme';

/**
 * Reusable overlay glass sheet for forms and confirmations.
 * Uses 8pt grid spacing, 4-size type scale, backdrop blur, and top-edge specular highlight.
 */
export function FormSheetModal({
  visible,
  title,
  subtitle,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const colors = useThemeColors();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const overlaySpec = isDark ? GLASS_SURFACE.dark.overlay : GLASS_SURFACE.light.overlay;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" className="flex-1 justify-end">
        <Pressable
          onPress={onClose}
          className="absolute bottom-0 left-0 right-0 top-0 bg-black/55"
        />

        <View
          style={{
            borderTopLeftRadius: RADIUS.lg,
            borderTopRightRadius: RADIUS.lg,
            borderTopWidth: 1,
            borderLeftWidth: 1,
            borderRightWidth: 1,
            borderColor: overlaySpec.border,
            borderTopColor: overlaySpec.specularTop,
            backgroundColor: isDark ? 'rgba(14, 14, 16, 0.97)' : 'rgba(255, 255, 255, 0.98)',
            overflow: 'hidden',
          }}>
          <BlurView
            intensity={isDark ? 45 : 30}
            tint={isDark ? 'dark' : 'light'}
            style={{
              paddingHorizontal: SPACE.sm,
              paddingTop: SPACE.xs,
              paddingBottom: Math.max(insets.bottom, SPACE.sm) + SPACE.xs,
            }}>
            {/* Grab handle */}
            <View
              style={{
                width: CONTROL_HEIGHT.compact,
                height: SPACE.tight,
                borderRadius: RADIUS.full,
                marginBottom: SPACE.sm,
                alignSelf: 'center',
              }}
              className="bg-muted-foreground/30"
            />

            {/* Header */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
              }}>
              <View style={{ flex: 1, paddingRight: SPACE.xs }}>
                <Text style={TYPE_SCALE.title} className="text-foreground">
                  {title}
                </Text>
                {subtitle ? (
                  <Text
                    style={[TYPE_SCALE.caption, { marginTop: SPACE.tight }]}
                    className="text-muted-foreground">
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={onClose}
                hitSlop={8}
                style={{
                  width: CONTROL_HEIGHT.compact,
                  height: CONTROL_HEIGHT.compact,
                  borderRadius: RADIUS.full,
                }}
                className="items-center justify-center bg-secondary active:bg-accent">
                <X size={16} color={colors.foreground} strokeWidth={2.2} />
              </Pressable>
            </View>

            <View style={{ marginTop: SPACE.sm }}>{children}</View>
          </BlurView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Label + content + optional hint/error. */
export function FormField({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={{ marginBottom: SPACE.sm }}>
      <Text
        style={[
          TYPE_SCALE.caption,
          { marginBottom: SPACE.xs, textTransform: 'uppercase', letterSpacing: 1 },
        ]}
        className="text-muted-foreground">
        {label}
      </Text>
      {children}
      {error ? (
        <Text style={[TYPE_SCALE.caption, { marginTop: SPACE.tight }]} className="text-destructive">
          {error}
        </Text>
      ) : hint ? (
        <Text
          style={[TYPE_SCALE.caption, { marginTop: SPACE.tight }]}
          className="text-muted-foreground">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/** Main action button for the sheet. */
export function SheetButton({
  label,
  onPress,
  loading = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const colors = useThemeColors();
  const off = loading || disabled;

  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      style={{
        height: CONTROL_HEIGHT.cta,
        borderRadius: RADIUS.md,
      }}
      className={`items-center justify-center bg-primary active:opacity-90 ${
        off ? 'opacity-60' : ''
      }`}>
      {loading ? (
        <ActivityIndicator color={colors.primaryForeground} />
      ) : (
        <Text style={[TYPE_SCALE.body, { fontWeight: '700' }]} className="text-primary-foreground">
          {label}
        </Text>
      )}
    </Pressable>
  );
}
