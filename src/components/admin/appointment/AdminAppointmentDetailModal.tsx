// Breadcrumb: bas_mobile/src/components/admin/appointment/AdminAppointmentDetailModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
  Animated,
  PanResponder,
  Share,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  Appointment,
  adminAppointmentService,
  getAppointmentStatusTheme,
  getAppointmentPriorityTheme,
  getAppointmentTypeTheme,
  formatAppointmentDate,
  formatAppointmentTimeRange,
  getAppointmentDuration,
} from './adminAppointmentService';

export interface AdminAppointmentDetailModalProps {
  visible: boolean;
  appointment: Appointment | null;
  onClose: () => void;
  apiUrl: string;
  token: string;
  canEdit?: boolean;
  canDelete?: boolean;
  onEdit: (appointment: Appointment) => void;
  onDeleted: (id: string) => void;
}

export const AdminAppointmentDetailModal: React.FC<AdminAppointmentDetailModalProps> = ({
  visible,
  appointment,
  onClose,
  apiUrl,
  token,
  canEdit = true,
  canDelete = true,
  onEdit,
  onDeleted,
}) => {
  const { isDark } = useTheme();
  const [detailed, setDetailed] = useState<Appointment | null>(appointment);
  const [deleting, setDeleting] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const headerPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 0,
        onMoveShouldSetPanResponderCapture: (_, gestureState) => gestureState.dy > 0,
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dy > 45 || gestureState.vy > 0.3) {
            closeWithAnimation();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              bounciness: 3,
              speed: 16,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateY, {
            toValue: 0,
            bounciness: 3,
            speed: 16,
            useNativeDriver: true,
          }).start();
        },
      }),
    [translateY, closeWithAnimation]
  );

  useEffect(() => {
    setDetailed(appointment);
    if (!visible || !appointment?.id || !apiUrl || !token) return;
    let active = true;
    adminAppointmentService
      .getById(apiUrl, token, appointment.id)
      .then((fresh) => {
        if (active && fresh) setDetailed(fresh);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible, appointment, apiUrl, token]);

  const current = detailed || appointment;
  if (!current) return null;

  const statusTheme = getAppointmentStatusTheme(current.status);
  const priorityTheme = getAppointmentPriorityTheme(current.priority);
  const typeTheme = getAppointmentTypeTheme(current.type);

  const staff = current.employee;
  const staffName = staff
    ? `${staff.firstName || ''} ${staff.lastName || ''}`.trim()
    : 'Unassigned';
  const staffInitials = staffName
    ? staffName
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  const clientName = current.client?.companyName || null;
  const guestName = current.guestName || null;

  const dateStr = formatAppointmentDate(current.startTime);
  const timeRange = formatAppointmentTimeRange(current.startTime, current.endTime);
  const duration = getAppointmentDuration(current.startTime, current.endTime);

  const handleShare = async () => {
    try {
      hapticFeedback.selection();
      const content = [
        `Appointment: ${current.title}`,
        `Ref No: ${current.appointmentNo || 'N/A'}`,
        `Status: ${(current.status || '').toUpperCase()}`,
        `Type: ${typeTheme.label}`,
        `Schedule: ${dateStr} • ${timeRange}`,
        duration ? `Duration: ${duration}` : '',
        clientName ? `Client: ${clientName}` : guestName ? `Guest: ${guestName}` : '',
        `Staff: ${staffName}`,
        current.location ? `Location: ${current.location}` : '',
        current.meetingLink ? `Virtual Link: ${current.meetingLink}` : '',
        current.description ? `Notes: ${current.description}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      await Share.share({
        title: current.title,
        message: content,
      });
    } catch {}
  };

  const handleDelete = () => {
    hapticFeedback.selection();
    Alert.alert(
      'Delete Appointment',
      `Are you sure you want to permanently delete appointment "${current.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);
              await adminAppointmentService.delete(apiUrl, token, current.id);
              hapticFeedback.success();
              onDeleted(current.id);
              closeWithAnimation();
            } catch (err: any) {
              hapticFeedback.error();
              Alert.alert(
                'Delete Failed',
                err?.message || 'Could not delete appointment. Please try again.'
              );
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              transform: [{ translateY }],
              backgroundColor: isDark ? '#141414' : '#ffffff',
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Drag Handle */}
          <View style={styles.handleWrapper} {...headerPanResponder.panHandlers}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
            {...headerPanResponder.panHandlers}
          >
            <View style={{ flex: 1 }}>
              <View style={styles.headerRefRow}>
                <Text style={[styles.headerRef, { color: Brand.orange }]}>
                  {current.appointmentNo || 'APPOINTMENT'}
                </Text>
              </View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={2}
              >
                {current.title}
              </Text>
            </View>

            <View style={styles.headerRightActions}>
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                onPress={handleShare}
                activeOpacity={0.7}
              >
                <Feather
                  name="share-2"
                  size={15}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                onPress={closeWithAnimation}
                activeOpacity={0.7}
              >
                <Feather
                  name="x"
                  size={16}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
          >
            {/* Status & Priority Hero Banner */}
            <View
              style={[
                styles.heroBanner,
                {
                  backgroundColor: isDark
                    ? statusTheme.bgColorDark
                    : statusTheme.bgColorLight,
                  borderColor: isDark
                    ? statusTheme.borderColorDark
                    : statusTheme.borderColorLight,
                },
              ]}
            >
              <View style={styles.heroLeft}>
                <View
                  style={[
                    styles.heroIconBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: statusTheme.color,
                    },
                  ]}
                >
                  <Feather
                    name={statusTheme.icon}
                    size={22}
                    color={statusTheme.color}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.heroStatusLabel, { color: statusTheme.color }]}>
                    {statusTheme.label}
                  </Text>
                  <Text
                    style={[
                      styles.heroScheduleText,
                      { color: isDark ? '#e2e8f0' : '#1e293b' },
                    ]}
                  >
                    {dateStr}
                  </Text>
                  <Text
                    style={[
                      styles.heroTimeRange,
                      { color: isDark ? '#94a3b8' : '#64748b' },
                    ]}
                  >
                    {timeRange} {duration ? `(${duration})` : ''}
                  </Text>
                </View>
              </View>

              <View style={styles.heroRight}>
                <View
                  style={[
                    styles.heroPriorityBadge,
                    {
                      backgroundColor: isDark
                        ? priorityTheme.bgColorDark
                        : priorityTheme.bgColorLight,
                      borderColor: isDark
                        ? priorityTheme.borderColorDark
                        : priorityTheme.borderColorLight,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.heroPriorityText,
                      { color: priorityTheme.color },
                    ]}
                  >
                    {priorityTheme.label}
                  </Text>
                </View>
              </View>
            </View>

            {/* Schedule Details Card */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#292929' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionHeader,
                  { color: isDark ? '#94a3b8' : '#64748b' },
                ]}
              >
                APPOINTMENT OVERVIEW
              </Text>

              <View style={styles.infoRow}>
                <View style={styles.infoCol}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
                    Type
                  </Text>
                  <View style={styles.infoValueWithIcon}>
                    <Feather
                      name={typeTheme.icon}
                      size={12}
                      color="#6366f1"
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.infoValue,
                        { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' },
                      ]}
                    >
                      {typeTheme.label}
                    </Text>
                  </View>
                </View>

                <View style={styles.infoCol}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
                    Priority
                  </Text>
                  <Text
                    style={[
                      styles.infoValue,
                      { color: priorityTheme.color, fontWeight: '700' },
                    ]}
                  >
                    {priorityTheme.label}
                  </Text>
                </View>
              </View>

              {current.location ? (
                <View style={styles.detailItemRow}>
                  <Feather
                    name="map-pin"
                    size={14}
                    color={Brand.orange}
                    style={styles.detailItemIcon}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.infoLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
                      Location
                    </Text>
                    <Text
                      style={[
                        styles.infoValue,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {current.location}
                    </Text>
                  </View>
                </View>
              ) : null}

              {current.meetingLink ? (
                <View style={styles.detailItemRow}>
                  <Feather
                    name="video"
                    size={14}
                    color="#10b981"
                    style={styles.detailItemIcon}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.infoLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
                      Virtual Meeting Link
                    </Text>
                    <Text
                      style={[styles.infoValue, { color: '#3b82f6' }]}
                      numberOfLines={1}
                    >
                      {current.meetingLink}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>

            {/* Staff Assigned Section */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#292929' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionHeader,
                  { color: isDark ? '#94a3b8' : '#64748b' },
                ]}
              >
                STAFF / ORGANIZER
              </Text>

              <View style={styles.staffRow}>
                <View
                  style={[
                    styles.avatarCircle,
                    {
                      backgroundColor: isDark ? '#262626' : '#e2e8f0',
                      borderColor: Brand.orange,
                    },
                  ]}
                >
                  <Text style={[styles.avatarText, { color: Brand.orange }]}>
                    {staffInitials}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.staffNameText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {staffName}
                  </Text>
                  {staff?.designation ? (
                    <Text
                      style={[
                        styles.staffMetaText,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      {staff.designation}
                    </Text>
                  ) : null}
                  {staff?.department?.name ? (
                    <Text
                      style={[
                        styles.staffDeptText,
                        { color: isDark ? '#8c8c8c' : '#94a3b8' },
                      ]}
                    >
                      Dept: {staff.department.name}
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>

            {/* Client / Counterparty Section */}
            {(current.client || current.guestName || current.guestCompany) && (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#292929' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sectionHeader,
                    { color: isDark ? '#94a3b8' : '#64748b' },
                  ]}
                >
                  {current.client ? 'CLIENT DETAILS' : 'GUEST INFORMATION'}
                </Text>

                {current.client ? (
                  <View style={styles.clientInfoBlock}>
                    <Text
                      style={[
                        styles.clientTitle,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {current.client.companyName}
                    </Text>
                    {current.client.clientCode ? (
                      <Text
                        style={[
                          styles.clientSub,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        Code: {current.client.clientCode}
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <View style={styles.guestInfoBlock}>
                    {current.guestName ? (
                      <Text
                        style={[
                          styles.clientTitle,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {current.guestName}
                      </Text>
                    ) : null}
                    {current.guestCompany ? (
                      <Text
                        style={[
                          styles.clientSub,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        Company: {current.guestCompany}
                      </Text>
                    ) : null}
                    {current.guestPhone ? (
                      <Text
                        style={[
                          styles.clientSub,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        Phone: {current.guestPhone}
                      </Text>
                    ) : null}
                    {current.guestEmail ? (
                      <Text
                        style={[
                          styles.clientSub,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        Email: {current.guestEmail}
                      </Text>
                    ) : null}
                  </View>
                )}
              </View>
            )}

            {/* Description / Notes Section */}
            {(current.description || current.notes) && (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#292929' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sectionHeader,
                    { color: isDark ? '#94a3b8' : '#64748b' },
                  ]}
                >
                  AGENDA & NOTES
                </Text>
                <Text
                  style={[
                    styles.notesText,
                    { color: isDark ? '#e2e8f0' : '#334155' },
                  ]}
                >
                  {current.description || current.notes}
                </Text>
              </View>
            )}
          </ScrollView>

          {/* Bottom Actions Bar matching Users & Office Docs */}
          <View
            style={[
              styles.footerActionsRow,
              {
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            {canEdit && (
              <TouchableOpacity
                style={[styles.primaryActionBtn, { backgroundColor: Brand.orange }]}
                onPress={() => {
                  hapticFeedback.selection();
                  onEdit(current);
                  closeWithAnimation();
                }}
                activeOpacity={0.8}
              >
                <Feather name="edit-2" size={15} color="#ffffff" />
                <Text style={styles.primaryActionBtnText}>Edit Appointment</Text>
              </TouchableOpacity>
            )}

            {canDelete && (
              <TouchableOpacity
                style={[
                  styles.deleteActionBtn,
                  {
                    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
                    borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
                  },
                ]}
                onPress={handleDelete}
                disabled={deleting}
                activeOpacity={0.8}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#ef4444" />
                ) : (
                  <>
                    <Feather name="trash-2" size={15} color="#ef4444" />
                    <Text style={styles.deleteActionBtnText}>Delete</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  handleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerRefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  headerRef: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 12,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    maxHeight: 520,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 12,
  },
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  heroLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroIconBox: {
    width: 44,
    height: 44,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStatusLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  heroScheduleText: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  heroTimeRange: {
    fontSize: 12,
    marginTop: 1,
  },
  heroRight: {
    alignItems: 'flex-end',
  },
  heroPriorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  heroPriorityText: {
    fontSize: 10,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  sectionHeader: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 13,
  },
  infoValueWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 4,
  },
  detailItemIcon: {
    marginTop: 4,
  },
  staffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '800',
  },
  staffNameText: {
    fontSize: 14,
    fontWeight: '700',
  },
  staffMetaText: {
    fontSize: 12,
    marginTop: 1,
  },
  staffDeptText: {
    fontSize: 11,
    marginTop: 1,
  },
  clientInfoBlock: {
    gap: 2,
  },
  guestInfoBlock: {
    gap: 2,
  },
  clientTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  clientSub: {
    fontSize: 12,
  },
  notesText: {
    fontSize: 13,
    lineHeight: 18,
  },
  footerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  primaryActionBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 11,
  },
  primaryActionBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  deleteActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
  },
  deleteActionBtnText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '700',
  },
});
