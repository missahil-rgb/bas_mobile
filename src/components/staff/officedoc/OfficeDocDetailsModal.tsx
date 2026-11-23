// Breadcrumb: bas_mobile/src/components/staff/officedoc/OfficeDocDetailsModal.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { OfficeDoc } from './officeDocService';
import { FLOW_CONFIG } from './officeDocConstants';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';

interface OfficeDocDetailsModalProps {
  visible: boolean;
  doc: OfficeDoc | null;
  onClose: () => void;
  onEdit?: (doc: OfficeDoc) => void;
  onDelete?: (doc: OfficeDoc) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export const OfficeDocDetailsModal: React.FC<OfficeDocDetailsModalProps> = ({
  visible,
  doc,
  onClose,
  onEdit,
  onDelete,
  canEdit = false,
  canDelete = false,
}) => {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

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

  if (!doc) return null;

  const flowConfig = FLOW_CONFIG[doc.flow] || FLOW_CONFIG.INWARD;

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

  const assignedStaffName = doc.staff
    ? `${doc.staff.firstName || ''} ${doc.staff.lastName || ''}`.trim()
    : null;

  const handledByName = doc.handledBy?.username || 'Staff Member';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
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
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Drag Handle */}
          <View style={styles.dragHandleWrap}>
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
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.flowBadge,
                  {
                    backgroundColor: isDark
                      ? flowConfig.bgColorDark
                      : flowConfig.bgColorLight,
                    borderColor: isDark
                      ? flowConfig.borderColorDark
                      : flowConfig.borderColorLight,
                  },
                ]}
              >
                <Feather
                  name={flowConfig.icon}
                  size={12}
                  color={flowConfig.color}
                />
                <Text style={[styles.flowBadgeText, { color: flowConfig.color }]}>
                  {flowConfig.label.toUpperCase()} REGISTRY
                </Text>
              </View>

              {doc.isConfidential && (
                <View style={styles.confidentialBadge}>
                  <Feather name="lock" size={10} color="#ef4444" />
                  <Text style={styles.confidentialText}>Confidential</Text>
                </View>
              )}
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={16} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.bodyContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Document Title */}
            <Text style={[styles.docTitle, { color: theme.text }]}>
              {doc.title}
            </Text>

            {/* Info Cards Grid */}
            <View style={styles.infoCard}>
              {/* Row 1: Party */}
              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Feather name="user" size={14} color={Brand.orange} />
                </View>
                <View style={styles.infoTexts}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    {doc.flow === 'INWARD' ? 'Sender (Received From)' : 'Receiver (Sent To)'}
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.text }]}>
                    {doc.otherParty}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.divider,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              />

              {/* Row 2: Assigned Staff */}
              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Feather name="user-check" size={14} color="#6366f1" />
                </View>
                <View style={styles.infoTexts}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    Assigned Staff
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.text }]}>
                    {assignedStaffName || 'General / Unassigned'}
                  </Text>
                  {doc.staff?.department?.name && (
                    <Text style={[styles.infoSubValue, { color: theme.textMuted }]}>
                      Department: {doc.staff.department.name}
                    </Text>
                  )}
                </View>
              </View>

              <View
                style={[
                  styles.divider,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              />

              {/* Row 3: Physical Location */}
              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Feather name="map-pin" size={14} color="#10b981" />
                </View>
                <View style={styles.infoTexts}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    Physical Storage Location
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.text }]}>
                    {doc.location || 'Not Specified'}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.divider,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              />

              {/* Row 4: Handled By */}
              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Feather name="shield" size={14} color="#ec4899" />
                </View>
                <View style={styles.infoTexts}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    Handled / Registered By
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.text }]}>
                    {handledByName}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.divider,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              />

              {/* Row 5: Date Registered */}
              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Feather name="calendar" size={14} color="#8b5cf6" />
                </View>
                <View style={styles.infoTexts}>
                  <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                    Date Logged
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.text }]}>
                    {formatDate(doc.createdAt)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Confidential Warning notice */}
            {doc.isConfidential && (
              <View
                style={[
                  styles.warningBanner,
                  {
                    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
                    borderColor: isDark ? 'rgba(239, 68, 68, 0.25)' : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-triangle" size={14} color="#ef4444" />
                <Text style={styles.warningText}>
                  This is a confidential correspondence. Please handle physical copies with security precautions.
                </Text>
              </View>
            )}
          </ScrollView>

          {/* Bottom Actions */}
          {(canEdit || canDelete) && (
            <View
              style={[
                styles.footerActions,
                {
                  borderTopColor: isDark ? '#262626' : '#f1f5f9',
                  paddingBottom: bottomInset,
                },
              ]}
            >
              {canDelete && onDelete && (
                <TouchableOpacity
                  style={[
                    styles.deleteActionBtn,
                    { backgroundColor: isDark ? '#2a1515' : '#fef2f2' },
                  ]}
                  onPress={() => {
                    onClose();
                    onDelete(doc);
                  }}
                  activeOpacity={0.8}
                >
                  <Feather name="trash-2" size={14} color="#ef4444" />
                  <Text style={styles.deleteActionText}>Delete</Text>
                </TouchableOpacity>
              )}

              {canEdit && onEdit && (
                <TouchableOpacity
                  style={[styles.editActionBtn, { backgroundColor: Brand.orange }]}
                  onPress={() => {
                    closeWithAnimation();
                    onEdit(doc);
                  }}
                  activeOpacity={0.8}
                >
                  <Feather name="edit-2" size={14} color="#ffffff" />
                  <Text style={styles.editActionText}>Edit Document</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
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
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '88%',
    overflow: 'hidden',
  },
  dragHandleWrap: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  flowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  flowBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  confidentialBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  confidentialText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ef4444',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyContent: {
    padding: 20,
    paddingBottom: 30,
  },
  docTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
    lineHeight: 26,
    marginBottom: 16,
  },
  infoCard: {
    borderRadius: 16,
    padding: 14,
    backgroundColor: 'rgba(128, 128, 128, 0.05)',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 8,
  },
  infoIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(128, 128, 128, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  infoTexts: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  infoSubValue: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#ef4444',
    lineHeight: 16,
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderTopWidth: 1,
    gap: 10,
  },
  deleteActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
  },
  deleteActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ef4444',
  },
  editActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  editActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
});

