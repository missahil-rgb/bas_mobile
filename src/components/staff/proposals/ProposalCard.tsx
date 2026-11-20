// Breadcrumb: bas_mobile/src/components/staff/proposals/ProposalCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { CrmProposalRequest } from '../../../services/crmProposalService';
import { downloadProposalDocument } from './proposalDownloadHelper';

export interface ProposalCardProps {
  proposal: CrmProposalRequest;
  currentEmployeeId: string;
  apiUrl: string;
  token?: string;
  onPress: (proposal: CrmProposalRequest) => void;
  onSubmitDraft: (proposal: CrmProposalRequest) => void;
  onApprove: (proposal: CrmProposalRequest) => void;
  onReject: (proposal: CrmProposalRequest) => void;
  onDownload?: (proposal: CrmProposalRequest) => void;
}

export const ProposalCard: React.FC<ProposalCardProps> = ({
  proposal,
  currentEmployeeId,
  apiUrl,
  token,
  onPress,
  onSubmitDraft,
  onApprove,
  onReject,
  onDownload,
}) => {
  const { isDark } = useTheme();

  const isAssignee = currentEmployeeId && proposal.assignedToEmployeeId === currentEmployeeId;
  const isRequester = currentEmployeeId && proposal.requestedByEmployeeId === currentEmployeeId;

  // Overdue calculation
  const isOverdue =
    proposal.dueAt &&
    new Date(proposal.dueAt).getTime() < Date.now() &&
    (proposal.status === 'OPEN' ||
      proposal.status === 'IN_PROGRESS' ||
      proposal.status === 'REJECTED');

  const formatDueDate = (isoString?: string) => {
    if (!isoString) return '-';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  // Status badge styling
  const getStatusBadge = () => {
    switch (proposal.status) {
      case 'COMPLETED':
      case 'CLOSED':
        return {
          label: proposal.status,
          bg: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
          text: '#059669',
          border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
        };
      case 'VERIFIED':
        return {
          label: 'VERIFIED',
          bg: isDark ? 'rgba(20, 184, 166, 0.15)' : '#f0fdfa',
          text: '#0d9488',
          border: isDark ? 'rgba(20, 184, 166, 0.3)' : '#99f6e4',
        };
      case 'PENDING_REVIEW':
        return {
          label: 'AWAITING APPROVAL',
          bg: isDark ? 'rgba(245, 158, 11, 0.15)' : '#fffbeb',
          text: '#d97706',
          border: isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
        };
      case 'IN_PROGRESS':
        return {
          label: 'IN PROGRESS',
          bg: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
          text: '#2563eb',
          border: isDark ? 'rgba(59, 130, 246, 0.3)' : '#bfdbfe',
        };
      case 'REJECTED':
        return {
          label: 'REWORK REQUIRED',
          bg: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2',
          text: '#dc2626',
          border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
        };
      case 'CANCELLED':
        return {
          label: 'CANCELLED',
          bg: isDark ? 'rgba(100, 116, 139, 0.15)' : '#f8fafc',
          text: '#64748b',
          border: isDark ? 'rgba(100, 116, 139, 0.3)' : '#e2e8f0',
        };
      case 'OPEN':
      default:
        return {
          label: 'OPEN',
          bg: isDark ? 'rgba(99, 102, 241, 0.15)' : '#eef2ff',
          text: '#4f46e5',
          border: isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe',
        };
    }
  };

  const statusBadge = getStatusBadge();

  // Handle open attachment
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
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isOverdue
            ? isDark
              ? '#7f1d1d'
              : '#fecaca'
            : isDark
            ? '#262626'
            : '#e2e8f0',
        },
      ]}
      onPress={() => onPress(proposal)}
      activeOpacity={0.7}
    >
      {/* Top Meta Row */}
      <View style={styles.topRow}>
        <View style={styles.leftTagsRow}>
          {proposal.lead ? (
            <View
              style={[
                styles.entityBadge,
                {
                  backgroundColor: isDark ? 'rgba(234, 88, 12, 0.15)' : '#fff7ed',
                  borderColor: isDark ? 'rgba(234, 88, 12, 0.3)' : '#fed7aa',
                },
              ]}
            >
              <Text style={[styles.entityTagText, { color: Brand.orange }]}>LEAD</Text>
              <Text
                style={[
                  styles.entityNameText,
                  { color: isDark ? '#fdba74' : '#c2410c' },
                ]}
                numberOfLines={1}
              >
                {proposal.lead.name || 'Lead'}
              </Text>
            </View>
          ) : proposal.opportunity ? (
            <View
              style={[
                styles.entityBadge,
                {
                  backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#eef2ff',
                  borderColor: isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe',
                },
              ]}
            >
              <Text style={[styles.entityTagText, { color: '#6366f1' }]}>DEAL</Text>
              <Text
                style={[
                  styles.entityNameText,
                  { color: isDark ? '#a5b4fc' : '#4338ca' },
                ]}
                numberOfLines={1}
              >
                {proposal.opportunity.title || 'Opportunity'}
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.entityBadge,
                {
                  backgroundColor: isDark ? '#262626' : '#f1f5f9',
                  borderColor: isDark ? '#404040' : '#e2e8f0',
                },
              ]}
            >
              <Text style={[styles.entityTagText, { color: '#64748b' }]}>GENERAL</Text>
            </View>
          )}
        </View>

        {/* Status Badge */}
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: statusBadge.bg,
              borderColor: statusBadge.border,
            },
          ]}
        >
          <Text style={[styles.statusBadgeText, { color: statusBadge.text }]}>
            {statusBadge.label}
          </Text>
        </View>
      </View>

      {/* Subject */}
      <Text
        style={[
          styles.subjectText,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
        numberOfLines={2}
      >
        {proposal.subject}
      </Text>

      {/* Details Snippet */}
      {proposal.details ? (
        <Text
          style={[
            styles.detailsSnippet,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={2}
        >
          {proposal.details.split('\n\n--- [')[0]}
        </Text>
      ) : null}

      {/* Attachment Pill if available */}
      {proposal.attachmentUrl && (
        <TouchableOpacity
          style={[
            styles.attachmentPill,
            {
              backgroundColor: isDark ? '#1e293b' : '#eff6ff',
              borderColor: isDark ? '#334155' : '#bfdbfe',
            },
          ]}
          onPress={() => handleOpenAttachment(proposal.attachmentUrl!)}
          activeOpacity={0.7}
        >
          <Feather name="paperclip" size={12} color="#3b82f6" />
          <Text style={styles.attachmentText} numberOfLines={1}>
            View Draft Proposal
          </Text>
          <Feather name="external-link" size={11} color="#3b82f6" />
        </TouchableOpacity>
      )}

      {/* Footer Divider */}
      <View
        style={[
          styles.divider,
          { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
        ]}
      />

      {/* Bottom Info & Action Bar */}
      <View style={styles.bottomRow}>
        <View style={styles.metaCol}>
          {/* Assignee / Requester Row */}
          <View style={styles.personRow}>
            <Feather
              name="user"
              size={12}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.personText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {proposal.assignedToEmployeeName
                ? `Assignee: ${proposal.assignedToEmployeeName}`
                : 'Unassigned'}
            </Text>
          </View>

          {/* Due Date */}
          <View style={styles.dateRow}>
            <Feather
              name="calendar"
              size={12}
              color={isOverdue ? '#ef4444' : isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.dateText,
                {
                  color: isOverdue
                    ? '#ef4444'
                    : isDark
                    ? '#d4d4d4'
                    : '#475569',
                  fontWeight: isOverdue ? '800' : '600',
                },
              ]}
            >
              Due {formatDueDate(proposal.dueAt)}
            </Text>
            {isOverdue && (
              <View style={styles.overdueBadge}>
                <Text style={styles.overdueText}>OVERDUE</Text>
              </View>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsRow}>
          {/* Download Proposal Document Icon Button */}
          <TouchableOpacity
            style={styles.downloadIconBtn}
            onPress={(e) => {
              e.stopPropagation();
              if (onDownload) {
                onDownload(proposal);
              } else {
                downloadProposalDocument(proposal, apiUrl, token);
              }
            }}
            activeOpacity={0.6}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Download Proposal Document"
          >
            <Feather
              name="download"
              size={16}
              color={isDark ? '#ffffff' : '#000000'}
            />
          </TouchableOpacity>

          {/* ASSIGNEE ACTION: Submit for Review */}
          {isAssignee &&
            (proposal.status === 'IN_PROGRESS' || proposal.status === 'REJECTED') && (
              <TouchableOpacity
                style={[styles.actionBtn, styles.submitBtn]}
                onPress={() => onSubmitDraft(proposal)}
                activeOpacity={0.8}
              >
                <Feather name="send" size={12} color="#ffffff" />
                <Text style={styles.actionBtnText}>Submit</Text>
              </TouchableOpacity>
            )}

          {/* REQUESTER ACTIONS: Approve & Reject */}
          {isRequester && proposal.status === 'PENDING_REVIEW' && (
            <>
              <TouchableOpacity
                style={[styles.actionBtn, styles.approveBtn]}
                onPress={() => onApprove(proposal)}
                activeOpacity={0.8}
              >
                <Feather name="check" size={13} color="#ffffff" />
                <Text style={styles.actionBtnText}>Approve</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.rejectBtn]}
                onPress={() => onReject(proposal)}
                activeOpacity={0.8}
              >
                <Feather name="rotate-ccw" size={12} color="#ffffff" />
                <Text style={styles.actionBtnText}>Rework</Text>
              </TouchableOpacity>
            </>
          )}

          {/* Locked / View Only indicator */}
          {!isAssignee && !isRequester && (
            <View style={styles.viewDetailsBtn}>
              <Text
                style={[
                  styles.viewDetailsText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                View
              </Text>
              <Feather
                name="chevron-right"
                size={14}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  leftTagsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  entityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
    maxWidth: '85%',
  },
  entityTagText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  entityNameText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  subjectText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
    lineHeight: 19,
    marginBottom: 4,
  },
  detailsSnippet: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 8,
  },
  attachmentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
    marginBottom: 6,
  },
  attachmentText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3b82f6',
    maxWidth: 180,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaCol: {
    flex: 1,
    gap: 3,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  personText: {
    fontSize: 11,
    fontWeight: '500',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateText: {
    fontSize: 11.5,
  },
  overdueBadge: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  overdueText: {
    color: '#dc2626',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  downloadIconBtn: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 1,
  },
  submitBtn: {
    backgroundColor: '#2563eb',
  },
  approveBtn: {
    backgroundColor: '#059669',
  },
  rejectBtn: {
    backgroundColor: '#d97706',
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  viewDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewDetailsText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});

