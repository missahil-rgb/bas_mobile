// Breadcrumb: bas_mobile/src/components/staff/attendance/AttendancePunchHero.tsx

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  AttendanceMode,
  AttendanceRecord,
  EmployeeAttendanceConfig,
  PayrollPolicy,
  formatTimeDisplay,
  calculateMinutesDuration,
  formatMinutesToHours,
} from './attendanceService';
import { LocationResult, getDistanceInMeters } from '../../../utils/locationHelper';
import { hapticFeedback } from '../../../utils/haptics';

interface AttendancePunchHeroProps {
  todayRecord: AttendanceRecord | null;
  config: EmployeeAttendanceConfig;
  payrollPolicy: PayrollPolicy | null;
  selectedMode: AttendanceMode;
  onSelectMode: (mode: AttendanceMode) => void;
  onClockIn: () => Promise<void>;
  onClockOut: () => Promise<void>;
  actionLoading: boolean;
  canMarkAttendance: boolean;
  currentIp: string;
  onRefreshIp?: () => void;
  isGpsLocating?: boolean;
  onRefreshGps?: () => void;
  currentLocation?: LocationResult | null;
}

export const AttendancePunchHero: React.FC<AttendancePunchHeroProps> = ({
  todayRecord,
  config,
  payrollPolicy,
  selectedMode,
  onSelectMode,
  onClockIn,
  onClockOut,
  actionLoading,
  canMarkAttendance,
  currentIp,
  onRefreshIp,
  isGpsLocating = false,
  onRefreshGps,
  currentLocation,
}) => {
  const { theme, isDark } = useTheme();

  // Live real-time ticking digital clock
  const [currentTime, setCurrentTime] = useState<string>('');
  const [showCheckoutModal, setShowCheckoutModal] = useState<boolean>(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const hasCheckedIn = !!todayRecord?.checkInTime;
  const hasCheckedOut = !!todayRecord?.checkOutTime;
  const isShiftCompleted = hasCheckedIn && hasCheckedOut;
  const isClockedIn = hasCheckedIn && !hasCheckedOut;

  // Working minutes today
  const workingMinutes = calculateMinutesDuration(
    todayRecord?.checkInTime,
    todayRecord?.checkOutTime,
    todayRecord?.date || new Date().toISOString()
  );
  const workingHoursDisplay = formatMinutesToHours(workingMinutes);

  // Shift schedule definition
  const shiftStart =
    (config.useEmployeeShift && config.shiftStartTime) ||
    payrollPolicy?.standardStartTime ||
    payrollPolicy?.startTime ||
    '10:00 AM';
  const shiftEnd =
    (config.useEmployeeShift && config.shiftEndTime) ||
    payrollPolicy?.standardEndTime ||
    payrollPolicy?.endTime ||
    '07:00 PM';

  const todayDateString = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const getModeLabel = (mode: AttendanceMode) => {
    switch (mode) {
      case 'IP_BASED':
        return 'Office WiFi';
      case 'GEO_FENCE':
        return 'Office GPS';
      case 'FIELD_LOCATION':
        return 'Field Location';
      default:
        return mode;
    }
  };

  const getModeIcon = (mode: AttendanceMode): keyof typeof Feather.glyphMap => {
    switch (mode) {
      case 'IP_BASED':
        return 'wifi';
      case 'GEO_FENCE':
        return 'map-pin';
      case 'FIELD_LOCATION':
        return 'navigation';
      default:
        return 'clock';
    }
  };

  const geoFenceStatus = (() => {
    if (selectedMode !== 'GEO_FENCE' || !currentLocation || !config.assignedOfficeLocation) {
      return null;
    }
    const off = config.assignedOfficeLocation;
    const distance = getDistanceInMeters(
      currentLocation.latitude,
      currentLocation.longitude,
      off.latitude,
      off.longitude
    );
    const allowed = off.radius || 50;
    const isInside = distance <= allowed;
    return {
      distance,
      allowed,
      isInside,
      officeName: off.name,
    };
  })();

  const handleCirclePress = () => {
    if (actionLoading) return; // Prevent duplicate taps while loading

    if (!canMarkAttendance) {
      hapticFeedback.error();
      Alert.alert(
        'Permission Required',
        'Your role does not have the capability to mark attendance (mark_attendance).'
      );
      return;
    }

    if (isShiftCompleted) {
      hapticFeedback.error();
      Alert.alert(
        'Shift Already Completed',
        'You have already punched in and out for today.'
      );
      return;
    }

    if (isClockedIn) {
      // Immediate Press: Heavy for Punch Out before API starts
      hapticFeedback.punchOut();
      setShowCheckoutModal(true);
    } else {
      // Immediate Press: Medium for Punch In before API starts
      hapticFeedback.punchIn();
      onClockIn();
    }
  };

  const confirmCheckout = () => {
    if (actionLoading) return;
    hapticFeedback.punchOut();
    setShowCheckoutModal(false);
    onClockOut();
  };

  // Dynamic professional theme colors for the large circular dial
  const getCircleTheme = () => {
    if (isClockedIn) {
      return {
        bg: isDark ? '#200b0b' : '#fef2f2',
        border: '#ef4444',
        outerBorder: isDark ? 'rgba(239, 68, 68, 0.20)' : 'rgba(239, 68, 68, 0.15)',
        iconColor: '#ef4444',
        iconBg: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fee2e2',
        titleColor: isDark ? '#ffffff' : '#0f172a',
        badgeColor: '#ef4444',
        badgeBg: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fee2e2',
        badgeText: 'ON DUTY',
        iconName: 'log-out' as keyof typeof Feather.glyphMap,
        title: 'PUNCH OUT',
        subtitle: `Working duration: ${workingHoursDisplay}`,
      };
    }
    if (isShiftCompleted) {
      return {
        bg: isDark ? '#0c1527' : '#f8fafc',
        border: '#3b82f6',
        outerBorder: isDark ? 'rgba(59, 130, 246, 0.20)' : 'rgba(59, 130, 246, 0.15)',
        iconColor: '#3b82f6',
        iconBg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#dbeafe',
        titleColor: isDark ? '#ffffff' : '#0f172a',
        badgeColor: '#3b82f6',
        badgeBg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#dbeafe',
        badgeText: 'COMPLETED',
        iconName: 'check-circle' as keyof typeof Feather.glyphMap,
        title: 'SHIFT DONE',
        subtitle: `Total logged: ${workingHoursDisplay}`,
      };
    }
    // Professional Executive Dial (Refined, no loud overwhelming orange)
    return {
      bg: isDark ? '#141722' : '#ffffff',
      border: isDark ? '#2e384d' : '#e2e8f0',
      outerBorder: isDark ? 'rgba(255, 255, 255, 0.05)' : '#f1f5f9',
      iconColor: Brand.orange,
      iconBg: isDark ? primaryAlpha(0.12) : Brand.orangeBg,
      titleColor: isDark ? '#ffffff' : '#0f172a',
      badgeColor: isDark ? '#94a3b8' : '#64748b',
      badgeBg: isDark ? 'rgba(255, 255, 255, 0.06)' : '#f1f5f9',
      badgeText: 'READY TO CLOCK IN',
      iconName: 'log-in' as keyof typeof Feather.glyphMap,
      title: 'PUNCH IN',
      subtitle: 'Tap to mark attendance',
    };
  };

  const circleTheme = getCircleTheme();

  return (
    <View style={styles.container}>
      {/* 1. UPON THE CIRCLE: Date & Live Timer */}
      <View style={styles.topTimerSection}>
        <Text
          style={[
            styles.topDateText,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
        >
          {todayDateString}
        </Text>

        <View style={styles.digitalClockRow}>
          <View
            style={[
              styles.pulseLiveDot,
              { backgroundColor: isClockedIn ? '#10b981' : Brand.orange },
            ]}
          />
          <Text
            style={[
              styles.digitalClockText,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {currentTime || '00:00:00'}
          </Text>
        </View>
      </View>

      {/* 2. Punch Method Mode Selector Chips */}
      {config.allowedModes && config.allowedModes.length > 0 && (
        <View style={styles.modesRow}>
          {config.allowedModes.map((mode) => {
            const isSelected = selectedMode === mode;
            return (
              <TouchableOpacity
                key={mode}
                style={[
                  styles.modeChip,
                  {
                    backgroundColor: isSelected
                      ? isDark
                        ? primaryAlpha(0.18)
                        : Brand.orangeBg
                      : isDark
                        ? '#1a1a1a'
                        : '#f8fafc',
                    borderColor: isSelected
                      ? Brand.orange
                      : isDark
                        ? '#2b2b2b'
                        : '#e2e8f0',
                  },
                ]}
                onPress={() => onSelectMode(mode)}
                activeOpacity={0.75}
              >
                <Feather
                  name={getModeIcon(mode)}
                  size={12}
                  color={
                    isSelected
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b'
                  }
                />
                <Text
                  style={[
                    styles.modeChipText,
                    {
                      color: isSelected
                        ? isDark
                          ? '#ffffff'
                          : Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                      fontWeight: isSelected ? '800' : '600',
                    },
                  ]}
                >
                  {getModeLabel(mode)}
                </Text>
              </TouchableOpacity>
            );
          })}

          {(selectedMode === 'GEO_FENCE' ||
            selectedMode === 'FIELD_LOCATION') && (
              <TouchableOpacity
                style={[
                  styles.modeChip,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2b2b2b' : '#e2e8f0',
                  },
                ]}
                onPress={onRefreshGps}
              >
                <Feather
                  name="crosshair"
                  size={12}
                  color={isGpsLocating ? Brand.orange : '#10b981'}
                />
                <Text
                  style={[
                    styles.modeChipText,
                    { color: isGpsLocating ? Brand.orange : '#10b981' },
                  ]}
                >
                  {isGpsLocating ? 'Calibrating...' : 'Verify Live GPS'}
                </Text>
              </TouchableOpacity>
            )}
        </View>
      )}

      {/* Live GPS / Field Location Verification Indicator */}
      {(selectedMode === 'GEO_FENCE' || selectedMode === 'FIELD_LOCATION') && (
        <View style={styles.gpsBannerWrapper}>
          {isGpsLocating ? (
            <View
              style={[
                styles.gpsBanner,
                {
                  backgroundColor: isDark ? primaryAlpha(0.1) : Brand.orangeBg,
                  borderColor: isDark ? primaryAlpha(0.25) : '#fed7aa',
                },
              ]}
            >
              <ActivityIndicator size="small" color={Brand.orange} />
              <Text
                style={[
                  styles.gpsBannerText,
                  { color: isDark ? '#fdba74' : Brand.deepOrange },
                ]}
              >
                Acquiring high-precision live GPS location...
              </Text>
            </View>
          ) : selectedMode === 'GEO_FENCE' ? (
            geoFenceStatus ? (
              <View
                style={[
                  styles.gpsBanner,
                  geoFenceStatus.isInside
                    ? {
                        backgroundColor: isDark
                          ? 'rgba(34,197,94,0.1)'
                          : '#f0fdf4',
                        borderColor: isDark
                          ? 'rgba(34,197,94,0.25)'
                          : '#bbf7d0',
                      }
                    : {
                        backgroundColor: isDark
                          ? 'rgba(239,68,68,0.1)'
                          : '#fef2f2',
                        borderColor: isDark
                          ? 'rgba(239,68,68,0.25)'
                          : '#fecaca',
                      },
                ]}
              >
                <Feather
                  name={geoFenceStatus.isInside ? 'check-circle' : 'alert-circle'}
                  size={13}
                  color={geoFenceStatus.isInside ? '#22c55e' : '#ef4444'}
                />
                <Text
                  style={[
                    styles.gpsBannerText,
                    {
                      color: geoFenceStatus.isInside
                        ? isDark
                          ? '#86efac'
                          : '#15803d'
                        : isDark
                          ? '#fca5a5'
                          : '#b91c1c',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {geoFenceStatus.isInside
                    ? `Inside Zone: ${geoFenceStatus.officeName} (${geoFenceStatus.distance}m / max ${geoFenceStatus.allowed}m)`
                    : `Outside Zone: ${geoFenceStatus.distance}m away (Max allowed: ${geoFenceStatus.allowed}m)`}
                </Text>
              </View>
            ) : currentLocation ? (
              <View
                style={[
                  styles.gpsBanner,
                  {
                    backgroundColor: isDark ? 'rgba(34,197,94,0.1)' : '#f0fdf4',
                    borderColor: isDark ? 'rgba(34,197,94,0.25)' : '#bbf7d0',
                  },
                ]}
              >
                <Feather name="map-pin" size={13} color="#22c55e" />
                <Text
                  style={[
                    styles.gpsBannerText,
                    { color: isDark ? '#86efac' : '#15803d' },
                  ]}
                  numberOfLines={1}
                >
                  GPS Live: {currentLocation.address || `${currentLocation.latitude.toFixed(4)}, ${currentLocation.longitude.toFixed(4)}`}
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.gpsBanner,
                  {
                    backgroundColor: isDark ? 'rgba(99,102,241,0.1)' : '#eef2ff',
                    borderColor: isDark ? 'rgba(99,102,241,0.25)' : '#c7d2fe',
                  },
                ]}
                onPress={onRefreshGps}
                activeOpacity={0.7}
              >
                <Feather name="crosshair" size={13} color="#6366f1" />
                <Text
                  style={[
                    styles.gpsBannerText,
                    { color: isDark ? '#a5b4fc' : '#4338ca' },
                  ]}
                >
                  Tap crosshair to verify office zone distance
                </Text>
              </TouchableOpacity>
            )
          ) : (
            currentLocation ? (
              <View
                style={[
                  styles.gpsBanner,
                  {
                    backgroundColor: isDark ? 'rgba(16,185,129,0.1)' : '#ecfdf5',
                    borderColor: isDark ? 'rgba(16,185,129,0.25)' : '#a7f3d0',
                  },
                ]}
              >
                <Feather name="navigation" size={13} color="#10b981" />
                <Text
                  style={[
                    styles.gpsBannerText,
                    { color: isDark ? '#6ee7b7' : '#047857' },
                  ]}
                  numberOfLines={1}
                >
                  Field Location: {currentLocation.address || `${currentLocation.latitude.toFixed(4)}, ${currentLocation.longitude.toFixed(4)}`}
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.gpsBanner,
                  {
                    backgroundColor: isDark ? 'rgba(99,102,241,0.1)' : '#eef2ff',
                    borderColor: isDark ? 'rgba(99,102,241,0.25)' : '#c7d2fe',
                  },
                ]}
                onPress={onRefreshGps}
                activeOpacity={0.7}
              >
                <Feather name="navigation" size={13} color="#6366f1" />
                <Text
                  style={[
                    styles.gpsBannerText,
                    { color: isDark ? '#a5b4fc' : '#4338ca' },
                  ]}
                >
                  Tap crosshair to detect your live field location
                </Text>
              </TouchableOpacity>
            )
          )}
        </View>
      )}

      {/* Live Wi-Fi Network IP Indicator */}
      {selectedMode === 'IP_BASED' && (
        <View style={styles.gpsBannerWrapper}>
          <TouchableOpacity
            style={[
              styles.gpsBanner,
              {
                backgroundColor: isDark ? 'rgba(59,130,246,0.1)' : '#eff6ff',
                borderColor: isDark ? 'rgba(59,130,246,0.25)' : '#bfdbfe',
              },
            ]}
            onPress={onRefreshIp}
            activeOpacity={0.7}
          >
            <Feather name="wifi" size={13} color="#3b82f6" />
            <Text
              style={[
                styles.gpsBannerText,
                { color: isDark ? '#93c5fd' : '#1d4ed8', flex: 1 },
              ]}
              numberOfLines={1}
            >
              Office Wi-Fi IP: {currentIp && currentIp !== 'Detecting...' ? currentIp : 'Detecting...'}
            </Text>
            {onRefreshIp && <Feather name="refresh-cw" size={11} color="#3b82f6" />}
          </TouchableOpacity>
        </View>
      )}

      {/* 3. EXECUTIVE CIRCULAR PUNCH DIAL */}
      <View style={styles.circleOuterWrapper}>
        <View
          style={[
            styles.circleOuterChassis,
            {
              backgroundColor: circleTheme.outerBorder,
              borderColor: isDark
                ? 'rgba(255, 255, 255, 0.07)'
                : 'rgba(0, 0, 0, 0.05)',
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.largeCircleButton,
              {
                backgroundColor: circleTheme.bg,
                borderColor: circleTheme.border,
              },
              actionLoading && { opacity: 0.75 },
            ]}
            onPress={handleCirclePress}
            disabled={actionLoading || isShiftCompleted || !canMarkAttendance}
            activeOpacity={0.88}
          >
            {actionLoading ? (
              <ActivityIndicator size="large" color={circleTheme.iconColor} />
            ) : (
              <View style={styles.circleInnerCenter}>
                <View
                  style={[
                    styles.iconCircled,
                    {
                      backgroundColor: circleTheme.iconBg,
                      borderColor: circleTheme.border,
                    },
                  ]}
                >
                  <Feather
                    name={circleTheme.iconName}
                    size={30}
                    color={circleTheme.iconColor}
                  />
                </View>

                <Text
                  style={[
                    styles.circleActionTitle,
                    { color: circleTheme.titleColor },
                  ]}
                >
                  {circleTheme.title}
                </Text>

                <View
                  style={[
                    styles.statusPillSmall,
                    { backgroundColor: circleTheme.badgeBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillSmallText,
                      { color: circleTheme.badgeColor },
                    ]}
                  >
                    {circleTheme.badgeText}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.circleActionSubtitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {circleTheme.subtitle}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* 4. BELOW THE CIRCLE: Shift Timings Card */}
      <View
        style={[
          styles.shiftTimingCard,
          {
            backgroundColor: isDark ? '#141414' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.shiftLeftCol}>
          <View style={styles.shiftIconBox}>
            <Feather name="clock" size={15} color={Brand.orange} />
          </View>
          <View>
            <Text
              style={[
                styles.shiftCardTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Shift Schedule
            </Text>
            <Text
              style={[
                styles.shiftCardTime,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              {shiftStart} - {shiftEnd}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.shiftStatusPill,
            isClockedIn
              ? {
                backgroundColor: isDark ? '#052e16' : '#dcfce7',
                borderColor: isDark ? '#166534' : '#bbf7d0',
              }
              : isShiftCompleted
                ? {
                  backgroundColor: isDark ? '#172554' : '#dbeafe',
                  borderColor: isDark ? '#1e40af' : '#bfdbfe',
                }
                : {
                  backgroundColor: isDark ? '#222222' : '#f1f5f9',
                  borderColor: isDark ? '#333333' : '#e2e8f0',
                },
          ]}
        >
          <Text
            style={[
              styles.shiftStatusPillText,
              {
                color: isClockedIn
                  ? '#10b981'
                  : isShiftCompleted
                    ? '#3b82f6'
                    : isDark
                      ? '#a3a3a3'
                      : '#64748b',
              },
            ]}
          >
            {isClockedIn
              ? 'ON DUTY'
              : isShiftCompleted
                ? 'COMPLETED'
                : 'NOT CHECKED IN'}
          </Text>
        </View>
      </View>

      {/* 5. IN BELOW: Today's Detailed Record */}
      <View
        style={[
          styles.todayRecordCard,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.todayRecordHeader}>
          <Text
            style={[
              styles.todayRecordHeaderTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Today's Attendance Log
          </Text>
          <Text
            style={[
              styles.todayRecordDateSub,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            {todayRecord ? (todayRecord.status || 'LOGGED') : 'No check-in'}
          </Text>
        </View>

        {todayRecord ? (
          <View style={styles.todayDetailsGrid}>
            <View style={styles.todayGridCol}>
              <Text
                style={[
                  styles.todayMetricLabel,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                PUNCH IN
              </Text>
              <Text
                style={[
                  styles.todayMetricValue,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {formatTimeDisplay(todayRecord.checkInTime)}
              </Text>
            </View>

            <View
              style={[
                styles.todayGridDivider,
                { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
              ]}
            />

            <View style={styles.todayGridCol}>
              <Text
                style={[
                  styles.todayMetricLabel,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                PUNCH OUT
              </Text>
              <Text
                style={[
                  styles.todayMetricValue,
                  {
                    color: isClockedIn
                      ? '#10b981'
                      : isDark
                        ? '#ffffff'
                        : '#0f172a',
                  },
                ]}
              >
                {isClockedIn
                  ? 'On Duty'
                  : formatTimeDisplay(todayRecord.checkOutTime)}
              </Text>
            </View>

            <View
              style={[
                styles.todayGridDivider,
                { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
              ]}
            />

            <View style={styles.todayGridCol}>
              <Text
                style={[
                  styles.todayMetricLabel,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                DURATION
              </Text>
              <Text style={[styles.todayMetricValue, { color: '#10b981' }]}>
                {workingMinutes > 0 ? workingHoursDisplay : '--'}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.noCheckInNotice}>
            <Feather
              name="info"
              size={16}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.noCheckInText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              You haven't marked attendance yet today. Tap the circle above to
              punch in.
            </Text>
          </View>
        )}

        {/* Verification Info Strip */}
        {todayRecord && (
          <View
            style={[
              styles.verificationStrip,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
              },
            ]}
          >
            <View style={styles.verifyItem}>
              <Feather
                name={getModeIcon(todayRecord.markMode || 'IP_BASED')}
                size={12}
                color={Brand.orange}
              />
              <Text
                style={[
                  styles.verifyText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
                numberOfLines={1}
              >
                {todayRecord.address ||
                  (todayRecord.ipAddress
                    ? `IP: ${todayRecord.ipAddress}`
                    : getModeLabel(todayRecord.markMode || 'IP_BASED'))}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Confirmation Modal for Checkout */}
      <Modal
        visible={showCheckoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCheckoutModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: isDark ? '#1c1c1c' : '#ffffff',
                borderColor: isDark ? '#2d2d2d' : '#e2e8f0',
              },
            ]}
          >
            <View style={styles.modalIconWrap}>
              <Feather name="alert-circle" size={26} color="#ef4444" />
            </View>

            <Text
              style={[
                styles.modalTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Confirm Punch Out
            </Text>

            <Text
              style={[
                styles.modalMessage,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Are you sure you want to clock out for today? Total working duration
              will be recorded as {workingHoursDisplay}.
            </Text>

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity
                style={[
                  styles.modalCancelBtn,
                  {
                    backgroundColor: isDark ? '#262626' : '#f1f5f9',
                    borderColor: isDark ? '#363636' : '#e2e8f0',
                  },
                ]}
                onPress={() => setShowCheckoutModal(false)}
                disabled={actionLoading}
              >
                <Text
                  style={[
                    styles.modalCancelText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalConfirmBtn,
                  actionLoading && { opacity: 0.7 },
                ]}
                onPress={confirmCheckout}
                disabled={actionLoading}
              >
                <Text style={styles.modalConfirmText}>Punch Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
    alignItems: 'center',
  },
  topTimerSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  topDateText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  digitalClockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pulseLiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  digitalClockText: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  modesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  modeChipText: {
    fontSize: 12,
  },
  circleOuterWrapper: {
    width: 224,
    height: 224,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  circleOuterChassis: {
    width: 216,
    height: 216,
    borderRadius: 108,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  largeCircleButton: {
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },
  circleInnerCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  iconCircled: {
    width: 50,
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  circleActionTitle: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  statusPillSmall: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
    marginBottom: 5,
  },
  statusPillSmallText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  circleActionSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },
  shiftTimingCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  shiftLeftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  shiftIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: primaryAlpha(0.14),
  },
  shiftCardTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  shiftCardTime: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  shiftStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  shiftStatusPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  todayRecordCard: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 20,
  },
  todayRecordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  todayRecordHeaderTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  todayRecordDateSub: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  todayDetailsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  todayGridCol: {
    alignItems: 'center',
    flex: 1,
  },
  todayMetricLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  todayMetricValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  todayGridDivider: {
    width: 1,
    height: 24,
  },
  noCheckInNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  noCheckInText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
    lineHeight: 18,
  },
  verificationStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  verifyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  verifyText: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
  modalIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  modalMessage: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    fontWeight: '500',
    marginBottom: 18,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  modalCancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalConfirmBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  gpsBannerWrapper: {
    width: '100%',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  gpsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  gpsBannerText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
});

