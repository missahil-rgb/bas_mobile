// Breadcrumb: bas_mobile/src/components/staff/activities/ActivityDetailModal.tsx

import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { CrmActivity } from '../../../services/crmActivityService';

interface ActivityDetailModalProps {
  visible: boolean;
  activity: CrmActivity | null;
  onClose: () => void;
  onComplete: (activity: CrmActivity) => void;
  onCancel: (activity: CrmActivity) => void;
}

export const ActivityDetailModal: React.FC<ActivityDetailModalProps> = ({
  visible,
  activity,
  onClose,
  onComplete,
  onCancel,
}) => {
  const { isDark } = useTheme();

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  if (!activity) return null;

  const isPending = activity.status === 'PENDING';
  const isOverdue =
    isPending &&
    activity.dueAt &&
    new Date(activity.dueAt).getTime() < Date.now();

  const formatDateTime = (isoString?: string) => {
    if (!isoString) return '-';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Drag Handle */}
          <View style={styles.dragHandleContainer}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 8 }}>
              <View style={styles.typeBadgeTop}>
                <Text style={styles.typeBadgeTopText}>
                  {activity.activityTypeName || 'CRM ACTIVITY'}
                </Text>
              </View>
              <Text
                style={[
                  styles.titleText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={2}
              >
                {activity.resolvedEntityName || 'Activity Details'}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.closeButton,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Scrollable Body */}
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Status & Priority Card */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.infoCardRow}>
                <View style={styles.infoCardCol}>
                  <Text style={styles.sectionLabel}>STATUS</Text>
                  <Text
                    style={[
                      styles.statusHighlight,
                      {
                        color:
                          activity.status === 'COMPLETED'
                            ? '#059669'
                            : activity.status === 'PENDING'
                            ? '#4f46e5'
                            : '#64748b',
                      },
                    ]}
                  >
                    {activity.status}
                  </Text>
                </View>

                <View style={styles.infoCardCol}>
                  <Text style={styles.sectionLabel}>PRIORITY</Text>
                  <Text
                    style={[
                      styles.priorityHighlight,
                      {
                        color:
                          activity.priority === 'HIGH'
                            ? '#ef4444'
                            : activity.priority === 'LOW'
                            ? '#64748b'
                            : '#d97706',
                      },
                    ]}
                  >
                    {activity.priority ? activity.priority.toUpperCase() : 'MEDIUM'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Target Record Card */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={styles.sectionLabel}>TARGET RECORD</Text>
              <View style={styles.entityRow}>
                <View
                  style={[
                    styles.entityTag,
                    {
                      backgroundColor:
                        activity.entityType === 'LEAD'
                          ? isDark
                            ? 'rgba(234, 88, 12, 0.15)'
                            : Brand.orangeBg
                          : isDark
                          ? 'rgba(99, 102, 241, 0.15)'
                          : '#eef2ff',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.entityTagText,
                      {
                        color:
                          activity.entityType === 'LEAD'
                            ? Brand.orange
                            : '#6366f1',
                      },
                    ]}
                  >
                    {activity.entityType}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.entityTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {activity.resolvedEntityName || 'Record'}
                  </Text>
                  {activity.resolvedEntitySub && (
                    <Text style={styles.entitySub}>
                      {activity.resolvedEntitySub}
                    </Text>
                  )}
                </View>
              </View>
            </View>

            {/* Timing & Scheduling Card */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.infoCardRow}>
                <View style={styles.infoCardCol}>
                  <Text style={styles.sectionLabel}>DUE / LOGGED AT</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Feather
                      name="clock"
                      size={13}
                      color={isOverdue ? '#ef4444' : isDark ? '#a3a3a3' : '#64748b'}
                    />
                    <Text
                      style={[
                        styles.infoValueText,
                        {
                          color: isOverdue
                            ? '#ef4444'
                            : isDark
                            ? '#ffffff'
                            : '#0f172a',
                          fontWeight: isOverdue ? '800' : '600',
                        },
                      ]}
                    >
                      {formatDateTime(activity.dueAt)}
                    </Text>
                  </View>
                  {isOverdue && (
                    <Text style={styles.overdueNotice}>Overdue reminder</Text>
                  )}
                </View>

                {activity.completedAt && (
                  <View style={styles.infoCardCol}>
                    <Text style={styles.sectionLabel}>COMPLETED AT</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Feather name="check-circle" size={13} color="#059669" />
                      <Text
                        style={[
                          styles.infoValueText,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {formatDateTime(activity.completedAt)}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            </View>

            {/* Performed By Card */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={styles.sectionLabel}>PERFORMED / ASSIGNED TO</Text>
              <View style={styles.personRow}>
                <Feather name="user" size={14} color="#6366f1" />
                <Text
                  style={[
                    styles.infoValueText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {activity.assignedEmployeeName || 'Assigned Employee'}
                </Text>
              </View>
            </View>

            {/* Outcome (if recorded) */}
            {activity.outcomeName && (
              <View
                style={[
                  styles.infoCard,
                  {
                    backgroundColor: isDark ? '#064e3b' : '#ecfdf5',
                    borderColor: isDark ? '#065f46' : '#a7f3d0',
                  },
                ]}
              >
                <Text style={[styles.sectionLabel, { color: '#059669' }]}>
                  ACTIVITY OUTCOME
                </Text>
                <Text style={styles.outcomeBigText}>{activity.outcomeName}</Text>
              </View>
            )}

            {/* Meeting Notes / Remarks */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={styles.sectionLabel}>MEETING / CALL NOTES</Text>
              <Text
                style={[
                  styles.notesText,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                {activity.remarks || 'No notes or description provided for this activity.'}
              </Text>
            </View>
          </ScrollView>

          {/* Action Footer */}
          <View
            style={[
              styles.footer,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
              },
            ]}
          >
            {isPending ? (
              <View style={styles.pendingActionRow}>
                <TouchableOpacity
                  style={[styles.footerBtn, styles.cancelBtn]}
                  onPress={() => {
                    closeWithAnimation();
                    onCancel(activity);
                  }}
                  activeOpacity={0.8}
                >
                  <Feather name="x" size={14} color="#ef4444" />
                  <Text style={[styles.footerBtnText, { color: '#ef4444' }]}>
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.footerBtn, styles.completeBtn]}
                  onPress={() => {
                    closeWithAnimation();
                    onComplete(activity);
                  }}
                  activeOpacity={0.8}
                >
                  <Feather name="check" size={14} color="#ffffff" />
                  <Text style={[styles.footerBtnText, { color: '#ffffff' }]}>
                    Complete
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.footerBtn,
                  {
                    backgroundColor: isDark ? '#262626' : '#f1f5f9',
                  },
                ]}
                onPress={closeWithAnimation}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.footerBtnText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Close
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  typeBadgeTop: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  typeBadgeTopText: {
    color: '#6366f1',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  titleText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    maxHeight: 520,
  },
  scrollContent: {
    padding: 20,
    gap: 12,
  },
  infoCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  infoCardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoCardCol: {
    flex: 1,
  },
  sectionLabel: {
    color: '#94a3b8',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  statusHighlight: {
    fontSize: 14,
    fontWeight: '800',
  },
  priorityHighlight: {
    fontSize: 14,
    fontWeight: '800',
  },
  infoValueText: {
    fontSize: 13,
    fontWeight: '600',
  },
  overdueNotice: {
    color: '#ef4444',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  entityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  entityTag: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  entityTagText: {
    fontSize: 9.5,
    fontWeight: '900',
  },
  entityTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  entitySub: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 1,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  outcomeBigText: {
    color: '#059669',
    fontSize: 14,
    fontWeight: '800',
  },
  notesText: {
    fontSize: 13,
    lineHeight: 19,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  pendingActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#fca5a5',
  },
  completeBtn: {
    flex: 1.8,
    backgroundColor: '#059669',
  },
  footerBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});

