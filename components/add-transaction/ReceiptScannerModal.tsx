import { GradientIconButton } from '@/components/add-transaction/GradientIconButton';
import { AI_GRADIENT, COLORS } from '@/constants/theme';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { suppressNextBiometricLock } from '@/lib/biometricLock';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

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
        borderColor: COLORS.teal,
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
        colors={['transparent', COLORS.teal, '#60A5FA', COLORS.teal, 'transparent']}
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
}: {
  visible: boolean;
  onClose: () => void;
  onCaptured: (base64: string, mimeType: string) => void;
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

            <View className="flex-[1.2] items-center bg-black/60 pt-4">
              <Text className="text-xs font-medium text-white/80">
                Fit store name, date & total inside the frame
              </Text>
            </View>
          </View>
        ) : null}

        {/* Top & bottom controls */}
        <SafeAreaView className="absolute inset-0 justify-between" edges={['top', 'bottom']}>
          {/* Top bar */}
          <View className="flex-row items-center justify-between px-5 pt-2">
            <Pressable
              onPress={handleClose}
              className="h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 active:opacity-80">
              <Feather name="x" size={19} color="#fff" />
            </Pressable>

            <View className="flex-row items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3.5 py-2">
              <MaterialCommunityIcons name="robot-outline" size={14} color={COLORS.teal} />
              <Text className="text-xs font-semibold text-white">AI Receipt Scan</Text>
            </View>

            <Pressable
              onPress={() => setTorchOn((v) => !v)}
              disabled={!permission?.granted}
              className={`h-11 w-11 items-center justify-center rounded-full border active:opacity-80 ${
                torchOn
                  ? 'border-amber-400/60 bg-amber-400/20'
                  : 'border-white/15 bg-black/55'
              }`}>
              <Ionicons
                name={torchOn ? 'flash' : 'flash-outline'}
                size={18}
                color={torchOn ? '#FBBF24' : '#fff'}
              />
            </Pressable>
          </View>

          {/* Permission prompt when camera is not granted */}
          {!permission?.granted ? (
            <View className="mx-6 items-center rounded-3xl border border-white/15 bg-zinc-900/95 px-6 py-7">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-white/10">
                <Feather name="camera-off" size={24} color="#9CA3AF" />
              </View>
              <Text className="mt-4 text-center text-base font-bold text-white">
                Camera access needed
              </Text>
              <Text className="mt-1.5 text-center text-xs leading-5 text-white/65">
                {permission?.canAskAgain === false
                  ? 'Camera permission is disabled in Settings. You can still upload a receipt photo from your gallery.'
                  : 'Allow camera access to scan receipts, or pick an existing photo from your gallery.'}
              </Text>

              <View className="mt-5 w-full gap-2.5">
                {permission?.canAskAgain !== false ? (
                  <TouchableOpacity
                    onPress={requestPermission}
                    activeOpacity={0.85}
                    className="h-12 items-center justify-center rounded-2xl bg-white">
                    <Text className="text-sm font-bold text-black">Enable Camera</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  onPress={handlePickFromLibrary}
                  activeOpacity={0.85}
                  className="h-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
                  <Text className="text-sm font-semibold text-white">Choose from Gallery</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View />
          )}

          {/* Bottom camera dock */}
          <View className="flex-row items-center justify-between px-8 pb-5">
            <View className="w-16 items-center">
              <Pressable
                onPress={handlePickFromLibrary}
                disabled={capturing}
                className="h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-black/55 active:opacity-80">
                <Feather name="image" size={19} color="#fff" />
              </Pressable>
              <Text className="mt-1.5 text-[11px] font-medium text-white/75">Gallery</Text>
            </View>

            <View className="items-center justify-center rounded-full border-2 border-white/25 p-1">
              <GradientIconButton
                icon="camera"
                colors={[AI_GRADIENT[1], AI_GRADIENT[0]]}
                size={72}
                iconSize={26}
                loading={capturing}
                disabled={!permission?.granted}
                borderColor="rgba(255,255,255,0.9)"
                onPress={handleCapture}
              />
            </View>

            <View className="w-16 items-center">
              <Pressable
                onPress={handleClose}
                disabled={capturing}
                className="h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-black/55 active:opacity-80">
                <Feather name="edit-3" size={18} color="#fff" />
              </Pressable>
              <Text className="mt-1.5 text-[11px] font-medium text-white/75">Manual</Text>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
