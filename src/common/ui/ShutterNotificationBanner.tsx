// Breadcrumb: bas_mobile/src/components/common/ShutterNotificationBanner.tsx

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
  Vibration,
  PanResponder,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { AppNotification, stripHtml } from '../../services/notificationService';

interface ShutterNotificationBannerProps {
  notification: AppNotification | null;
  visible: boolean;
  onPress: () => void;
  onDismiss: () => void;
}

export const ShutterNotificationBanner: React.FC<ShutterNotificationBannerProps> = ({
  notification,
  visible,
  onPress,
  onDismiss,
}) => {
  const { theme, isDark } = useTheme();

  const translateY = useRef(new Animated.Value(-140)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissBanner = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -140,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onDismiss();
    });
  };

  useEffect(() => {
    if (visible && notification) {
      // Gentle vibration on arrival (like other mobile apps on shutter)
      try {
        Vibration.vibrate(80);
      } catch {
        // Ignore vibration errors
      }

      // Slide down from top mobile shutter
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          friction: 8,
          tension: 45,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto dismiss after 5 seconds
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        dismissBanner();
      }, 5000);

      return () => {
        if (timerRef.current) clearTimeout(timerRef.current);
      };
    } else {
      translateY.setValue(-140);
      opacity.setValue(0);
    }
  }, [visible, notification]);

  // Swipe up to dismiss
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return gestureState.dy < -10;
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy < -20) {
          dismissBanner();
        }
      },
    })
  ).current;

  if (!visible || !notification) {
    return null;
  }

  const cleanMessage = stripHtml(notification.message);

  const getCategoryColor = (type?: string) => {
    switch ((type || '').toUpperCase()) {
      case 'SUCCESS':
        return '#10b981';
      case 'WARNING':
        return '#f59e0b';
      case 'ERROR':
        return '#ef4444';
      default:
        return Brand.orange;
    }
  };

  const accentColor = getCategoryColor(notification.type);

  return (
    <SafeAreaView
      edges={['top']}
      style={styles.safeAreaContainer}
      pointerEvents="box-none"
    >
      <Animated.View
        style={[
          styles.animatedWrapper,
          {
            transform: [{ translateY }],
            opacity,
          },
        ]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          style={[
            styles.bannerCard,
            {
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
            },
          ]}
          activeOpacity={0.9}
          onPress={() => {
            dismissBanner();
            onPress();
          }}
        >
          {/* Top Bar: Icon + App Name + Timestamp + Close */}
          <View style={styles.topRow}>
            <View style={styles.appIdentity}>
              <View
                style={[
                  styles.appIconBadge,
                  { backgroundColor: accentColor },
                ]}
              >
                <Feather name="bell" size={11} color="#ffffff" />
              </View>
              <Text
                style={[styles.appName, { color: theme.textSecondary }]}
              >
                BAS Workspace
              </Text>
              <View style={styles.dotSeparator} />
              <Text
                style={[styles.timeLabel, { color: theme.textMuted }]}
              >
                now
              </Text>
            </View>

            <TouchableOpacity
              onPress={dismissBanner}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.closeBtn}
            >
              <Feather name="x" size={14} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Content: Title & Message */}
          <View style={styles.contentRow}>
            <View style={styles.textCol}>
              <Text
                style={[styles.titleText, { color: theme.text }]}
                numberOfLines={1}
              >
                {notification.title}
              </Text>
              <Text
                style={[
                  styles.messageText,
                  { color: isDark ? '#cbd5e1' : '#475569' },
                ]}
                numberOfLines={2}
              >
                {cleanMessage}
              </Text>
            </View>

            <Feather
              name="chevron-right"
              size={16}
              color={theme.textMuted}
              style={styles.arrowIcon}
            />
          </View>

          {/* Swipe indicator */}
          <View
            style={[
              styles.dragPill,
              { backgroundColor: isDark ? '#334155' : '#e2e8f0' },
            ]}
          />
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeAreaContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999999,
  },
  animatedWrapper: {
    paddingHorizontal: 14,
    paddingTop: 6,
  },
  bannerCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 14,
      },
      android: {
        elevation: 12,
      },
      web: {
        boxShadow: '0 8px 24px rgba(0,0,0,0.14)',
      },
    }),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  appIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  appIconBadge: {
    width: 20,
    height: 20,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  dotSeparator: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#94a3b8',
  },
  timeLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  closeBtn: {
    padding: 2,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  titleText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  messageText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  arrowIcon: {
    marginLeft: 4,
  },
  dragPill: {
    width: 30,
    height: 3,
    borderRadius: 1.5,
    alignSelf: 'center',
    marginTop: 6,
  },
});

