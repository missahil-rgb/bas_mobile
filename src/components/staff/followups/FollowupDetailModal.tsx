// Breadcrumb: bas_mobile/src/components/staff/followups/FollowupDetailModal.tsx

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
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { CrmFollowup } from '../../../services/crmFollowupService';

interface FollowupDetailModalProps {
  visible: boolean;
  followup: CrmFollowup | null;
  onClose: () => void;
  onComplete: (followup: CrmFollowup) => void;
  onReschedule?: (followup: CrmFollowup) => void;
  onResetPhase?: (followup: CrmFollowup) => void;
  onCancel: (followup: CrmFollowup) => void;
}

export const FollowupDetailModal: React.FC<FollowupDetailModalProps> = ({
  visible,
  followup,
  onClose,
  onComplete,
  onReschedule,
  onResetPhase,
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

  if (!followup) return null;

  const isOpportunity = Boolean(followup.opportunityId);
  const isPending = followup.status === 'PENDING';
  const isNoDeadline =
    followup.dueAt &&
    new Date(followup.dueAt).getTime() > Date.now() + 180 * 24 * 60 * 60 * 1000;
  const isOverdue =
    !isNoDeadline &&
    isPending &&
    new Date(followup.dueAt).getTime() < Date.now();

  const formatDateTime = (isoString?: string) => {
    if (!isoString) return '-';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return `${d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })} at ${d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })}`;
  };

  const stageName =
    followup.outcome ||
    followup.opportunity?.stage?.name ||
    (followup.leadId ? 'Lead Phase' : 'General');

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={closeWithAnimation}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.dismissArea} activeOpacity={1} onPress={handleBackdropPress} />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Sheet Handle */}
          <View style={[styles.handle, { backgroundColor: isDark ? '#333333' : '#cbd5e1' }]} />

          {/* Header Row */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <View
                  style={[
                    styles.typeChip,
                    {
                      backgroundColor: isOpportunity
                        ? isDark
                          ? 'rgba(99, 102, 241, 0.2)'
                          : '#e0e7ff'
                        : isDark
                        ? primaryAlpha(0.2)
                        : Brand.orangeBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.typeChipText,
                      { color: isOpportunity ? '#6366f1' : Brand.darkOrange },
                    ]}
                  >
                    {isOpportunity ? 'Opportunity' : 'Lead'}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        followup.status === 'COMPLETED'
                          ? isDark
                            ? 'rgba(16, 185, 129, 0.15)'
                            : '#dcfce7'
                          : isOverdue
                          ? isDark
                            ? 'rgba(239, 68, 68, 0.18)'
                            : '#fee2e2'
                          : isDark
                          ? 'rgba(99, 102, 241, 0.15)'
                          : '#eff6ff',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      {
                        color:
                          followup.status === 'COMPLETED'
                            ? '#10b981'
                            : isOverdue
                            ? '#ef4444'
                            : '#3b82f6',
                      },
                    ]}
                  >
                    {isOverdue ? 'OVERDUE' : followup.status}
                  </Text>
                </View>
              </View>

              <Text
                style={[styles.sheetTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}
                numberOfLines={2}
              >
                {followup.contextLabel || 'Follow-up Details'}
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={isDark ? '#d4d4d4' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Details Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Overdue Alert Banner if overdue */}
            {isOverdue && (
              <View
                style={[
                  styles.overdueBanner,
                  {
                    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
                    borderColor: isDark ? '#7f1d1d' : '#fca5a5',
                  },
                ]}
              >
                <Feather name="alert-triangle" size={16} color="#ef4444" />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.overdueBannerTitle, { color: '#ef4444' }]}>
                    Follow-up Action is Overdue
                  </Text>
                  <Text style={[styles.overdueBannerText, { color: isDark ? '#fca5a5' : '#b91c1c' }]}>
                    This task was scheduled to take place prior to now. Complete it or reschedule an updated timeline.
                  </Text>
                </View>
              </View>
            )}

            {/* Section 1: Entity Information */}
            <View
              style={[
                styles.detailSection,
                {
                  backgroundColor: isDark ? '#181818' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={[styles.sectionHeading, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                TARGET RECORD
              </Text>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                  Related To
                </Text>
                <Text
                  style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' }]}
                >
                  {followup.contextLabel}
                </Text>
              </View>

              {followup.lead?.companyName && (
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                    Company
                  </Text>
                  <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {followup.lead.companyName}
                  </Text>
                </View>
              )}

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                  Stage / Phase
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {followup.opportunity?.stage?.order ? (
                    <Text style={{ fontSize: 11, fontWeight: '800', color: '#6366f1' }}>
                      Step {followup.opportunity.stage.order}:
                    </Text>
                  ) : null}
                  <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {stageName}
                  </Text>
                </View>
              </View>

              {followup.assignedEmployeeName ? (
                <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                  <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                    Assigned To
                  </Text>
                  <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {followup.assignedEmployeeName}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Section 2: Timing Schedule */}
            <View
              style={[
                styles.detailSection,
                {
                  backgroundColor: isDark ? '#181818' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={[styles.sectionHeading, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                TIMELINE & DUE DATES
              </Text>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                  Due Date
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    {
                      color: isOverdue ? '#ef4444' : isDark ? '#ffffff' : '#0f172a',
                      fontWeight: isOverdue ? '800' : '600',
                    },
                  ]}
                >
                  {isNoDeadline ? 'Ongoing (No strict deadline)' : formatDateTime(followup.dueAt)}
                </Text>
              </View>

              {followup.completedAt && (
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                    Completed At
                  </Text>
                  <Text style={[styles.detailValue, { color: '#10b981', fontWeight: '700' }]}>
                    {formatDateTime(followup.completedAt)}
                  </Text>
                </View>
              )}

              {followup.createdAt && (
                <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                  <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                    Created On
                  </Text>
                  <Text style={[styles.detailValue, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                    {formatDateTime(followup.createdAt)}
                  </Text>
                </View>
              )}
            </View>

            {/* Section 3: Notes & Objective */}
            {followup.remarks ? (
              <View
                style={[
                  styles.detailSection,
                  {
                    backgroundColor: isDark ? '#181818' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={[styles.sectionHeading, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  REMARKS & MEETING NOTES
                </Text>
                <Text style={[styles.notesText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  {followup.remarks}
                </Text>
              </View>
            ) : null}
          </ScrollView>

          {/* Action Footer for PENDING tasks */}
          {isPending ? (
            <View style={[styles.footer, { borderTopColor: isDark ? '#262626' : '#f1f5f9' }]}>
              <TouchableOpacity
                style={[
                  styles.completeBtn,
                  { backgroundColor: '#059669' },
                ]}
                onPress={() => {
                  closeWithAnimation();
                  onComplete(followup);
                }}
              >
                <Feather name="check-circle" size={15} color="#ffffff" />
                <Text style={styles.btnTextWhite}>Complete Task</Text>
              </TouchableOpacity>

              {onResetPhase ? (
                <TouchableOpacity
                  style={[
                    styles.rescheduleBtn,
                    {
                      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#e0e7ff',
                      borderColor: isDark ? '#6366f1' : '#818cf8',
                    },
                  ]}
                  onPress={() => {
                    closeWithAnimation();
                    onResetPhase(followup);
                  }}
                >
                  <Feather name="repeat" size={14} color={isDark ? '#a5b4fc' : '#4f46e5'} />
                  <Text style={[styles.btnText, { color: isDark ? '#a5b4fc' : '#4f46e5' }]}>
                    Repeat Phase
                  </Text>
                </TouchableOpacity>
              ) : onReschedule ? (
                <TouchableOpacity
                  style={[
                    styles.rescheduleBtn,
                    {
                      backgroundColor: isDark ? '#1e293b' : '#eff6ff',
                      borderColor: isDark ? '#3b82f6' : '#bfdbfe',
                    },
                  ]}
                  onPress={() => {
                    closeWithAnimation();
                    onReschedule(followup);
                  }}
                >
                  <Feather name="clock" size={14} color="#3b82f6" />
                  <Text style={[styles.btnText, { color: '#3b82f6' }]}>Reschedule</Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  {
                    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
                    borderColor: isDark ? '#7f1d1d' : '#fca5a5',
                  },
                ]}
                onPress={() => {
                  closeWithAnimation();
                  onCancel(followup);
                }}
              >
                <Feather name="x-circle" size={14} color="#ef4444" />
                <Text style={[styles.btnText, { color: '#ef4444' }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={[styles.footer, { borderTopColor: isDark ? '#262626' : '#f1f5f9' }]}>
              <TouchableOpacity
                style={[
                  styles.dismissBtn,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                onPress={closeWithAnimation}
              >
                <Text style={[styles.btnText, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                  Dismiss
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
    overflow: 'hidden',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  typeChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeChipText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 21,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 20,
  },
  bodyContent: {
    paddingVertical: 14,
    gap: 14,
  },
  overdueBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  overdueBannerTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 2,
  },
  overdueBannerText: {
    fontSize: 11,
    lineHeight: 15,
  },
  detailSection: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  sectionHeading: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150, 150, 150, 0.15)',
    gap: 10,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  notesText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  completeBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    borderRadius: 10,
    gap: 6,
  },
  rescheduleBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    gap: 5,
  },
  cancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  dismissBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnTextWhite: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  btnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});

