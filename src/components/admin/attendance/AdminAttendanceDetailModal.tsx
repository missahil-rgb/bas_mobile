// Breadcrumb: bas_mobile/src/components/admin/attendance/AdminAttendanceDetailModal.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  AttendanceRecord,
  adminAttendanceService,
} from './adminAttendanceService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminAttendanceDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: AttendanceRecord | null;
  onEdit: (record: AttendanceRecord) => void;
  onDelete: (record: AttendanceRecord) => void;
}

export const AdminAttendanceDetailModal: React.FC<AdminAttendanceDetailModalProps> = ({
  isOpen,
  onClose,
  record,
  onEdit,
  onDelete,
}) => {
  const { isDark } = useTheme();

  if (!isOpen || !record) return null;

  const statusTheme = adminAttendanceService.getStatusTheme(record.status);
  const modeTheme = adminAttendanceService.getModeTheme(record.attendanceMode);
  const workDuration = adminAttendanceService.calculateWorkHours(
    record.checkInTime,
    record.checkOutTime
  );

  const empName = record.employee?.name || 'Staff Member';
  const empInitial = empName.charAt(0).toUpperCase();

  const handleEdit = () => {
    hapticFeedback.selection();
    onClose();
    onEdit(record);
  };

  const handleDelete = () => {
    hapticFeedback.error();
    Alert.alert(
      'Delete Attendance Record',
      `Are you sure you want to delete the attendance log for ${empName} on ${adminAttendanceService.formatDisplayDate(
        record.date
      )}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            hapticFeedback.success();
            onClose();
            onDelete(record);
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          {/* Header */}
          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={styles.headerTitleRow}>
              <View
                style={[
                  styles.headerIconBox,
                  {
                    backgroundColor: isDark
                      ? primaryAlpha(0.15)
                      : Brand.orangeBg,
                  },
                ]}
              >
                <Feather name="file-text" size={17} color={Brand.orange} />
              </View>
              <View>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Attendance Details
                </Text>
                <Text
                  style={[
                    styles.headerSubtitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {adminAttendanceService.formatDisplayDate(record.date)}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#202020' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#e2e8f0' : '#334155'}
              />
            </TouchableOpacity>
          </View>

          {/* Body */}
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Employee Profile Card */}
            <View
              style={[
                styles.employeeCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                },
              ]}
            >
              {record.employee?.avatar ? (
                <Image
                  source={{ uri: record.employee.avatar }}
                  style={styles.empAvatar}
                />
              ) : (
                <View
                  style={[
                    styles.empAvatarFallback,
                    {
                      backgroundColor: isDark
                        ? primaryAlpha(0.2)
                        : Brand.orangeBorder,
                    },
                  ]}
                >
                  <Text style={[styles.empAvatarText, { color: Brand.orange }]}>
                    {empInitial}
                  </Text>
                </View>
              )}

              <View style={styles.empInfo}>
                <Text
                  style={[
                    styles.empName,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {empName}
                </Text>
                <Text
                  style={[
                    styles.empRole,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {record.employee?.designation || 'Staff'} •{' '}
                  {record.employee?.department || 'General'}
                </Text>
                {record.employee?.employeeId ? (
                  <Text
                    style={[
                      styles.empCode,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Employee ID: {record.employee.employeeId}
                  </Text>
                ) : null}
              </View>

              {/* Status Pill */}
              <View
                style={[
                  styles.statusPill,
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
                  size={12}
                  color={statusTheme.text}
                />
                <Text style={[styles.statusText, { color: statusTheme.text }]}>
                  {statusTheme.label}
                </Text>
              </View>
            </View>

            {/* Timings Section */}
            <Text
              style={[
                styles.sectionHeader,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Punch Information
            </Text>

            <View
              style={[
                styles.infoGrid,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.infoRow}>
                <View style={styles.infoCol}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Check In Time
                  </Text>
                  <Text
                    style={[
                      styles.infoVal,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {adminAttendanceService.formatTime(record.checkInTime)}
                  </Text>
                </View>

                <View style={styles.infoCol}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Check Out Time
                  </Text>
                  <Text
                    style={[
                      styles.infoVal,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {adminAttendanceService.formatTime(record.checkOutTime)}
                  </Text>
                </View>
              </View>

              <View style={styles.infoDivider} />

              <View style={styles.infoRow}>
                <View style={styles.infoCol}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Total Work Hours
                  </Text>
                  <Text
                    style={[
                      styles.infoVal,
                      { color: isDark ? '#38bdf8' : '#0284c7' },
                    ]}
                  >
                    {workDuration || 'In Progress / N/A'}
                  </Text>
                </View>

                <View style={styles.infoCol}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Mark Mode
                  </Text>
                  <View style={styles.modeRow}>
                    <Feather
                      name={modeTheme.icon as any}
                      size={12}
                      color={modeTheme.color}
                    />
                    <Text
                      style={[
                        styles.modeValText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {modeTheme.label}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Verification & Tech Details */}
            <Text
              style={[
                styles.sectionHeader,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Verification & Location
            </Text>

            <View
              style={[
                styles.infoGrid,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.detailItem}>
                <Text
                  style={[
                    styles.detailItemLabel,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  IP Address:
                </Text>
                <Text
                  style={[
                    styles.detailItemValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {record.ipAddress || 'Not recorded'}
                </Text>
              </View>

              {record.address ? (
                <View style={styles.detailItem}>
                  <Text
                    style={[
                      styles.detailItemLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Location Address:
                  </Text>
                  <Text
                    style={[
                      styles.detailItemValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {record.address}
                  </Text>
                </View>
              ) : null}

              {record.latitude && record.longitude ? (
                <View style={styles.detailItem}>
                  <Text
                    style={[
                      styles.detailItemLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Coordinates:
                  </Text>
                  <Text
                    style={[
                      styles.detailItemValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {record.latitude.toFixed(6)}, {record.longitude.toFixed(6)}
                  </Text>
                </View>
              ) : null}

              {record.isManualOverride ? (
                <View style={styles.detailItem}>
                  <Text
                    style={[
                      styles.detailItemLabel,
                      { color: '#f59e0b' },
                    ]}
                  >
                    Manual Override:
                  </Text>
                  <Text
                    style={[
                      styles.detailItemValue,
                      { color: '#f59e0b', fontWeight: '600' },
                    ]}
                  >
                    Yes {record.updatedByName ? `by ${record.updatedByName}` : ''}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Remarks Section */}
            {(record.remarks || record.adminRemarks) && (
              <>
                <Text
                  style={[
                    styles.sectionHeader,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Remarks & Notes
                </Text>

                <View
                  style={[
                    styles.infoGrid,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                    },
                  ]}
                >
                  {record.remarks ? (
                    <View style={styles.remarkBlock}>
                      <Text
                        style={[
                          styles.remarkLabel,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        Punch Remarks:
                      </Text>
                      <Text
                        style={[
                          styles.remarkText,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {record.remarks}
                      </Text>
                    </View>
                  ) : null}

                  {record.adminRemarks ? (
                    <View style={styles.remarkBlock}>
                      <Text
                        style={[
                          styles.remarkLabel,
                          { color: Brand.orange },
                        ]}
                      >
                        Admin Remarks:
                      </Text>
                      <Text
                        style={[
                          styles.remarkText,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {record.adminRemarks}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </>
            )}
          </ScrollView>

          {/* Footer Action Buttons */}
          <View
            style={[
              styles.footer,
              {
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            <TouchableOpacity
              onPress={handleDelete}
              style={[
                styles.deleteBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(244, 63, 94, 0.15)'
                    : '#fff1f2',
                  borderColor: isDark
                    ? 'rgba(244, 63, 94, 0.3)'
                    : '#fecdd3',
                },
              ]}
              activeOpacity={0.7}
            >
              <Feather name="trash-2" size={16} color="#f43f5e" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleEdit}
              style={[
                styles.editActionBtn,
                { backgroundColor: Brand.orange },
              ]}
              activeOpacity={0.8}
            >
              <Feather name="edit-2" size={15} color="#ffffff" />
              <Text style={styles.editActionText}>Edit Record</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    maxHeight: '88%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 24,
  },
  employeeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  empAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
  },
  empAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  empAvatarText: {
    fontSize: 18,
    fontWeight: '700',
  },
  empInfo: {
    flex: 1,
    marginRight: 8,
  },
  empName: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  empRole: {
    fontSize: 11.5,
    marginTop: 1,
  },
  empCode: {
    fontSize: 10.5,
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sectionHeader: {
    fontSize: 11.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 4,
  },
  infoGrid: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 3,
  },
  infoVal: {
    fontSize: 15,
    fontWeight: '700',
  },
  infoDivider: {
    height: 1,
    backgroundColor: 'rgba(150, 150, 150, 0.15)',
    marginVertical: 12,
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  modeValText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  detailItemLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  detailItemValue: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  remarkBlock: {
    paddingVertical: 4,
  },
  remarkLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 3,
  },
  remarkText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  deleteBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 12,
  },
  editActionText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
