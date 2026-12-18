import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { Appointment } from './appointmentService';
import {
  STATUS_CONFIG,
  TYPE_CONFIG,
  PRIORITY_CONFIG,
  APPOINTMENT_STATUS,
} from './appointmentConstants';

interface AppointmentDetailsModalProps {
  visible: boolean;
  appointment: Appointment | null;
  onClose: () => void;
  onEdit?: (apt: Appointment) => void;
  onCancel?: (apt: Appointment) => void;
  canEdit?: boolean;
}

export const AppointmentDetailsModal: React.FC<AppointmentDetailsModalProps> = ({
  visible,
  appointment,
  onClose,
  onEdit,
  onCancel,
  canEdit = false,
}) => {
  const { theme, isDark } = useTheme();

  if (!appointment) return null;

  const statusConfig = STATUS_CONFIG[appointment.status] || {
    label: appointment.status,
    color: '#64748b',
    bgColor: 'rgba(100, 116, 139, 0.1)',
    borderColor: 'rgba(100, 116, 139, 0.2)',
    icon: 'info',
  };

  const typeConfig = TYPE_CONFIG[appointment.type] || {
    label: appointment.type || 'General',
    color: '#64748b',
    bgColor: 'rgba(100, 116, 139, 0.1)',
  };

  const priorityConfig = PRIORITY_CONFIG[appointment.priority] || {
    label: appointment.priority || 'Medium',
    color: '#3b82f6',
    bgColor: 'rgba(59, 130, 246, 0.1)',
  };

  // Date and Time formatting
  const formatFullDate = (isoStr?: string) => {
    if (!isoStr) return 'N/A';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return isoStr;
    }
  };

  const formatTimeOnly = (isoStr?: string) => {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const formatDuration = (startIso?: string, endIso?: string) => {
    if (!startIso || !endIso) return null;
    try {
      const diffMs = new Date(endIso).getTime() - new Date(startIso).getTime();
      if (diffMs <= 0) return null;
      const mins = Math.round(diffMs / 60000);
      if (mins < 60) return `${mins}m`;
      const hrs = Math.floor(mins / 60);
      const remMins = mins % 60;
      return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
    } catch {
      return null;
    }
  };

  const isSameDay = (startIso?: string, endIso?: string) => {
    if (!startIso || !endIso) return true;
    try {
      const d1 = new Date(startIso);
      const d2 = new Date(endIso);
      return (
        d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate()
      );
    } catch {
      return true;
    }
  };

  const isEditable =
    appointment.status !== APPOINTMENT_STATUS.CONFIRMED &&
    appointment.status !== APPOINTMENT_STATUS.COMPLETED &&
    appointment.status !== APPOINTMENT_STATUS.CANCELLED;

  const isGuest = !appointment.clientId && !!appointment.guestName;
  const duration = formatDuration(appointment.startTime, appointment.endTime);
  const attendeeName =
    appointment.client?.companyName ||
    appointment.client?.name ||
    (appointment.client?.firstName
      ? `${appointment.client.firstName} ${appointment.client.lastName || ''}`.trim()
      : null) ||
    appointment.guestName ||
    'Internal / General';

  const handleOpenMeeting = async () => {
    if (!appointment.meetingLink) return;
    try {
      const supported = await Linking.canOpenURL(appointment.meetingLink);
      if (supported) {
        await Linking.openURL(appointment.meetingLink);
      } else {
        await Linking.openURL(appointment.meetingLink);
      }
    } catch (e: any) {
      if (Platform.OS === 'web') {
        window.open(appointment.meetingLink, '_blank');
      } else {
        Alert.alert('Link Error', 'Unable to open meeting link.');
      }
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />

        <View
          style={[
            styles.cardContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          {/* Header */}
          <View
            style={[
              styles.modalHeader,
              {
                borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
              },
            ]}
          >
            <View style={styles.headerLeft}>
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                Appointment Details
              </Text>
              {appointment.appointmentNo && (
                <View style={styles.refPill}>
                  <Text style={styles.refPillText}>#{appointment.appointmentNo}</Text>
                </View>
              )}
            </View>

            <TouchableOpacity style={styles.closeBtn} activeOpacity={0.7} onPress={onClose}>
              <Feather name="x" size={18} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Body */}
          <ScrollView contentContainerStyle={styles.bodyContent} showsVerticalScrollIndicator={false}>
            {/* Subject Title */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>SUBJECT</Text>
              <Text style={[styles.subjectTitle, { color: theme.text }]}>
                {appointment.title}
              </Text>
            </View>

            {/* Badges Row: Status, Type, Priority */}
            <View style={styles.badgesRow}>
              {/* Status Badge */}
              <View
                style={[
                  styles.badgePill,
                  {
                    backgroundColor: statusConfig.bgColor,
                    borderColor: statusConfig.borderColor,
                  },
                ]}
              >
                <Feather name={statusConfig.icon as any} size={11} color={statusConfig.color} />
                <Text style={[styles.badgePillText, { color: statusConfig.color }]}>
                  {statusConfig.label}
                </Text>
              </View>

              {/* Type Badge */}
              <View style={[styles.badgePill, { backgroundColor: typeConfig.bgColor }]}>
                <Feather name="tag" size={11} color={typeConfig.color} />
                <Text style={[styles.badgePillText, { color: typeConfig.color }]}>
                  {typeConfig.label}
                </Text>
              </View>

              {/* Priority Badge */}
              <View style={[styles.badgePill, { backgroundColor: priorityConfig.bgColor }]}>
                <Feather name="flag" size={11} color={priorityConfig.color} />
                <Text style={[styles.badgePillText, { color: priorityConfig.color }]}>
                  {priorityConfig.label}
                </Text>
              </View>
            </View>

            {/* Attendee Info Card */}
            <View
              style={[
                styles.attendeeCard,
                {
                  backgroundColor: isDark ? 'rgba(99, 102, 241, 0.08)' : '#eef2ff',
                  borderColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#e0e7ff',
                },
              ]}
            >
              <View style={styles.attendeeHeader}>
                <Text style={styles.attendeeCategory}>ATTENDEE</Text>
                {isGuest && (
                  <View style={styles.guestBadge}>
                    <Text style={styles.guestBadgeText}>Guest / New</Text>
                  </View>
                )}
              </View>

              <View style={styles.attendeeMainRow}>
                <View style={styles.attendeeIconWrap}>
                  <Feather name="user" size={16} color="#6366f1" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.attendeeName, { color: theme.text }]}>
                    {attendeeName}
                  </Text>
                  {isGuest && appointment.guestCompany ? (
                    <Text style={[styles.attendeeSub, { color: theme.textSecondary }]}>
                      {appointment.guestCompany}
                    </Text>
                  ) : null}
                </View>
              </View>

              {/* Guest Contact Meta */}
              {isGuest && (appointment.guestPhone || appointment.guestEmail) && (
                <View style={styles.guestMetaRow}>
                  {appointment.guestPhone ? (
                    <View style={styles.guestMetaItem}>
                      <Feather name="phone" size={11} color="#6366f1" />
                      <Text style={[styles.guestMetaText, { color: theme.textSecondary }]}>
                        {appointment.guestPhone}
                      </Text>
                    </View>
                  ) : null}

                  {appointment.guestEmail ? (
                    <View style={styles.guestMetaItem}>
                      <Feather name="mail" size={11} color="#6366f1" />
                      <Text style={[styles.guestMetaText, { color: theme.textSecondary }]}>
                        {appointment.guestEmail}
                      </Text>
                    </View>
                  ) : null}
                </View>
              )}
            </View>

            {/* Date & Time Schedule Card (Unified cleanly within the box, Date & Time stacked) */}
            <View
              style={[
                styles.scheduleCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              {/* Date Row */}
              <View style={styles.scheduleRow}>
                <View style={[styles.scheduleIconWrap, { backgroundColor: 'rgba(2, 132, 199, 0.12)' }]}>
                  <Feather name="calendar" size={15} color="#0284c7" />
                </View>
                <View style={styles.scheduleInfoCol}>
                  <Text style={[styles.scheduleLabel, { color: theme.textMuted }]}>DATE</Text>
                  <Text style={[styles.scheduleValue, { color: theme.text }]}>
                    {formatFullDate(appointment.startTime)}
                    {!isSameDay(appointment.startTime, appointment.endTime) &&
                      ` – ${formatFullDate(appointment.endTime)}`}
                  </Text>
                </View>
              </View>

              {/* Subtle Divider between Date and Time */}
              <View
                style={[
                  styles.scheduleDivider,
                  { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              />

              {/* Time Row (comes directly under the date inside the box) */}
              <View style={styles.scheduleRow}>
                <View style={[styles.scheduleIconWrap, { backgroundColor: 'rgba(234, 88, 12, 0.12)' }]}>
                  <Feather name="clock" size={15} color={Brand.darkOrange} />
                </View>
                <View style={styles.scheduleInfoCol}>
                  <Text style={[styles.scheduleLabel, { color: theme.textMuted }]}>TIME</Text>
                  <View style={styles.timeValueWrap}>
                    <Text style={[styles.scheduleValue, { color: theme.text }]}>
                      {formatTimeOnly(appointment.startTime)} – {formatTimeOnly(appointment.endTime)}
                    </Text>
                    {duration ? (
                      <View
                        style={[
                          styles.durationBadge,
                          {
                            backgroundColor: isDark
                              ? 'rgba(234, 88, 12, 0.15)'
                              : 'rgba(234, 88, 12, 0.1)',
                          },
                        ]}
                      >
                        <Text style={styles.durationBadgeText}>{duration}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </View>
            </View>

            {/* Location or Online Link */}
            {appointment.meetingLink ? (
              <TouchableOpacity
                style={styles.onlineMeetingBtn}
                activeOpacity={0.8}
                onPress={handleOpenMeeting}
              >
                <Feather name="video" size={16} color="#ffffff" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.onlineMeetingBtnTitle}>Join Online Meeting</Text>
                  <Text style={styles.onlineMeetingBtnUrl} numberOfLines={1}>
                    {appointment.meetingLink}
                  </Text>
                </View>
                <Feather name="external-link" size={14} color="#ffffff" />
              </TouchableOpacity>
            ) : appointment.location ? (
              <View
                style={[
                  styles.locationRow,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={[styles.scheduleIconWrap, { backgroundColor: 'rgba(239, 68, 68, 0.12)' }]}>
                  <Feather name="map-pin" size={15} color="#ef4444" />
                </View>
                <View style={styles.scheduleInfoCol}>
                  <Text style={[styles.scheduleLabel, { color: theme.textMuted }]}>LOCATION</Text>
                  <Text style={[styles.scheduleValue, { color: theme.text }]}>
                    {appointment.location}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Department (if available) */}
            {appointment.department?.name && (
              <View
                style={[
                  styles.deptRow,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  },
                ]}
              >
                <Feather name="grid" size={12} color={theme.textMuted} />
                <Text style={[styles.deptText, { color: theme.textSecondary }]}>
                  Department: <Text style={{ fontWeight: '700', color: theme.text }}>{appointment.department.name}</Text>
                </Text>
              </View>
            )}

            {/* Notes / Description */}
            {appointment.description || appointment.notes ? (
              <View
                style={[
                  styles.notesCard,
                  {
                    backgroundColor: isDark ? '#1c1c1c' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={[styles.sectionLabel, { color: theme.textMuted, marginBottom: 4 }]}>
                  NOTES / DESCRIPTION
                </Text>
                <Text style={[styles.notesText, { color: theme.textSecondary }]}>
                  "{appointment.description || appointment.notes}"
                </Text>
              </View>
            ) : null}
          </ScrollView>

          {/* Footer Actions */}
          <View
            style={[
              styles.modalFooter,
              {
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
                backgroundColor: isDark ? '#161616' : '#ffffff',
              },
            ]}
          >
            {canEdit && isEditable && onEdit && (
              <TouchableOpacity
                style={styles.editActionBtn}
                activeOpacity={0.8}
                onPress={() => {
                  onClose();
                  onEdit(appointment);
                }}
              >
                <Feather name="edit-2" size={13} color="#2563eb" />
                <Text style={styles.editActionBtnText}>Edit</Text>
              </TouchableOpacity>
            )}

            {appointment.status === APPOINTMENT_STATUS.SCHEDULED && onCancel && (
              <TouchableOpacity
                style={styles.cancelActionBtn}
                activeOpacity={0.8}
                onPress={() => {
                  onClose();
                  onCancel(appointment);
                }}
              >
                <Feather name="x-circle" size={13} color="#ef4444" />
                <Text style={styles.cancelActionBtnText}>Cancel Appointment</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.closeModalBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              activeOpacity={0.8}
              onPress={onClose}
            >
              <Text style={[styles.closeModalBtnText, { color: theme.text }]}>Close</Text>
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
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '85%',
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  refPill: {
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  refPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6366f1',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 10,
  },
  bodyContent: {
    padding: 18,
    gap: 14,
  },
  sectionBlock: {
    gap: 2,
  },
  sectionLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  subjectTitle: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 22,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  attendeeCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  attendeeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  attendeeCategory: {
    fontSize: 9,
    fontWeight: '800',
    color: '#6366f1',
    letterSpacing: 0.8,
  },
  guestBadge: {
    backgroundColor: primaryAlpha(0.15),
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  guestBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: Brand.darkOrange,
  },
  attendeeMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  attendeeIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attendeeName: {
    fontSize: 14,
    fontWeight: '800',
  },
  attendeeSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  guestMetaRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(99, 102, 241, 0.12)',
    flexWrap: 'wrap',
  },
  guestMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  guestMetaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  scheduleCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scheduleIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleInfoCol: {
    flex: 1,
    minWidth: 0,
  },
  scheduleLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  scheduleValue: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  scheduleDivider: {
    height: 1,
    marginVertical: 10,
    marginLeft: 46,
  },
  timeValueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  durationBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  durationBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Brand.darkOrange,
  },
  onlineMeetingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#2563eb',
    padding: 12,
    borderRadius: 14,
  },
  onlineMeetingBtnTitle: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  onlineMeetingBtnUrl: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 10,
    fontWeight: '500',
    marginTop: 1,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  deptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  deptText: {
    fontSize: 11,
  },
  notesCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  notesText: {
    fontSize: 12,
    lineHeight: 17,
    fontStyle: 'italic',
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  editActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.25)',
  },
  editActionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563eb',
  },
  cancelActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  cancelActionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ef4444',
  },
  closeModalBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  closeModalBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
});

