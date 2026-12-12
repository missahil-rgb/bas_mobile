// Breadcrumb: bas_mobile/src/components/admin/attendance/AdminAttendanceTable.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  AttendanceRecord,
  adminAttendanceService,
} from './adminAttendanceService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminAttendanceTableProps {
  records: AttendanceRecord[];
  onRowPress: (record: AttendanceRecord) => void;
  onEditPress: (record: AttendanceRecord) => void;
  showDateColumn?: boolean;
}

export const AdminAttendanceTable: React.FC<AdminAttendanceTableProps> = ({
  records,
  onRowPress,
  onEditPress,
  showDateColumn = false,
}) => {
  const { isDark } = useTheme();

  if (records.length === 0) return null;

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
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={true}
        nestedScrollEnabled={true}
      >
        <View>
          {/* Header Row */}
          <View
            style={[
              styles.headerRow,
              {
                backgroundColor: isDark ? '#1c1c1c' : '#f8fafc',
                borderBottomColor: isDark ? '#2a2a2a' : '#e2e8f0',
              },
            ]}
          >
            <View style={styles.colStaff}>
              <Text
                style={[
                  styles.thCell,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                STAFF MEMBER
              </Text>
            </View>

            {showDateColumn && (
              <View style={styles.colDate}>
                <Text
                  style={[
                    styles.thCell,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  DATE
                </Text>
              </View>
            )}

            <View style={styles.colStatus}>
              <Text
                style={[
                  styles.thCell,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                STATUS
              </Text>
            </View>

            <View style={styles.colTime}>
              <Text
                style={[
                  styles.thCell,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                IN TIME
              </Text>
            </View>

            <View style={styles.colTime}>
              <Text
                style={[
                  styles.thCell,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                OUT TIME
              </Text>
            </View>

            <View style={styles.colDuration}>
              <Text
                style={[
                  styles.thCell,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                HOURS
              </Text>
            </View>

            <View style={styles.colAction}>
              <Text
                style={[
                  styles.thCell,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                ACTION
              </Text>
            </View>
          </View>

          {/* Table Data Rows */}
          {records.map((item, index) => {
            const isAlt = index % 2 === 1;
            const statusTheme = adminAttendanceService.getStatusTheme(item.status);
            const durationStr = adminAttendanceService.calculateWorkHours(
              item.checkInTime,
              item.checkOutTime
            );

            const isClockedIn = !!(item.checkInTime && !item.checkOutTime);
            const empName = item.employee?.name || 'Staff Member';
            const empInitial = empName.charAt(0).toUpperCase();

            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.tableRow,
                  {
                    backgroundColor: isAlt
                      ? isDark
                        ? '#181818'
                        : '#fafafa'
                      : isDark
                      ? '#141414'
                      : '#ffffff',
                    borderBottomColor: isDark ? '#222222' : '#f1f5f9',
                  },
                ]}
                onPress={() => onRowPress(item)}
                activeOpacity={0.7}
              >
                {/* 1. Staff Member Column */}
                <View style={styles.colStaff}>
                  <View style={styles.staffWrapper}>
                    {item.employee?.avatar ? (
                      <Image
                        source={{ uri: item.employee.avatar }}
                        style={styles.avatarImg}
                      />
                    ) : (
                      <View
                        style={[
                          styles.avatarFallback,
                          {
                            backgroundColor: isDark
                              ? primaryAlpha(0.15)
                              : Brand.orangeBg,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.avatarText,
                            { color: Brand.orange },
                          ]}
                        >
                          {empInitial}
                        </Text>
                      </View>
                    )}
                    <View style={styles.staffTextCol}>
                      <Text
                        style={[
                          styles.tdStaffName,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {empName}
                      </Text>
                      <Text
                        style={[
                          styles.tdStaffDept,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                        numberOfLines={1}
                      >
                        {item.employee?.department || 'General'}
                        {item.employee?.employeeId
                          ? ` • ${item.employee.employeeId}`
                          : ''}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Optional Date Column */}
                {showDateColumn && (
                  <View style={styles.colDate}>
                    <Text
                      style={[
                        styles.tdDateText,
                        { color: isDark ? '#cbd5e1' : '#334155' },
                      ]}
                      numberOfLines={1}
                    >
                      {adminAttendanceService.formatDate(item.date)}
                    </Text>
                  </View>
                )}

                {/* 2. Status Badge Column */}
                <View style={styles.colStatus}>
                  <View
                    style={[
                      styles.statusBadgePill,
                      {
                        backgroundColor: isDark
                          ? statusTheme.darkBg
                          : statusTheme.bg,
                        borderColor: isDark
                          ? statusTheme.darkBorder
                          : statusTheme.border,
                      },
                    ]}
                  >
                    <Feather
                      name={statusTheme.icon as any}
                      size={10}
                      color={statusTheme.text}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.statusBadgeText,
                        { color: statusTheme.text },
                      ]}
                      numberOfLines={1}
                    >
                      {statusTheme.label}
                    </Text>
                  </View>
                </View>

                {/* 3. In Time Column */}
                <View style={styles.colTime}>
                  <Text
                    style={[
                      styles.tdTimeText,
                      {
                        color: item.checkInTime
                          ? isDark
                            ? '#34d399'
                            : '#059669'
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {adminAttendanceService.formatTime(item.checkInTime)}
                  </Text>
                </View>

                {/* 4. Out Time Column */}
                <View style={styles.colTime}>
                  <Text
                    style={[
                      styles.tdTimeText,
                      {
                        color: isClockedIn
                          ? '#3b82f6'
                          : item.checkOutTime
                          ? isDark
                            ? '#f87171'
                            : '#dc2626'
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                        fontStyle: isClockedIn ? 'italic' : 'normal',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {isClockedIn
                      ? 'Active'
                      : adminAttendanceService.formatTime(item.checkOutTime)}
                  </Text>
                </View>

                {/* 5. Worked Duration Column */}
                <View style={styles.colDuration}>
                  <Text
                    style={[
                      styles.tdDurationText,
                      {
                        color: durationStr
                          ? isDark
                            ? '#e2e8f0'
                            : '#1e293b'
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {durationStr || '--'}
                  </Text>
                </View>

                {/* 6. Quick Action Column */}
                <View style={styles.colAction}>
                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: isDark
                          ? primaryAlpha(0.12)
                          : Brand.orangeBg,
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      onEditPress(item);
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="edit-2" size={12} color={Brand.orange} />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  tableContainer: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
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
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  colStaff: {
    width: 165,
    paddingRight: 8,
  },
  staffWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarImg: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  avatarFallback: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 12,
    fontWeight: '700',
  },
  staffTextCol: {
    flex: 1,
  },
  tdStaffName: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  tdStaffDept: {
    fontSize: 10,
    marginTop: 1,
  },
  colDate: {
    width: 95,
    paddingRight: 6,
    justifyContent: 'center',
  },
  tdDateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  colStatus: {
    width: 105,
    paddingRight: 6,
  },
  statusBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  colTime: {
    width: 85,
    paddingRight: 6,
  },
  tdTimeText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  colDuration: {
    width: 75,
    paddingRight: 6,
  },
  tdDurationText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  colAction: {
    width: 45,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
