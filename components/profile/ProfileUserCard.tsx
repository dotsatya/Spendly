import { useState } from 'react';
import { View, Text, TouchableOpacity, Image, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '@clerk/expo';
import * as ImagePicker from 'expo-image-picker';
import { AmbientHeroSurface } from '@/components/ui/GlassSurface';
import { RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import { suppressNextBiometricLock } from '@/lib/biometricLock';
import { useAppTheme } from '@/lib/theme';

export default function ProfileUserCard() {
  const { user } = useUser();
  const { isDark } = useAppTheme();
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const ink = isDark ? '#0C0A09' : '#FAFAFA';
  const mutedInk = isDark ? 'rgba(12, 10, 9, 0.65)' : 'rgba(250, 250, 250, 0.72)';
  const ringBorder = isDark ? 'rgba(12, 10, 9, 0.25)' : 'rgba(255, 255, 255, 0.30)';

  const fullName = user?.fullName || 'Spendly User';
  const email = user?.primaryEmailAddress?.emailAddress || 'No email available';
  const initials =
    [user?.firstName, user?.lastName]
      .filter(Boolean)
      .map((name) => name?.[0])
      .join('')
      .toUpperCase() || 'U';

  const handlePickAvatar = async () => {
    if (!user || uploadingAvatar) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo library access to set a profile picture.');
      return;
    }

    suppressNextBiometricLock();
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });
    if (result.canceled) return;

    setUploadingAvatar(true);
    try {
      const asset = result.assets[0];
      if (!asset.base64) throw new Error('Could not read image data');

      const filename = asset.uri.split('/').pop() || 'avatar.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const mimeType = asset.mimeType ?? (match ? `image/${match[1]}` : 'image/jpeg');
      const dataUrl = `data:${mimeType};base64,${asset.base64}`;

      await user.setProfileImage({ file: dataUrl });
    } catch (err) {
      console.error('Avatar upload failed:', err);
      Alert.alert('Error', "Couldn't upload your photo. Please try again.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  return (
    <View style={{ marginTop: SPACE.xs, paddingHorizontal: SPACE.sm }}>
      <AmbientHeroSurface
        idPrefix="profile-card"
        style={{
          borderRadius: RADIUS.lg,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(12, 10, 9, 0.12)' : 'rgba(255, 255, 255, 0.12)',
          borderTopColor: isDark ? 'rgba(255, 255, 255, 0.90)' : 'rgba(255, 255, 255, 0.22)',
        }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: SPACE.sm }}>
          {/* Avatar */}
          <TouchableOpacity
            onPress={handlePickAvatar}
            disabled={uploadingAvatar}
            activeOpacity={0.8}
            className="relative">
            {uploadingAvatar ? (
              <View
                style={{
                  borderWidth: 2,
                  borderColor: ringBorder,
                  backgroundColor: isDark ? 'rgba(12, 10, 9, 0.08)' : 'rgba(255, 255, 255, 0.10)',
                }}
                className="h-16 w-16 items-center justify-center rounded-full">
                <ActivityIndicator color={ink} />
              </View>
            ) : user?.imageUrl && user.hasImage && failedAvatarUrl !== user.imageUrl ? (
              <Image
                source={{ uri: user.imageUrl }}
                style={{ borderWidth: 2, borderColor: ringBorder }}
                className="h-16 w-16 rounded-full"
                onError={() => setFailedAvatarUrl(user.imageUrl ?? null)}
              />
            ) : (
              <View
                style={{
                  borderWidth: 2,
                  borderColor: ringBorder,
                  backgroundColor: isDark ? 'rgba(12, 10, 9, 0.08)' : 'rgba(255, 255, 255, 0.12)',
                }}
                className="h-16 w-16 items-center justify-center rounded-full">
                <Text style={[TYPE_SCALE.title, { color: ink }]}>{initials}</Text>
              </View>
            )}

            <View
              style={{
                borderWidth: 1,
                borderColor: ringBorder,
                backgroundColor: isDark ? '#F4F4F6' : '#141416',
              }}
              className="absolute bottom-0 right-0 h-6 w-6 items-center justify-center rounded-full">
              <Ionicons name="camera" size={12} color={ink} />
            </View>
          </TouchableOpacity>

          {/* User Details */}
          <View style={{ marginLeft: SPACE.sm, flex: 1 }}>
            <Text numberOfLines={1} style={[TYPE_SCALE.title, { color: ink }]}>
              {fullName}
            </Text>

            <View style={{ marginTop: SPACE.tight, flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="mail-outline" size={14} color={mutedInk} />
              <Text
                numberOfLines={1}
                style={[TYPE_SCALE.caption, { marginLeft: SPACE.tight, flex: 1, color: mutedInk }]}>
                {email}
              </Text>
            </View>
          </View>
        </View>
      </AmbientHeroSurface>
    </View>
  );
}
