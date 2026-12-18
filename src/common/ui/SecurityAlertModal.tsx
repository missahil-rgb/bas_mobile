// Breadcrumb: bas_mobile/src/common/ui/SecurityAlertModal.tsx

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Animated,
  Platform,
  Dimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';

export interface SecurityAlertData {
  sessionId?: string;
  ip: string;
  location?: string;
  device: string;
  rawUserAgent?: string;
  time: string;
}

export interface SecurityAlertModalProps {
  isOpen: boolean;
  alertData: SecurityAlertData | null;
  onDismiss: () => void;
  onLogoutOtherDevice: (sessionId?: string) => Promise<void>;
}

/**
 * Parses user agent string or pre-formatted device text into a friendly device & browser description
 */
function formatDeviceName(raw?: string): {
  name: string;
  type: 'Desktop' | 'Mobile' | 'Tablet';
} {
  if (!raw || raw === 'Unknown') {
    return { name: 'Unknown Device', type: 'Desktop' };
  }

  // If already pre-parsed, e.g., "Chrome on Windows 10/11 (Desktop)"
  if (raw.includes(' on ') && raw.includes('(')) {
    let type: 'Desktop' | 'Mobile' | 'Tablet' = 'Desktop';
    if (raw.includes('(Mobile)')) type = 'Mobile';
    else if (raw.includes('(Tablet)')) type = 'Tablet';
    return {
      name: raw.replace(/\s*\((Desktop|Mobile|Tablet)\)\s*/g, ''),
      type,
    };
  }

  // OS Detection
  let os = 'Unknown OS';
  if (/Windows NT 10\.0/i.test(raw)) os = 'Windows 10/11';
  else if (/Windows NT 6\.3/i.test(raw)) os = 'Windows 8.1';
  else if (/Windows NT 6\.2/i.test(raw)) os = 'Windows 8';
  else if (/Windows NT 6\.1/i.test(raw)) os = 'Windows 7';
  else if (/Windows/i.test(raw)) os = 'Windows';
  else if (/iPhone/i.test(raw)) os = 'iOS (iPhone)';
  else if (/iPad/i.test(raw)) os = 'iPadOS';
  else if (/Macintosh|Mac OS X/i.test(raw)) os = 'macOS';
  else if (/Android/i.test(raw)) {
    const match = raw.match(/Android\s+([\d.]+)/i);
    os = match ? `Android ${match[1]}` : 'Android';
  } else if (/CrOS/i.test(raw)) os = 'Chrome OS';
  else if (/Linux/i.test(raw)) os = 'Linux';

  // Browser Detection
  let browser = 'Web Browser';
  if (/Edg(?:e|A|iOS)?\/([\d.]+)/i.test(raw)) {
    const v = raw.match(/Edg(?:e|A|iOS)?\/([\d]+)/i);
    browser = v ? `Edge ${v[1]}` : 'Edge';
  } else if (/OPR\/([\d.]+)|Opera/i.test(raw)) {
    const v = raw.match(/OPR\/([\d]+)/i);
    browser = v ? `Opera ${v[1]}` : 'Opera';
  } else if (/SamsungBrowser\/([\d.]+)/i.test(raw)) {
    const v = raw.match(/SamsungBrowser\/([\d]+)/i);
    browser = v ? `Samsung Internet ${v[1]}` : 'Samsung Internet';
  } else if (/Chrome\/([\d.]+)|CriOS\/([\d.]+)/i.test(raw)) {
    const v = raw.match(/(?:Chrome|CriOS)\/([\d]+)/i);
    browser = v ? `Chrome ${v[1]}` : 'Chrome';
  } else if (/Firefox\/([\d.]+)|FxiOS\/([\d.]+)/i.test(raw)) {
    const v = raw.match(/(?:Firefox|FxiOS)\/([\d]+)/i);
    browser = v ? `Firefox ${v[1]}` : 'Firefox';
  } else if (/Version\/([\d.]+).*Safari/i.test(raw)) {
    const v = raw.match(/Version\/([\d]+)/i);
    browser = v ? `Safari ${v[1]}` : 'Safari';
  } else if (/Safari/i.test(raw)) {
    browser = 'Safari';
  }

  // Device Type Detection
  let type: 'Desktop' | 'Mobile' | 'Tablet' = 'Desktop';
  if (/iPad|Tablet/i.test(raw) || (/Android/i.test(raw) && !/Mobile/i.test(raw))) {
    type = 'Tablet';
  } else if (
    /Mobile|iPhone|iPod|Android.*Mobile|BlackBerry|IEMobile/i.test(raw)
  ) {
    type = 'Mobile';
  }

  return { name: `${browser} on ${os}`, type };
}

/**
 * Formats location and IP address
 */
function formatLocation(ip?: string, location?: string): string {
  const cleanIp = (ip || '').replace(/^.*:/, '').trim() || '127.0.0.1';

  if (
    cleanIp === '127.0.0.1' ||
    cleanIp === 'localhost' ||
    cleanIp === '::1' ||
    cleanIp === '0.0.0.0'
  ) {
    return `Localhost / Development (${cleanIp})`;
  }

  if (
    cleanIp.startsWith('10.') ||
    cleanIp.startsWith('192.168.') ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(cleanIp)
  ) {
    return `Local Network (${cleanIp})`;
  }

  if (location && location !== cleanIp && location !== 'Unknown Location') {
    return `${location} (${cleanIp})`;
  }

  return cleanIp;
}

export const SecurityAlertModal: React.FC<SecurityAlertModalProps> = ({
  isOpen,
  alertData,
  onDismiss,
  onLogoutOtherDevice,
}) => {
  const { theme, isDark } = useTheme();

  const [isRevoking, setIsRevoking] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Animations
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isOpen) {
      setIsRevoking(false);
      setIsSuccess(false);
      setErrorMsg(null);

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 70,
          friction: 9,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.92);
    }
  }, [isOpen, fadeAnim, scaleAnim]);

  const parsedDevice = useMemo(() => {
    return formatDeviceName(alertData?.rawUserAgent || alertData?.device);
  }, [alertData?.device, alertData?.rawUserAgent]);

  const displayLocation = useMemo(() => {
    return formatLocation(alertData?.ip, alertData?.location);
  }, [alertData?.ip, alertData?.location]);

  const formattedTime = useMemo(() => {
    if (!alertData?.time) return '';
    try {
      const d = new Date(alertData.time);
      return `${d.toLocaleTimeString()} – ${d.toLocaleDateString()}`;
    } catch {
      return alertData.time;
    }
  }, [alertData?.time]);

  if (!isOpen || !alertData) {
    return null;
  }

  const handleRevoke = async () => {
    setIsRevoking(true);
    setErrorMsg(null);
    try {
      await onLogoutOtherDevice(alertData.sessionId);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onDismiss();
      }, 1500);
    } catch (err: any) {
      setErrorMsg(
        err?.message || 'Failed to log out the other device. Please try again.'
      );
    } finally {
      setIsRevoking(false);
    }
  };

  const getDeviceIconName = (): keyof typeof Feather.glyphMap => {
    if (parsedDevice.type === 'Mobile') return 'smartphone';
    if (parsedDevice.type === 'Tablet') return 'tablet';
    return 'monitor';
  };

  return (
    <Modal
      transparent
      visible={isOpen}
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {
        if (!isRevoking) onDismiss();
      }}
    >
      <View style={styles.backdrop}>
        {/* Clickable backdrop */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => {
            if (!isRevoking) onDismiss();
          }}
        />

        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#3b1c1c' : '#fee2e2',
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Top Close Button */}
          <TouchableOpacity
            style={[
              styles.closeButton,
              { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
            onPress={onDismiss}
            disabled={isRevoking}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather
              name="x"
              size={18}
              color={isDark ? '#a3a3a3' : '#64748b'}
            />
          </TouchableOpacity>

          {/* Alert Icon Badge */}
          <View
            style={[
              styles.iconBadge,
              {
                backgroundColor: isSuccess
                  ? isDark
                    ? '#052e16'
                    : '#dcfce7'
                  : isDark
                    ? '#450a0a'
                    : '#fee2e2',
                borderColor: isSuccess
                  ? isDark
                    ? '#166534'
                    : '#86efac'
                  : isDark
                    ? '#7f1d1d'
                    : '#fca5a5',
              },
            ]}
          >
            {isSuccess ? (
              <Feather name="check-circle" size={36} color="#16a34a" />
            ) : (
              <Feather name="alert-octagon" size={36} color="#ef4444" />
            )}
          </View>

          {/* Title & Subtitle */}
          <Text
            style={[
              styles.title,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {isSuccess ? 'Device Logged Out' : 'New Login Detected'}
          </Text>

          <Text
            style={[
              styles.subtitle,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            {isSuccess
              ? 'The newly connected device has been logged out and disconnected.'
              : "Someone just accessed your account from a new device. If this wasn't you, your account may be compromised."}
          </Text>

          {/* Details Box */}
          <View
            style={[
              styles.detailsBox,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
              },
            ]}
          >
            {/* Device & Browser */}
            <View style={styles.detailRow}>
              <View
                style={[
                  styles.rowIconContainer,
                  {
                    backgroundColor: isDark ? '#1e1b4b' : '#e0e7ff',
                    borderColor: isDark ? '#312e81' : '#c7d2fe',
                  },
                ]}
              >
                <Feather
                  name={getDeviceIconName()}
                  size={16}
                  color={isDark ? '#818cf8' : '#4f46e5'}
                />
              </View>
              <View style={styles.rowTextContainer}>
                <Text
                  style={[
                    styles.rowLabel,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  DEVICE & BROWSER
                </Text>
                <Text
                  style={[
                    styles.rowValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {parsedDevice.name}
                </Text>
              </View>
            </View>

            {/* Location & IP */}
            <View style={styles.detailRow}>
              <View
                style={[
                  styles.rowIconContainer,
                  {
                    backgroundColor: isDark ? '#022c22' : '#d1fae5',
                    borderColor: isDark ? '#064e3b' : '#a7f3d0',
                  },
                ]}
              >
                <Feather
                  name="map-pin"
                  size={16}
                  color={isDark ? '#34d399' : '#059669'}
                />
              </View>
              <View style={styles.rowTextContainer}>
                <Text
                  style={[
                    styles.rowLabel,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  LOCATION / IP
                </Text>
                <Text
                  style={[
                    styles.rowValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {displayLocation}
                </Text>
              </View>
            </View>

            {/* Login Time */}
            <View style={[styles.detailRow, { marginBottom: 0 }]}>
              <View
                style={[
                  styles.rowIconContainer,
                  {
                    backgroundColor: isDark ? '#3b0764' : '#f3e8ff',
                    borderColor: isDark ? '#581c87' : '#e9d5ff',
                  },
                ]}
              >
                <Feather
                  name="clock"
                  size={16}
                  color={isDark ? '#c084fc' : '#7c3aed'}
                />
              </View>
              <View style={styles.rowTextContainer}>
                <Text
                  style={[
                    styles.rowLabel,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  LOGIN TIME
                </Text>
                <Text
                  style={[
                    styles.rowValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {formattedTime}
                </Text>
              </View>
            </View>
          </View>

          {/* Error Message */}
          {errorMsg ? (
            <View
              style={[
                styles.errorBox,
                {
                  backgroundColor: isDark ? '#450a0a' : '#fee2e2',
                  borderColor: isDark ? '#7f1d1d' : '#fca5a5',
                },
              ]}
            >
              <Text
                style={[
                  styles.errorText,
                  { color: isDark ? '#fca5a5' : '#b91c1c' },
                ]}
              >
                {errorMsg}
              </Text>
            </View>
          ) : null}

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            {/* Log Out Other Device Button */}
            <TouchableOpacity
              style={[
                styles.revokeButton,
                (isRevoking || isSuccess) && styles.revokeButtonDisabled,
              ]}
              onPress={handleRevoke}
              disabled={isRevoking || isSuccess}
              activeOpacity={0.85}
            >
              {isRevoking ? (
                <View style={styles.buttonInner}>
                  <ActivityIndicator size="small" color="#ffffff" />
                  <Text style={styles.revokeButtonText}>
                    Logging Out Other Device...
                  </Text>
                </View>
              ) : isSuccess ? (
                <View style={styles.buttonInner}>
                  <Feather name="check" size={18} color="#ffffff" />
                  <Text style={styles.revokeButtonText}>
                    Device Successfully Logged Out!
                  </Text>
                </View>
              ) : (
                <View style={styles.buttonInner}>
                  <Feather name="log-out" size={18} color="#ffffff" />
                  <Text style={styles.revokeButtonText}>
                    Log Out Other Device
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Close Button */}
            <TouchableOpacity
              style={styles.dismissButton}
              onPress={onDismiss}
              disabled={isRevoking}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.dismissButtonText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Close (That Was Me)
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: Math.min(SCREEN_WIDTH - 40, 420),
    borderRadius: 28,
    borderWidth: 1.5,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.35,
        shadowRadius: 24,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  closeButton: {
    position: 'absolute',
    top: 18,
    right: 18,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  iconBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    marginTop: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 8,
    fontWeight: '500',
  },
  detailsBox: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  rowIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowTextContainer: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  rowValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  errorBox: {
    width: '100%',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  actionsContainer: {
    width: '100%',
    marginTop: 4,
    gap: 10,
  },
  revokeButton: {
    width: '100%',
    backgroundColor: '#dc2626',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#dc2626',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  revokeButtonDisabled: {
    opacity: 0.75,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  revokeButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  dismissButton: {
    width: '100%',
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissButtonText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
});

export default SecurityAlertModal;
