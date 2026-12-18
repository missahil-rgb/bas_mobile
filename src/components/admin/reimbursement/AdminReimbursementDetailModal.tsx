// Breadcrumb: bas_mobile/src/components/admin/reimbursement/AdminReimbursementDetailModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  ActivityIndicator,
  Animated,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  ReimbursementClaim,
  CATEGORY_LABELS,
  reimbursementService,
} from '../../staff/reimbursement/reimbursementService';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminReimbursementDetailModalProps {
  visible: boolean;
  claim: ReimbursementClaim | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onOpenStatusModal: () => void;
}

export const AdminReimbursementDetailModal: React.FC<AdminReimbursementDetailModalProps> = ({
  visible,
  claim,
  onClose,
  apiUrl,
  token,
  onOpenStatusModal,
}) => {
  const { isDark } = useTheme();
  const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);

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

  if (!claim) return null;

  const statusTheme = reimbursementService.getStatusTheme(claim.status);
  const formattedDate = reimbursementService.formatDate(claim.createdAt);
  const relativeDate = reimbursementService.getRelativeTime(claim.createdAt);
  const categoryLabel = CATEGORY_LABELS[claim.category] || claim.category || 'General';
  const categoryIcon = reimbursementService.getCategoryIcon(claim.category);

  const employeeName = claim.employee
    ? `${claim.employee.firstName || ''} ${claim.employee.lastName || ''}`.trim()
    : 'Staff Member';
  const initial = (employeeName || 'S').charAt(0).toUpperCase();
  const receiptCount = claim.receiptUrls?.length || 0;
  const isPending = (claim.status || '').toUpperCase() === 'PENDING';

  const handleDownloadFile = async (rawUrl: string, index: number) => {
    if (!apiUrl) return;
    hapticFeedback.selection();
    setDownloadingUrl(rawUrl);
    try {
      const fileNameFromUrl = rawUrl.split('/').pop()?.split('?')[0];
      const fileName = fileNameFromUrl || `receipt_${claim.id}_${index + 1}.pdf`;

      await downloadFileToDevice({
        urlOrPath: rawUrl,
        fileName,
        apiUrl,
        token: token || undefined,
      });
    } catch (err: any) {
      Alert.alert('Download Error', err?.message || 'Could not download receipt.');
    } finally {
      setDownloadingUrl(null);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.dismissOverlay}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Drag Handle */}
          <View style={styles.grabberWrapper}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Claim Dossier
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                Submitted {formattedDate} ({relativeDate})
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
                color={isDark ? '#d4d4d4' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollBody}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Identity Card matching Referral Dossier */}
            <View
              style={[
                styles.identityCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.identityTop}>
                <View
                  style={[
                    styles.avatarBox,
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
                  <Text style={[styles.avatarText, { color: Brand.orange }]}>
                    {initial}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.fullName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {employeeName}
                  </Text>
                  <View style={styles.inlineRow}>
                    <Feather
                      name={categoryIcon as any}
                      size={11}
                      color={Brand.orange}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.inlineText,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      {categoryLabel}
                    </Text>
                  </View>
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
                  <Feather
                    name={statusTheme.icon as any}
                    size={11}
                    color={statusTheme.color}
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: statusTheme.color },
                    ]}
                  >
                    {statusTheme.label}
                  </Text>
                </View>
              </View>

              {/* Amount Box */}
              <View
                style={[
                  styles.attributionBox,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="dollar-sign"
                  size={14}
                  color={Brand.orange}
                  style={{ marginRight: 8 }}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.attribLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Claimed Expense Amount
                  </Text>
                  <Text
                    style={[
                      styles.attribName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {reimbursementService.formatInr(claim.amount)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Rejection Alert Box (if rejected) */}
            {claim.rejectionReason ? (
              <View
                style={[
                  styles.rejectBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.12)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.3)'
                      : '#fecaca',
                  },
                ]}
              >
                <Feather
                  name="alert-octagon"
                  size={16}
                  color="#ef4444"
                  style={{ marginTop: 2, marginRight: 8 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rejectTitle}>Rejection Reason</Text>
                  <Text
                    style={[
                      styles.rejectReason,
                      { color: isDark ? '#fca5a5' : '#b91c1c' },
                    ]}
                  >
                    {claim.rejectionReason}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Particulars Section Card */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeader}>
                <Feather name="layers" size={14} color={Brand.orange} />
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Expense Particulars
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  Category
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' },
                  ]}
                >
                  {categoryLabel}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  Expense Date
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {reimbursementService.formatDate(claim.submissionDate || claim.createdAt)}
                </Text>
              </View>

              <View style={[styles.detailRow, { alignItems: 'flex-start' }]}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b', marginTop: 2 },
                  ]}
                >
                  Description
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    {
                      color: isDark ? '#ffffff' : '#0f172a',
                      flex: 1,
                      textAlign: 'right',
                    },
                  ]}
                >
                  {claim.description || 'No notes provided'}
                </Text>
              </View>

              {claim.approvedAt && (
                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Approved On
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: '#10b981', fontWeight: '700' },
                    ]}
                  >
                    {reimbursementService.formatDate(claim.approvedAt)}
                  </Text>
                </View>
              )}
            </View>

            {/* Receipts Section */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeader}>
                <Feather name="paperclip" size={14} color={Brand.orange} />
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Receipt Attachments ({receiptCount})
                </Text>
              </View>

              {receiptCount > 0 ? (
                claim.receiptUrls?.map((url, idx) => {
                  const rawName = url.split('/').pop()?.split('?')[0] || `Receipt_${idx + 1}`;
                  const isCurrentDownloading = downloadingUrl === url;

                  return (
                    <TouchableOpacity
                      key={idx}
                      style={[
                        styles.receiptRow,
                        {
                          backgroundColor: isDark ? '#262626' : '#f8fafc',
                          borderColor: isDark ? '#404040' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => handleDownloadFile(url, idx)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.receiptLeft}>
                        <Feather name="file-text" size={15} color={Brand.orange} />
                        <View style={{ flex: 1, marginLeft: 8 }}>
                          <Text
                            style={[
                              styles.receiptName,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                            numberOfLines={1}
                          >
                            {rawName}
                          </Text>
                          <Text
                            style={[
                              styles.receiptSub,
                              { color: isDark ? '#737373' : '#94a3b8' },
                            ]}
                          >
                            Tap to download / view
                          </Text>
                        </View>
                      </View>

                      {isCurrentDownloading ? (
                        <ActivityIndicator size="small" color={Brand.orange} />
                      ) : (
                        <Feather
                          name="download"
                          size={15}
                          color={isDark ? '#a3a3a3' : '#64748b'}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })
              ) : (
                <Text
                  style={[
                    styles.emptyReceiptText,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  No receipt vouchers attached.
                </Text>
              )}
            </View>

            {/* Bottom Spacing */}
            <View style={{ height: 30 }} />
          </ScrollView>

          {/* Action Footer (Only shown when claim is In Review / Pending) */}
          {isPending ? (
            <View
              style={[
                styles.actionFooter,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderTopColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.updateStatusBtn,
                  { backgroundColor: Brand.orange },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  closeWithAnimation();
                  onOpenStatusModal();
                }}
                activeOpacity={0.85}
              >
                <Feather
                  name="edit-3"
                  size={16}
                  color="#ffffff"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.updateStatusBtnText}>Update Claim Status</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </Animated.View>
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
  dismissOverlay: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  grabber: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    flexShrink: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  identityCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
  },
  fullName: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inlineText: {
    fontSize: 12,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  attributionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  attribLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  attribName: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 1,
  },
  paidTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  paidTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: 0.5,
  },
  rejectBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  rejectTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ef4444',
    marginBottom: 2,
  },
  rejectReason: {
    fontSize: 12,
    lineHeight: 17,
  },
  sectionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150, 150, 150, 0.15)',
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12,
  },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  receiptLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  receiptName: {
    fontSize: 12,
    fontWeight: '600',
  },
  receiptSub: {
    fontSize: 10,
    marginTop: 1,
  },
  emptyReceiptText: {
    fontSize: 12,
    fontStyle: 'italic',
    paddingVertical: 4,
  },
  actionFooter: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  updateStatusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 12,
  },
  updateStatusBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
});
