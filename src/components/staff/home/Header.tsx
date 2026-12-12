import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { COMPANY_NAME, APP_NAME } from '../../../config/api';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../hooks/useTheme';
import { buildFileUrl, getProductionFileUrl } from '../../../utils/fileHelper';
import { useNotifications } from '../../../context/NotificationContext';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
  onProfilePress?: () => void;
  transparentBg?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  rightAction,
  onProfilePress,
  transparentBg,
}) => {
  const { user, portal, refreshUser, apiUrl, isAdministrator, switchPortal } = useAuth();
  const { unreadCount, openNotificationModal } = useNotifications();
  const { theme, isDark } = useTheme();
  const router = useRouter();
  const [imgError, setImgError] = useState(false);
  const [triedProd, setTriedProd] = useState(false);

  useEffect(() => {
    if (refreshUser) {
      refreshUser();
    }
  }, [refreshUser]);

  const getPortalBadge = (p?: string | null) => {
    switch (p?.toLowerCase()) {
      case 'admin':
        return {
          bg: isDark ? 'rgba(239,68,68,0.2)' : '#fee2e2',
          text: '#ef4444',
          label: 'ADMIN',
        };
      case 'client':
        return {
          bg: isDark ? 'rgba(79,70,229,0.2)' : '#e0e7ff',
          text: '#6366f1',
          label: 'CLIENT',
        };
      case 'staff':
      default:
        return {
          bg: isDark ? primaryAlpha(0.2) : Brand.orangeBorder,
          text: Brand.orange,
          label: 'STAFF',
        };
    }
  };

  const badge = getPortalBadge(portal);
  const displayName = user?.firstName
    ? `${user.firstName}`
    : user?.username || 'User';

  const displayInitial = (
    user?.firstName?.[0] ||
    user?.username?.[0] ||
    'U'
  ).toUpperCase();

  const avatarUrl = useMemo(() => {
    if (!user?.profilePicture || imgError) return null;
    if (triedProd) return getProductionFileUrl(user.profilePicture);
    return buildFileUrl(user.profilePicture, apiUrl);
  }, [user?.profilePicture, apiUrl, imgError, triedProd]);

  const handleProfilePress = () => {
    if (onProfilePress) {
      onProfilePress();
      return;
    }
    if (portal === 'admin') {
      router.push('/admin/settings' as any);
    } else {
      try {
        router.push('/staff/profile' as any);
      } catch {
        router.push('/profile' as any);
      }
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: transparentBg ? 'transparent' : theme.headerBg,
          borderBottomColor: transparentBg
            ? isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : primaryAlpha(0.14)
            : theme.headerBorder,
        },
      ]}
    >
      {/* Left side: Avatar + Greeting, Name, Badge, Subtitle */}
      <TouchableOpacity
        style={styles.leftRow}
        onPress={handleProfilePress}
        activeOpacity={0.7}
      >
        <View style={styles.avatarWrap}>
          {avatarUrl ? (
            <Image
              key={avatarUrl}
              source={{ uri: avatarUrl }}
              style={styles.avatarImg}
              onError={() => {
                if (!triedProd) {
                  setTriedProd(true);
                } else {
                  setImgError(true);
                }
              }}
            />
          ) : (
            <View
              style={[
                styles.avatarInitial,
                { backgroundColor: Brand.orange },
              ]}
            >
              <Text style={styles.avatarInitialText}>
                {displayInitial}
              </Text>
            </View>
          )}
          <View style={styles.onlineDot} />
        </View>

        <View style={styles.textColumn}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
              {title || `Hello, ${displayName}`}
            </Text>
            <View style={[styles.badge, { backgroundColor: badge.bg }]}>
              <Text style={[styles.badgeText, { color: badge.text }]}>
                {badge.label}
              </Text>
            </View>
          </View>
          <Text
            style={[styles.subtitle, { color: theme.textSecondary }]}
            numberOfLines={1}
          >
            {subtitle || user?.designation || `${COMPANY_NAME} ${APP_NAME} Workspace`}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Right side: Portal Switcher (for Admins) + Bell Notification on the right */}
      {rightAction ? (
        rightAction
      ) : (
        <View style={styles.rightActionsRow}>
          {/* Portal Switcher Button (shown only if user has Administrator role) */}
          {isAdministrator && (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isDark
                    ? primaryAlpha(0.15)
                    : Brand.orangeBg,
                  borderColor: isDark
                    ? primaryAlpha(0.35)
                    : '#fed7aa',
                },
              ]}
              onPress={async () => {
                const targetPortal = portal === 'admin' ? 'staff' : 'admin';
                await switchPortal(targetPortal);
                router.replace(`/${targetPortal}` as any);
              }}
              activeOpacity={0.7}
              accessibilityLabel="Switch Portal"
            >
              <Feather name="repeat" size={17} color={Brand.orange} />
            </TouchableOpacity>
          )}

          {/* Notification Bell (no background, only bell icon visible) */}
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={openNotificationModal}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Notifications"
          >
            <Feather name="bell" size={20} color={theme.text} />
            {unreadCount > 0 ? (
              <View
                style={[
                  styles.notificationBadge,
                  { borderColor: isDark ? '#1a1a1a' : '#ffffff' },
                ]}
              >
                <Text style={styles.notificationBadgeText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  leftRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
    gap: 10,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarImg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Brand.orange,
  },
  avatarInitial: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Brand.orange,
  },
  avatarInitialText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },
  onlineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10b981',
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  textColumn: {
    flex: 1,
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  rightActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Brand.orange,
    position: 'absolute',
    top: 8,
    right: 9,
  },
  notificationBadge: {
    position: 'absolute',
    top: 1,
    right: 2,
    backgroundColor: Brand.orange,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
  },
  notificationBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
  },
});
