// Breadcrumb: bas_mobile/src/components/admin/complaint/AdminComplaintStatusModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminComplaint,
  AdminComplaintStatus,
  adminComplaintService,
} from './adminComplaintService';

export interface AdminComplaintStatusModalProps {
  visible: boolean;
  complaint: AdminComplaint | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onStatusUpdated: (updated: AdminComplaint) => void;
}

const STATUS_OPTIONS: {
  status: AdminComplaintStatus;
  label: string;
  desc: string;
}[] = [
  {
    status: 'OPEN',
    label: 'Open',
    desc: 'Newly logged complaint awaiting initial review',
  },
  {
    status: 'IN_PROGRESS',
    label: 'In Progress',
    desc: 'Team actively investigating and resolving issue',
  },
  {
    status: 'RESOLVED',
    label: 'Resolved',
    desc: 'Fix delivered & reward points credited to staff',
  },
  {
    status: 'CLOSED',
    label: 'Closed',
    desc: 'Confirmed with client & ticket permanently archived',
  },
];

export const AdminComplaintStatusModal: React.FC<
  AdminComplaintStatusModalProps
> = ({ visible, complaint, onClose, apiUrl, token, onStatusUpdated }) => {
  const { isDark } = useTheme();
  const [selectedStatus, setSelectedStatus] =
    useState<AdminComplaintStatus>('OPEN');
  const [submitting, setSubmitting] = useState(false);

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

  useEffect(() => {
    if (complaint) {
      setSelectedStatus(
        ((complaint.status || 'OPEN').toUpperCase() as AdminComplaintStatus) ||
          'OPEN'
      );
    }
  }, [complaint]);

  if (!complaint) return null;

  const handleSubmit = async () => {
    if (!apiUrl || !token || !complaint) return;

    setSubmitting(true);
    try {
      const updated = await adminComplaintService.updateStatus(
        apiUrl,
        token,
        complaint.id,
        selectedStatus
      );
      hapticFeedback.success();
      const merged: AdminComplaint = {
        ...complaint,
        ...updated,
        status: updated?.status || selectedStatus,
      };
      onStatusUpdated(merged);
      closeWithAnimation();
      Alert.alert(
        'Status Updated',
        `Complaint ${complaint.ticketNo} marked as ${selectedStatus.replace(
          '_',
          ' '
        )}.`
      );
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Update Failed', err?.message || 'Could not update status.');
    } finally {
      setSubmitting(false);
    }
  };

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
        >
          {/* Grabber */}
          <View style={styles.grabberWrapper} {...panResponder.panHandlers}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header matching AdminReferralStatusModal */}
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
                Update Workflow Status
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                {complaint.ticketNo} • {complaint.clientName}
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
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              SELECT RESOLUTION STAGE
            </Text>

            <View style={styles.optionsList}>
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = selectedStatus === opt.status;
                const optTheme = adminComplaintService.getStatusTheme(opt.status);

                return (
                  <TouchableOpacity
                    key={opt.status}
                    style={[
                      styles.optionCard,
                      {
                        backgroundColor: isSelected
                          ? isDark
                            ? primaryAlpha(0.12)
                            : Brand.orangeBg
                          : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                        borderColor: isSelected
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setSelectedStatus(opt.status);
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={styles.optionLeft}>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: optTheme.bg,
                            borderColor: optTheme.border,
                          },
                        ]}
                      >
                        <Feather
                          name={optTheme.icon}
                          size={11}
                          color={optTheme.color}
                          style={{ marginRight: 4 }}
                        />
                        <Text
                          style={[
                            styles.statusBadgeText,
                            { color: optTheme.color },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.optionDesc,
                          { color: isDark ? '#8c8c8c' : '#64748b' },
                        ]}
                      >
                        {opt.desc}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.radioCircle,
                        {
                          borderColor: isSelected
                            ? Brand.orange
                            : isDark
                              ? '#404040'
                              : '#cbd5e1',
                          backgroundColor: isSelected
                            ? Brand.orange
                            : 'transparent',
                        },
                      ]}
                    >
                      {isSelected ? (
                        <Feather name="check" size={12} color="#ffffff" />
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <View
            style={[
              styles.footerBar,
              {
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
                paddingBottom: Platform.OS === 'ios' ? 28 : 18,
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                },
              ]}
              onPress={closeWithAnimation}
              disabled={submitting}
            >
              <Text
                style={[
                  styles.cancelText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.saveText}>Confirm Status</Text>
              )}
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
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    overflow: 'hidden',
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 10,
  },
  optionsList: {
    gap: 8,
    paddingBottom: 16,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  optionLeft: {
    flex: 1,
    gap: 4,
    alignItems: 'flex-start',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  optionDesc: {
    fontSize: 12,
    fontWeight: '500',
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 2,
    height: 46,
    borderRadius: 14,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});

