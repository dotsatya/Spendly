import { useEffect, useState } from 'react';
import { AppState, AppStateStatus, Platform, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Network from 'expo-network';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { Feather } from '@expo/vector-icons';
import { SPACE, TYPE_SCALE } from '@/constants/designTokens';

export function NetworkStatusBanner() {
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState<'online' | 'offline' | 'restricted'>('online');

  useEffect(() => {
    const syncNetworkState = (state: Network.NetworkState) => {
      const connected = state.isConnected !== false;
      const reachable = state.isInternetReachable !== false;
      const isOnline = connected && reachable;

      onlineManager.setOnline(isOnline);

      if (!connected) {
        setStatus('offline');
      } else if (!reachable) {
        setStatus('restricted');
      } else {
        setStatus('online');
      }
    };

    Network.getNetworkStateAsync()
      .then(syncNetworkState)
      .catch(() => undefined);

    const networkSub = Network.addNetworkStateListener(syncNetworkState);

    const onAppStateChange = (nextState: AppStateStatus) => {
      if (Platform.OS !== 'web') {
        focusManager.setFocused(nextState === 'active');
      }
      if (nextState === 'active') {
        Network.getNetworkStateAsync()
          .then(syncNetworkState)
          .catch(() => undefined);
      }
    };
    const appStateSub = AppState.addEventListener('change', onAppStateChange);

    return () => {
      networkSub.remove();
      appStateSub.remove();
    };
  }, []);

  if (status === 'online') return null;

  const message =
    status === 'offline'
      ? "You're offline · Showing cached data"
      : 'Restricted network · No internet access';

  return (
    <View
      style={{
        paddingTop: Math.max(insets.top, SPACE.xs),
        paddingBottom: SPACE.xs,
        paddingHorizontal: SPACE.sm,
        backgroundColor: '#B45309',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: SPACE.xs,
      }}>
      <Feather name="wifi-off" size={14} color="#FAFAFA" />
      <Text style={[TYPE_SCALE.caption, { color: '#FAFAFA', fontWeight: '600' }]}>
        {message}
      </Text>
    </View>
  );
}
