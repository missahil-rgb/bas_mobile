// Breadcrumb: bas_mobile/src/components/admin/memo/AdminMemoDetailModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  TextInput,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { downloadMemoAttachment } from '../../staff/memo/memoDownloadHelper';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminMemoRecord,
  adminMemoService,
  formatMemoCurrency,
  formatMemoDate,
  getMemoClientDisplay,
  getMemoPersonName,
  getMemoPriorityTheme,
  getMemoStatusTheme,
} from './adminMemoService';

export interface AdminMemoDetailModalProps {
  visible: boolean;
  memo: AdminMemoRecord | null;
  apiUrl: string;
  token: string;
  canEdit?: boolean;
  canComplete?: boolean;
  canCancel?: boolean;
  canTransfer?: boolean;
  downloadingReceipt?: boolean;
  onClose: () => void;
  onEdit: (memo: AdminMemoRecord) => void;
  onTransfer: (memo: AdminMemoRecord) => void;
  onDownloadReceipt?: (memo: AdminMemoRecord) => void;
  onMutated: () => void;
}

export const AdminMemoDetailModal: React.FC<AdminMemoDetailModalProps> = ({
  visible,
  memo,
  apiUrl,
  token,
  canEdit = true,
  canComplete = true,
  canCancel = true,
  canTransfer = true,
  downloadingReceipt = false,
  onClose,
  onEdit,
  onTransfer,
  onDownloadReceipt,
  onMutated,
}) => {
  const { isDark } = useTheme();
  const [updating, setUpdating] = useState(false);
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [downloadingIdx, setDownloadingIdx] = useState<number | null>(null);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  useEffect(() => {
    if (visible) {
      setShowCancelForm(false);
      setCancelReason('');
    }
  }, [visible, memo?.id]);

  if (!memo) return null;

  const clientName = getMemoClientDisplay(memo);
  const statusTheme = getMemoStatusTheme(memo.status, memo.dueDate);
  const priorityTheme = getMemoPriorityTheme(memo.priority);
  const phone = memo.client?.phoneNumber || memo.clientContact;
  const email = memo.client?.emailId;
  const fees = Number(memo.tentativeFees || 0);
  const adv = Number(memo.advance || 0);
  const balance = Math.max(0, fees - adv);
  const stUpper = (memo.status || '').toUpperCase();
  const isFinal = stUpper === 'COMPLETED' || stUpper === 'CANCELLED';

  const handleStatusChange = async (
    nextStatus: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
  ) => {
    if (nextStatus === 'COMPLETED') {
      const incompleteFms = (memo.fmsInstances || []).find(
        (f) =>
          !['COMPLETED', 'CANCELLED', 'ARCHIVED'].includes(
            String(f.status || '').toUpperCase()
          )
      );
      if (incompleteFms) {
        Alert.alert(
          'Linked Workflows Active',
          'Cannot mark Memo as Completed until all linked FMS workflows are finished or cancelled.'
        );
        return;
      }
    }

    const timeNow = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const dateNow = new Date().toLocaleDateString();
    const statusLog = `[Status Changed to ${nextStatus.replace(
      '_',
      ' '
    )}] on ${dateNow} at ${timeNow}`;
    const updatedNotes = memo.systemNotes
      ? `${memo.systemNotes}\n${statusLog}`
      : statusLog;

    setUpdating(true);
    try {
      if (nextStatus === 'COMPLETED') {
        await adminMemoService.completeMemo(
          apiUrl,
          token,
          memo.id,
          updatedNotes
        );
      } else {
        await adminMemoService.updateMemo(apiUrl, token, memo.id, {
          status: nextStatus,
          systemNotes: updatedNotes,
        });
      }
      hapticFeedback.success();
      onMutated();
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Update Failed',
        err?.message || 'Unable to update memo status.'
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmCancel = async () => {
    const timeNow = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const dateNow = new Date().toLocaleDateString();
    const cancelLog = `[Memo Cancelled] on ${dateNow} at ${timeNow}. Reason: ${
      cancelReason.trim() || 'No reason provided'
    }`;
    const updatedNotes = memo.systemNotes
      ? `${memo.systemNotes}\n${cancelLog}`
      : cancelLog;

    setUpdating(true);
    try {
      await adminMemoService.cancelMemo(apiUrl, token, memo.id, updatedNotes);
      hapticFeedback.success();
      onMutated();
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Cancellation Failed',
        err?.message || 'Unable to cancel memo.'
      );
    } finally {
      setUpdating(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.handleZone}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={styles.headerLeft}>
              <View style={styles.badgesRow}>
                <View
                  style={[
                    styles.memoNoPill,
                    { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                  ]}
                >
                  <Text
                    style={[
                      styles.memoNoText,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                  >
                    #{memo.memoNo || 'MEMO'}
                  </Text>
                </View>

                <View
                  style={[
                    styles.badgePill,
                    {
                      backgroundColor: statusTheme.bg,
                      borderColor: statusTheme.border,
                    },
                  ]}
                >
                  <Feather
                    name={statusTheme.icon}
                    size={10}
                    color={statusTheme.color}
                  />
                  <Text
                    style={[styles.badgeText, { color: statusTheme.color }]}
                  >
                    {statusTheme.label}
                  </Text>
                </View>

                {memo.priority ? (
                  <View
                    style={[
                      styles.badgePill,
                      {
                        backgroundColor: priorityTheme.bg,
                        borderColor: priorityTheme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        { color: priorityTheme.color },
                      ]}
                    >
                      {priorityTheme.label}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text
                style={[
                  styles.title,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {clientName}
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {memo.workType}
                {memo.department?.name ? ` • ${memo.department.name}` : ''}
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Quick Actions */}
            <View style={styles.quickActionRow}>
              {phone ? (
                <TouchableOpacity
                  style={[
                    styles.quickBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.14)'
                        : '#ecfdf5',
                      borderColor: isDark
                        ? 'rgba(16, 185, 129, 0.3)'
                        : '#a7f3d0',
                    },
                  ]}
                  onPress={() => Linking.openURL(`tel:${phone}`).catch(() => {})}
                >
                  <Feather name="phone" size={14} color="#10b981" />
                  <Text style={[styles.quickBtnText, { color: '#10b981' }]}>
                    Call Client
                  </Text>
                </TouchableOpacity>
              ) : null}

              {email ? (
                <TouchableOpacity
                  style={[
                    styles.quickBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(59, 130, 246, 0.14)'
                        : '#eff6ff',
                      borderColor: isDark
                        ? 'rgba(59, 130, 246, 0.3)'
                        : '#bfdbfe',
                    },
                  ]}
                  onPress={() => Linking.openURL(`mailto:${email}`).catch(() => {})}
                >
                  <Feather name="mail" size={14} color="#3b82f6" />
                  <Text style={[styles.quickBtnText, { color: '#3b82f6' }]}>
                    Email
                  </Text>
                </TouchableOpacity>
              ) : null}

              {canTransfer && !isFinal ? (
                <TouchableOpacity
                  style={[
                    styles.quickBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(99, 102, 241, 0.14)'
                        : '#eef2ff',
                      borderColor: isDark
                        ? 'rgba(99, 102, 241, 0.3)'
                        : '#c7d2fe',
                    },
                  ]}
                  onPress={() => {
                    closeWithAnimation();
                    onTransfer(memo);
                  }}
                >
                  <Feather name="share-2" size={14} color="#6366f1" />
                  <Text style={[styles.quickBtnText, { color: '#6366f1' }]}>
                    Transfer FMS
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Financials Grid */}
            <View style={styles.feeRow}>
              <View
                style={[
                  styles.feeCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={styles.feeLabel}>Tentative Fees</Text>
                <Text
                  style={[
                    styles.feeVal,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {formatMemoCurrency(fees)}
                </Text>
              </View>
              <View
                style={[
                  styles.feeCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={styles.feeLabel}>Advance</Text>
                <Text style={[styles.feeVal, { color: '#10b981' }]}>
                  {formatMemoCurrency(adv)}
                </Text>
              </View>
              <View
                style={[
                  styles.feeCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={styles.feeLabel}>Balance</Text>
                <Text style={[styles.feeVal, { color: Brand.orange }]}>
                  {formatMemoCurrency(balance)}
                </Text>
              </View>
            </View>

            {/* Work Scope & Client Meta */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={styles.sectionTitle}>SCOPE & SCHEDULE</Text>
              {memo.description ? (
                <Text
                  style={[
                    styles.descBody,
                    { color: isDark ? '#f5f5f5' : '#1e293b' },
                  ]}
                >
                  {memo.description}
                </Text>
              ) : null}

              <InfoRow
                icon="calendar"
                label="Target Date"
                value={formatMemoDate(memo.dueDate)}
                isDark={isDark}
              />
              <InfoRow
                icon="credit-card"
                label="Payment Mode"
                value={memo.paymentMode || 'CASH'}
                isDark={isDark}
              />
              <InfoRow
                icon="folder"
                label="File Number"
                value={memo.fileNo || memo.client?.fileNo || 'Not assigned'}
                isDark={isDark}
              />
              {memo.specialNotes ? (
                <InfoRow
                  icon="alert-circle"
                  label="Special Notes"
                  value={memo.specialNotes}
                  isDark={isDark}
                />
              ) : null}
            </View>

            {/* Staff Allocation */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={styles.sectionTitle}>STAFF ALLOCATION</Text>
              <InfoRow
                icon="user-check"
                label="Primary In-Charge"
                value={getMemoPersonName(memo.primaryInCharge) || 'Unassigned'}
                isDark={isDark}
              />
              <InfoRow
                icon="users"
                label="Secondary In-Charge"
                value={getMemoPersonName(memo.secondaryInCharge) || 'None'}
                isDark={isDark}
              />
              <InfoRow
                icon="user"
                label="Assigned CRM"
                value={getMemoPersonName(memo.assignedCrm) || 'None'}
                isDark={isDark}
              />
              <InfoRow
                icon="user"
                label="Assigned PC"
                value={getMemoPersonName(memo.assignedPc) || 'None'}
                isDark={isDark}
              />
            </View>

            {/* Linked FMS Workflows */}
            {(memo.fmsInstances && memo.fmsInstances.length > 0) ||
            (memo.fmsNames && memo.fmsNames.length > 0) ? (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={styles.sectionTitle}>LINKED FMS WORKFLOWS</Text>
                {(memo.fmsInstances || []).map((inst) => (
                  <View key={inst.id} style={styles.fmsChip}>
                    <Feather name="git-commit" size={12} color="#6366f1" />
                    <Text
                      style={[
                        styles.fmsChipName,
                        { color: isDark ? '#e5e5e5' : '#0f172a' },
                      ]}
                    >
                      {inst.name}
                    </Text>
                    <Text style={styles.fmsChipStatus}>
                      {inst.status || 'ACTIVE'}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {/* Attachments */}
            {memo.attachments && memo.attachments.length > 0 ? (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={styles.sectionTitle}>
                  ATTACHMENTS ({memo.attachments.length})
                </Text>
                {memo.attachments.map((att, idx) => {
                  const name = att.split('/').pop() || `Document ${idx + 1}`;
                  const isDownloading = downloadingIdx === idx;
                  return (
                    <TouchableOpacity
                      key={idx}
                      disabled={downloadingIdx !== null}
                      style={[
                        styles.attachBtn,
                        {
                          backgroundColor: isDark ? '#1b1b1b' : '#ffffff',
                          borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                        },
                      ]}
                      onPress={async () => {
                        hapticFeedback.selection();
                        setDownloadingIdx(idx);
                        try {
                          await downloadMemoAttachment(att, apiUrl, token, name);
                        } finally {
                          setDownloadingIdx(null);
                        }
                      }}
                    >
                      {isDownloading ? (
                        <ActivityIndicator size="small" color={Brand.orange} />
                      ) : (
                        <Feather name="download" size={14} color={Brand.orange} />
                      )}
                      <Text
                        style={[
                          styles.attachName,
                          { color: isDark ? '#f5f5f5' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}

            {/* System Audit Notes */}
            {memo.systemNotes ? (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={styles.sectionTitle}>AUDIT LOG</Text>
                <Text
                  style={[
                    styles.auditText,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  {memo.systemNotes}
                </Text>
              </View>
            ) : null}

            {/* Status Update / Cancel inline panel */}
            {canComplete && !isFinal ? (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={styles.sectionTitle}>QUICK STATUS ACTIONS</Text>
                <View style={styles.statusRow}>
                  {stUpper !== 'IN_PROGRESS' ? (
                    <TouchableOpacity
                      disabled={updating}
                      style={[
                        styles.statusActionBtn,
                        {
                          backgroundColor: 'rgba(59, 130, 246, 0.14)',
                          borderColor: 'rgba(59, 130, 246, 0.3)',
                        },
                      ]}
                      onPress={() => handleStatusChange('IN_PROGRESS')}
                    >
                      <Text
                        style={[
                          styles.statusActionText,
                          { color: '#3b82f6' },
                        ]}
                      >
                        In Progress
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  <TouchableOpacity
                    disabled={updating}
                    style={[
                      styles.statusActionBtn,
                      {
                        backgroundColor: 'rgba(16, 185, 129, 0.14)',
                        borderColor: 'rgba(16, 185, 129, 0.3)',
                      },
                    ]}
                    onPress={() => handleStatusChange('COMPLETED')}
                  >
                    <Text
                      style={[
                        styles.statusActionText,
                        { color: '#10b981' },
                      ]}
                    >
                      Mark Completed
                    </Text>
                  </TouchableOpacity>
                </View>

                {showCancelForm ? (
                  <View style={styles.cancelFormBox}>
                    <TextInput
                      value={cancelReason}
                      onChangeText={setCancelReason}
                      placeholder="Cancellation reason (optional)..."
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      style={[
                        styles.cancelInput,
                        {
                          backgroundColor: isDark ? '#1e1e1e' : '#ffffff',
                          borderColor: '#ef4444',
                          color: isDark ? '#ffffff' : '#0f172a',
                        },
                      ]}
                    />
                    <View style={styles.cancelConfirmRow}>
                      <TouchableOpacity
                        style={styles.cancelAbortBtn}
                        onPress={() => setShowCancelForm(false)}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: isDark ? '#d4d4d4' : '#475569',
                          }}
                        >
                          Back
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.cancelSubmitBtn}
                        onPress={handleConfirmCancel}
                        disabled={updating}
                      >
                        {updating ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <Text style={styles.cancelSubmitText}>
                            Confirm Cancellation
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}
          </ScrollView>

          {/* Footer */}
          <View
            style={[
              styles.footer,
              {
                backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            {canCancel && !isFinal ? (
              <TouchableOpacity
                style={[
                  styles.cancelMemoBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.14)'
                      : '#fef2f2',
                    borderColor: 'rgba(239, 68, 68, 0.35)',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setShowCancelForm((prev) => !prev);
                }}
              >
                <Feather name="x-circle" size={15} color="#ef4444" />
                <Text style={styles.cancelMemoText}>Cancel</Text>
              </TouchableOpacity>
            ) : null}

            {canEdit && !isFinal ? (
              <TouchableOpacity
                style={styles.editPrimaryBtn}
                onPress={() => {
                  hapticFeedback.selection();
                  closeWithAnimation();
                  onEdit(memo);
                }}
              >
                <Feather name="edit-2" size={15} color="#ffffff" />
                <Text style={styles.editPrimaryText}>Edit Memo</Text>
              </TouchableOpacity>
            ) : stUpper === 'COMPLETED' && onDownloadReceipt ? (
              <>
                <TouchableOpacity
                  style={[
                    styles.secondaryCloseBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                  onPress={closeWithAnimation}
                >
                  <Text
                    style={[
                      styles.secondaryCloseText,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                  >
                    Close
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.downloadReceiptBtn,
                    downloadingReceipt && { opacity: 0.7 },
                  ]}
                  disabled={downloadingReceipt}
                  onPress={() => {
                    hapticFeedback.selection();
                    onDownloadReceipt(memo);
                  }}
                >
                  {downloadingReceipt ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather name="download" size={15} color="#ffffff" />
                      <Text style={styles.editPrimaryText}>
                        Download Receipt
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                style={styles.editPrimaryBtn}
                onPress={closeWithAnimation}
              >
                <Text style={styles.editPrimaryText}>Close</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

interface InfoRowProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: string;
  isDark: boolean;
}

const InfoRow: React.FC<InfoRowProps> = ({ icon, label, value, isDark }) => (
  <View style={styles.infoRow}>
    <Feather
      name={icon}
      size={13}
      color={isDark ? '#737373' : '#64748b'}
      style={styles.infoIcon}
    />
    <View style={styles.infoCol}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text
        style={[
          styles.infoValue,
          { color: isDark ? '#f5f5f5' : '#0f172a' },
        ]}
      >
        {value}
      </Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  handleZone: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerLeft: {
    flex: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  memoNoPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  memoNoText: {
    fontSize: 11,
    fontWeight: '800',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  title: {
    fontSize: 17.5,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 24,
    gap: 12,
  },
  quickActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  feeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  feeCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    alignItems: 'center',
  },
  feeLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748b',
  },
  feeVal: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  sectionCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 9,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: '#64748b',
  },
  descBody: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  infoIcon: {
    marginTop: 2,
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 1,
  },
  fmsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  fmsChipName: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
  },
  fmsChipStatus: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#6366f1',
  },
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
  },
  attachName: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
  auditText: {
    fontSize: 11.5,
    lineHeight: 17,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusActionBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusActionText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  cancelFormBox: {
    marginTop: 6,
    gap: 8,
  },
  cancelInput: {
    height: 40,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 13,
  },
  cancelConfirmRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelAbortBtn: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelSubmitBtn: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelSubmitText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  cancelMemoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  cancelMemoText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ef4444',
  },
  editPrimaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  editPrimaryText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  secondaryCloseBtn: {
    height: 46,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryCloseText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  downloadReceiptBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});

