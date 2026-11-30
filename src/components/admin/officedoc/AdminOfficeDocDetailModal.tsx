// Breadcrumb: bas_mobile/src/components/admin/officedoc/AdminOfficeDocDetailModal.tsx

import React, { useState, useEffect } from 'react';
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
  Share,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  OfficeDoc,
  adminOfficeDocService,
  getOfficeDocFlowTheme,
  getOfficeDocRelativeTime,
} from './adminOfficeDocService';

export interface AdminOfficeDocDetailModalProps {
  visible: boolean;
  doc: OfficeDoc | null;
  onClose: () => void;
  apiUrl: string;
  token: string;
  canEdit?: boolean;
  canDelete?: boolean;
  onEdit: (doc: OfficeDoc) => void;
  onDeleted: (id: string) => void;
}

export const AdminOfficeDocDetailModal: React.FC<AdminOfficeDocDetailModalProps> = ({
  visible,
  doc,
  onClose,
  apiUrl,
  token,
  canEdit = true,
  canDelete = true,
  onEdit,
  onDeleted,
}) => {
  const { isDark } = useTheme();
  const [detailedDoc, setDetailedDoc] = useState<OfficeDoc | null>(doc);
  const [deleting, setDeleting] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  useEffect(() => {
    setDetailedDoc(doc);
    if (!visible || !doc?.id || !apiUrl || !token) return;
    let active = true;
    adminOfficeDocService
      .getById(apiUrl, token, doc.id)
      .then((fresh) => {
        if (active && fresh) setDetailedDoc(fresh);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible, doc, apiUrl, token]);

  const current = detailedDoc || doc;
  if (!current) return null;

  const flowTheme = getOfficeDocFlowTheme(current.flow as string);
  const isInward = (current.flow || '').toUpperCase() === 'INWARD';
  const staff = current.staff;
  const staffName = staff
    ? `${staff.firstName || ''} ${staff.lastName || ''}`.trim()
    : null;
  const staffInitials = staffName
    ? staffName
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';
  const relativeTime = getOfficeDocRelativeTime(current.createdAt);

  const handleShare = async () => {
    try {
      hapticFeedback.selection();
      const content = [
        `Document: ${current.title}`,
        `Flow: ${(current.flow || '').toUpperCase()}`,
        `${isInward ? 'Sender' : 'Recipient'}: ${current.otherParty}`,
        staffName ? `Assigned To: ${staffName}` : '',
        current.location ? `Storage: ${current.location}` : '',
        current.isConfidential ? '[CONFIDENTIAL]' : '',
      ]
        .filter(Boolean)
        .join('\n');

      await Share.share({
        title: current.title,
        message: content,
      });
    } catch {}
  };

  const handleDelete = () => {
    if (!apiUrl || !token) return;
    const performDelete = async () => {
      setDeleting(true);
      try {
        await adminOfficeDocService.delete(apiUrl, token, current.id);
        hapticFeedback.success();
        onDeleted(current.id);
        closeWithAnimation();
      } catch (err: any) {
        hapticFeedback.error();
        Alert.alert('Delete Failed', err?.message || 'Unable to delete office document.');
      } finally {
        setDeleting(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Are you sure you want to delete "${current.title}"?`)) {
        performDelete();
      }
    } else {
      Alert.alert(
        'Delete Office Document',
        `Are you sure you want to delete "${current.title}"? This action cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: performDelete },
        ]
      );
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
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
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
          {...panResponder.panHandlers}
        >
          {/* Top Pill Handle matching ViewDepartmentSheet and ViewUserSheet */}
          <View style={styles.handleContainer}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#333333' : '#d1d5db' },
              ]}
            />
          </View>

          {/* Modal Header matching Users & Department */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#f3f4f6' },
            ]}
          >
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerIconBox,
                  {
                    backgroundColor: isDark
                      ? flowTheme.bgColorDark
                      : flowTheme.bgColorLight,
                    borderColor: isDark
                      ? flowTheme.borderColorDark
                      : flowTheme.borderColorLight,
                  },
                ]}
              >
                <Feather
                  name={flowTheme.icon}
                  size={18}
                  color={flowTheme.color}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.modalTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {current.title}
                </Text>
                <Text
                  style={[
                    styles.modalSubtitle,
                    { color: isDark ? '#9ca3af' : '#64748b' },
                  ]}
                >
                  {isInward ? 'Incoming Physical File' : 'Outgoing Dispatched File'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#9ca3af' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Group 1: DOCUMENT DETAILS */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#f1f5f9',
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? '#9ca3af' : '#64748b' },
                ]}
              >
                DOCUMENT DETAILS
              </Text>

              <View style={styles.badgesRow}>
                <View
                  style={[
                    styles.flowBadge,
                    {
                      backgroundColor: isDark
                        ? flowTheme.bgColorDark
                        : flowTheme.bgColorLight,
                      borderColor: isDark
                        ? flowTheme.borderColorDark
                        : flowTheme.borderColorLight,
                    },
                  ]}
                >
                  <Feather
                    name={flowTheme.icon}
                    size={11}
                    color={flowTheme.color}
                    style={{ marginRight: 4 }}
                  />
                  <Text style={[styles.flowBadgeText, { color: flowTheme.color }]}>
                    {flowTheme.label}
                  </Text>
                </View>

                {current.isConfidential && (
                  <View
                    style={[
                      styles.confidentialBadge,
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
                      name="lock"
                      size={10}
                      color="#ef4444"
                      style={{ marginRight: 3 }}
                    />
                    <Text style={styles.confidentialText}>Confidential</Text>
                  </View>
                )}
              </View>

              <View style={styles.infoLine}>
                <Text
                  style={[
                    styles.infoLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  {isInward ? 'Sender / From:' : 'Recipient / To:'}
                </Text>
                <Text
                  style={[
                    styles.infoValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {current.otherParty || '—'}
                </Text>
              </View>
            </View>

            {/* Group 2: ASSIGNMENT & STORAGE */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#f1f5f9',
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? '#9ca3af' : '#64748b' },
                ]}
              >
                ASSIGNMENT & STORAGE
              </Text>

              {/* Staff Item */}
              <View style={styles.staffRow}>
                <View
                  style={[
                    styles.staffInitialsBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.15)'
                        : '#fff7ed',
                      borderColor: isDark
                        ? 'rgba(249, 115, 22, 0.3)'
                        : '#fed7aa',
                    },
                  ]}
                >
                  <Text style={styles.staffInitialsText}>{staffInitials}</Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.staffNameText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {staffName || 'Unassigned'}
                  </Text>
                  <Text
                    style={[
                      styles.staffDeptText,
                      { color: isDark ? '#9ca3af' : '#64748b' },
                    ]}
                  >
                    {staff?.department?.name || 'No department assigned'}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.divider,
                  { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              />

              {/* Physical Location */}
              <View style={styles.infoLine}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Feather
                    name="map-pin"
                    size={13}
                    color={isDark ? '#8c8c8c' : '#64748b'}
                  />
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    Storage Location:
                  </Text>
                </View>
                <Text
                  style={[
                    styles.infoValue,
                    { color: current.location ? (isDark ? '#ffffff' : '#0f172a') : (isDark ? '#666' : '#94a3b8') },
                  ]}
                >
                  {current.location || 'Not specified'}
                </Text>
              </View>
            </View>

            {/* Group 3: AUDIT & TIMESTAMPS */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#f1f5f9',
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? '#9ca3af' : '#64748b' },
                ]}
              >
                AUDIT & TIMESTAMPS
              </Text>

              <View style={styles.auditRow}>
                <Text
                  style={[
                    styles.auditLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  Logged By:
                </Text>
                <Text
                  style={[
                    styles.auditValue,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  {current.handledBy?.username || 'Admin'}
                </Text>
              </View>

              <View style={styles.auditRow}>
                <Text
                  style={[
                    styles.auditLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  Registered:
                </Text>
                <Text
                  style={[
                    styles.auditValue,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  {relativeTime}
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Bottom Action Footer matching ViewDepartmentSheet & ViewUserSheet */}
          <View
            style={[
              styles.footer,
              {
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            {/* Share / Copy Button */}
            <TouchableOpacity
              style={[
                styles.actionBtn,
                styles.shareBtn,
                {
                  backgroundColor: isDark ? '#1e293b' : '#f1f5f9',
                  borderColor: isDark ? '#334155' : '#cbd5e1',
                },
              ]}
              onPress={handleShare}
              activeOpacity={0.7}
            >
              <Feather
                name="share-2"
                size={16}
                color={isDark ? '#e2e8f0' : '#475569'}
              />
            </TouchableOpacity>

            {/* Edit Button */}
            {canEdit && (
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  styles.editBtn,
                  {
                    backgroundColor: Brand.orange,
                    borderColor: Brand.orange,
                  },
                ]}
                onPress={() => {
                  hapticFeedback.medium();
                  onEdit(current);
                  closeWithAnimation();
                }}
                activeOpacity={0.7}
              >
                <Feather name="edit-2" size={15} color="#ffffff" />
                <Text style={styles.editBtnText}>Edit Document</Text>
              </TouchableOpacity>
            )}

            {/* Delete Button */}
            {canDelete && (
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  styles.deleteBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.12)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.3)'
                      : '#fecaca',
                  },
                ]}
                onPress={handleDelete}
                disabled={deleting}
                activeOpacity={0.7}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#ef4444" />
                ) : (
                  <>
                    <Feather name="trash-2" size={15} color="#ef4444" />
                    <Text style={styles.deleteBtnText}>Delete</Text>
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
  modalOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
    zIndex: 1000,
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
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
    gap: 12,
    marginRight: 10,
  },
  headerIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  modalSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: 18,
    gap: 14,
  },
  sectionCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  flowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  flowBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  confidentialBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  confidentialText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ef4444',
    textTransform: 'uppercase',
  },
  infoLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  staffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  staffInitialsBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  staffInitialsText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Brand.orange,
  },
  staffNameText: {
    fontSize: 14,
    fontWeight: '700',
  },
  staffDeptText: {
    fontSize: 12,
    marginTop: 1,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  auditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  auditLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  auditValue: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  actionBtn: {
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderWidth: 1,
    gap: 6,
  },
  shareBtn: {
    width: 46,
  },
  editBtn: {
    flex: 2,
  },
  editBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  deleteBtn: {
    flex: 1,
  },
  deleteBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ef4444',
  },
});
