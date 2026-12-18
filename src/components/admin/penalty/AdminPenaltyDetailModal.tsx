// Breadcrumb: bas_mobile/src/components/admin/penalty/AdminPenaltyDetailModal.tsx

import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { AdminPenalty, adminPenaltyService } from './adminPenaltyService';

export interface AdminPenaltyDetailModalProps {
  visible: boolean;
  penalty: AdminPenalty | null;
  onClose: () => void;
  onMarkPaid: (penalty: AdminPenalty) => void;
  onWaive: (penalty: AdminPenalty) => void;
  canEdit?: boolean;
}

export const AdminPenaltyDetailModal: React.FC<AdminPenaltyDetailModalProps> = ({
  visible,
  penalty,
  onClose,
  onMarkPaid,
  onWaive,
  canEdit = true,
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

  if (!penalty) return null;

  const statusTheme = adminPenaltyService.getStatusTheme(penalty.status);
  const formattedDate = adminPenaltyService.formatDate(penalty.penaltyDate);
  const createdDate = adminPenaltyService.formatDateTime(penalty.createdAt || penalty.penaltyDate);
  const isIssued = (penalty.status || '').toUpperCase() === 'ISSUED';

  const emp = penalty.employee;
  const employeeName = emp
    ? `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || 'Unknown Employee'
    : 'Unknown Employee';
  const designation = emp?.designation || emp?.department || 'Staff Member';
  const initial = (employeeName || 'E').charAt(0).toUpperCase();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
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
          {/* Grabber Handle */}
          <View style={styles.grabberWrapper}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View style={styles.header}>
            <View>
              <Text
                style={[
                  styles.title,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Penalty Dossier
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                Ref: {penalty.uniqueId || `PEN-${penalty.id?.slice(-6) || 'N/A'}`}
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Employee Dossier Card matching AdminReferralDetailModal */}
            <View
              style={[
                styles.employeeCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.employeeHeader}>
                <View
                  style={[
                    styles.avatarBox,
                    {
                      backgroundColor: isDark
                        ? primaryAlpha(0.15)
                        : Brand.orangeBg,
                    },
                  ]}
                >
                  <Text style={styles.avatarText}>{initial}</Text>
                </View>

                <View style={styles.employeeInfo}>
                  <Text
                    style={[
                      styles.employeeName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {employeeName}
                  </Text>
                  <Text
                    style={[
                      styles.employeeRole,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    {designation}
                  </Text>
                </View>

                {/* Status Badge */}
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
                  <Text style={[styles.statusText, { color: statusTheme.color }]}>
                    {statusTheme.label}
                  </Text>
                </View>
              </View>
            </View>

            {/* Fine Amount Highlight Card */}
            <View
              style={[
                styles.amountCard,
                {
                  backgroundColor: isDark ? 'rgba(220, 38, 38, 0.08)' : '#fef2f2',
                  borderColor: isDark ? 'rgba(220, 38, 38, 0.25)' : '#fecaca',
                },
              ]}
            >
              <Text style={styles.amountLabel}>FINE AMOUNT</Text>
              <Text style={styles.amountText}>
                ₹{Number(penalty.amount || 0).toLocaleString('en-IN')}
              </Text>
              <Text
                style={[
                  styles.amountHint,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {isIssued
                  ? 'Active penalty awaiting payment or waiver'
                  : `Marked as ${statusTheme.label}`}
              </Text>
            </View>

            {/* Details Grid */}
            <View
              style={[
                styles.gridContainer,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.gridRow}>
                <View style={styles.gridCol}>
                  <Text style={[styles.gridLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
                    PENALTY ID
                  </Text>
                  <Text
                    style={[
                      styles.gridValue,
                      {
                        color: isDark ? '#ffffff' : '#0f172a',
                        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
                      },
                    ]}
                  >
                    {penalty.uniqueId || 'N/A'}
                  </Text>
                </View>

                <View style={styles.gridCol}>
                  <Text style={[styles.gridLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
                    INCIDENT DATE
                  </Text>
                  <Text style={[styles.gridValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {formattedDate}
                  </Text>
                </View>
              </View>

              <View style={[styles.gridRow, { marginTop: 14 }]}>
                <View style={styles.gridCol}>
                  <Text style={[styles.gridLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
                    ISSUED ON
                  </Text>
                  <Text style={[styles.gridValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {createdDate}
                  </Text>
                </View>

                <View style={styles.gridCol}>
                  <Text style={[styles.gridLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
                    ISSUED BY
                  </Text>
                  <Text style={[styles.gridValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {penalty.issuedBy?.username || 'Administrator'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Reason Statement Card */}
            <View
              style={[
                styles.reasonCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={[styles.gridLabel, { color: isDark ? '#737373' : '#94a3b8', marginBottom: 6 }]}>
                REASON & DETAILS
              </Text>
              <Text
                style={[
                  styles.reasonText,
                  { color: isDark ? '#e5e5e5' : '#334155' },
                ]}
              >
                {penalty.reason || 'No specific reason provided.'}
              </Text>
            </View>

            {/* Actions for Issued Penalties */}
            {isIssued && canEdit && (
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={[
                    styles.modalWaiveBtn,
                    {
                      backgroundColor: isDark ? '#262626' : '#f1f5f9',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    closeWithAnimation();
                    onWaive(penalty);
                  }}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="slash"
                    size={14}
                    color={isDark ? '#d4d4d4' : '#475569'}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.modalWaiveBtnText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    Waive Penalty
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.modalPaidBtn,
                    { backgroundColor: Brand.orange },
                  ]}
                  onPress={() => {
                    closeWithAnimation();
                    onMarkPaid(penalty);
                  }}
                  activeOpacity={0.88}
                >
                  <Feather
                    name="check"
                    size={14}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.modalPaidBtnText}>Mark as Paid</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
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
  dismissOverlay: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingTop: 8,
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  employeeCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  employeeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: Brand.orange,
    fontSize: 18,
    fontWeight: '800',
  },
  employeeInfo: {
    flex: 1,
  },
  employeeName: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  employeeRole: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  amountCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  amountLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#dc2626',
    marginBottom: 4,
  },
  amountText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#dc2626',
    letterSpacing: -0.5,
  },
  amountHint: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  gridContainer: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gridCol: {
    flex: 1,
  },
  gridLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 3,
  },
  gridValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  reasonCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  reasonText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  modalWaiveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  modalWaiveBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalPaidBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
  },
  modalPaidBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
