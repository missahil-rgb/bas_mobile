// Breadcrumb: bas_mobile/src/components/staff/attendance/AttendanceTable.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import {
  AttendanceRecord,
  formatTimeDisplay,
  calculateMinutesDuration,
  formatMinutesToHours,
} from './attendanceService';

interface AttendanceTableProps {
  records: AttendanceRecord[];
  onRowPress: (record: AttendanceRecord) => void;
}

export interface AttendanceStatusBadgeInfo {
  label: string;
  color: string;
  bg: string;
  border: string;
  icon?: keyof typeof Feather.glyphMap;
  isMissedCheckout?: boolean;
}

/**
 * Evaluates attendance status using the exact business logic from
 * AdminAttendanceTable and the backend attendanceScheduler.
 */
export const getAttendanceStatusInfo = (
  status: string,
  remarks?: string | null,
  checkInTime?: string | null,
  checkOutTime?: string | null,
  isDark = false
): AttendanceStatusBadgeInfo => {
  // 1. Scheduler Missed Checkout: employee clocked in but did not clock out before nightly closing
  const isMissedCheckout =
    !!remarks?.includes('[System: Missed Checkout]') && !checkOutTime;

  if (isMissedCheckout) {
    return {
      label: 'MISSED OUT',
      color: '#ef4444',
      bg: isDark ? 'rgba(239, 68, 68, 0.16)' : '#fee2e2',
      border: isDark ? 'rgba(239, 68, 68, 0.35)' : '#fca5a5',
      icon: 'alert-circle',
      isMissedCheckout: true,
    };
  }

  // 2. Active Clock-in (Currently on shift)
  const isClockedIn = !!(checkInTime && !checkOutTime);
  if (isClockedIn) {
    return {
      label: 'ON DUTY',
      color: '#10b981',
      bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#dcfce7',
      border: isDark ? 'rgba(16, 185, 129, 0.35)' : '#86efac',
      icon: 'activity',
    };
  }

  const st = (status || '').toUpperCase();

  // 3. Regular Statuses
  if (st === 'PRESENT' || st === 'COMPLETED') {
    return {
      label: 'PRESENT',
      color: '#10b981',
      bg: isDark ? 'rgba(16, 185, 129, 0.15)' : '#dcfce7',
      border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#bbf7d0',
      icon: 'check-circle',
    };
  }

  if (st === 'LATE') {
    return {
      label: 'LATE',
      color: '#f59e0b',
      bg: isDark ? 'rgba(245, 158, 11, 0.15)' : '#fef3c7',
      border: isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
      icon: 'clock',
    };
  }

  if (st === 'HALF_DAY') {
    return {
      label: 'HALF DAY',
      color: '#8b5cf6',
      bg: isDark ? 'rgba(139, 92, 246, 0.15)' : '#ede9fe',
      border: isDark ? 'rgba(139, 92, 246, 0.3)' : '#ddd6fe',
      icon: 'clock',
    };
  }

  // 4. Scheduler Auto-marked Holiday, Weekend & Approved Leave
  if (st === 'ON_LEAVE' || st === 'LEAVE') {
    return {
      label: 'ON LEAVE',
      color: '#3b82f6',
      bg: isDark ? 'rgba(59, 130, 246, 0.15)' : '#dbeafe',
      border: isDark ? 'rgba(59, 130, 246, 0.3)' : '#bfdbfe',
      icon: 'calendar',
    };
  }

  if (st === 'HOLIDAY') {
    return {
      label: 'HOLIDAY',
      color: '#ec4899',
      bg: isDark ? 'rgba(236, 72, 153, 0.15)' : '#fce7f3',
      border: isDark ? 'rgba(236, 72, 153, 0.3)' : '#fbcfe8',
      icon: 'calendar',
    };
  }

  if (st === 'WEEKEND' || st === 'WEEK_OFF') {
    return {
      label: 'WEEKEND',
      color: '#6366f1',
      bg: isDark ? 'rgba(99, 102, 241, 0.15)' : '#e0e7ff',
      border: isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe',
      icon: 'coffee',
    };
  }

  if (st === 'ABSENT') {
    return {
      label: 'ABSENT',
      color: '#ef4444',
      bg: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2',
      border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
      icon: 'x-circle',
    };
  }

  return {
    label: st.replace('_', ' ') || 'LOGGED',
    color: isDark ? '#a3a3a3' : '#64748b',
    bg: isDark ? '#262626' : '#f1f5f9',
    border: isDark ? '#333333' : '#e2e8f0',
  };
};

export const AttendanceTable: React.FC<AttendanceTableProps> = ({
  records,
  onRowPress,
}) => {
  const { theme, isDark } = useTheme();

  return (
    <View
      style={[
        styles.tableContainer,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* Table Header Row */}
      <View
        style={[
          styles.headerRow,
          {
            backgroundColor: isDark ? '#1c1c1c' : '#f8fafc',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <Text
          style={[
            styles.thCell,
            styles.colDate,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
        >
          DATE
        </Text>
        <Text
          style={[
            styles.thCell,
            styles.colStatus,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
        >
          STATUS
        </Text>
        <Text
          style={[
            styles.thCell,
            styles.colTime,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
        >
          IN
        </Text>
        <Text
          style={[
            styles.thCell,
            styles.colTime,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
        >
          OUT
        </Text>
        <Text
          style={[
            styles.thCell,
            styles.colDuration,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
        >
          WORKED
        </Text>
      </View>

      {/* Table Body Rows */}
      {records.map((item, index) => {
        const isAlt = index % 2 === 1;
        const d = new Date(item.date);
        const dayName = !isNaN(d.getTime())
          ? d.toLocaleDateString('en-US', { weekday: 'short' })
          : '';
        const dayNum = !isNaN(d.getTime())
          ? d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' })
          : item.date;

        // Scheduler checks identical to AdminAttendanceTable
        const isMissedCheckout =
          !!item.remarks?.includes('[System: Missed Checkout]') &&
          !item.checkOutTime;

        const isLeave =
          item.status === 'ON_LEAVE' || item.status === 'LEAVE';
        const isHoliday = item.status === 'HOLIDAY';
        const isWeekend =
          item.status === 'WEEKEND' || item.status === 'WEEK_OFF';
        const isClockedIn =
          !!(item.checkInTime && !item.checkOutTime && !isMissedCheckout);

        const badge = getAttendanceStatusInfo(
          item.status,
          item.remarks,
          item.checkInTime,
          item.checkOutTime,
          isDark
        );

        // Formatted Times according to Admin Attendance logic
        let inTimeDisplay = formatTimeDisplay(item.checkInTime);
        let outTimeDisplay = formatTimeDisplay(item.checkOutTime);

        if (isLeave) {
          inTimeDisplay = 'Leave';
          outTimeDisplay = 'Leave';
        } else if (isHoliday) {
          inTimeDisplay = 'Holiday';
          outTimeDisplay = 'Holiday';
        } else if (isWeekend) {
          inTimeDisplay = 'Off Day';
          outTimeDisplay = 'Off Day';
        } else if (isClockedIn) {
          outTimeDisplay = 'Active';
        } else if (isMissedCheckout) {
          outTimeDisplay = '--:--';
        }

        const mins = calculateMinutesDuration(
          item.checkInTime,
          item.checkOutTime,
          item.date
        );
        const durationStr = formatMinutesToHours(mins);

        let durationDisplay = mins > 0 ? durationStr : '--';
        if (isLeave) durationDisplay = 'Leave';
        if (isHoliday) durationDisplay = 'Holiday';
        if (isWeekend) durationDisplay = 'Off';
        if (isMissedCheckout) durationDisplay = 'Missing';

        const isSchedulerGenerated =
          item.remarks?.startsWith('System:') ||
          item.remarks?.includes('[System:');

        return (
          <TouchableOpacity
            key={item.id}
            style={[
              styles.tableRow,
              {
                backgroundColor: isMissedCheckout
                  ? isDark
                    ? 'rgba(239, 68, 68, 0.08)'
                    : '#fff5f5'
                  : isAlt
                  ? isDark
                    ? '#181818'
                    : '#fafafa'
                  : isDark
                  ? '#141414'
                  : '#ffffff',
                borderBottomColor: isDark ? '#222222' : '#f1f5f9',
              },
              isMissedCheckout && styles.missedCheckoutRow,
            ]}
            onPress={() => onRowPress(item)}
            activeOpacity={0.7}
          >
            {/* 1. Date Column with Scheduler Flag */}
            <View style={styles.colDate}>
              <View style={styles.dateNumRow}>
                <Text
                  style={[
                    styles.tdDateDayNum,
                    {
                      color: isMissedCheckout
                        ? '#ef4444'
                        : isDark
                        ? '#ffffff'
                        : '#0f172a',
                    },
                  ]}
                >
                  {dayNum}
                </Text>
                {isSchedulerGenerated && (
                  <View
                    style={[
                      styles.schedulerTagDot,
                      {
                        backgroundColor: isMissedCheckout
                          ? '#ef4444'
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                      },
                    ]}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.tdDateDayName,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                {dayName}
              </Text>
            </View>

            {/* 2. Status Badge Column with Icon */}
            <View style={styles.colStatus}>
              <View
                style={[
                  styles.statusBadgePill,
                  {
                    backgroundColor: badge.bg,
                    borderColor: badge.border,
                  },
                ]}
              >
                {badge.icon && (
                  <Feather
                    name={badge.icon}
                    size={10}
                    color={badge.color}
                    style={{ marginRight: 3 }}
                  />
                )}
                <Text
                  style={[
                    styles.statusBadgeText,
                    { color: badge.color },
                  ]}
                  numberOfLines={1}
                >
                  {badge.label}
                </Text>
              </View>
            </View>

            {/* 3. In Time Column */}
            <View style={styles.colTime}>
              <Text
                style={[
                  styles.tdTimeText,
                  isLeave && styles.italicLeaveText,
                  isHoliday && styles.italicHolidayText,
                  isWeekend && styles.italicWeekendText,
                  {
                    color: isLeave
                      ? '#3b82f6'
                      : isHoliday
                      ? '#ec4899'
                      : isWeekend
                      ? '#6366f1'
                      : isDark
                      ? '#d4d4d4'
                      : '#334155',
                  },
                ]}
                numberOfLines={1}
              >
                {inTimeDisplay}
              </Text>
            </View>

            {/* 4. Out Time Column */}
            <View style={styles.colTime}>
              {isMissedCheckout ? (
                <View style={styles.missedCheckoutTimeWrap}>
                  <Text style={[styles.tdTimeText, { color: '#ef4444' }]}>
                    --:--
                  </Text>
                  <Feather name="alert-circle" size={11} color="#ef4444" />
                </View>
              ) : (
                <Text
                  style={[
                    styles.tdTimeText,
                    isClockedIn && styles.clockedInText,
                    isLeave && styles.italicLeaveText,
                    isHoliday && styles.italicHolidayText,
                    isWeekend && styles.italicWeekendText,
                    {
                      color: isClockedIn
                        ? '#10b981'
                        : isLeave
                        ? '#3b82f6'
                        : isHoliday
                        ? '#ec4899'
                        : isWeekend
                        ? '#6366f1'
                        : isDark
                        ? '#d4d4d4'
                        : '#334155',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {outTimeDisplay}
                </Text>
              )}
            </View>

            {/* 5. Worked Duration Column */}
            <View style={styles.colDuration}>
              <Text
                style={[
                  styles.tdDurationText,
                  {
                    color: isMissedCheckout
                      ? '#ef4444'
                      : mins > 0
                      ? '#10b981'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  },
                ]}
                numberOfLines={1}
              >
                {durationDisplay}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  tableContainer: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  thCell: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  missedCheckoutRow: {
    borderLeftWidth: 3,
    borderLeftColor: '#ef4444',
  },
  colDate: {
    width: 78,
  },
  dateNumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tdDateDayNum: {
    fontSize: 12,
    fontWeight: '800',
  },
  schedulerTagDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  tdDateDayName: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
  colStatus: {
    width: 90,
  },
  statusBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  colTime: {
    flex: 1,
  },
  tdTimeText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  clockedInText: {
    fontWeight: '800',
    color: '#10b981',
  },
  italicLeaveText: {
    fontStyle: 'italic',
    fontSize: 10.5,
  },
  italicHolidayText: {
    fontStyle: 'italic',
    fontSize: 10.5,
  },
  italicWeekendText: {
    fontStyle: 'italic',
    fontSize: 10.5,
  },
  missedCheckoutTimeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  colDuration: {
    width: 62,
    alignItems: 'flex-end',
  },
  tdDurationText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
});
