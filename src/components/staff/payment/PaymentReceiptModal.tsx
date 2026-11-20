// Breadcrumb: bas_mobile/src/components/staff/payment/PaymentReceiptModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Share,
  Alert,
  TextInput,
  Linking,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { PaymentLog, paymentService } from './paymentService';
import { downloadPaymentReceipt } from './paymentReceiptPdfHelper';

export interface PaymentReceiptModalProps {
  visible: boolean;
  onClose: () => void;
  payment: PaymentLog | null;
  apiUrl: string;
  token: string;
  canCancel?: boolean;
  onUpdated: () => void;
}

export const PaymentReceiptModal: React.FC<PaymentReceiptModalProps> = ({
  visible,
  onClose,
  payment,
  apiUrl,
  token,
  canCancel = false,
  onUpdated,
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

  // Cancel dialog state
  const [showCancelPrompt, setShowCancelPrompt] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleDownloadReceipt = async () => {
    if (!payment) return;
    setDownloading(true);
    try {
      await downloadPaymentReceipt(payment);
    } catch (err: any) {
      Alert.alert('Download Failed', err.message || 'Unable to download receipt.');
    } finally {
      setDownloading(false);
    }
  };

  if (!payment) return null;

  const isCancelled = payment.status === 'CANCELLED';
  const mode = (payment.modeOfPayment || 'OTHER').toUpperCase();

  // Client info
  const clientObj = payment.client;
  const personName = `${clientObj?.firstName || ''} ${clientObj?.lastName || ''}`.trim();
  const companyName = clientObj?.companyName || '';
  const clientDisplay = companyName || personName || 'Unknown Client';
  const phone = clientObj?.phoneNumber;
  const email = clientObj?.emailId;

  // Receiver info
  const receiverName =
    payment.receivedBy?.employee
      ? `${payment.receivedBy.employee.firstName || ''} ${payment.receivedBy.employee.lastName || ''}`.trim()
      : payment.receivedBy?.username || 'Staff';

  // Handle Share Receipt
  const handleShareReceipt = async () => {
    try {
      const summary = [
        `🧾 PAYMENT RECEIPT`,
        `Receipt No: ${payment.receiptNo}`,
        `Status: ${payment.status}`,
        `Date: ${paymentService.formatDateTime(payment.createdAt)}`,
        `-----------------------------`,
        `Client: ${clientDisplay}`,
        phone ? `Phone: ${phone}` : '',
        `Amount: ${paymentService.formatInr(payment.amount)}`,
        `Mode: ${mode}`,
        `Account: ${payment.receivingAccount || 'Cash in Hand'}`,
        `Purpose: ${payment.purpose || 'General Payment'}`,
        payment.remark ? `Remark: ${payment.remark}` : '',
        `-----------------------------`,
        `Logged by: ${receiverName}`,
      ]
        .filter(Boolean)
        .join('\n');

      await Share.share({
        message: summary,
        title: `Payment Receipt ${payment.receiptNo}`,
      });
    } catch (err: any) {
      if (err.message !== 'User did not share') {
        Alert.alert('Share Error', err.message || 'Unable to share receipt.');
      }
    }
  };

  // Handle Call
  const handleCall = () => {
    if (phone) {
      Linking.openURL(`tel:${phone}`).catch(() => {
        Alert.alert('Call Error', 'Unable to initiate phone call.');
      });
    }
  };

  // Handle Cancel Payment
  const handleConfirmCancel = async () => {
    if (!cancelReason.trim()) {
      Alert.alert('Reason Required', 'Please enter a cancellation reason.');
      return;
    }

    setCancelling(true);
    try {
      await paymentService.cancelPayment(
        apiUrl,
        token,
        payment.id,
        cancelReason.trim()
      );
      Alert.alert('Payment Cancelled', `Receipt ${payment.receiptNo} has been marked as cancelled.`);
      setShowCancelPrompt(false);
      setCancelReason('');
      onUpdated();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Cancellation Failed', err.message || 'Could not cancel payment.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.backdropOverlay}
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

          {/* Top Modal Navbar */}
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
                <Text style={styles.navTagText}>OFFICIAL RECEIPT</Text>
              </View>
              <Text
                style={[
                  styles.navReceiptNo,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {payment.receiptNo}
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
            {/* Amount Banner Card */}
            <View
              style={[
                styles.amountBanner,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isCancelled
                    ? isDark
                      ? 'rgba(239, 68, 68, 0.3)'
                      : '#fecaca'
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.amountBannerLabel,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                Amount Received
              </Text>

              <Text
                style={[
                  styles.amountBannerValue,
                  {
                    color: isCancelled
                      ? '#ef4444'
                      : isDark
                      ? '#10b981'
                      : '#059669',
                    textDecorationLine: isCancelled ? 'line-through' : 'none',
                  },
                ]}
              >
                {paymentService.formatInr(payment.amount)}
              </Text>

              <View style={styles.bannerPillRow}>
                <View
                  style={[
                    styles.modePill,
                    {
                      backgroundColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="credit-card"
                    size={11}
                    color={isDark ? '#e5e5e5' : '#334155'}
                  />
                  <Text
                    style={[
                      styles.modePillText,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                  >
                    {mode}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: isCancelled
                        ? isDark
                          ? 'rgba(239, 68, 68, 0.2)'
                          : '#fee2e2'
                        : isDark
                        ? 'rgba(16, 185, 129, 0.2)'
                        : '#dcfce7',
                    },
                  ]}
                >
                  <Feather
                    name={isCancelled ? 'x-circle' : 'check-circle'}
                    size={11}
                    color={isCancelled ? '#ef4444' : '#10b981'}
                  />
                  <Text
                    style={[
                      styles.statusPillText,
                      { color: isCancelled ? '#ef4444' : '#10b981' },
                    ]}
                  >
                    {isCancelled ? 'Cancelled' : 'Payment Completed'}
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  styles.issuedAtText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                Recorded on {paymentService.formatDateTime(payment.createdAt)}
              </Text>
            </View>

            {/* Cancelled Notice */}
            {isCancelled && (
              <View
                style={[
                  styles.noticeBox,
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
                  size={15}
                  color="#ef4444"
                  style={{ marginTop: 2 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.noticeTitle, { color: '#ef4444' }]}>
                    Payment Cancelled
                  </Text>
                  <Text
                    style={[
                      styles.noticeSub,
                      { color: isDark ? '#fca5a5' : '#b91c1c' },
                    ]}
                  >
                    Reason: {payment.cancellationReason || 'No reason provided'}
                  </Text>
                  {payment.cancelledBy && (
                    <Text
                      style={[
                        styles.noticeSub,
                        { color: isDark ? '#fca5a5' : '#b91c1c' },
                      ]}
                    >
                      Cancelled by: {payment.cancelledBy.username}
                    </Text>
                  )}
                </View>
              </View>
            )}

            {/* Edited Notice */}
            {payment.isEdited && (
              <View
                style={[
                  styles.noticeBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(245, 158, 11, 0.12)'
                      : '#fffbeb',
                    borderColor: isDark
                      ? 'rgba(245, 158, 11, 0.3)'
                      : '#fde68a',
                  },
                ]}
              >
                <Feather
                  name="edit-3"
                  size={15}
                  color="#d97706"
                  style={{ marginTop: 2 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.noticeTitle, { color: '#d97706' }]}>
                    Payment Modified
                  </Text>
                  <Text
                    style={[
                      styles.noticeSub,
                      { color: isDark ? '#fde047' : '#92400e' },
                    ]}
                  >
                    Reason: {payment.editReason || 'Details updated'}
                  </Text>
                  {payment.editedBy && (
                    <Text
                      style={[
                        styles.noticeSub,
                        { color: isDark ? '#fde047' : '#92400e' },
                      ]}
                    >
                      Edited by: {payment.editedBy.username}
                    </Text>
                  )}
                </View>
              </View>
            )}

            {/* Client Section */}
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
                <Feather name="user-check" size={14} color={Brand.orange} />
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Client Information
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  Client / Firm
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {clientDisplay}
                </Text>
              </View>

              {personName && companyName ? (
                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Contact Person
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {personName}
                  </Text>
                </View>
              ) : null}

              {phone ? (
                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Phone
                  </Text>
                  <TouchableOpacity
                    onPress={handleCall}
                    style={styles.clickableLink}
                  >
                    <Feather name="phone" size={12} color={Brand.orange} />
                    <Text style={styles.linkText}>{phone}</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {email ? (
                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Email
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {email}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Payment Details Section */}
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
                  Transaction Ledger
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  Payment Mode
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' },
                  ]}
                >
                  {mode}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  Receiving Account
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {payment.receivingAccount || 'Cash in Hand'}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  Purpose / Service
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {payment.purpose || 'General Payment'}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  Received By Staff
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {receiverName}
                </Text>
              </View>

              {payment.remark ? (
                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Remarks / Notes
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: isDark ? '#a3a3a3' : '#475569' },
                    ]}
                  >
                    {payment.remark}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Cancel Prompt Box if active */}
            {showCancelPrompt && (
              <View
                style={[
                  styles.cancelPromptCard,
                  {
                    backgroundColor: isDark ? '#1f1515' : '#fef2f2',
                    borderColor: isDark ? '#7f1d1d' : '#fecaca',
                  },
                ]}
              >
                <View style={styles.cancelPromptHeader}>
                  <Feather name="alert-triangle" size={15} color="#ef4444" />
                  <Text style={styles.cancelPromptTitle}>
                    Confirm Payment Cancellation
                  </Text>
                </View>

                <Text
                  style={[
                    styles.cancelPromptSub,
                    { color: isDark ? '#d4d4d4' : '#475569' },
                  ]}
                >
                  Please state why this receipt is being cancelled. This will be
                  permanently logged in the audit trail.
                </Text>

                <TextInput
                  style={[
                    styles.cancelInput,
                    {
                      backgroundColor: isDark ? '#141414' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  placeholder="Enter cancellation reason..."
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={cancelReason}
                  onChangeText={setCancelReason}
                  multiline
                  numberOfLines={2}
                />

                <View style={styles.cancelActionsRow}>
                  <TouchableOpacity
                    style={[
                      styles.cancelBackBtn,
                      {
                        backgroundColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      setShowCancelPrompt(false);
                      setCancelReason('');
                    }}
                    disabled={cancelling}
                  >
                    <Text
                      style={[
                        styles.cancelBackBtnText,
                        { color: isDark ? '#ffffff' : '#334155' },
                      ]}
                    >
                      Back
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.cancelConfirmBtn}
                    onPress={handleConfirmCancel}
                    disabled={cancelling}
                  >
                    {cancelling ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Feather name="check" size={14} color="#ffffff" />
                        <Text style={styles.cancelConfirmBtnText}>
                          Confirm Cancel
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={{ height: 24 }} />
          </ScrollView>

          {/* Sticky Footer Actions */}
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
              style={[
                styles.downloadActionBtn,
                {
                  backgroundColor: isDark ? '#1e293b' : '#eff6ff',
                  borderColor: isDark ? '#334155' : '#bfdbfe',
                },
              ]}
              onPress={handleDownloadReceipt}
              disabled={downloading}
              activeOpacity={0.8}
            >
              {downloading ? (
                <ActivityIndicator size="small" color="#2563eb" />
              ) : (
                <>
                  <Feather name="download" size={15} color="#2563eb" />
                  <Text style={[styles.downloadActionBtnText, { color: '#2563eb' }]}>
                    Download PDF
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.shareBtn,
                {
                  backgroundColor: Brand.orange,
                },
              ]}
              onPress={handleShareReceipt}
              activeOpacity={0.8}
            >
              <Feather name="share-2" size={15} color="#ffffff" />
              <Text style={styles.shareBtnText}>Share</Text>
            </TouchableOpacity>

            {canCancel && !isCancelled && !showCancelPrompt && (
              <TouchableOpacity
                style={[
                  styles.cancelTriggerBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.15)'
                      : '#fee2e2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.3)'
                      : '#fca5a5',
                  },
                ]}
                onPress={() => setShowCancelPrompt(true)}
                activeOpacity={0.7}
              >
                <Feather name="x-circle" size={14} color="#ef4444" />
                <Text style={styles.cancelTriggerBtnText}>Cancel</Text>
              </TouchableOpacity>
            )}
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
  backdropOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    minHeight: '65%',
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  navTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: 0.5,
  },
  navReceiptNo: {
    fontSize: 15,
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
  amountBannerLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  amountBannerValue: {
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
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 5,
  },
  modePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 5,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  issuedAtText: {
    fontSize: 11,
    fontWeight: '500',
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  noticeTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  noticeSub: {
    fontSize: 11,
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
    textAlign: 'right',
    flexShrink: 1,
  },
  clickableLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  linkText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Brand.orange,
  },
  cancelPromptCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  cancelPromptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cancelPromptTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ef4444',
  },
  cancelPromptSub: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  cancelInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    fontSize: 12,
    textAlignVertical: 'top',
  },
  cancelActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelBackBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  cancelBackBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cancelConfirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ef4444',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 5,
  },
  cancelConfirmBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  downloadActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  downloadActionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: 12,
    gap: 8,
  },
  shareBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  cancelTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  cancelTriggerBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ef4444',
  },
});

