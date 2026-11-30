// Breadcrumb: bas_mobile/src/components/admin/visitor/AdminVisitorDetailModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
  Animated,
  Linking,
  Share,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  Visit,
  adminVisitorService,
  formatVisitDate,
  formatVisitTime,
  formatVisitDuration,
  extractCreatorName,
  getInitials,
} from './adminVisitorService';

export interface AdminVisitorDetailModalProps {
  visible: boolean;
  visit: Visit | null;
  onClose: () => void;
  apiUrl: string;
  token: string;
  canEdit?: boolean;
  canDelete?: boolean;
  canCheckOut?: boolean;
  onCheckOut: (visit: Visit) => void;
  onEdit: (visit: Visit) => void;
  onDeleted: (id: string) => void;
}

export const AdminVisitorDetailModal: React.FC<AdminVisitorDetailModalProps> = ({
  visible,
  visit,
  onClose,
  apiUrl,
  token,
  canEdit = true,
  canDelete = true,
  canCheckOut = true,
  onCheckOut,
  onEdit,
  onDeleted,
}) => {
  const { isDark } = useTheme();
  const [deleting, setDeleting] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  if (!visit) return null;

  const isOnSite = !visit.checkOutTime;
  const visitorName = visit.visitor?.name || 'Visitor';
  const mobile = visit.visitor?.mobile || '';
  const company = visit.visitor?.company || 'Individual Guest';
  const hostName = visit.host
    ? `${visit.host.firstName || ''} ${visit.host.lastName || ''}`.trim()
    : 'Staff Host';
  const creatorName = extractCreatorName(visit);
  const initials = getInitials(visitorName);

  const handleCall = () => {
    if (!mobile) return;
    hapticFeedback.selection();
    Linking.openURL(`tel:${mobile}`).catch(() => {
      Alert.alert('Error', 'Unable to initiate phone call on this device.');
    });
  };

  const handleShare = async () => {
    try {
      hapticFeedback.selection();
      const message = `Visitor Log: ${visitorName}\nCompany: ${company}\nHost: ${hostName}\nPurpose: ${visit.purpose}\nCheck-In: ${formatVisitTime(visit.checkInTime)} (${formatVisitDate(visit.checkInTime)})\nStatus: ${isOnSite ? 'On-Site' : 'Checked Out'}`;
      await Share.share({ message });
    } catch {}
  };

  const handleDelete = () => {
    hapticFeedback.selection();
    const executeDelete = async () => {
      setDeleting(true);
      try {
        await adminVisitorService.delete(apiUrl, token, visit.id);
        hapticFeedback.success();
        onDeleted(visit.id);
        closeWithAnimation();
      } catch (err: any) {
        hapticFeedback.error();
        Alert.alert('Delete Failed', err?.message || 'Could not delete entry.');
      } finally {
        setDeleting(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Delete visitor log entry for "${visitorName}"?`)) {
        executeDelete();
      }
    } else {
      Alert.alert(
        'Delete Visitor Entry',
        `Are you sure you want to permanently delete the log entry for "${visitorName}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: executeDelete },
        ]
      );
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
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
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Top Drag Handle Bar with PanResponder */}
          <View {...panResponder.panHandlers} style={styles.dragHandleBar}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.headerBar,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.avatarCircle,
                  {
                    backgroundColor: isOnSite
                      ? isDark
                        ? 'rgba(16, 185, 129, 0.15)'
                        : '#ecfdf5'
                      : isDark
                      ? 'rgba(139, 92, 246, 0.15)'
                      : '#f5f3ff',
                    borderColor: isOnSite
                      ? isDark
                        ? 'rgba(16, 185, 129, 0.3)'
                        : '#a7f3d0'
                      : isDark
                      ? 'rgba(139, 92, 246, 0.3)'
                      : '#ddd6fe',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.avatarText,
                    { color: isOnSite ? '#10b981' : '#8b5cf6' },
                  ]}
                >
                  {initials}
                </Text>
              </View>

              <View style={styles.headerTitleBlock}>
                <Text
                  style={[
                    styles.headerVisitorName,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {visitorName}
                </Text>
                <Text
                  style={[
                    styles.headerSubtext,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  {company}
                </Text>
              </View>
            </View>

            {/* Quick Actions in Header */}
            <View style={styles.headerActions}>
              {mobile ? (
                <TouchableOpacity
                  style={[
                    styles.iconBtn,
                    { backgroundColor: isDark ? '#1f1f1f' : '#eff6ff' },
                  ]}
                  onPress={handleCall}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather name="phone" size={15} color="#3b82f6" />
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                ]}
                onPress={handleShare}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather
                  name="share-2"
                  size={15}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                ]}
                onPress={closeWithAnimation}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather
                  name="x"
                  size={16}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Modal Scroll Content */}
          <ScrollView
            style={styles.scrollContent}
            contentContainerStyle={styles.scrollContentInner}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Status Banner */}
            <View
              style={[
                styles.statusBanner,
                isOnSite
                  ? {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.12)'
                        : '#ecfdf5',
                      borderColor: isDark
                        ? 'rgba(16, 185, 129, 0.25)'
                        : '#a7f3d0',
                    }
                  : {
                      backgroundColor: isDark
                        ? 'rgba(100, 116, 139, 0.12)'
                        : '#f8fafc',
                      borderColor: isDark
                        ? 'rgba(100, 116, 139, 0.25)'
                        : '#e2e8f0',
                    },
              ]}
            >
              <View style={styles.statusBannerLeft}>
                <View
                  style={[
                    styles.statusIndicatorDot,
                    { backgroundColor: isOnSite ? '#10b981' : '#64748b' },
                  ]}
                />
                <Text
                  style={[
                    styles.statusBannerTitle,
                    {
                      color: isOnSite
                        ? '#059669'
                        : isDark
                        ? '#94a3b8'
                        : '#475569',
                    },
                  ]}
                >
                  {isOnSite
                    ? 'Currently On-Premises'
                    : 'Visit Completed (Checked Out)'}
                </Text>
              </View>
              <Text
                style={[
                  styles.statusBannerDuration,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {formatVisitDuration(visit.checkInTime, visit.checkOutTime)}
              </Text>
            </View>

            {/* Visit Details Card */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionHeader,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                VISIT INFORMATION
              </Text>

              {/* Host Employee */}
              <View style={styles.infoRow}>
                <View style={styles.infoIconBox}>
                  <Feather
                    name="user"
                    size={14}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </View>
                <View style={styles.infoContent}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Host Employee
                  </Text>
                  <Text
                    style={[
                      styles.infoValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {hostName}
                  </Text>
                </View>
              </View>

              {/* Mobile Phone */}
              <TouchableOpacity
                style={styles.infoRow}
                onPress={handleCall}
                activeOpacity={0.7}
              >
                <View style={styles.infoIconBox}>
                  <Feather name="phone" size={14} color="#3b82f6" />
                </View>
                <View style={styles.infoContent}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Mobile Phone
                  </Text>
                  <Text style={[styles.infoValue, { color: '#3b82f6' }]}>
                    {mobile || 'Not specified'}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Company / Organization */}
              <View style={styles.infoRow}>
                <View style={styles.infoIconBox}>
                  <Feather
                    name="briefcase"
                    size={14}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </View>
                <View style={styles.infoContent}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Company / Organization
                  </Text>
                  <Text
                    style={[
                      styles.infoValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {company}
                  </Text>
                </View>
              </View>

              {/* Purpose */}
              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <View style={styles.infoIconBox}>
                  <Feather
                    name="file-text"
                    size={14}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </View>
                <View style={styles.infoContent}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Purpose of Visit
                  </Text>
                  <Text
                    style={[
                      styles.infoValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {visit.purpose}
                  </Text>
                </View>
              </View>
            </View>

            {/* Timings Card */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionHeader,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                TIMINGS & LOG HISTORY
              </Text>

              {/* Check-In */}
              <View style={styles.infoRow}>
                <View style={styles.infoIconBox}>
                  <Feather name="log-in" size={14} color="#10b981" />
                </View>
                <View style={styles.infoContent}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Check-In Time
                  </Text>
                  <Text
                    style={[
                      styles.infoValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {formatVisitTime(visit.checkInTime)} on{' '}
                    {formatVisitDate(visit.checkInTime)}
                  </Text>
                </View>
              </View>

              {/* Check-Out */}
              <View style={styles.infoRow}>
                <View style={styles.infoIconBox}>
                  <Feather
                    name="log-out"
                    size={14}
                    color={isOnSite ? '#f59e0b' : '#64748b'}
                  />
                </View>
                <View style={styles.infoContent}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Check-Out Time
                  </Text>
                  <Text
                    style={[
                      styles.infoValue,
                      {
                        color: isOnSite
                          ? '#f59e0b'
                          : isDark
                          ? '#ffffff'
                          : '#0f172a',
                      },
                    ]}
                  >
                    {isOnSite
                      ? 'Still on-site'
                      : `${formatVisitTime(visit.checkOutTime)} on ${formatVisitDate(visit.checkOutTime)}`}
                  </Text>
                </View>
              </View>

              {/* Logged By */}
              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <View style={styles.infoIconBox}>
                  <Feather
                    name="shield"
                    size={14}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </View>
                <View style={styles.infoContent}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Logged By
                  </Text>
                  <Text
                    style={[
                      styles.infoValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {creatorName}
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>

          {/* Action Footer Bar */}
          <View
            style={[
              styles.modalFooter,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            {/* Check Out Button if On-Site */}
            {isOnSite && canCheckOut && (
              <TouchableOpacity
                style={[styles.primaryActionBtn, { backgroundColor: '#f59e0b' }]}
                onPress={() => {
                  hapticFeedback.selection();
                  onCheckOut(visit);
                  closeWithAnimation();
                }}
                activeOpacity={0.85}
              >
                <Feather
                  name="log-out"
                  size={15}
                  color="#ffffff"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.primaryActionBtnText}>
                  Check Out Visitor
                </Text>
              </TouchableOpacity>
            )}

            {/* Edit Button */}
            {canEdit && (
              <TouchableOpacity
                style={[
                  styles.secondaryActionBtn,
                  {
                    backgroundColor: isDark ? '#222222' : '#f1f5f9',
                    borderColor: isDark ? '#333333' : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  onEdit(visit);
                  closeWithAnimation();
                }}
                activeOpacity={0.8}
              >
                <Feather
                  name="edit-2"
                  size={14}
                  color={isDark ? '#ffffff' : '#0f172a'}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.secondaryActionBtnText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Edit Entry
                </Text>
              </TouchableOpacity>
            )}

            {/* Delete Button */}
            {canDelete && (
              <TouchableOpacity
                style={[
                  styles.deleteActionBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.15)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.3)'
                      : '#fecaca',
                  },
                ]}
                onPress={handleDelete}
                disabled={deleting}
                activeOpacity={0.8}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#ef4444" />
                ) : (
                  <>
                    <Feather
                      name="trash-2"
                      size={14}
                      color="#ef4444"
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.deleteActionBtnText}>Delete</Text>
                  </>
                )}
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
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  backdrop: {
    flex: 1,
  },
  sheetContainer: {
    maxHeight: '85%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  dragHandleBar: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  headerTitleBlock: {
    flex: 1,
  },
  headerVisitorName: {
    fontSize: 16.5,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  headerSubtext: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 0,
  },
  scrollContentInner: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 20,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  statusBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  statusBannerDuration: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  infoIconBox: {
    width: 28,
    alignItems: 'flex-start',
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 10.5,
    fontWeight: '500',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  primaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryActionBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryActionBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  deleteActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  deleteActionBtnText: {
    color: '#ef4444',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
