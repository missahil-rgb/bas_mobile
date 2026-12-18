// Breadcrumb: bas_mobile/src/components/admin/attendance/AdminAttendanceCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Feather, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  AttendanceRecord,
  adminAttendanceService,
} from './adminAttendanceService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminAttendanceCardProps {
  record: AttendanceRecord;
  onPress: () => void;
  onEdit: () => void;
  onDelete?: () => void;
}

export const AdminAttendanceCard: React.FC<AdminAttendanceCardProps> = ({
  record,
  onPress,
  onEdit,
}) => {
  const { isDark } = useTheme();

  const statusTheme = adminAttendanceService.getStatusTheme(record.status);
  const modeTheme = adminAttendanceService.getModeTheme(record.attendanceMode);
  const workHours = adminAttendanceService.calculateWorkHours(
    record.checkInTime,
    record.checkOutTime
  );

  const empName = record.employee?.name || 'Staff Member';
  const empInitial = empName.charAt(0).toUpperCase();

  const handleEditPress = () => {
    hapticFeedback.selection();
    onEdit();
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
      onPress={onPress}
      activeOpacity={0.75}
    >
      {/* Top Section: Avatar + Name/Dept + Status Badge */}
      <View style={styles.topRow}>
        <View style={styles.leftStaff}>
          {record.employee?.avatar ? (
            <Image
              source={{ uri: record.employee.avatar }}
              style={styles.avatarImg}
            />
          ) : (
            <View
              style={[
                styles.avatarFallback,
                {
                  backgroundColor: isDark
                    ? primaryAlpha(0.18)
                    : Brand.orangeBorder,
                },
              ]}
            >
              <Text style={[styles.avatarText, { color: Brand.orange }]}>
                {empInitial}
              </Text>
            </View>
          )}

          <View style={styles.staffDetails}>
            <Text
              style={[
                styles.staffName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {empName}
            </Text>
            <View style={styles.metaRow}>
              {record.employee?.employeeId ? (
                <Text
                  style={[
                    styles.staffCode,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {record.employee.employeeId} •{' '}
                </Text>
              ) : null}
              <Text
                style={[
                  styles.staffDept,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
                numberOfLines={1}
              >
                {record.employee?.department || 'General'}
              </Text>
            </View>
          </View>
        </View>

        {/* Status Badge */}
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: isDark ? statusTheme.darkBg : statusTheme.bg,
              borderColor: isDark ? statusTheme.darkBorder : statusTheme.border,
            },
          ]}
        >
          <Feather
            name={statusTheme.icon as any}
            size={11}
            color={statusTheme.text}
          />
          <Text style={[styles.statusText, { color: statusTheme.text }]}>
            {statusTheme.label}
          </Text>
        </View>
      </View>

      {/* Punch Timings & Work Duration Row */}
      <View
        style={[
          styles.timingsBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Check In */}
        <View style={styles.timeCol}>
          <View style={styles.timeLabelRow}>
            <Feather name="log-in" size={11} color="#10b981" />
            <Text
              style={[
                styles.timeLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              IN
            </Text>
          </View>
          <Text
            style={[
              styles.timeVal,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {adminAttendanceService.formatTime(record.checkInTime)}
          </Text>
        </View>

        {/* Divider */}
        <View
          style={[
            styles.timeDivider,
            { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
          ]}
        />

        {/* Check Out */}
        <View style={styles.timeCol}>
          <View style={styles.timeLabelRow}>
            <Feather name="log-out" size={11} color="#f43f5e" />
            <Text
              style={[
                styles.timeLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              OUT
            </Text>
          </View>
          <Text
            style={[
              styles.timeVal,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {adminAttendanceService.formatTime(record.checkOutTime)}
          </Text>
        </View>

        {/* Duration / Hours Worked */}
        {workHours ? (
          <>
            <View
              style={[
                styles.timeDivider,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
            <View style={styles.timeCol}>
              <View style={styles.timeLabelRow}>
                <Feather name="clock" size={11} color="#6366f1" />
                <Text
                  style={[
                    styles.timeLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  HOURS
                </Text>
              </View>
              <Text
                style={[
                  styles.timeVal,
                  { color: isDark ? '#818cf8' : '#4f46e5' },
                ]}
              >
                {workHours}
              </Text>
            </View>
          </>
        ) : null}
      </View>

      {/* Footer Info: Attendance Mode / Location & Action Button */}
      <View style={styles.footerRow}>
        <View style={styles.footerLeft}>
          {/* Mode Pill */}
          <View
            style={[
              styles.modePill,
              {
                backgroundColor: isDark ? '#202020' : '#f1f5f9',
                borderColor: isDark ? '#333333' : '#e2e8f0',
              },
            ]}
          >
            <Feather
              name={modeTheme.icon as any}
              size={10}
              color={modeTheme.color}
            />
            <Text
              style={[
                styles.modeText,
                { color: isDark ? '#d4d4d4' : '#475569' },
              ]}
            >
              {modeTheme.label}
            </Text>
          </View>

          {/* Location or IP hint */}
          {record.ipAddress ? (
            <Text
              style={[
                styles.ipText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
              numberOfLines={1}
            >
              {record.ipAddress}
            </Text>
          ) : null}
        </View>

        {/* Quick Edit Action Button */}
        <TouchableOpacity
          onPress={handleEditPress}
          style={[
            styles.editBtn,
            {
              backgroundColor: isDark ? '#202020' : '#f8fafc',
              borderColor: isDark ? '#333333' : '#e2e8f0',
            },
          ]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="edit-2" size={12} color={Brand.orange} />
          <Text style={[styles.editBtnText, { color: Brand.orange }]}>
            Edit
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  leftStaff: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  avatarImg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 10,
  },
  avatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
  },
  staffDetails: {
    flex: 1,
  },
  staffName: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  staffCode: {
    fontSize: 11,
    fontWeight: '500',
  },
  staffDept: {
    fontSize: 11,
    fontWeight: '500',
    flexShrink: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  timingsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  timeCol: {
    alignItems: 'center',
    flex: 1,
  },
  timeLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  timeLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  timeVal: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  timeDivider: {
    width: 1,
    height: 22,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  modeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  ipText: {
    fontSize: 10.5,
    fontWeight: '500',
    flexShrink: 1,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  editBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
