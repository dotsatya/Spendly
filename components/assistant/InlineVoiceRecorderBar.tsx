import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { ArrowUp, Pause, Play, X } from 'lucide-react-native';
import { CONTROL_HEIGHT, RADIUS, SPACE } from '@/constants/designTokens';
import { THEME, useAppTheme, useThemeColors } from '@/lib/theme';

const WAVE_BAR_COUNT = 26;
const EMPTY_LEVELS = Array.from({ length: WAVE_BAR_COUNT }, () => 0);

function WaveformBar({
  level,
  barColor,
}: {
  level: number;
  barColor: string;
}) {
  const height = useSharedValue(3);

  useEffect(() => {
    const targetHeight = 3 + Math.max(0, Math.min(1, level)) * 23;
    height.value = withTiming(targetHeight, {
      duration: 75,
      easing: Easing.out(Easing.ease),
    });
  }, [height, level]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: height.value,
  }));

  return (
    <Animated.View
      style={[
        animatedStyle,
        {
          width: 2.5,
          borderRadius: 2,
          backgroundColor: barColor,
        },
      ]}
    />
  );
}

export function InlineVoiceRecorderBar({
  onCancel,
  onSend,
  onError,
}: {
  onCancel: () => void;
  onSend: (base64: string, mimeType: string) => void;
  onError: (message: string) => void;
}) {
  const { isDark } = useAppTheme();
  const colors = useThemeColors();
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });

  const [state, setState] = useState<'recording' | 'paused' | 'processing'>('recording');
  const [levels, setLevels] = useState<number[]>(EMPTY_LEVELS);
  const startedRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { granted } = await requestRecordingPermissionsAsync();
        if (!mounted) return;
        if (!granted) {
          onError('Microphone permission is required to record voice notes.');
          onCancel();
          return;
        }
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        if (!mounted) return;
        await recorder.prepareToRecordAsync();
        if (!mounted) return;
        recorder.record();
        startedRef.current = true;
      } catch (err) {
        console.error('Inline voice start failed:', err);
        if (mounted) {
          onError('Could not start the microphone. Please try again.');
          onCancel();
        }
      }
    })();

    return () => {
      mounted = false;
      if (startedRef.current) {
        void recorder.stop().catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (state !== 'recording') return;
    const interval = setInterval(() => {
      try {
        const status = recorder.getStatus();
        const db = status.metering ?? -160;
        // Gate background noise below -50 dB so bars stay flat until you speak.
        const normalized = db <= -50 ? 0 : Math.min(1, (db + 50) / 42);
        setLevels((prev) => [...prev.slice(1), normalized]);
      } catch {
        // Ignore transient status reads while stopping
      }
    }, 70);

    return () => clearInterval(interval);
  }, [recorder, state]);

  const handleCancel = () => {
    if (state === 'processing') return;
    if (startedRef.current) {
      startedRef.current = false;
      void recorder.stop().catch(() => {});
    }
    onCancel();
  };

  const handleTogglePauseResume = () => {
    if (state === 'processing') return;
    try {
      if (state === 'recording') {
        recorder.pause();
        setState('paused');
      } else {
        recorder.record();
        setState('recording');
      }
    } catch (err) {
      console.error('Pause/resume recording failed:', err);
      onError('Could not pause or resume recording. Please try again.');
      onCancel();
    }
  };

  const handleSend = async () => {
    if (state === 'processing') return;
    setState('processing');
    try {
      if (startedRef.current) {
        startedRef.current = false;
        await recorder.stop();
      }
      const uri = recorder.uri;
      if (!uri) throw new Error('No recording captured');

      const base64 = await new File(uri).base64();
      onSend(base64, 'audio/m4a');
    } catch (err) {
      console.error('Send voice recording failed:', err);
      onError("Couldn't read that voice recording. Please try again.");
      onCancel();
    }
  };

  const pillBg = isDark ? 'rgba(28, 28, 32, 0.94)' : 'rgba(243, 241, 241, 0.96)';
  const pillBorder = isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(12, 10, 9, 0.10)';
  const controlBg = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(12, 10, 9, 0.08)';
  const waveColor = isDark ? 'rgba(250, 250, 250, 0.72)' : 'rgba(12, 10, 9, 0.62)';
  const accent = isDark ? THEME.dark.chart2 : THEME.light.chart2; // #FF6900

  return (
    <View
      style={{
        paddingHorizontal: SPACE.sm,
        paddingTop: SPACE.xs,
        paddingBottom: SPACE.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACE.xs,
      }}
      className="border-t border-border bg-background">
      {/* Voice Pill: Cancel + Live Waveform + Stop */}
      <View
        style={{
          flex: 1,
          height: CONTROL_HEIGHT.input,
          borderRadius: RADIUS.full,
          borderWidth: 1,
          borderColor: pillBorder,
          backgroundColor: pillBg,
          paddingHorizontal: SPACE.tight,
          flexDirection: 'row',
          alignItems: 'center',
          gap: SPACE.xs,
        }}>
        {/* Cancel (X) */}
        <Pressable
          onPress={handleCancel}
          disabled={state === 'processing'}
          style={{
            width: CONTROL_HEIGHT.compact,
            height: CONTROL_HEIGHT.compact,
            borderRadius: RADIUS.full,
            backgroundColor: controlBg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          className="active:opacity-75">
          <X size={18} color={colors.foreground} strokeWidth={2.2} />
        </Pressable>

        {/* Voice-reactive Waveform */}
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: SPACE.tight,
            height: 30,
          }}>
          {levels.map((level, idx) => (
            <WaveformBar key={idx} level={level} barColor={waveColor} />
          ))}
        </View>

        {/* Pause / Resume */}
        <Pressable
          onPress={handleTogglePauseResume}
          disabled={state === 'processing'}
          style={{
            width: CONTROL_HEIGHT.compact,
            height: CONTROL_HEIGHT.compact,
            borderRadius: RADIUS.full,
            backgroundColor: controlBg,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: state === 'processing' ? 0.45 : 1,
          }}
          className="active:opacity-75">
          {state === 'paused' ? (
            <Play size={15} color={colors.foreground} fill={colors.foreground} />
          ) : (
            <Pause size={15} color={colors.foreground} fill={colors.foreground} />
          )}
        </Pressable>
      </View>

      {/* Send (↑) outside the pill on the right */}
      <Pressable
        onPress={() => void handleSend()}
        disabled={state === 'processing'}
        style={{
          width: CONTROL_HEIGHT.input,
          height: CONTROL_HEIGHT.input,
          borderRadius: RADIUS.full,
          backgroundColor: accent,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        className="active:opacity-85">
        {state === 'processing' ? (
          <ActivityIndicator size="small" color="#FAFAFA" />
        ) : (
          <ArrowUp size={20} color="#FAFAFA" strokeWidth={2.4} />
        )}
      </Pressable>
    </View>
  );
}
