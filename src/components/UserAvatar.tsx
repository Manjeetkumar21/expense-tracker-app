import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';

interface UserAvatarProps {
  displayName: string;
  email?: string | null;
  avatarUrl?: string | null;
  size?: number;
}

export function UserAvatar({
  displayName,
  email,
  avatarUrl,
  size = 80,
}: UserAvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);

  const initials = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');

  const fallbackInitials =
    initials.length >= 2
      ? initials
      : (email
          ?.split('@')[0]
          ?.split(/[._-]/)
          .map((s) => s.charAt(0).toUpperCase())
          .slice(0, 2)
          .join('') ?? '?');

  const showImage = Boolean(avatarUrl) && !imageFailed;
  const fontSize = Math.round(size * 0.34);
  const borderRadius = size / 2;

  return (
    <View
      className="items-center justify-center overflow-hidden border border-brand/30 bg-brand/12"
      style={{ width: size, height: size, borderRadius }}
    >
      {showImage ? (
        <Image
          source={{ uri: avatarUrl! }}
          style={{ width: size, height: size, borderRadius }}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Text
          className="font-bold text-ink-primary"
          style={{ fontSize }}
        >
          {fallbackInitials}
        </Text>
      )}
    </View>
  );
}