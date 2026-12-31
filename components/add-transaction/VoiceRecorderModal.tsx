import { GradientIconButton } from '@/components/add-transaction/GradientIconButton';
import { AI_GRADIENT, COLORS, RECORDING_GRADIENT } from '@/constants/theme';
import {
  extractTransactionFromVoice,
  ExtractedTransaction,
} from '@/lib/services/extractTransaction';
import { useThemeColors } from '@/lib/theme';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import { X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Status = 'idle' | 'recording' | 'processing' | 'error';

const WAVE_BARS = [
  { delay: 0, peak: 22 },
  { delay: 140, peak: 30 },
  { delay: 280, peak: 18 },
  { delay: 90, peak: 28 },
  { delay: 210, peak: 20 },
];

function PulseRing({ delay, active, color }: { delay: number; active: boolean; color: string }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      progress.value = 0;
      return;
    }
    progress.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(1, { duration: 1600, easing: Easing.out(Easing.ease) })
        ),
        -1,
        false
      )
    );
  }, [active, progress, delay]);

  const style = useAnimatedStyle(() => ({
    opacity: (1 - progress.value) * 0.45,
    transform: [{ scale: 1 + progress.value * 0.85 }],
  }));

  return (
    <Animated.View
      style={[
        style,
        {
          position: 'absolute',
          width: 96,
          height: 96,
          borderRadius: 48,
          borderWidth: 2,
          borderColor: color,
        },
      ]}
    />
  );
}

function WaveBar({ delay, peak }: { delay: number; peak: number }) {
  const height = useSharedValue(8);

  useEffect(() => {
    height.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(peak, { duration: 320, easing: Easing.inOut(Easing.ease) }),
          withTiming(8, { duration: 320, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      )
    );
  }, [delay, peak, height]);

  const style = useAnimatedStyle(() => ({
    height: height.value,
  }));

  return (
    <Animated.View
      style={[
        style,
        {
          width: 4,
          borderRadius: 999,
          backgroundColor: COLORS.coral,
        },
      ]}
    />
  );
}

function ProcessingRing({ innerBg }: { innerBg: string }) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 1000, easing: Easing.linear }),
      -1,
      false
    );
  }, [rotation]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View style={style} className="absolute h-24 w-24">
      <LinearGradient
        colors={[AI_GRADIENT[1], AI_GRADIENT[0], 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: 96,
          height: 96,
          borderRadius: 48,
          padding: 3,
        }}>
        <View className="flex-1 rounded-full" style={{ backgroundColor: innerBg }} />
      </LinearGradient>
    </Animated.View>
  );
}

export function VoiceRecorderModal({
  visible,
  onClose,
  onExtracted,
}: {
  visible: boolean;
  onClose: () => void;
  onExtracted: (result: ExtractedTransaction) => void;
}) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const [status, setStatus] = useState<Status>('idle');
  const [seconds, setSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState(
    "Couldn't access the microphone or transcribe the audio. Please try again."
  );

  const orbScale = useSharedValue(1);

  const handleClose = () => {
    if (status === 'processing') return;
    if (status === 'recording') {
      void recorder.stop().catch(() => {});
    }
    setStatus('idle');
    setSeconds(0);
    onClose();
  };

  useEffect(() => {
    if (!visible) return;
    let active = true;
    (async () => {
      const { granted } = await requestRecordingPermissionsAsync();
      if (!active) return;
      if (!granted) {
        setErrorMessage('Microphone permission is required to record voice notes.');
        setStatus('error');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    })();
    return () => {
      active = false;
    };
  }, [visible]);

  useEffect(() => {
    if (status !== 'recording') return;
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [status]);

  useEffect(() => {
    if (status === 'recording') {
      orbScale.value = withRepeat(
        withSequence(
          withTiming(1.06, { duration: 500, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 500, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    } else {
      orbScale.value = withTiming(1, { duration: 200 });
    }
  }, [status, orbScale]);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: orbScale.value }],
  }));

  const startRecording = async () => {
    try {
      const { granted } = await requestRecordingPermissionsAsync();
      if (!granted) {
        setErrorMessage('Microphone permission is required to record voice notes.');
        setStatus('error');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      setSeconds(0);
      await recorder.prepareToRecordAsync();
      recorder.record();
      setStatus('recording');
    } catch (err) {
      console.error('Failed to start recording:', err);
      setErrorMessage('Could not start the microphone. Please try again.');
      setStatus('error');
    }
  };

  const stopRecording = async () => {
    setStatus('processing');
    await recorder.stop();

    try {
      const uri = recorder.uri;
      if (!uri) throw new Error('No recording captured');

      const file = new File(uri);
      const base64 = await file.base64();
      const result = await extractTransactionFromVoice(base64, 'audio/m4a');
      onExtracted(result);
      setStatus('idle');
      setSeconds(0);
      onClose();
    } catch (err) {
      console.error('Voice extraction failed:', err);
      setErrorMessage("Couldn't extract transaction details from that recording.");
      setStatus('error');
    }
  };

  const formattedTime = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(
    seconds % 60
  ).padStart(2, '0')}`;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={handleClose}>
      <View className="flex-1 justify-end">
        {/* Dimmed backdrop */}
        <Pressable onPress={handleClose} className="absolute inset-0 bg-black/60" />

        {/* Bottom sheet matching Spendly's theme */}
        <View
          className="rounded-t-3xl border-t border-border bg-background px-6 pt-3"
          style={{
            maxHeight: Math.max(240, windowHeight - insets.top - 8),
            paddingBottom: insets.bottom + 24,
          }}>
          {/* Grab handle */}
          <View className="mb-4 h-1 w-10 self-center rounded-full bg-muted-foreground/30" />

          {/* Header row */}
          <View className="mb-5 flex-row items-center justify-between">
            <View
              className="flex-row items-center gap-1.5 rounded-full border px-3 py-1.5"
              style={{
                borderColor: `${COLORS.accent}45`,
                backgroundColor: `${COLORS.accent}15`,
              }}>
              <MaterialCommunityIcons name="robot-outline" size={14} color={COLORS.accent} />
              <Text
                style={{ color: COLORS.accent }}
                className="text-[11px] font-bold uppercase tracking-wider">
                AI Voice Log
              </Text>
            </View>

            <Pressable
              onPress={handleClose}
              disabled={status === 'processing'}
              hitSlop={8}
              className={`h-9 w-9 items-center justify-center rounded-full bg-secondary active:bg-accent ${
                status === 'processing' ? 'opacity-40' : ''
              }`}>
              <X size={16} color={colors.foreground} strokeWidth={2.4} />
            </Pressable>
          </View>

          {status === 'error' ? (
            <View className="items-center py-4">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
                <Feather name="alert-circle" size={26} color={colors.destructive} />
              </View>
              <Text className="mt-4 text-base font-bold text-foreground">
                Recording unavailable
              </Text>
              <Text className="mt-1.5 px-4 text-center text-xs leading-5 text-muted-foreground">
                {errorMessage}
              </Text>

              <View className="mt-6 w-full flex-row gap-3">
                <TouchableOpacity
                  onPress={handleClose}
                  activeOpacity={0.85}
                  className="h-12 flex-1 items-center justify-center rounded-2xl border border-border bg-secondary">
                  <Text className="text-sm font-semibold text-foreground">Close</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setStatus('idle');
                    void startRecording();
                  }}
                  activeOpacity={0.85}
                  className="h-12 flex-1 items-center justify-center rounded-2xl bg-primary">
                  <Text className="text-sm font-bold text-primary-foreground">Try Again</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View className="items-center">
              <Text className="text-center text-xl font-extrabold tracking-tight text-foreground">
                {status === 'recording'
                  ? 'Listening…'
                  : status === 'processing'
                    ? 'Understanding your note…'
                    : 'Speak to log a transaction'}
              </Text>
              <Text className="mt-1 text-center text-xs text-muted-foreground">
                {status === 'recording'
                  ? 'Tap the stop button when you finish speaking'
                  : status === 'processing'
                    ? 'Transcribing audio and matching category'
                    : 'Tap the microphone and speak naturally'}
              </Text>

              {/* Live recording timer & waveform or example prompt */}
              {status === 'recording' ? (
                <View className="mt-5 flex-row items-center gap-3 rounded-full border border-destructive/30 bg-destructive/10 px-4 py-2">
                  <View className="flex-row items-center gap-1" style={{ height: 30 }}>
                    {WAVE_BARS.map((bar, index) => (
                      <WaveBar key={index} delay={bar.delay} peak={bar.peak} />
                    ))}
                  </View>
                  <Text className="font-mono text-sm font-bold text-destructive">
                    {formattedTime}
                  </Text>
                </View>
              ) : status === 'idle' ? (
                <View className="mt-5 rounded-2xl border border-border bg-card px-4 py-2.5">
                  <Text className="text-center text-xs text-muted-foreground">
                    Try:{' '}
                    <Text className="font-medium italic text-foreground">
                      &ldquo;Spent 400 on groceries yesterday&rdquo;
                    </Text>
                  </Text>
                </View>
              ) : (
                <View className="mt-5 h-9" />
              )}

              {/* Center animated mic / stop / processing orb */}
              <View className="my-7 h-28 w-28 items-center justify-center">
                {status === 'idle' && (
                  <>
                    <PulseRing delay={0} active color={COLORS.accent} />
                    <PulseRing delay={800} active color={COLORS.accent} />
                  </>
                )}
                {status === 'recording' && (
                  <>
                    <PulseRing delay={0} active color={COLORS.coral} />
                    <PulseRing delay={600} active color={COLORS.coral} />
                  </>
                )}
                {status === 'processing' && <ProcessingRing innerBg={colors.background} />}

                <Animated.View style={orbStyle}>
                  <GradientIconButton
                    icon={status === 'recording' ? 'square' : 'mic'}
                    size={72}
                    iconSize={26}
                    colors={
                      status === 'recording' ? RECORDING_GRADIENT : [AI_GRADIENT[1], AI_GRADIENT[0]]
                    }
                    disabled={status === 'processing'}
                    onPress={status === 'recording' ? stopRecording : startRecording}
                  />
                </Animated.View>
              </View>

              <Text className="text-xs font-medium text-muted-foreground">
                {status === 'recording'
                  ? 'Tap to stop & extract'
                  : status === 'processing'
                    ? 'Just a moment…'
                    : 'Tap mic to start'}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
