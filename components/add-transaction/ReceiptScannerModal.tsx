import { CONTROL_HEIGHT, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import { THEME } from '@/lib/theme';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { suppressNextBiometricLock } from '@/lib/biometricLock';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

const ACCENT = THEME.dark.chart2; // #FF6900
const ACCENT_SOFT = THEME.dark.chart1; // #FFB86A

function CornerBracket({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  const isTop = position === 'tl' || position === 'tr';
  const isLeft = position === 'tl' || position === 'bl';

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: 28,
        height: 28,
        borderColor: ACCENT,
        ...(isTop ? { top: -1, borderTopWidth: 3.5 } : { bottom: -1, borderBottomWidth: 3.5 }),
        ...(isLeft ? { left: -1, borderLeftWidth: 3.5 } : { right: -1, borderRightWidth: 3.5 }),
        ...(position === 'tl' ? { borderTopLeftRadius: 20 } : {}),
        ...(position === 'tr' ? { borderTopRightRadius: 20 } : {}),
        ...(position === 'bl' ? { borderBottomLeftRadius: 20 } : {}),
        ...(position === 'br' ? { borderBottomRightRadius: 20 } : {}),
      }}
    />
  );
}

function ScanLine({ frameHeight }: { frameHeight: number }) {
  const translateY = useSharedValue(16);

  useEffect(() => {
    if (frameHeight <= 32) return;
    translateY.value = 16;
    translateY.value = withRepeat(
      withSequence(
        withTiming(frameHeight - 20, { duration: 2200, easing: Easing.inOut(Easing.ease) }),
        withTiming(16, { duration: 2200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [frameHeight, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (frameHeight <= 32) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        animatedStyle,
        {
          position: 'absolute',
          left: 12,
          right: 12,
          height: 2,
        },
      ]}>
      <LinearGradient
        colors={['transparent', ACCENT, ACCENT_SOFT, ACCENT, 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{ width: '100%', height: '100%', borderRadius: 2 }}
      />
    </Animated.View>
  );
}

export function ReceiptScannerModal({
  visible,
  onClose,
  onCaptured,
  secondaryActionLabel = 'Manual',
}: {
  visible: boolean;
  onClose: () => void;
  onCaptured: (base64: string, mimeType: string) => void;
  secondaryActionLabel?: string;
}) {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [capturing, setCapturing] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [frameHeight, setFrameHeight] = useState(0);

  useEffect(() => {
    if (visible && !permission?.granted && permission?.canAskAgain !== false) {
      requestPermission();
    }
  }, [visible, permission?.granted, permission?.canAskAgain, requestPermission]);

  const handleClose = () => {
    setTorchOn(false);
    onClose();
  };

  const handleCapture = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        base64: true,
        quality: 0.6,
      });
      if (photo?.base64) {
        setTorchOn(false);
        onCaptured(photo.base64, 'image/jpeg');
      }
    } catch (err) {
      console.error('Camera capture failed:', err);
    } finally {
      setCapturing(false);
    }
  };

  const handlePickFromLibrary = async () => {
    const libraryPermission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!libraryPermission.granted) return;

    suppressNextBiometricLock();
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      base64: true,
    });
    if (result.canceled) return;

    const asset = result.assets[0];
    if (asset.base64) {
      setTorchOn(false);
      onCaptured(asset.base64, asset.mimeType ?? 'image/jpeg');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent>
      <View className="flex-1 bg-black">
        {permission?.granted ? (
          <CameraView
            ref={cameraRef}
            style={{ flex: 1 }}
            facing="back"
            enableTorch={torchOn}
          />
        ) : null}

        {/* 4-sided dimmed scrim leaving a crisp 3:4 receipt cutout */}
        {permission?.granted ? (
          <View pointerEvents="none" className="absolute inset-0">
            <View className="flex-[0.8] bg-black/60" />

            <View className="flex-row items-stretch">
              <View className="w-8 bg-black/60" />

              <View
                onLayout={(e) => setFrameHeight(e.nativeEvent.layout.height)}
                className="aspect-[3/4] flex-1 overflow-hidden rounded-[20px] border border-white/25">
                <ScanLine frameHeight={frameHeight} />
                <CornerBracket position="tl" />
                <CornerBracket position="tr" />
                <CornerBracket position="bl" />
                <CornerBracket position="br" />
              </View>

              <View className="w-8 bg-black/60" />
            </View>

            <View
              style={{ paddingTop: SPACE.sm }}
              className="flex-[1.2] items-center bg-black/65">
              <View
                style={{
                  borderRadius: RADIUS.full,
                  paddingHorizontal: SPACE.sm,
                  paddingVertical: SPACE.tight + 2,
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.14)',
                  backgroundColor: 'rgba(18, 18, 22, 0.72)',
                }}>
                <Text style={[TYPE_SCALE.caption, { color: 'rgba(250, 250, 250, 0.85)' }]}>
                  Fit store name, date & total inside the frame
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        {/* Top & bottom controls */}
        <SafeAreaView className="absolute inset-0 justify-between" edges={['top', 'bottom']}>
          {/* Top bar */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: SPACE.sm,
              paddingTop: SPACE.xs,
            }}>
            <Pressable
              onPress={handleClose}
              style={{
                width: CONTROL_HEIGHT.input,
                height: CONTROL_HEIGHT.input,
                borderRadius: RADIUS.full,
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.16)',
                borderTopColor: 'rgba(255, 255, 255, 0.28)',
                backgroundColor: 'rgba(18, 18, 22, 0.72)',
              }}
              className="items-center justify-center active:opacity-80">
              <Feather name="x" size={18} color="#FAFAFA" />
            </Pressable>

            <View
              style={{
                height: CONTROL_HEIGHT.compact,
                borderRadius: RADIUS.full,
                paddingHorizontal: SPACE.sm,
                gap: SPACE.xs,
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.16)',
                borderTopColor: 'rgba(255, 255, 255, 0.28)',
                backgroundColor: 'rgba(18, 18, 22, 0.72)',
              }}
              className="flex-row items-center">
              <MaterialCommunityIcons name="robot-outline" size={14} color={ACCENT_SOFT} />
              <Text style={[TYPE_SCALE.caption, { color: '#FAFAFA', fontWeight: '600' }]}>
                AI Receipt Scan
              </Text>
            </View>

            <Pressable
              onPress={() => setTorchOn((v) => !v)}
              disabled={!permission?.granted}
              style={{
                width: CONTROL_HEIGHT.input,
                height: CONTROL_HEIGHT.input,
                borderRadius: RADIUS.full,
                borderWidth: 1,
                borderColor: torchOn ? 'rgba(255, 105, 0, 0.60)' : 'rgba(255, 255, 255, 0.16)',
                borderTopColor: torchOn
                  ? 'rgba(255, 184, 106, 0.80)'
                  : 'rgba(255, 255, 255, 0.28)',
                backgroundColor: torchOn ? 'rgba(255, 105, 0, 0.20)' : 'rgba(18, 18, 22, 0.72)',
              }}
              className="items-center justify-center active:opacity-80">
              <Ionicons
                name={torchOn ? 'flash' : 'flash-outline'}
                size={18}
                color={torchOn ? ACCENT_SOFT : '#FAFAFA'}
              />
            </Pressable>
          </View>

          {/* Permission prompt when camera is not granted */}
          {!permission?.granted ? (
            <View
              style={{
                marginHorizontal: SPACE.md,
                borderRadius: RADIUS.lg,
                paddingHorizontal: SPACE.md,
                paddingVertical: SPACE.lg,
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.14)',
                borderTopColor: 'rgba(255, 255, 255, 0.24)',
                backgroundColor: 'rgba(18, 18, 22, 0.92)',
              }}
              className="items-center">
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: RADIUS.full,
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.14)',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                }}
                className="items-center justify-center">
                <Feather name="camera-off" size={24} color="#9CA3AF" />
              </View>
              <Text
                style={[TYPE_SCALE.title, { color: '#FAFAFA', marginTop: SPACE.sm }]}
                className="text-center">
                Camera access needed
              </Text>
              <Text
                style={[
                  TYPE_SCALE.caption,
                  { color: 'rgba(250, 250, 250, 0.65)', marginTop: SPACE.xs },
                ]}
                className="text-center">
                {permission?.canAskAgain === false
                  ? 'Camera permission is disabled in Settings. You can still upload a receipt photo from your gallery.'
                  : 'Allow camera access to scan receipts, or pick an existing photo from your gallery.'}
              </Text>

              <View style={{ marginTop: SPACE.md, width: '100%', gap: SPACE.xs }}>
                {permission?.canAskAgain !== false ? (
                  <TouchableOpacity
                    onPress={requestPermission}
                    activeOpacity={0.85}
                    style={{ height: CONTROL_HEIGHT.input, borderRadius: RADIUS.md }}
                    className="items-center justify-center bg-white">
                    <Text style={[TYPE_SCALE.body, { fontWeight: '700', color: '#0C0A09' }]}>
                      Enable Camera
                    </Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  onPress={handlePickFromLibrary}
                  activeOpacity={0.85}
                  style={{
                    height: CONTROL_HEIGHT.input,
                    borderRadius: RADIUS.md,
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.16)',
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  }}
                  className="items-center justify-center">
                  <Text style={[TYPE_SCALE.body, { fontWeight: '600', color: '#FAFAFA' }]}>
                    Choose from Gallery
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View />
          )}

          {/* Bottom camera dock */}
          <View
            style={{
              marginHorizontal: SPACE.sm,
              marginBottom: SPACE.sm,
              borderRadius: RADIUS.lg,
              paddingHorizontal: SPACE.md,
              paddingVertical: SPACE.sm,
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.12)',
              borderTopColor: 'rgba(255, 255, 255, 0.22)',
              backgroundColor: 'rgba(14, 14, 18, 0.78)',
            }}
            className="flex-row items-center justify-between">
            <View className="w-16 items-center">
              <Pressable
                onPress={handlePickFromLibrary}
                disabled={capturing}
                style={{
                  width: CONTROL_HEIGHT.input,
                  height: CONTROL_HEIGHT.input,
                  borderRadius: RADIUS.md,
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.16)',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                }}
                className="items-center justify-center active:opacity-80">
                <Feather name="image" size={18} color="#FAFAFA" />
              </Pressable>
              <Text
                style={[
                  TYPE_SCALE.caption,
                  { color: 'rgba(250, 250, 250, 0.75)', marginTop: SPACE.tight },
                ]}>
                Gallery
              </Text>
            </View>

            <View
              style={{
                borderRadius: RADIUS.full,
                borderWidth: 2,
                borderColor: 'rgba(255, 255, 255, 0.28)',
                padding: 4,
              }}>
              <TouchableOpacity
                onPress={handleCapture}
                disabled={!permission?.granted || capturing}
                activeOpacity={0.85}
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: RADIUS.full,
                  backgroundColor: '#FAFAFA',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: !permission?.granted || capturing ? 0.55 : 1,
                }}>
                {capturing ? (
                  <ActivityIndicator size="small" color="#0C0A09" />
                ) : (
                  <Feather name="camera" size={24} color="#0C0A09" />
                )}
              </TouchableOpacity>
            </View>

            <View className="w-16 items-center">
              <Pressable
                onPress={handleClose}
                disabled={capturing}
                style={{
                  width: CONTROL_HEIGHT.input,
                  height: CONTROL_HEIGHT.input,
                  borderRadius: RADIUS.md,
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.16)',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                }}
                className="items-center justify-center active:opacity-80">
                <Feather name="x" size={18} color="#FAFAFA" />
              </Pressable>
              <Text
                style={[
                  TYPE_SCALE.caption,
                  { color: 'rgba(250, 250, 250, 0.75)', marginTop: SPACE.tight },
                ]}>
                {secondaryActionLabel}
              </Text>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
