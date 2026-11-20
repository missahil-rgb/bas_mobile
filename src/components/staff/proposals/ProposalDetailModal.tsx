// Breadcrumb: bas_mobile/src/components/staff/proposals/ProposalDetailModal.tsx

import React, { useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Animated,
  Linking,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { CrmProposalRequest } from '../../../services/crmProposalService';
import { downloadProposalDocument } from './proposalDownloadHelper';

interface ProposalDetailModalProps {
  visible: boolean;
  proposal: CrmProposalRequest | null;
  currentEmployeeId: string;
  apiUrl: string;
  token?: string;
  onClose: () => void;
  onSubmitDraft: (proposal: CrmProposalRequest) => void;
  onApprove: (proposal: CrmProposalRequest) => void;
  onReject: (proposal: CrmProposalRequest) => void;
}

export const ProposalDetailModal: React.FC<ProposalDetailModalProps> = ({
  visible,
  proposal,
  currentEmployeeId,
  apiUrl,
  token,
  onClose,
  onSubmitDraft,
  onApprove,
  onReject,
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

  // Extract base details and action history logs
  const { baseDetails, logs } = useMemo(() => {
    if (!proposal?.details) return { baseDetails: '', logs: [] };

    const fullString = proposal.details;
    const logIndex = fullString.indexOf('\n\n--- [');
    if (logIndex === -1) {
      return { baseDetails: fullString, logs: [] };
    }

    const base = fullString.substring(0, logIndex);
    const rawLogs = fullString.substring(logIndex);

    const parsedLogs = rawLogs
      .split('\n\n--- [')
      .filter(Boolean)
      .map((part) => {
        const [header, rest] = part.split('] ---\n');
        const [action, date] = header ? header.split(' on ') : ['Unknown', ''];
        const remarks = rest ? rest.replace(/.*Remarks:\s*/, '').trim() : '';
        return { action: action || 'Action', date: date || '', remarks };
      });

    return { baseDetails: base, logs: parsedLogs };
  }, [proposal?.details]);

  if (!proposal) return null;

  const isAssignee = currentEmployeeId && proposal.assignedToEmployeeId === currentEmployeeId;
  const isRequester = currentEmployeeId && proposal.requestedByEmployeeId === currentEmployeeId;

  const isOverdue =
    proposal.dueAt &&
    new Date(proposal.dueAt).getTime() < Date.now() &&
    (proposal.status === 'OPEN' ||
      proposal.status === 'IN_PROGRESS' ||
      proposal.status === 'REJECTED');

  const formatDateTime = (isoString?: string) => {
    if (!isoString) return '-';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleOpenAttachment = (url: string) => {
    let fullUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      const cleanApi = apiUrl.replace(/\/+$/, '');
      const cleanPath = url.startsWith('/') ? url : `/${url}`;
      fullUrl = `${cleanApi}${cleanPath}`;
    }
    Linking.openURL(fullUrl).catch(() => {
      Alert.alert('Unable to Open File', 'The attachment could not be opened on this device.');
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
              <View style={styles.requestNoBadge}>
                <Text style={styles.requestNoText}>
                  {proposal.requestNo || 'PROPOSAL REQUEST'}
                </Text>
              </View>
              <Text
                style={[
                  styles.titleText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={2}
              >
                {proposal.subject}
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
            {/* Status & Deadline Card */}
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
                  <View style={styles.statusPill}>
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color:
                            proposal.status === 'COMPLETED' || proposal.status === 'CLOSED'
                              ? '#059669'
                              : proposal.status === 'PENDING_REVIEW'
                              ? '#d97706'
                              : proposal.status === 'REJECTED'
                              ? '#dc2626'
                              : '#2563eb',
                        },
                      ]}
                    >
                      {proposal.status.replace('_', ' ')}
                    </Text>
                  </View>
                </View>

                <View style={styles.infoCardCol}>
                  <Text style={styles.sectionLabel}>DUE DATE</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Feather
                      name="calendar"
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
                      {formatDateTime(proposal.dueAt)}
                    </Text>
                  </View>
                  {isOverdue && (
                    <Text style={styles.overdueNotice}>Requires immediate attention</Text>
                  )}
                </View>
              </View>
            </View>

            {/* Related Entity Block */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={styles.sectionLabel}>RELATED RECORD</Text>
              {proposal.lead ? (
                <View style={styles.entityRow}>
                  <View
                    style={[
                      styles.entityTypeBadge,
                      { backgroundColor: isDark ? '#431407' : '#ffedd5' },
                    ]}
                  >
                    <Text style={[styles.entityTypeLabel, { color: Brand.orange }]}>
                      LEAD
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.entityPrimaryText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {proposal.lead.name || 'Unnamed Lead'}
                    </Text>
                    {proposal.lead.companyName && (
                      <Text style={styles.entitySecondaryText}>
                        {proposal.lead.companyName}
                      </Text>
                    )}
                  </View>
                </View>
              ) : proposal.opportunity ? (
                <View style={styles.entityRow}>
                  <View
                    style={[
                      styles.entityTypeBadge,
                      { backgroundColor: isDark ? '#1e1b4b' : '#ede9fe' },
                    ]}
                  >
                    <Text style={[styles.entityTypeLabel, { color: '#6366f1' }]}>
                      OPPORTUNITY
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.entityPrimaryText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {proposal.opportunity.title || 'Untitled Deal'}
                    </Text>
                    {proposal.opportunity.status && (
                      <Text style={styles.entitySecondaryText}>
                        Stage: {proposal.opportunity.status}
                      </Text>
                    )}
                  </View>
                </View>
              ) : (
                <Text style={styles.emptyText}>No linked Lead or Opportunity</Text>
              )}
            </View>

            {/* People Involved */}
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
                  <Text style={styles.sectionLabel}>REQUESTED BY</Text>
                  <View style={styles.personInline}>
                    <Feather name="user" size={13} color="#8b5cf6" />
                    <Text
                      style={[
                        styles.infoValueText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {proposal.requestedByEmployeeName || 'Requester'}
                    </Text>
                  </View>
                </View>

                <View style={styles.infoCardCol}>
                  <Text style={styles.sectionLabel}>ASSIGNED TO</Text>
                  <View style={styles.personInline}>
                    <Feather name="user-check" size={13} color="#3b82f6" />
                    <Text
                      style={[
                        styles.infoValueText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {proposal.assignedToEmployeeName || 'Unassigned'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Document Attachment */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={styles.sectionLabel}>ATTACHED PROPOSAL DOCUMENT</Text>
              {proposal.attachmentUrl ? (
                <View
                  style={[
                    styles.downloadButton,
                    {
                      backgroundColor: isDark ? '#1e293b' : '#eff6ff',
                      borderColor: isDark ? '#334155' : '#bfdbfe',
                    },
                  ]}
                >
                  <TouchableOpacity
                    style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
                    onPress={() => handleOpenAttachment(proposal.attachmentUrl!)}
                    activeOpacity={0.7}
                  >
                    <Feather name="file-text" size={18} color="#2563eb" />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.fileNameText,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {proposal.attachmentUrl.split('/').pop() || 'Draft Proposal'}
                      </Text>
                      <Text style={styles.tapToOpenText}>Tap to open / preview</Text>
                    </View>
                  </TouchableOpacity>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <TouchableOpacity
                      onPress={() => downloadProposalDocument(proposal, apiUrl, token)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      activeOpacity={0.6}
                      style={{ padding: 4 }}
                      accessibilityLabel="Download Document"
                    >
                      <Feather
                        name="download"
                        size={16}
                        color={isDark ? '#ffffff' : '#000000'}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleOpenAttachment(proposal.attachmentUrl!)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      activeOpacity={0.6}
                      style={{ padding: 4 }}
                      accessibilityLabel="Open in Browser"
                    >
                      <Feather name="external-link" size={16} color="#2563eb" />
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.noAttachmentBox}>
                  <Feather name="file" size={16} color={isDark ? '#525252' : '#94a3b8'} />
                  <Text style={styles.emptyText}>No document attached yet</Text>
                </View>
              )}
            </View>

            {/* Requirements & Details */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={styles.sectionLabel}>REQUIREMENTS & SPECIFICATIONS</Text>
              <Text
                style={[
                  styles.detailsText,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                {baseDetails || 'No details specified.'}
              </Text>
            </View>

            {/* Action History Timeline */}
            {logs.length > 0 && (
              <View
                style={[
                  styles.infoCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={styles.sectionLabel}>ACTION TIMELINE & REMARKS</Text>
                <View style={styles.timelineList}>
                  {logs.map((log, index) => {
                    const isReject = log.action.includes('REJECT');
                    const isVerify =
                      log.action.includes('APPROVED') ||
                      log.action.includes('VERIFIED') ||
                      log.action.includes('COMPLETED');

                    return (
                      <View key={index} style={styles.timelineItem}>
                        {/* Timeline Bullet */}
                        <View
                          style={[
                            styles.timelineDot,
                            {
                              backgroundColor: isReject
                                ? '#ef4444'
                                : isVerify
                                ? '#10b981'
                                : '#3b82f6',
                            },
                          ]}
                        />
                        <View style={styles.timelineContent}>
                          <View style={styles.timelineHeader}>
                            <Text
                              style={[
                                styles.timelineAction,
                                {
                                  color: isReject
                                    ? '#ef4444'
                                    : isVerify
                                    ? '#10b981'
                                    : '#3b82f6',
                                },
                              ]}
                            >
                              {log.action}
                            </Text>
                            {log.date ? (
                              <Text style={styles.timelineDate}>{log.date}</Text>
                            ) : null}
                          </View>
                          {log.remarks ? (
                            <Text
                              style={[
                                styles.timelineRemarks,
                                { color: isDark ? '#a3a3a3' : '#475569' },
                              ]}
                            >
                              {log.remarks}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
          </ScrollView>

          {/* Bottom Action Footer */}
          <View
            style={[
              styles.footer,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
              },
            ]}
          >
            {/* If Assignee and IN_PROGRESS or REJECTED */}
            {isAssignee &&
              (proposal.status === 'IN_PROGRESS' || proposal.status === 'REJECTED') && (
                <TouchableOpacity
                  style={[styles.footerBtn, styles.submitFooterBtn]}
                  onPress={() => {
                    closeWithAnimation();
                    onSubmitDraft(proposal);
                  }}
                  activeOpacity={0.8}
                >
                  <Feather name="send" size={15} color="#ffffff" />
                  <Text style={styles.footerBtnText}>Submit for Verification</Text>
                </TouchableOpacity>
              )}

            {/* If Requester and PENDING_REVIEW */}
            {isRequester && proposal.status === 'PENDING_REVIEW' && (
              <View style={styles.requesterFooterActions}>
                <TouchableOpacity
                  style={[styles.footerBtn, styles.approveFooterBtn]}
                  onPress={() => {
                    closeWithAnimation();
                    onApprove(proposal);
                  }}
                  activeOpacity={0.8}
                >
                  <Feather name="check-circle" size={15} color="#ffffff" />
                  <Text style={styles.footerBtnText}>Approve & Complete</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.footerBtn, styles.rejectFooterBtn]}
                  onPress={() => {
                    closeWithAnimation();
                    onReject(proposal);
                  }}
                  activeOpacity={0.8}
                >
                  <Feather name="alert-circle" size={15} color="#ffffff" />
                  <Text style={styles.footerBtnText}>Reject for Rework</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Default close if no pending actions */}
            {!isAssignee && !isRequester && (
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
  requestNoBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  requestNoText: {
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
  statusPill: {
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 13,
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
    gap: 10,
  },
  entityTypeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  entityTypeLabel: {
    fontSize: 9.5,
    fontWeight: '900',
  },
  entityPrimaryText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  entitySecondaryText: {
    color: '#94a3b8',
    fontSize: 11.5,
    marginTop: 1,
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 12,
    fontStyle: 'italic',
  },
  personInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  fileNameText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  tapToOpenText: {
    color: '#3b82f6',
    fontSize: 10.5,
    fontWeight: '600',
  },
  noAttachmentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  detailsText: {
    fontSize: 13,
    lineHeight: 18,
  },
  timelineList: {
    gap: 12,
    marginTop: 4,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 4,
  },
  timelineContent: {
    flex: 1,
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  timelineAction: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  timelineDate: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '500',
  },
  timelineRemarks: {
    fontSize: 12,
    lineHeight: 16,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  submitFooterBtn: {
    backgroundColor: '#2563eb',
  },
  requesterFooterActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  approveFooterBtn: {
    flex: 1,
    backgroundColor: '#059669',
  },
  rejectFooterBtn: {
    flex: 1,
    backgroundColor: '#d97706',
  },
  footerBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

