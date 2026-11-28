// Breadcrumb: bas_mobile/src/components/admin/parcel/AdminParcelDetailModal.tsx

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
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  Parcel,
  adminParcelService,
  formatParcelDateTime,
  formatParcelInr,
  getParcelFlowTheme,
  getReceiverDisplayName,
  getSenderDisplayName,
} from './adminParcelService';

export interface AdminParcelDetailModalProps {
  visible: boolean;
  parcel: Parcel | null;
  onClose: () => void;
  apiUrl: string;
  token: string;
  canEdit?: boolean;
  canDelete?: boolean;
  onEdit: (parcel: Parcel) => void;
  onDeleted: (id: string) => void;
}

export const AdminParcelDetailModal: React.FC<AdminParcelDetailModalProps> = ({
  visible,
  parcel,
  onClose,
  apiUrl,
  token,
  canEdit = true,
  canDelete = true,
  onEdit,
  onDeleted,
}) => {
  const { isDark } = useTheme();
  const [detailedParcel, setDetailedParcel] = useState<Parcel | null>(parcel);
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
    setDetailedParcel(parcel);
    if (!visible || !parcel?.id || !apiUrl || !token) return;
    let active = true;
    adminParcelService
      .getById(apiUrl, token, parcel.id)
      .then((fresh) => {
        if (active && fresh) setDetailedParcel(fresh);
      })
      .catch(() => {
        // Fallback smoothly to list item if detail fetch fails
      });
    return () => {
      active = false;
    };
  }, [visible, parcel, apiUrl, token]);

  const current = detailedParcel || parcel;
  if (!current) return null;

  const flowTheme = getParcelFlowTheme(current.flow);
  const senderName = getSenderDisplayName(current);
  const receiverName = getReceiverDisplayName(current);
  const isInward = (current.flow || '').toUpperCase() === 'INWARD';
  const relevantAddress = isInward
    ? current.dispatchAddress
    : current.deliveryAddress;

  const handleDelete = () => {
    if (!apiUrl || !token) return;
    const performDelete = async () => {
      setDeleting(true);
      try {
        await adminParcelService.remove(apiUrl, token, current.id);
        hapticFeedback.success();
        onDeleted(current.id);
        closeWithAnimation();
      } catch (err: any) {
        hapticFeedback.error();
        Alert.alert('Delete Failed', err?.message || 'Unable to delete parcel.');
      } finally {
        setDeleting(false);
      }
    };

    const label = current.trackingNumber
      ? `#${current.trackingNumber}`
      : `${current.typeOfPost} entry`;

    if (Platform.OS === 'web') {
      if (window.confirm(`Delete parcel record for ${label}?`)) {
        performDelete();
      }
    } else {
      Alert.alert(
        'Delete Parcel Log',
        `Are you sure you want to delete the record for ${label}?`,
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
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          <View style={styles.grabberWrapper}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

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
                Parcel Details
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                {current.trackingNumber
                  ? `#${current.trackingNumber}`
                  : 'NO-TRACKING-ID'}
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
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Status / Flow Row */}
            <View style={styles.statusRow}>
              <Text
                style={[
                  styles.sectionLabel,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                STATUS / FLOW
              </Text>
              <View
                style={[
                  styles.flowBadge,
                  {
                    backgroundColor: flowTheme.bg,
                    borderColor: flowTheme.border,
                  },
                ]}
              >
                <Feather
                  name={flowTheme.icon}
                  size={12}
                  color={flowTheme.color}
                  style={{ marginRight: 4 }}
                />
                <Text style={[styles.flowText, { color: flowTheme.color }]}>
                  {flowTheme.label}
                </Text>
              </View>
            </View>

            {/* Purpose Card */}
            {current.purpose ? (
              <View
                style={[
                  styles.cardBlock,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.miniLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  REASON / PURPOSE
                </Text>
                <Text
                  style={[
                    styles.purposeBody,
                    { color: isDark ? '#e5e5e5' : '#1e293b' },
                  ]}
                >
                  {current.purpose}
                </Text>
              </View>
            ) : null}

            {/* Route Timeline (From -> To) matching ViewParcelModal.tsx */}
            <View
              style={[
                styles.cardBlock,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.timelineWrap}>
                <View style={styles.timelineRow}>
                  <View
                    style={[
                      styles.timelineDot,
                      { backgroundColor: isDark ? '#525252' : '#cbd5e1' },
                    ]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.miniLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      FROM (SENDER)
                    </Text>
                    <Text
                      style={[
                        styles.partyValue,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {senderName}
                    </Text>
                    {current.dispatchAddress ? (
                      <Text
                        style={[
                          styles.addressText,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        {current.dispatchAddress}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View
                  style={[
                    styles.timelineConnector,
                    { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
                  ]}
                />

                <View style={styles.timelineRow}>
                  <View
                    style={[
                      styles.timelineDot,
                      { backgroundColor: Brand.orange },
                    ]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.miniLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      TO (RECEIVER)
                    </Text>
                    <Text
                      style={[
                        styles.partyValue,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {receiverName}
                    </Text>
                    {current.deliveryAddress ? (
                      <Text
                        style={[
                          styles.addressText,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        {current.deliveryAddress}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </View>
            </View>

            {/* Metadata 2x2 Grid matching ViewParcelModal.tsx */}
            <View
              style={[
                styles.gridCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.gridRow}>
                <View style={styles.gridCell}>
                  <Text
                    style={[
                      styles.miniLabel,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    COURIER TYPE
                  </Text>
                  <Text
                    style={[
                      styles.gridValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {current.typeOfPost || '-'}
                  </Text>
                </View>

                <View style={styles.gridCell}>
                  <Text
                    style={[
                      styles.miniLabel,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    COST
                  </Text>
                  <Text style={[styles.gridValue, { color: '#10b981' }]}>
                    {formatParcelInr(current.cost)}
                  </Text>
                </View>
              </View>

              <View style={[styles.gridRow, { marginTop: 14 }]}>
                <View style={styles.gridCell}>
                  <Text
                    style={[
                      styles.miniLabel,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    DATE & TIME
                  </Text>
                  <Text
                    style={[
                      styles.gridValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {formatParcelDateTime(current.date || current.createdAt)}
                  </Text>
                </View>

                <View style={styles.gridCell}>
                  <Text
                    style={[
                      styles.miniLabel,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    HANDLED BY
                  </Text>
                  <Text
                    style={[
                      styles.gridValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {current.handledBy?.username || 'System'}
                  </Text>
                </View>
              </View>
            </View>

            {relevantAddress && !current.dispatchAddress && !current.deliveryAddress ? (
              <View
                style={[
                  styles.cardBlock,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.miniLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  ADDRESS
                </Text>
                <Text
                  style={[
                    styles.purposeBody,
                    { color: isDark ? '#e5e5e5' : '#1e293b' },
                  ]}
                >
                  {relevantAddress}
                </Text>
              </View>
            ) : null}

            {/* Action Buttons */}
            {(canEdit || canDelete) && (
              <View style={styles.actionRow}>
                {canDelete && (
                  <TouchableOpacity
                    style={[
                      styles.deleteBtn,
                      {
                        backgroundColor: isDark
                          ? 'rgba(239, 68, 68, 0.14)'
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
                        <Feather name="trash-2" size={14} color="#ef4444" />
                        <Text style={styles.deleteText}>Delete</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}

                {canEdit && (
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => {
                      hapticFeedback.selection();
                      closeWithAnimation();
                      onEdit(current);
                    }}
                    activeOpacity={0.85}
                  >
                    <Feather name="edit-2" size={14} color="#ffffff" />
                    <Text style={styles.editText}>Edit Entry</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </ScrollView>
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
    maxHeight: '88%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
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
    fontSize: 11.5,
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
    flexGrow: 0,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 28,
    gap: 14,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  flowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  flowText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  cardBlock: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  miniLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  purposeBody: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  timelineWrap: {
    gap: 2,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 3,
  },
  timelineConnector: {
    width: 2,
    height: 16,
    marginLeft: 4,
    marginVertical: 2,
  },
  partyValue: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 1,
  },
  addressText: {
    fontSize: 11.5,
    marginTop: 3,
    lineHeight: 16,
  },
  gridCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  gridCell: {
    flex: 1,
    gap: 3,
  },
  gridValue: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  deleteBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  deleteText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '800',
  },
  editBtn: {
    flex: 2,
    height: 46,
    borderRadius: 14,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  editText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
});

