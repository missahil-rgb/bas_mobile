// Breadcrumb: bas_mobile/src/components/admin/leave/AdminLeavePolicyModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
  ActivityIndicator,
  Animated,
  Alert,
} from 'react-native';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { LeaveType } from '../../staff/leave/leaveService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminLeavePolicyModalProps {
  visible: boolean;
  policy: LeaveType | null;
  onClose: () => void;
  onSave: (data: Partial<LeaveType>) => Promise<void>;
}

export const AdminLeavePolicyModal: React.FC<AdminLeavePolicyModalProps> = ({
  visible,
  policy,
  onClose,
  onSave,
}) => {
  const { isDark } = useTheme();
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [annualEntitlement, setAnnualEntitlement] = useState('12');
  const [minNoticeDays, setMinNoticeDays] = useState('0');
  const [maxAdvanceDays, setMaxAdvanceDays] = useState('60');

  // Switch states
  const [isPaid, setIsPaid] = useState(true);
  const [allowHalfDay, setAllowHalfDay] = useState(true);
  const [requiresDocument, setRequiresDocument] = useState(false);
  const [carryForwardEnabled, setCarryForwardEnabled] = useState(false);
  const [isActive, setIsActive] = useState(true);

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
    if (visible) {
      if (policy) {
        setName(policy.name || '');
        setCode(policy.code || '');
        setDescription(policy.description || '');
        setAnnualEntitlement(String(policy.annualEntitlement ?? 12));
        setMinNoticeDays(String(policy.minNoticeDays ?? 0));
        setMaxAdvanceDays(String(policy.maxAdvanceDays ?? 60));
        setIsPaid(policy.isPaid ?? true);
        setAllowHalfDay(policy.allowHalfDay ?? true);
        setRequiresDocument(policy.requiresDocument ?? false);
        setCarryForwardEnabled(policy.carryForwardEnabled ?? false);
        setIsActive(policy.isActive ?? true);
      } else {
        setName('');
        setCode('');
        setDescription('');
        setAnnualEntitlement('12');
        setMinNoticeDays('0');
        setMaxAdvanceDays('60');
        setIsPaid(true);
        setAllowHalfDay(true);
        setRequiresDocument(false);
        setCarryForwardEnabled(false);
        setIsActive(true);
      }
    }
  }, [visible, policy]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Please enter a policy name.');
      return;
    }
    if (!code.trim()) {
      Alert.alert('Validation Error', 'Please enter a policy code.');
      return;
    }

    hapticFeedback.selection();
    setSubmitting(true);
    try {
      const payload: Partial<LeaveType> = {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        description: description.trim() || undefined,
        annualEntitlement: Number(annualEntitlement) || 0,
        minNoticeDays: Number(minNoticeDays) || 0,
        maxAdvanceDays: Number(maxAdvanceDays) || 0,
        isPaid,
        allowHalfDay,
        requiresDocument,
        carryForwardEnabled,
        isActive,
      };

      await onSave(payload);
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Save Error', err?.message || 'Could not save leave policy.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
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
          {/* Grabber */}
          <View style={styles.grabberWrapper}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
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
                {policy ? 'Edit Leave Policy' : 'New Leave Policy'}
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                {policy
                  ? `Update ${policy.name} (${policy.code}) configuration`
                  : 'Define time-off entitlement quotas & rules'}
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
            {/* Basic Info Section */}
            <Text
              style={[
                styles.sectionHeading,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              BASIC INFORMATION
            </Text>

            {/* Policy Name Input */}
            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Policy Name <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g. Casual Leave, Sick Leave"
                placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Code Input */}
            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Policy Code <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g. CL, SL, PL"
                placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                value={code}
                onChangeText={setCode}
                autoCapitalize="characters"
                maxLength={8}
              />
            </View>

            {/* Description */}
            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Description
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Brief guidelines or rules for staff..."
                placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={2}
              />
            </View>

            {/* Entitlement Quotas Section */}
            <Text
              style={[
                styles.sectionHeading,
                { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 14 },
              ]}
            >
              ENTITLEMENT & CONSTRAINTS
            </Text>

            <View style={styles.rowTwoCols}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Annual Days
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  placeholder="12"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={annualEntitlement}
                  onChangeText={setAnnualEntitlement}
                  keyboardType="numeric"
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Min Notice Days
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  placeholder="0"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={minNoticeDays}
                  onChangeText={setMinNoticeDays}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Max Advance Days (Applying Ahead)
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="60"
                placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                value={maxAdvanceDays}
                onChangeText={setMaxAdvanceDays}
                keyboardType="numeric"
              />
            </View>

            {/* Policy Toggles */}
            <Text
              style={[
                styles.sectionHeading,
                { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 14 },
              ]}
            >
              RULES & PERMISSIONS
            </Text>

            {/* Paid Leave Switch */}
            <View
              style={[
                styles.switchCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.switchMeta}>
                <View style={styles.switchIconBox}>
                  <FontAwesome5 name="rupee-sign" size={12} color="#10b981" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.switchTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Paid Leave
                  </Text>
                  <Text
                    style={[
                      styles.switchSub,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    Full pay maintained without salary deduction
                  </Text>
                </View>
              </View>
              <Switch
                value={isPaid}
                onValueChange={setIsPaid}
                trackColor={{ false: '#475569', true: '#10b981' }}
                thumbColor="#ffffff"
              />
            </View>

            {/* Half Day Switch */}
            <View
              style={[
                styles.switchCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.switchMeta}>
                <View style={styles.switchIconBox}>
                  <Feather name="clock" size={13} color="#3b82f6" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.switchTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Allow Half Day
                  </Text>
                  <Text
                    style={[
                      styles.switchSub,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    Staff can apply for First Half or Second Half
                  </Text>
                </View>
              </View>
              <Switch
                value={allowHalfDay}
                onValueChange={setAllowHalfDay}
                trackColor={{ false: '#475569', true: Brand.orange }}
                thumbColor="#ffffff"
              />
            </View>

            {/* Require Document */}
            <View
              style={[
                styles.switchCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.switchMeta}>
                <View style={styles.switchIconBox}>
                  <Feather name="paperclip" size={13} color="#f59e0b" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.switchTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Require Attachment
                  </Text>
                  <Text
                    style={[
                      styles.switchSub,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    Staff must attach medical certificate or slip
                  </Text>
                </View>
              </View>
              <Switch
                value={requiresDocument}
                onValueChange={setRequiresDocument}
                trackColor={{ false: '#475569', true: Brand.orange }}
                thumbColor="#ffffff"
              />
            </View>



            {/* Active Policy Switch */}
            <View
              style={[
                styles.switchCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                  marginBottom: 20,
                },
              ]}
            >
              <View style={styles.switchMeta}>
                <View style={styles.switchIconBox}>
                  <Feather name="check-circle" size={13} color="#10b981" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.switchTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Active Status
                  </Text>
                  <Text
                    style={[
                      styles.switchSub,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    Available for staff to select and apply
                  </Text>
                </View>
              </View>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: '#475569', true: '#10b981' }}
                thumbColor="#ffffff"
              />
            </View>
          </ScrollView>

          {/* Action Footer */}
          <View
            style={[
              styles.footer,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: isDark ? '#222222' : '#f1f5f9',
                  borderColor: isDark ? '#333333' : '#e2e8f0',
                },
              ]}
              onPress={closeWithAnimation}
              disabled={submitting}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#ffffff' : '#475569' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.saveBtn,
                { backgroundColor: Brand.orange, opacity: submitting ? 0.7 : 1 },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather
                    name="check"
                    size={15}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.saveBtnText}>
                    {policy ? 'Update Policy' : 'Create Policy'}
                  </Text>
                </>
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
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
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
    width: '100%',
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  grabber: {
    width: 44,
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
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingHorizontal: 20,
    paddingTop: 14,
    maxHeight: 500,
  },
  sectionHeading: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  inputGroup: {
    marginBottom: 12,
  },
  rowTwoCols: {
    flexDirection: 'row',
  },
  inputLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 5,
  },
  textInput: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  textArea: {
    height: 64,
    textAlignVertical: 'top',
    paddingTop: 8,
  },
  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  switchMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  switchIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  switchSub: {
    fontSize: 10.5,
    marginTop: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 1.5,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});
