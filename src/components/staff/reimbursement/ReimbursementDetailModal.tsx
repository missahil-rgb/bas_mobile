// Breadcrumb: bas_mobile/src/components/staff/reimbursement/ReimbursementDetailModal.tsx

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
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  ReimbursementClaim,
  CATEGORY_LABELS,
  reimbursementService,
} from './reimbursementService';
import { buildFileUrl } from '../../../utils/fileHelper';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';

export interface ReimbursementDetailModalProps {
  visible: boolean;
  onClose: () => void;
  claim: ReimbursementClaim | null;
  apiUrl: string;
}

export const ReimbursementDetailModal: React.FC<ReimbursementDetailModalProps> = ({
  visible,
  onClose,
  claim,
  apiUrl,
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

  if (!claim) return null;

  const status = (claim.status || 'PENDING').toUpperCase();
  const categoryLabel =
    CATEGORY_LABELS[claim.category] || claim.category.replace(/_/g, ' ');

  const handleOpenFile = (rawUrl: string) => {
    downloadFileToDevice({
      urlOrPath: rawUrl,
      apiUrl,
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />
        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Sheet Handle */}
          <View style={styles.handleContainer}>
            <View
              style={[
                styles.handle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Navbar */}
          <View
            style={[
              styles.navRow,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={styles.navTitleWrap}>
              <View
                style={[
                  styles.navTag,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.15)'
                      : '#ecfdf5',
                  },
                ]}
              >
                <Feather name="file-text" size={12} color="#10b981" />
                <Text style={styles.navTagText}>EXPENSE CLAIM</Text>
              </View>
              <Text
                style={[
                  styles.navTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Claim Details
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Amount Banner */}
            <View
              style={[
                styles.amountBanner,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.amountLabel,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                Claimed Amount
              </Text>
              <Text
                style={[
                  styles.amountValue,
                  {
                    color:
                      status === 'APPROVED'
                        ? '#10b981'
                        : status === 'REJECTED'
                          ? '#ef4444'
                          : isDark
                            ? '#ffffff'
                            : '#0f172a',
                  },
                ]}
              >
                {reimbursementService.formatInr(claim.amount)}
              </Text>

              <View style={styles.bannerPillRow}>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor:
                        status === 'APPROVED'
                          ? isDark
                            ? 'rgba(16, 185, 129, 0.2)'
                            : '#dcfce7'
                          : status === 'REJECTED'
                            ? isDark
                              ? 'rgba(239, 68, 68, 0.2)'
                              : '#fee2e2'
                            : isDark
                              ? primaryAlpha(0.2)
                              : Brand.orangeBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      {
                        color:
                          status === 'APPROVED'
                            ? '#10b981'
                            : status === 'REJECTED'
                              ? '#ef4444'
                              : Brand.orange,
                      },
                    ]}
                  >
                    {status}
                  </Text>
                </View>

                {claim.payoutStatus && (
                  <View
                    style={[
                      styles.payoutPill,
                      {
                        backgroundColor:
                          claim.payoutStatus === 'PAID'
                            ? isDark
                              ? 'rgba(16, 185, 129, 0.15)'
                              : '#ecfdf5'
                            : isDark
                              ? '#262626'
                              : '#f1f5f9',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.payoutPillText,
                        {
                          color:
                            claim.payoutStatus === 'PAID'
                              ? '#10b981'
                              : isDark
                                ? '#a3a3a3'
                                : '#64748b',
                        },
                      ]}
                    >
                      Payout: {claim.payoutStatus}
                    </Text>
                  </View>
                )}
              </View>

              <Text
                style={[
                  styles.dateSubText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                Submitted on {reimbursementService.formatDate(claim.submissionDate || claim.createdAt)}
              </Text>
            </View>

            {/* Rejection Alert Box */}
            {status === 'REJECTED' && claim.rejectionReason && (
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
                  style={{ marginTop: 2 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rejectTitle, { color: '#ef4444' }]}>
                    Claim Rejected
                  </Text>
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
            )}

            {/* Claim Particulars Section */}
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
                  {claim.description || 'No description provided'}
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

            {/* Receipts / Attachments Section */}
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
                  Receipt Attachments ({claim.receiptUrls?.length || 0})
                </Text>
              </View>

              {claim.receiptUrls && claim.receiptUrls.length > 0 ? (
                claim.receiptUrls.map((url, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.receiptFileRow,
                      {
                        backgroundColor: isDark ? '#262626' : '#f8fafc',
                        borderColor: isDark ? '#404040' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => handleOpenFile(url)}
                    activeOpacity={0.7}
                  >
                    <Feather name="file" size={15} color={Brand.orange} />
                    <Text
                      style={[
                        styles.receiptFileName,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      numberOfLines={1}
                    >
                      Receipt Attachment #{idx + 1}
                    </Text>
                    <Feather
                      name="download"
                      size={14}
                      color={isDark ? '#a3a3a3' : '#64748b'}
                    />
                  </TouchableOpacity>
                ))
              ) : (
                <Text
                  style={[
                    styles.noReceiptsText,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  No bill receipts or invoices uploaded for this claim.
                </Text>
              )}
            </View>

            <View style={{ height: 20 }} />
          </ScrollView>

          {/* Footer Close Button */}
          <View
            style={[
              styles.footerActions,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[styles.closeBottomBtn, { backgroundColor: Brand.orange }]}
              onPress={closeWithAnimation}
              activeOpacity={0.8}
            >
              <Text style={styles.closeBottomBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    minHeight: '60%',
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  navTitleWrap: {
    gap: 2,
  },
  navTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
  },
  navTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: 0.5,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  amountBanner: {
    alignItems: 'center',
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
  },
  amountLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  amountValue: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  bannerPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  payoutPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  payoutPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateSubText: {
    fontSize: 11,
    fontWeight: '500',
  },
  rejectBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  rejectTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  rejectReason: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  sectionCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  receiptFileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  receiptFileName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  noReceiptsText: {
    fontSize: 11.5,
    fontStyle: 'italic',
  },
  footerActions: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  closeBottomBtn: {
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBottomBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
});

