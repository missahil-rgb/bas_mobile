// Breadcrumb: bas_mobile/src/components/staff/opportunities/OpportunityDetailModal.tsx

import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  CrmOpportunity,
  crmOpportunityService,
} from '../../../services/crmOpportunityService';

interface OpportunityDetailModalProps {
  visible: boolean;
  onClose: () => void;
  opportunity: CrmOpportunity | null;
  onViewHistory?: (opp: CrmOpportunity) => void;
  canEdit?: boolean;
  onEdit?: (opp: CrmOpportunity) => void;
  onCloseOpportunity?: (opp: CrmOpportunity, action: 'WON' | 'LOST') => void;
  onChangeStage?: (opp: CrmOpportunity) => void;
  onConvertToClient?: (opp: CrmOpportunity) => void;
  onDelete?: (id: string) => void;
}

export const OpportunityDetailModal: React.FC<OpportunityDetailModalProps> = ({
  visible,
  onClose,
  opportunity,
  onViewHistory,
  canEdit = false,
  onEdit,
  onCloseOpportunity,
  onChangeStage,
  onConvertToClient,
  onDelete,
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

  if (!opportunity) return null;

  const statusTheme = crmOpportunityService.getStatusTheme(opportunity.status);
  const formattedAmount = crmOpportunityService.formatCurrency(opportunity.amount);

  const clientName =
    opportunity.client?.companyName ||
    (opportunity.client
      ? `${opportunity.client.firstName || ''} ${opportunity.client.lastName || ''}`.trim()
      : '') ||
    opportunity.account?.name ||
    opportunity.lead?.companyName ||
    opportunity.lead?.name ||
    '-';

  const clientPhone =
    opportunity.client?.phoneNumber || opportunity.lead?.phoneNumber || '';
  const clientEmail =
    opportunity.client?.emailId || opportunity.lead?.emailId || '';

  const expectedDate = opportunity.expectedCloseDate
    ? new Date(opportunity.expectedCloseDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '-';

  const createdDate = opportunity.createdAt
    ? new Date(opportunity.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '-';

  const handleCall = () => {
    if (!clientPhone) return;
    Linking.openURL(`tel:${clientPhone}`).catch(() => {
      Alert.alert('Error', 'Unable to initiate phone call.');
    });
  };

  const handleEmail = () => {
    if (!clientEmail) return;
    Linking.openURL(`mailto:${clientEmail}`).catch(() => {
      Alert.alert('Error', 'Unable to open mail client.');
    });
  };

  const handleDeleteConfirm = () => {
    Alert.alert(
      'Delete Opportunity',
      'Are you sure you want to permanently delete this deal record?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            closeWithAnimation();
            onDelete?.(opportunity.id);
          },
        },
      ]
    );
  };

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
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={styles.headerIdRow}>
                <View
                  style={[
                    styles.stageBadge,
                    {
                      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#eef2ff',
                      borderColor: isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe',
                    },
                  ]}
                >
                  <Text style={styles.stageBadgeText}>
                    {opportunity.stage?.name || 'Pipeline Deal'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: statusTheme.bg,
                      borderColor: statusTheme.border,
                    },
                  ]}
                >
                  <Text style={[styles.statusText, { color: statusTheme.color }]}>
                    {statusTheme.label}
                  </Text>
                </View>
              </View>

              <Text style={[styles.sheetTitle, { color: isDark ? '#ffffff' : '#0f172a' }]} numberOfLines={2}>
                {opportunity.title}
              </Text>
              <Text style={[styles.sheetAmount, { color: isDark ? '#38bdf8' : '#0284c7' }]}>
                {formattedAmount}
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={isDark ? '#d4d4d4' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Quick Actions Bar (Only if canEdit is enabled) */}
          {canEdit && (
            <View style={[styles.quickBar, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
              {opportunity.status === 'OPEN' ? (
                <>
                  {onChangeStage && (
                    <TouchableOpacity
                      style={[styles.quickBtn, { backgroundColor: isDark ? '#1e1b4b' : '#eef2ff' }]}
                      onPress={() => {
                        closeWithAnimation();
                        onChangeStage(opportunity);
                      }}
                    >
                      <Feather name="layers" size={14} color="#6366f1" />
                      <Text style={[styles.quickBtnText, { color: '#6366f1' }]}>Move Stage</Text>
                    </TouchableOpacity>
                  )}

                  {onCloseOpportunity && (
                    <>
                      <TouchableOpacity
                        style={[styles.quickBtn, { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ecfdf5' }]}
                        onPress={() => {
                          closeWithAnimation();
                          onCloseOpportunity(opportunity, 'WON');
                        }}
                      >
                        <Feather name="check-circle" size={14} color="#10b981" />
                        <Text style={[styles.quickBtnText, { color: '#10b981' }]}>Mark Won</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.quickBtn, { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2' }]}
                        onPress={() => {
                          closeWithAnimation();
                          onCloseOpportunity(opportunity, 'LOST');
                        }}
                      >
                        <Feather name="x-circle" size={14} color="#ef4444" />
                        <Text style={[styles.quickBtnText, { color: '#ef4444' }]}>Mark Lost</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </>
              ) : opportunity.status === 'WON' && onConvertToClient ? (
                <TouchableOpacity
                  style={[
                    styles.quickBtn,
                    { backgroundColor: isDark ? 'rgba(168, 85, 247, 0.15)' : '#faf5ff', flex: 1 },
                  ]}
                  onPress={() => {
                    closeWithAnimation();
                    onConvertToClient(opportunity);
                  }}
                >
                  <Feather name="user-check" size={15} color="#a855f7" />
                  <Text style={[styles.quickBtnText, { color: '#a855f7' }]}>
                    Convert into Client Account
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}

          {/* Details Scroll Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Section 1: Financials & Pipeline */}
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
                FINANCIALS & PIPELINE
              </Text>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Deal Value</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#38bdf8' : '#0284c7', fontWeight: '800' }]}>
                  {formattedAmount}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Current Stage</Text>
                <Text style={[styles.detailValue, { color: '#6366f1', fontWeight: '800' }]}>
                  {opportunity.stage?.name || 'In Pipeline'}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Target Close Date</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {expectedDate}
                </Text>
              </View>

              {opportunity.clientType && (
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Client Type</Text>
                  <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {opportunity.clientType}
                  </Text>
                </View>
              )}

              <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Created On</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {createdDate}
                </Text>
              </View>
            </View>

            {/* Section 2: Client / Stakeholder Info */}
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
                CLIENT & STAKEHOLDER
              </Text>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Client / Entity</Text>
                <Text style={[styles.detailValue, { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' }]}>
                  {clientName}
                </Text>
              </View>

              {clientPhone ? (
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Phone</Text>
                  <TouchableOpacity onPress={handleCall} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Feather name="phone" size={12} color="#3b82f6" />
                    <Text style={[styles.detailValue, { color: '#3b82f6' }]}>{clientPhone}</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {clientEmail ? (
                <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                  <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Email</Text>
                  <TouchableOpacity onPress={handleEmail} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Feather name="mail" size={12} color="#a855f7" />
                    <Text style={[styles.detailValue, { color: '#a855f7' }]}>{clientEmail}</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>

            {/* Section 3: Closed Details if Won or Lost */}
            {(opportunity.status === 'WON' || opportunity.status === 'LOST') && (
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
                  CLOSING DETAILS
                </Text>

                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Final Status</Text>
                  <Text style={[styles.detailValue, { color: statusTheme.color, fontWeight: '800' }]}>
                    {statusTheme.label}
                  </Text>
                </View>

                {opportunity.lostReason?.name && (
                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Reason For Loss</Text>
                    <Text style={[styles.detailValue, { color: '#ef4444', fontWeight: '700' }]}>
                      {opportunity.lostReason.name}
                    </Text>
                  </View>
                )}

                {opportunity.remarks && (
                  <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                    <Text style={[styles.detailLabel, { color: isDark ? '#737373' : '#64748b' }]}>Remarks</Text>
                    <Text style={[styles.detailValue, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                      {opportunity.remarks}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Section 4: Notes / Description */}
            {opportunity.description ? (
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
                  DEAL DESCRIPTION & NOTES
                </Text>
                <Text style={[styles.notesText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  {opportunity.description}
                </Text>
              </View>
            ) : null}
          </ScrollView>

          {/* Bottom Actions Footer */}
          <View style={[styles.footer, { borderTopColor: isDark ? '#262626' : '#f1f5f9' }]}>
            {canEdit ? (
              <>
                {onDelete && (
                  <TouchableOpacity
                    style={[
                      styles.deleteBtn,
                      {
                        backgroundColor: isDark
                          ? 'rgba(239, 68, 68, 0.12)'
                          : '#fef2f2',
                      },
                    ]}
                    onPress={handleDeleteConfirm}
                  >
                    <Feather name="trash-2" size={15} color="#ef4444" />
                    <Text style={styles.deleteBtnText}>Delete</Text>
                  </TouchableOpacity>
                )}

                {onEdit && (
                  <TouchableOpacity
                    style={[styles.editBtn, { backgroundColor: Brand.orange }]}
                    onPress={() => {
                      closeWithAnimation();
                      onEdit(opportunity);
                    }}
                  >
                    <Feather name="edit-2" size={15} color="#ffffff" />
                    <Text style={styles.editBtnText}>Edit Deal</Text>
                  </TouchableOpacity>
                )}
              </>
            ) : (
              <>
                {onViewHistory && (
                  <TouchableOpacity
                    style={[
                      styles.historyFooterBtn,
                      {
                        backgroundColor: isDark
                          ? 'rgba(99, 102, 241, 0.15)'
                          : '#eef2ff',
                        borderColor: isDark
                          ? 'rgba(99, 102, 241, 0.3)'
                          : '#c7d2fe',
                      },
                    ]}
                    onPress={() => {
                      closeWithAnimation();
                      onViewHistory(opportunity);
                    }}
                    activeOpacity={0.7}
                  >
                    <Feather name="clock" size={14} color="#6366f1" />
                    <Text style={styles.historyFooterBtnText}>
                      Transfer & Activity History
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[
                    styles.closeFooterBtn,
                    {
                      backgroundColor: isDark ? '#262626' : '#f1f5f9',
                    },
                  ]}
                  onPress={closeWithAnimation}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.closeFooterBtnText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Close
                  </Text>
                </TouchableOpacity>
              </>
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
  },
  headerIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  stageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  stageBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6366f1',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
  },
  sheetAmount: {
    fontSize: 17,
    fontWeight: '900',
    marginTop: 4,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: 20,
  },
  bodyContent: {
    paddingVertical: 14,
    gap: 12,
  },
  detailSection: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  sectionHeading: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150, 150, 150, 0.1)',
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  notesText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  deleteBtnText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '700',
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 10,
  },
  editBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  historyFooterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
  },
  historyFooterBtnText: {
    color: '#6366f1',
    fontSize: 13,
    fontWeight: '700',
  },
  closeFooterBtn: {
    height: 42,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeFooterBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});

