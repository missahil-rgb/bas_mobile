// Breadcrumb: bas_mobile/src/components/admin/attendance-controls/AdminIpModals.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  Animated,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import {
  IpEntry,
  adminAttendanceControlService,
} from './adminAttendanceControlService';

// ── 1. CREATE / EDIT IP MODAL (matches web IpModal.tsx) ──
export interface AdminIpFormModalProps {
  visible: boolean;
  mode: 'create' | 'edit';
  initialData?: Partial<IpEntry> | null;
  existingIps: IpEntry[];
  currentSystemIp: string;
  onClose: () => void;
  onSubmit: (label: string, ip: string) => Promise<void>;
}

export const AdminIpFormModal: React.FC<AdminIpFormModalProps> = ({
  visible,
  mode,
  initialData,
  existingIps,
  currentSystemIp,
  onClose,
  onSubmit,
}) => {
  const { isDark } = useTheme();
  const [label, setLabel] = useState('');
  const [ip, setIp] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const {
    keyboardHeight,
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  useEffect(() => {
    if (visible) {
      setError(null);
      setLabel(initialData?.label || '');
      setIp(initialData?.ip || '');
    }
  }, [visible, mode, initialData]);

  const handleIpChange = (text: string) => {
    setIp(adminAttendanceControlService.formatIpInput(text));
    setError(null);
  };

  const handleSave = async () => {
    setError(null);
    const cleanLabel = label.trim();
    const cleanIp = ip.trim();

    if (!cleanLabel) {
      setError('Location Label is required.');
      return;
    }
    if (!cleanIp) {
      setError('IP Address is required.');
      return;
    }
    if (!adminAttendanceControlService.isValidIpv4(cleanIp)) {
      setError('Invalid IP Address format (e.g., 192.168.1.1).');
      return;
    }

    const isDuplicate = existingIps.some((existingItem) => {
      if (
        mode === 'edit' &&
        initialData?.id &&
        String(existingItem.id) === String(initialData.id)
      ) {
        return false;
      }
      return existingItem.ip === cleanIp;
    });

    if (isDuplicate) {
      setError('This IP Address is already allowed.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit(cleanLabel, cleanIp);
      hapticFeedback.success();
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      setError(err?.message || 'Failed to save configuration.');
    } finally {
      setSaving(false);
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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
        style={[
          styles.overlay,
          androidPaddingBottom > 0
            ? { paddingBottom: androidPaddingBottom }
            : null,
        ]}
      >
        <TouchableOpacity
          style={{ flex: 1, minHeight: 24 }}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              maxHeight: keyboardHeight > 0 ? '94%' : '88%',
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View
              style={[
                styles.dragBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
            <View
              style={[
                styles.headerRow,
                { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View style={styles.headerLeft}>
                <View
                  style={[
                    styles.headerIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.14)'
                        : '#fff7ed',
                    },
                  ]}
                >
                  <Feather name="wifi" size={18} color={Brand.orange} />
                </View>
                <View>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {mode === 'create' ? 'Add Allowed IP' : 'Edit IP Address'}
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    CONFIGURE NETWORK ACCESS FOR ATTENDANCE
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            ref={scrollViewRef}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            style={styles.modalScroll}
            contentContainerStyle={[
              styles.scrollContent,
              keyboardHeight > 0 ? { paddingBottom: 24 } : null,
            ]}
          >
            {error ? (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.14)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.35)'
                      : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-circle" size={14} color="#ef4444" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View
              onLayout={(e) => registerFieldY('label', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                LOCATION LABEL *
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="globe"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. Head Office Wi-Fi"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={label}
                  onChangeText={setLabel}
                  onFocus={() => handleFieldFocus('label')}
                />
              </View>
            </View>

            <View
              onLayout={(e) => registerFieldY('ip', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 16 },
                ]}
              >
                IP ADDRESS (IPv4) *
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor:
                      error && error.includes('IP')
                        ? '#ef4444'
                        : isDark
                        ? '#2e2e2e'
                        : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="wifi"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' },
                  ]}
                  placeholder="e.g. 192.168.1.1"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={ip}
                  onChangeText={handleIpChange}
                  onFocus={() => handleFieldFocus('ip')}
                  keyboardType="numeric"
                  maxLength={15}
                />
              </View>

              {currentSystemIp ? (
                <TouchableOpacity
                  onPress={() => {
                    hapticFeedback.selection();
                    setIp(currentSystemIp);
                    setError(null);
                  }}
                  style={[
                    styles.useCurrentChip,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.14)'
                        : '#fff7ed',
                      borderColor: isDark
                        ? 'rgba(249, 115, 22, 0.3)'
                        : '#fed7aa',
                    },
                  ]}
                  activeOpacity={0.75}
                >
                  <Feather name="check" size={12} color={Brand.orange} />
                  <Text style={styles.useCurrentText}>
                    Use Current IP ({currentSystemIp})
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </ScrollView>

          <View
            style={[
              styles.footerRow,
              {
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
                backgroundColor: isDark ? '#141414' : '#ffffff',
                paddingBottom:
                  keyboardHeight > 0
                    ? 12
                    : Platform.OS === 'ios'
                    ? 28
                    : 16,
              },
            ]}
          >
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.cancelBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              style={[styles.primaryBtn, { opacity: saving ? 0.6 : 1 }]}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="save" size={14} color="#ffffff" />
              )}
              <Text style={styles.primaryBtnText}>
                {mode === 'create' ? 'Save IP' : 'Update IP'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ── 2. VIEW IP DETAIL MODAL (matches web ViewIpModal.tsx) ──
export interface AdminIpDetailModalProps {
  visible: boolean;
  ipEntry: IpEntry | null;
  onClose: () => void;
  onEdit: () => void;
  onCopy: (ip: string) => void;
}

export const AdminIpDetailModal: React.FC<AdminIpDetailModalProps> = ({
  visible,
  ipEntry,
  onClose,
  onEdit,
  onCopy,
}) => {
  const { isDark } = useTheme();
  const { translateY, panResponder, closeWithAnimation, handleBackdropPress } =
    useBottomSheetDismiss({ visible, onClose });

  if (!ipEntry) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={{ flex: 1 }}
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
        >
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View
              style={[
                styles.dragBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
            <View
              style={[
                styles.headerRow,
                { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View style={styles.headerLeft}>
                <View
                  style={[
                    styles.headerIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(59, 130, 246, 0.16)'
                        : '#eff6ff',
                    },
                  ]}
                >
                  <Feather
                    name="globe"
                    size={18}
                    color={isDark ? '#60a5fa' : '#2563eb'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {ipEntry.label}
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    IP DETAILS
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.detailBody}>
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onCopy(ipEntry.ip);
              }}
              activeOpacity={0.78}
              style={[
                styles.ipHighlightCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.ipCaptionRow}>
                <Feather name="wifi" size={12} color={Brand.orange} />
                <Text
                  style={[
                    styles.ipHighlightLabel,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  IP ADDRESS (v4) • TAP TO COPY
                </Text>
              </View>
              <Text
                style={[
                  styles.ipHighlightValue,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {ipEntry.ip}
              </Text>
            </TouchableOpacity>

            <View
              style={[
                styles.metaRow,
                { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View style={styles.metaItem}>
                <Feather
                  name="calendar"
                  size={13}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
                <Text
                  style={[
                    styles.metaText,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {adminAttendanceControlService.formatDate(ipEntry.createdAt)}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Feather
                  name="clock"
                  size={13}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
                <Text
                  style={[
                    styles.metaText,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {adminAttendanceControlService.formatTime(ipEntry.createdAt)}
                </Text>
              </View>
            </View>
          </View>

          <View
            style={[
              styles.footerRow,
              {
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.cancelBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Close
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                closeWithAnimation();
                onEdit();
              }}
              style={styles.primaryBtn}
              activeOpacity={0.85}
            >
              <Feather name="edit-2" size={14} color="#ffffff" />
              <Text style={styles.primaryBtnText}>Edit IP</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

// ── 3. DELETE IP MODAL (matches web DeleteIPModal.tsx) ──
export interface AdminDeleteIpModalProps {
  visible: boolean;
  ipLabel: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export const AdminDeleteIpModal: React.FC<AdminDeleteIpModalProps> = ({
  visible,
  ipLabel,
  onClose,
  onConfirm,
}) => {
  const { isDark } = useTheme();
  const [deleting, setDeleting] = useState(false);

  const { translateY, panResponder, closeWithAnimation, handleBackdropPress } =
    useBottomSheetDismiss({ visible, onClose });

  const handleConfirm = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await onConfirm();
      hapticFeedback.success();
      closeWithAnimation();
    } catch {
      hapticFeedback.error();
    } finally {
      setDeleting(false);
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
      <View style={styles.overlay}>
        <TouchableOpacity
          style={{ flex: 1 }}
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
        >
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View
              style={[
                styles.dragBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          <View style={styles.deleteBody}>
            <View
              style={[
                styles.deleteIconCircle,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.14)'
                    : '#fef2f2',
                },
              ]}
            >
              <Feather name="alert-triangle" size={26} color="#ef4444" />
            </View>
            <Text
              style={[
                styles.deleteTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Remove IP Address?
            </Text>
            <Text
              style={[
                styles.deleteSub,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Are you sure you want to remove{' '}
              <Text
                style={{
                  fontWeight: '800',
                  color: isDark ? '#ffffff' : '#0f172a',
                }}
              >
                "{ipLabel}"
              </Text>
              ? Users connected to this network will no longer be able to mark
              attendance.
            </Text>
          </View>

          <View
            style={[
              styles.footerRow,
              {
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            <TouchableOpacity
              onPress={closeWithAnimation}
              disabled={deleting}
              style={[
                styles.cancelBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleConfirm}
              disabled={deleting}
              style={[styles.dangerBtn, { opacity: deleting ? 0.6 : 1 }]}
            >
              {deleting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="trash-2" size={14} color="#ffffff" />
              )}
              <Text style={styles.dangerBtnText}>
                {deleting ? 'Removing...' : 'Yes, Remove'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    maxHeight: '88%',
    flexShrink: 1,
    overflow: 'hidden',
  },
  dragArea: {
    paddingTop: 10,
    flexShrink: 0,
  },
  dragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  headerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    flexShrink: 1,
  },
  scrollContent: {
    padding: 18,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    color: '#ef4444',
    fontSize: 12.5,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 8,
    marginLeft: 2,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  useCurrentChip: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  useCurrentText: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.orange,
  },
  footerRow: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  detailBody: {
    padding: 18,
    gap: 16,
  },
  ipHighlightCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  ipCaptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  ipHighlightLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  ipHighlightValue: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    borderTopWidth: 1,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  deleteBody: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 20,
    alignItems: 'center',
  },
  deleteIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  deleteTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  deleteSub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#dc2626',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  dangerBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});

