// Breadcrumb: bas_mobile/src/components/staff/challan/ChallanDetailsModal.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { TaxChallan } from './challanService';
import { TYPE_CONFIG } from './challanConstants';

interface ChallanDetailsModalProps {
  visible: boolean;
  challan: TaxChallan | null;
  onClose: () => void;
  onEdit?: (c: TaxChallan) => void;
  onDelete?: (c: TaxChallan) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export const ChallanDetailsModal: React.FC<ChallanDetailsModalProps> = ({
  visible,
  challan,
  onClose,
  onEdit,
  onDelete,
  canEdit = false,
  canDelete = false,
}) => {
  const { theme, isDark } = useTheme();

  if (!challan) return null;

  const isPaid = challan.balance === 0;
  const isDue = challan.balance > 0;
  const balanceColor = isPaid ? '#10b981' : isDue ? Brand.darkOrange : '#ef4444';

  const typeConfig = TYPE_CONFIG[challan.challanType] || {
    label: challan.challanType || 'General',
    color: '#0284c7',
    bgColor: 'rgba(2, 132, 199, 0.1)',
    borderColor: 'rgba(2, 132, 199, 0.25)',
  };

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return 'N/A';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return isoStr;
    }
  };

  const formatAmount = (num?: number) => {
    if (num === undefined || num === null) return '₹0';
    return `₹${Math.round(num).toLocaleString('en-IN')}`;
  };

  const getCreatorName = (cb?: TaxChallan['challanBy']) => {
    if (!cb) return 'System';
    if (cb.employee) {
      return `${cb.employee.firstName || ''} ${cb.employee.lastName || ''}`.trim() || 'Staff';
    }
    if (cb.client) {
      return `${cb.client.firstName || ''} ${cb.client.lastName || ''}`.trim() || 'Client';
    }
    return cb.username || cb.firstName || 'Staff Member';
  };

  const clientName =
    challan.client?.companyName ||
    `${challan.client?.firstName || ''} ${challan.client?.lastName || ''}`.trim() ||
    challan.firmName ||
    'Client';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
        />

        <View
          style={[
            styles.cardContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          {/* Header */}
          <View
            style={[
              styles.modalHeader,
              {
                borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
              },
            ]}
          >
            <View style={styles.headerLeft}>
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                Challan Details
              </Text>
              {challan.challanRefNo ? (
                <View style={styles.refPill}>
                  <Text style={styles.refPillText}>#{challan.challanRefNo}</Text>
                </View>
              ) : null}
            </View>

            <TouchableOpacity
              style={styles.closeBtn}
              activeOpacity={0.7}
              onPress={onClose}
            >
              <Feather name="x" size={18} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Body */}
          <ScrollView
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Top Status & Balance Hero */}
            <View
              style={[
                styles.heroBox,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: isPaid
                      ? 'rgba(16, 185, 129, 0.12)'
                      : 'rgba(234, 88, 12, 0.12)',
                    borderColor: isPaid
                      ? 'rgba(16, 185, 129, 0.25)'
                      : 'rgba(234, 88, 12, 0.25)',
                  },
                ]}
              >
                <Feather
                  name={isPaid ? 'check-circle' : 'alert-circle'}
                  size={12}
                  color={balanceColor}
                />
                <Text style={[styles.statusBadgeText, { color: balanceColor }]}>
                  {isPaid ? 'FULLY PAID' : 'BALANCE DUE'}
                </Text>
              </View>

              <Text style={[styles.heroAmount, { color: theme.text }]}>
                {formatAmount(challan.challanAmount)}
              </Text>

              <Text style={[styles.heroFirm, { color: theme.textSecondary }]}>
                {challan.firmName || clientName}
              </Text>

              {/* Balance subtext */}
              <View style={styles.heroBalanceRow}>
                <Text style={[styles.heroBalanceLabel, { color: theme.textMuted }]}>
                  Balance Amount:
                </Text>
                <Text style={[styles.heroBalanceVal, { color: balanceColor }]}>
                  {formatAmount(challan.balance)}
                </Text>
              </View>
            </View>

            {/* Client & Firm Details */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.infoRow}>
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: 'rgba(2, 132, 199, 0.12)' },
                  ]}
                >
                  <Feather name="user" size={15} color="#0284c7" />
                </View>
                <View style={styles.infoCol}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    CLIENT / FIRM
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.text }]}>
                    {clientName}
                  </Text>
                </View>
              </View>

              {challan.fileNo ? (
                <>
                  <View
                    style={[
                      styles.cardDivider,
                      { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                    ]}
                  />
                  <View style={styles.infoRow}>
                    <View
                      style={[
                        styles.iconBox,
                        { backgroundColor: 'rgba(139, 92, 246, 0.12)' },
                      ]}
                    >
                      <Feather name="hash" size={15} color="#8b5cf6" />
                    </View>
                    <View style={styles.infoCol}>
                      <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                        FILE NUMBER
                      </Text>
                      <Text style={[styles.infoValue, { color: theme.text }]}>
                        {challan.fileNo}
                      </Text>
                    </View>
                  </View>
                </>
              ) : null}
            </View>

            {/* Tax Period & Type Card */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.infoRow}>
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: 'rgba(16, 185, 129, 0.12)' },
                  ]}
                >
                  <Feather name="calendar" size={15} color="#10b981" />
                </View>
                <View style={styles.infoCol}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    TAX PERIOD
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.text }]}>
                    {challan.taxMonth} {challan.taxYear}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.cardDivider,
                  { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              />

              <View style={styles.infoRow}>
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: typeConfig.bgColor },
                  ]}
                >
                  <Feather name="tag" size={15} color={typeConfig.color} />
                </View>
                <View style={styles.infoCol}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    CHALLAN TYPE
                  </Text>
                  <Text style={[styles.infoValue, { color: typeConfig.color }]}>
                    {typeConfig.label}
                  </Text>
                </View>
              </View>
            </View>

            {/* Inward Section: Client Payment */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <Feather name="arrow-down-left" size={14} color="#10b981" />
                <Text style={[styles.sectionHeaderText, { color: '#10b981' }]}>
                  CLIENT PAYMENT (INWARD)
                </Text>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoCol}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    AMOUNT RECEIVED
                  </Text>
                  <Text style={[styles.infoValue, { color: '#10b981' }]}>
                    {formatAmount(challan.amountReceived)}
                  </Text>
                </View>

                <View style={styles.infoCol}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    PAYMENT MODE
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.text }]}>
                    {challan.paymentMode || 'N/A'}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.cardDivider,
                  { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              />

              <View style={styles.infoRow}>
                <View style={styles.infoCol}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    RECEIVED DATE
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.text }]}>
                    {formatDate(challan.receivedDate)}
                  </Text>
                </View>

                {challan.bankReceiptName ? (
                  <View style={styles.infoCol}>
                    <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                      RECEIPT INFO
                    </Text>
                    <Text
                      style={[styles.infoValue, { color: theme.text }]}
                      numberOfLines={1}
                    >
                      {challan.bankReceiptName}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* Outward Section: Tax Deposit */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <Feather name="arrow-up-right" size={14} color="#0284c7" />
                <Text style={[styles.sectionHeaderText, { color: '#0284c7' }]}>
                  GOVERNMENT DEPOSIT (OUTWARD)
                </Text>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoCol}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    CHALLAN AMOUNT
                  </Text>
                  <Text style={[styles.infoValue, { color: '#0284c7' }]}>
                    {formatAmount(challan.challanAmount)}
                  </Text>
                </View>

                <View style={styles.infoCol}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    CHALLAN DATE
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.text }]}>
                    {formatDate(challan.challanDate)}
                  </Text>
                </View>
              </View>

              {(challan.challanRefNo || challan.bankPaymentName) && (
                <>
                  <View
                    style={[
                      styles.cardDivider,
                      { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                    ]}
                  />
                  <View style={styles.infoRow}>
                    {challan.challanRefNo ? (
                      <View style={styles.infoCol}>
                        <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                          CHALLAN REF NO
                        </Text>
                        <Text style={[styles.infoValue, { color: theme.text }]}>
                          {challan.challanRefNo}
                        </Text>
                      </View>
                    ) : null}

                    {challan.bankPaymentName ? (
                      <View style={styles.infoCol}>
                        <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                          PAID VIA (BANK)
                        </Text>
                        <Text style={[styles.infoValue, { color: theme.text }]}>
                          {challan.bankPaymentName}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </>
              )}
            </View>

            {/* Processed By Row */}
            <View
              style={[
                styles.creatorRow,
                { backgroundColor: isDark ? '#1a1a1a' : '#f8fafc' },
              ]}
            >
              <Feather name="shield" size={12} color={theme.textMuted} />
              <Text style={[styles.creatorText, { color: theme.textSecondary }]}>
                Processed by:{' '}
                <Text style={{ fontWeight: '700', color: theme.text }}>
                  {getCreatorName(challan.challanBy)}
                </Text>
              </Text>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View
            style={[
              styles.modalFooter,
              {
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
                backgroundColor: isDark ? '#161616' : '#ffffff',
              },
            ]}
          >
            {canEdit && onEdit && (
              <TouchableOpacity
                style={styles.editActionBtn}
                activeOpacity={0.8}
                onPress={() => {
                  onClose();
                  onEdit(challan);
                }}
              >
                <Feather name="edit-2" size={13} color="#0284c7" />
                <Text style={styles.editActionBtnText}>Edit</Text>
              </TouchableOpacity>
            )}

            {canDelete && onDelete && (
              <TouchableOpacity
                style={styles.deleteActionBtn}
                activeOpacity={0.8}
                onPress={() => {
                  onClose();
                  onDelete(challan);
                }}
              >
                <Feather name="trash-2" size={13} color="#ef4444" />
                <Text style={styles.deleteActionBtnText}>Delete</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.closeModalBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              activeOpacity={0.8}
              onPress={onClose}
            >
              <Text style={[styles.closeModalBtnText, { color: theme.text }]}>
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '85%',
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  refPill: {
    backgroundColor: 'rgba(2, 132, 199, 0.12)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  refPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0284c7',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 10,
  },
  bodyContent: {
    padding: 18,
    gap: 14,
  },
  heroBox: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  heroAmount: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  heroFirm: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  heroBalanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroBalanceLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  heroBalanceVal: {
    fontSize: 12,
    fontWeight: '800',
  },
  infoCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
    minWidth: 0,
  },
  infoLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  cardDivider: {
    height: 1,
    marginVertical: 10,
    marginLeft: 46,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  sectionHeaderText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  creatorText: {
    fontSize: 11,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  editActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(2, 132, 199, 0.1)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.25)',
  },
  editActionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284c7',
  },
  deleteActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  deleteActionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ef4444',
  },
  closeModalBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  closeModalBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
});

