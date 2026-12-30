import { useState } from 'react';
import { View, Text, TouchableOpacity, Image, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '@clerk/expo';
import * as ImagePicker from 'expo-image-picker';
import { suppressNextBiometricLock } from '@/lib/biometricLock';
import { useThemeColors } from '@/lib/theme';

export default function ProfileUserCard() {
  const { user } = useUser();
  const colors = useThemeColors();
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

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
    <View className="mt-3" style={{ paddingHorizontal: 20 }}>
      <View className="flex-row items-center rounded-3xl border border-border bg-card px-5 py-5">
        {/* Avatar */}
        <TouchableOpacity
          onPress={handlePickAvatar}
          disabled={uploadingAvatar}
          activeOpacity={0.8}
          className="relative">
          {uploadingAvatar ? (
            <View className="h-16 w-16 items-center justify-center rounded-full border-2 border-foreground/25 bg-secondary">
              <ActivityIndicator color={colors.foreground} />
            </View>
          ) : user?.imageUrl && user.hasImage ? (
            <Image
              source={{ uri: user.imageUrl }}
              className="h-16 w-16 rounded-full border-2 border-foreground/25"
            />
          ) : (
            <View className="h-16 w-16 items-center justify-center rounded-full border-2 border-foreground/25 bg-secondary">
              <Text className="text-xl font-bold text-foreground">{initials}</Text>
            </View>
          )}

          <View className="absolute bottom-0 right-0 h-6 w-6 items-center justify-center rounded-full border border-border bg-background">
            <Ionicons name="camera" size={11} color={colors.foreground} />
          </View>
        </TouchableOpacity>

        {/* User Details */}
        <View className="ml-4 flex-1">
          <Text numberOfLines={1} className="text-lg font-bold tracking-tight text-foreground">
            {fullName}
          </Text>

          <View className="mt-1 flex-row items-center">
            <Ionicons name="mail-outline" size={13} color={colors.mutedForeground} />
            <Text numberOfLines={1} className="ml-1.5 flex-1 text-sm text-muted-foreground">
              {email}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
