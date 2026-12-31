import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import { useThemeColors } from '@/lib/theme';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function ErrorFallback({ message, onRetry }: { message: string; onRetry: () => void }) {
  const colors = useThemeColors();

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: SPACE.lg,
        backgroundColor: colors.background,
      }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: RADIUS.full,
          backgroundColor: `${colors.destructive}1A`,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Feather name="alert-triangle" size={26} color={colors.destructive} />
      </View>
      <Text
        style={[
          TYPE_SCALE.title,
          { marginTop: SPACE.sm, color: colors.foreground, textAlign: 'center' },
        ]}>
        Something went wrong
      </Text>
      <Text
        style={[
          TYPE_SCALE.caption,
          {
            marginTop: SPACE.xs,
            color: colors.mutedForeground,
            textAlign: 'center',
          },
        ]}>
        {message || 'An unexpected error occurred. Try reloading the screen.'}
      </Text>
      <TouchableOpacity
        onPress={onRetry}
        activeOpacity={0.85}
        style={{
          marginTop: SPACE.md,
          borderRadius: RADIUS.md,
          backgroundColor: colors.primary,
          paddingHorizontal: SPACE.md,
          paddingVertical: SPACE.xs + SPACE.tight,
        }}>
        <Text style={[TYPE_SCALE.body, { fontWeight: '600', color: colors.primaryForeground }]}>
          Try Again
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred.';
    return { hasError: true, message };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('AppErrorBoundary caught error:', error, info.componentStack);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return <ErrorFallback message={this.state.message} onRetry={this.handleRetry} />;
    }
    return this.props.children;
  }
}
