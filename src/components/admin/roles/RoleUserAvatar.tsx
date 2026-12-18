// Breadcrumb: bas_mobile/src/components/admin/roles/RoleUserAvatar.tsx

import React, { useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { buildFileUrl, getProductionFileUrl } from '../../../utils/fileHelper';

export interface RoleUserAvatarProps {
  profilePicture?: string | null;
  apiUrl?: string;
  firstName?: string;
  lastName?: string;
  username?: string;
  size?: number;
}

export const RoleUserAvatar: React.FC<RoleUserAvatarProps> = ({
  profilePicture,
  apiUrl,
  firstName,
  lastName,
  username,
  size = 40,
}) => {
  const { isDark } = useTheme();
  const primaryUrl = buildFileUrl(profilePicture, apiUrl);
  const prodUrl = getProductionFileUrl(profilePicture);
  const [imgStage, setImgStage] = useState<'primary' | 'fallback' | 'none'>(
    primaryUrl ? 'primary' : prodUrl ? 'fallback' : 'none'
  );

  useEffect(() => {
    setImgStage(primaryUrl ? 'primary' : prodUrl ? 'fallback' : 'none');
  }, [primaryUrl, prodUrl]);

  const initials =
    `${(firstName || '').charAt(0)}${(lastName || '').charAt(0)}`.toUpperCase() ||
    (username || '?').charAt(0).toUpperCase();

  const activeUri =
    imgStage === 'primary' ? primaryUrl : imgStage === 'fallback' ? prodUrl : null;

  const radius = Math.round(size * 0.32);

  if (activeUri && imgStage !== 'none') {
    return (
      <Image
        source={{ uri: activeUri }}
        style={[
          styles.image,
          {
            width: size,
            height: size,
            borderRadius: radius,
            borderColor: isDark ? '#333333' : '#e2e8f0',
          },
        ]}
        onError={() => {
          if (imgStage === 'primary' && prodUrl && prodUrl !== primaryUrl) {
            setImgStage('fallback');
          } else {
            setImgStage('none');
          }
        }}
      />
    );
  }

  return (
    <View
      style={[
        styles.fallbackBox,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
          borderColor: isDark ? primaryAlpha(0.25) : '#fed7aa',
        },
      ]}
    >
      <Text style={[styles.initialsText, { fontSize: Math.round(size * 0.36) }]}>
        {initials}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    borderWidth: 1,
  },
  fallbackBox: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontWeight: '800',
    color: Brand.orange,
  },
});

