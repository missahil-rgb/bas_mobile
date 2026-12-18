// Breadcrumb: bas_mobile/src/components/calendarTab/EventDetailModal.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  CalendarEventItem,
  getEventTypeInfo,
  formatEventTimeSpan,
  calendarTabService,
} from './calendarTabService';

interface EventDetailModalProps {
  visible: boolean;
  event: CalendarEventItem | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onEventDeleted?: (eventId: string) => void;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  visible,
  event,
  onClose,
  apiUrl,
  token,
  onEventDeleted,
}) => {
  const { theme, isDark } = useTheme();
  const [deleting, setDeleting] = useState(false);

  if (!event) return null;

  const startDate = event.start instanceof Date ? event.start : new Date(event.start);
  const endDate = event.end ? (event.end instanceof Date ? event.end : new Date(event.end)) : startDate;
  const timeInfo = formatEventTimeSpan(startDate, endDate, event.allDay);
  const typeInfo = getEventTypeInfo(event.type, isDark);

  const isPersonal =
    event.type === 'PERSONAL' ||
    event.id.startsWith('PERSONAL-') ||
    !!event.editable;

  const dateFormatted = startDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const handleDelete = () => {
    Alert.alert(
      'Delete Event',
      `Are you sure you want to delete "${event.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              const targetId = event.originalId || event.id;
              await calendarTabService.deletePersonalEvent(apiUrl, token, targetId);
              if (onEventDeleted) {
                onEventDeleted(event.id);
              }
              onClose();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Could not delete event.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  const handleOpenLink = (url?: string) => {
    if (!url) return;
    const finalUrl = url.startsWith('http') ? url : `https://${url}`;
    Linking.openURL(finalUrl).catch(() => {
      Alert.alert('Unable to open link', finalUrl);
    });
  };

  const meetingLink = event.meta?.meetingLink || (event as any).meetingLink;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.touchOutside}
          activeOpacity={1}
          onPress={onClose}
        />

        <View
          style={[
            styles.modalSheet,
            {
              backgroundColor: theme.card,
              borderTopColor: theme.border,
            },
          ]}
        >
          {/* Drag Handle */}
          <View style={styles.handleContainer}>
            <View style={[styles.dragHandle, { backgroundColor: theme.border }]} />
          </View>

          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <View style={styles.badgeRow}>
              <View style={[styles.typeBadge, { backgroundColor: typeInfo.bg }]}>
                <Feather
                  name={typeInfo.icon as any}
                  size={12}
                  color={typeInfo.color}
                />
                <Text style={[styles.typeBadgeText, { color: typeInfo.color }]}>
                  {typeInfo.label}
                </Text>
              </View>

              {event.meta?.isMandatory && (
                <View
                  style={[
                    styles.tagBadge,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239,68,68,0.2)'
                        : '#fee2e2',
                    },
                  ]}
                >
                  <Text style={[styles.tagBadgeText, { color: '#ef4444' }]}>
                    Mandatory
                  </Text>
                </View>
              )}
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeButton,
                { backgroundColor: theme.headerBg },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather name="x" size={18} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Content Scroll */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Title */}
            <Text style={[styles.eventTitle, { color: theme.text }]}>
              {event.title}
            </Text>

            {/* Date & Time Section */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: theme.headerBg,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={styles.infoRow}>
                <View style={styles.infoIconBox}>
                  <Feather name="calendar" size={16} color={Brand.orange} />
                </View>
                <View style={styles.infoCol}>
                  <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>
                    Date
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.text }]}>
                    {dateFormatted}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.cardDivider,
                  { backgroundColor: theme.border },
                ]}
              />

              <View style={styles.infoRow}>
                <View style={styles.infoIconBox}>
                  <Feather name="clock" size={16} color={typeInfo.color} />
                </View>
                <View style={styles.infoCol}>
                  <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>
                    Time
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.text }]}>
                    {timeInfo.timeDisplay}
                  </Text>
                </View>
              </View>
            </View>

            {/* Meta Tags (Status, Priority, Leave Type) */}
            {(event.meta?.status ||
              event.meta?.priority ||
              event.meta?.leaveType ||
              event.meta?.clientName) && (
              <View style={styles.metaRow}>
                {event.meta?.status && (
                  <View
                    style={[
                      styles.metaPill,
                      {
                        backgroundColor: isDark
                          ? 'rgba(59,130,246,0.15)'
                          : '#eff6ff',
                        borderColor: isDark
                          ? 'rgba(59,130,246,0.3)'
                          : '#bfdbfe',
                      },
                    ]}
                  >
                    <Text style={[styles.metaPillLabel, { color: theme.textSecondary }]}>
                      Status:
                    </Text>
                    <Text style={[styles.metaPillVal, { color: '#2563eb' }]}>
                      {event.meta.status}
                    </Text>
                  </View>
                )}

                {event.meta?.priority && (
                  <View
                    style={[
                      styles.metaPill,
                      {
                        backgroundColor: isDark
                          ? primaryAlpha(0.15)
                          : Brand.orangeBg,
                        borderColor: isDark
                          ? primaryAlpha(0.3)
                          : '#fed7aa',
                      },
                    ]}
                  >
                    <Text style={[styles.metaPillLabel, { color: theme.textSecondary }]}>
                      Priority:
                    </Text>
                    <Text style={[styles.metaPillVal, { color: Brand.darkOrange }]}>
                      {event.meta.priority}
                    </Text>
                  </View>
                )}

                {event.meta?.leaveType && (
                  <View
                    style={[
                      styles.metaPill,
                      {
                        backgroundColor: isDark
                          ? 'rgba(99,102,241,0.15)'
                          : '#eef2ff',
                        borderColor: isDark
                          ? 'rgba(99,102,241,0.3)'
                          : '#c7d2fe',
                      },
                    ]}
                  >
                    <Text style={[styles.metaPillLabel, { color: theme.textSecondary }]}>
                      Type:
                    </Text>
                    <Text style={[styles.metaPillVal, { color: '#4f46e5' }]}>
                      {typeof event.meta.leaveType === 'object'
                        ? (event.meta.leaveType as any).name || 'Leave'
                        : String(event.meta.leaveType)}
                    </Text>
                  </View>
                )}

                {event.meta?.clientName && (
                  <View
                    style={[
                      styles.metaPill,
                      {
                        backgroundColor: isDark
                          ? 'rgba(16,185,129,0.15)'
                          : '#ecfdf5',
                        borderColor: isDark
                          ? 'rgba(16,185,129,0.3)'
                          : '#a7f3d0',
                      },
                    ]}
                  >
                    <Text style={[styles.metaPillLabel, { color: theme.textSecondary }]}>
                      Client:
                    </Text>
                    <Text style={[styles.metaPillVal, { color: '#059669' }]}>
                      {event.meta.clientName}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Meeting Link Button */}
            {meetingLink ? (
              <TouchableOpacity
                style={[
                  styles.meetingButton,
                  {
                    backgroundColor: isDark
                      ? 'rgba(37,99,235,0.2)'
                      : '#eff6ff',
                    borderColor: '#3b82f6',
                  },
                ]}
                activeOpacity={0.8}
                onPress={() => handleOpenLink(meetingLink)}
              >
                <Feather name="video" size={16} color="#2563eb" />
                <Text style={styles.meetingButtonText}>Join Meeting / Video Call</Text>
                <Feather name="external-link" size={14} color="#2563eb" />
              </TouchableOpacity>
            ) : null}

            {/* Description / Notes */}
            {(event.description || event.meta?.description || event.meta?.notes) && (
              <View style={styles.descriptionBlock}>
                <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                  Notes & Details
                </Text>
                <View
                  style={[
                    styles.descriptionBox,
                    {
                      backgroundColor: theme.headerBg,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.descriptionText, { color: theme.text }]}>
                    {event.description ||
                      event.meta?.description ||
                      event.meta?.notes}
                  </Text>
                </View>
              </View>
            )}

            {/* Action Buttons */}
            <View style={styles.actionsContainer}>
              {isPersonal && (
                <TouchableOpacity
                  style={[
                    styles.deleteButton,
                    deleting && { opacity: 0.7 },
                  ]}
                  activeOpacity={0.8}
                  onPress={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? (
                    <ActivityIndicator size="small" color="#ef4444" />
                  ) : (
                    <>
                      <Feather name="trash-2" size={16} color="#ef4444" />
                      <Text style={styles.deleteButtonText}>Delete Event</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[
                  styles.closeActionBtn,
                  {
                    backgroundColor: isDark ? theme.border : '#e2e8f0',
                  },
                ]}
                activeOpacity={0.8}
                onPress={onClose}
              >
                <Text style={[styles.closeActionText, { color: theme.text }]}>
                  Close
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  touchOutside: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '80%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tagBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  eventTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 16,
    lineHeight: 26,
  },
  infoCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: primaryAlpha(0.1),
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 1,
  },
  cardDivider: {
    height: 1,
    marginVertical: 10,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  metaPillLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  metaPillVal: {
    fontSize: 11,
    fontWeight: '800',
  },
  meetingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  meetingButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563eb',
  },
  descriptionBlock: {
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  descriptionBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  descriptionText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
  actionsContainer: {
    marginTop: 8,
    gap: 10,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.25)',
  },
  deleteButtonText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '700',
  },
  closeActionBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeActionText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

