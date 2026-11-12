// Breadcrumb: bas_mobile/src/components/staff/attendance/AttendanceCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  AttendanceRecord,
  formatTimeDisplay,
  calculateMinutesDuration,
  formatMinutesToHours,
} from './attendanceService';

interface AttendanceCardProps {
  item: AttendanceRecord;
  onPress: (item: AttendanceRecord) => void;
  isAdminMode?: boolean;
}

export const AttendanceCard: React.FC<AttendanceCardProps> = ({
  item,
  onPress,
  isAdminMode = false,
}) => {
  const { theme, isDark } = useTheme();

  const dateObj = new Date(item.date);
  const dateFormatted = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      })
    : item.date;

  const statusUpper = (item.status || 'UNKNOWN').toUpperCase();
  const isClockedIn = !!(item.checkInTime && !item.checkOutTime);
  const minutes = calculateMinutesDuration(
    item.checkInTime,
    item.checkOutTime,
    item.date
  );
  const durationText = formatMinutesToHours(minutes);

  const getStatusConfig = () => {
    if (isClockedIn) {
      return {
        label: 'ON DUTY',
        color: '#10b981',
        bg: isDark ? '#052e16' : '#dcfce7',
        border: isDark ? '#166534' : '#bbf7d0',
        icon: 'clock' as keyof typeof Feather.glyphMap,
      };
    }
    switch (statusUpper) {
      case 'PRESENT':
      case 'COMPLETED':
        return {
          label: 'PRESENT',
          color: '#10b981',
          bg: isDark ? '#052e16' : '#dcfce7',
          border: isDark ? '#166534' : '#bbf7d0',
          icon: 'check' as keyof typeof Feather.glyphMap,
        };
      case 'LATE':
        return {
          label: 'LATE',
          color: '#f59e0b',
          bg: isDark ? '#2b1a09' : '#fffbeb',
          border: isDark ? '#78350f' : '#fef3c7',
          icon: 'alert-triangle' as keyof typeof Feather.glyphMap,
        };
      case 'HALF_DAY':
        return {
          label: 'HALF DAY',
          color: '#8b5cf6',
          bg: isDark ? '#1f1338' : '#f5f3ff',
          border: isDark ? '#4c1d95' : '#ede9fe',
          icon: 'clock' as keyof typeof Feather.glyphMap,
        };
      case 'ABSENT':
        return {
          label: 'ABSENT',
          color: '#ef4444',
          bg: isDark ? '#2e1215' : '#fef2f2',
          border: isDark ? '#7f1d1d' : '#fee2e2',
          icon: 'x' as keyof typeof Feather.glyphMap,
        };
      default:
        return {
          label: statusUpper,
          color: isDark ? '#a3a3a3' : '#64748b',
          bg: isDark ? '#1e1e1e' : '#f1f5f9',
          border: isDark ? '#2d2d2d' : '#e2e8f0',
          icon: 'help-circle' as keyof typeof Feather.glyphMap,
        };
    }
  };

  const statusConfig = getStatusConfig();

  const getModeLabel = () => {
    switch (item.markMode) {
      case 'IP_BASED':
        return 'Office WiFi';
      case 'GEO_FENCE':
        return 'Office GPS';
      case 'FIELD_LOCATION':
        return 'Field Location';
      default:
        return item.markMode || 'Direct Log';
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={() => onPress(item)}
      activeOpacity={0.75}
    >
      {/* Top Header: Date, Employee Name (if Admin), Status Pill */}
      <View style={styles.topRow}>
        <View style={styles.dateWrap}>
          <Text
            style={[
              styles.dateText,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {dateFormatted}
          </Text>
          {isAdminMode && item.employee && (
            <Text
              style={[
                styles.employeeText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {item.employee.firstName} {item.employee.lastName || ''}
            </Text>
          )}
        </View>

        <View
          style={[
            styles.statusPill,
            {
              backgroundColor: statusConfig.bg,
              borderColor: statusConfig.border,
            },
          ]}
        >
          <Feather
            name={statusConfig.icon}
            size={11}
            color={statusConfig.color}
          />
          <Text
            style={[styles.statusPillText, { color: statusConfig.color }]}
          >
            {statusConfig.label}
          </Text>
        </View>
      </View>

      {/* Middle: Visual Punch Timeline */}
      <View
        style={[
          styles.timelineContainer,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#282828' : '#e2e8f0',
          },
        ]}
      >
        {/* Punch In */}
        <View style={styles.punchSide}>
          <Text
            style={[
              styles.punchSub,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            PUNCH IN
          </Text>
          <Text
            style={[
              styles.punchTime,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {formatTimeDisplay(item.checkInTime)}
          </Text>
        </View>

        {/* Center Duration Bar */}
        <View style={styles.punchCenter}>
          <View
            style={[
              styles.trackLine,
              { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
            ]}
          />
          <View
            style={[
              styles.durationChip,
              {
                backgroundColor: isDark ? '#262626' : '#ffffff',
                borderColor: isDark ? '#383838' : '#e2e8f0',
              },
            ]}
          >
            <Feather
              name="clock"
              size={10}
              color={isClockedIn ? '#10b981' : Brand.orange}
            />
            <Text
              style={[
                styles.durationText,
                {
                  color: isClockedIn
                    ? '#10b981'
                    : isDark
                    ? '#d4d4d4'
                    : '#475569',
                },
              ]}
            >
              {minutes > 0 ? durationText : '--'}
            </Text>
          </View>
        </View>

        {/* Punch Out */}
        <View style={[styles.punchSide, { alignItems: 'flex-end' }]}>
          <Text
            style={[
              styles.punchSub,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            PUNCH OUT
          </Text>
          <Text
            style={[
              styles.punchTime,
              {
                color: isClockedIn
                  ? '#10b981'
                  : isDark
                  ? '#ffffff'
                  : '#0f172a',
              },
            ]}
          >
            {isClockedIn ? 'On Duty' : formatTimeDisplay(item.checkOutTime)}
          </Text>
        </View>
      </View>

      {/* Bottom Footer: Mode & Address Snippet */}
      <View style={styles.footerRow}>
        <View style={styles.footerLeft}>
          <View
            style={[
              styles.modeBadge,
              {
                backgroundColor: isDark ? '#222222' : '#f1f5f9',
              },
            ]}
          >
            <Feather
              name={
                item.markMode === 'IP_BASED'
                  ? 'wifi'
                  : item.markMode === 'GEO_FENCE'
                  ? 'map-pin'
                  : 'navigation'
              }
              size={11}
              color={isDark ? '#a3a3a3' : '#64748b'}
            />
            <Text
              style={[
                styles.modeBadgeText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              {getModeLabel()}
            </Text>
          </View>

          {item.address ? (
            <Text
              style={[
                styles.addressText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
              numberOfLines={1}
            >
              {item.address}
            </Text>
          ) : item.ipAddress ? (
            <Text
              style={[
                styles.addressText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              IP: {item.ipAddress}
            </Text>
          ) : null}
        </View>

        <Feather
          name="chevron-right"
          size={16}
          color={isDark ? '#525252' : '#cbd5e1'}
        />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1.5,
      },
    }),
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dateWrap: {
    flex: 1,
  },
  dateText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  employeeText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  timelineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  punchSide: {
    flex: 1,
  },
  punchSub: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  punchTime: {
    fontSize: 14,
    fontWeight: '800',
  },
  punchCenter: {
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  trackLine: {
    position: 'absolute',
    left: 8,
    right: 8,
    height: 1.5,
  },
  durationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  durationText: {
    fontSize: 11,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 8,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
  },
  modeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  addressText: {
    flex: 1,
    fontSize: 11,
  },
});

