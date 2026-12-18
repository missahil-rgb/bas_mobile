// Breadcrumb: bas_mobile/src/components/admin/grievance/AdminGrievanceActionModal.tsx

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
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  AdminGrievance,
  GrievanceStatus,
  adminGrievanceService,
} from './adminGrievanceService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminGrievanceActionModalProps {
  visible: boolean;
  grievance: AdminGrievance | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onStatusUpdated: (updated: AdminGrievance) => void;
}

interface StatusOption {
  status: GrievanceStatus;
  label: string;
  desc: string;
  icon: string;
  color: string;
  bg: string;
}

const STATUS_OPTIONS: StatusOption[] = [
  {
    status: 'IN_PROGRESS',
    label: 'In Progress',
    desc: 'Ticket assigned and actively being investigated / addressed',
    icon: 'clock',
    color: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.12)',
  },
  {
    status: 'RESOLVED',
    label: 'Resolved',
    desc: 'Conflict resolved, issue addressed, or solution provided',
    icon: 'check-circle',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.12)',
  },
  {
    status: 'CLOSED',
    label: 'Closed',
    desc: 'Resolution confirmed by employee; ticket archived',
    icon: 'archive',
    color: '#64748b',
    bg: 'rgba(100, 116, 139, 0.12)',
  },
  {
    status: 'REJECTED',
    label: 'Rejected',
    desc: 'Deemed invalid, out of scope, or non-actionable under policy',
    icon: 'x-circle',
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.12)',
  },
  {
    status: 'OPEN',
    label: 'Open',
    desc: 'Reset ticket status back to open queue for review',
    icon: 'alert-circle',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
  },
];

export const AdminGrievanceActionModal: React.FC<AdminGrievanceActionModalProps> = ({
  visible,
  grievance,
  onClose,
  apiUrl,
  token,
  onStatusUpdated,
}) => {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

  const [selectedStatus, setSelectedStatus] = useState<GrievanceStatus>('IN_PROGRESS');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const scrollViewRef = React.useRef<any>(null);

  // Employee list for assigning handler
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedHandlerId, setSelectedHandlerId] = useState<string>('');
  const [showHandlerPicker, setShowHandlerPicker] = useState(false);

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
    if (visible && grievance) {
      const current = (grievance.status || 'OPEN').toUpperCase() as GrievanceStatus;
      if (current === 'OPEN') {
        setSelectedStatus('IN_PROGRESS');
      } else if (current === 'IN_PROGRESS') {
        setSelectedStatus('RESOLVED');
      } else {
        setSelectedStatus(current);
      }
      setRemarks('');
      setSelectedHandlerId(grievance.handlerId || '');

      if (apiUrl && token) {
        adminGrievanceService
          .getActiveEmployees(apiUrl, token)
          .then(setEmployees)
          .catch(() => {});
      }
    }
  }, [visible, grievance, apiUrl, token]);

  const handleSubmit = async () => {
    if (!grievance || !apiUrl || !token) return;

    setSubmitting(true);
    try {
      await adminGrievanceService.updateStatus(
        apiUrl,
        token,
        grievance.id,
        selectedStatus,
        selectedHandlerId || undefined
      );

      if (remarks.trim()) {
        try {
          await adminGrievanceService.addComment(
            apiUrl,
            token,
            grievance.id,
            `[Status Update: ${selectedStatus}] ${remarks.trim()}`
          );
        } catch (commentErr) {
          console.warn('Could not post status comment:', commentErr);
        }
      }

      hapticFeedback.success();
      onStatusUpdated({
        ...grievance,
        status: selectedStatus,
        handlerId: selectedHandlerId || grievance.handlerId,
      });
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Status Update Failed', err?.message || 'Could not update grievance');
    } finally {
      setSubmitting(false);
    }
  };

  if (!grievance) return null;

  const ticketRef = grievance.referenceId || `#TK-${grievance.id.slice(0, 6).toUpperCase()}`;
  const employeeName = grievance.employee
    ? `${grievance.employee.firstName || ''} ${grievance.employee.lastName || ''}`.trim()
    : grievance.contactName || 'Staff Member';

  const selectedHandlerEmployee = employees.find(
    (e) => (e.userId || e.id) === selectedHandlerId
  );
  const handlerDisplayName = selectedHandlerEmployee
    ? `${selectedHandlerEmployee.firstName || ''} ${selectedHandlerEmployee.lastName || ''}`.trim()
    : selectedHandlerId
    ? 'Assigned Officer'
    : 'None (Unassigned)';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              paddingBottom: bottomInset,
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

          {/* Modal Header Row matching Referral Modal */}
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
                Update Ticket Status
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                {ticketRef} • {employeeName}
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Scrollable Body */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollBody}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: 220 + bottomInset }]}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
          >
            {/* Ticket Subject Card */}
            <View
              style={[
                styles.summaryCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.summaryTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {grievance.title}
              </Text>
              <Text
                style={[
                  styles.summaryDesc,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
                numberOfLines={2}
              >
                {grievance.cleanDescription || grievance.description}
              </Text>
            </View>

            {/* Status Options List */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              SELECT TICKET STATUS
            </Text>

            <View style={styles.optionsList}>
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = selectedStatus === opt.status;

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
                          : '#ffffff',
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
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.optionIconBox,
                        {
                          backgroundColor: isSelected
                            ? Brand.orange
                            : isDark
                            ? '#262626'
                            : '#f1f5f9',
                        },
                      ]}
                    >
                      <Feather
                        name={opt.icon as any}
                        size={14}
                        color={isSelected ? '#ffffff' : opt.color}
                      />
                    </View>

                    <View style={styles.optionInfo}>
                      <Text
                        style={[
                          styles.optionTitle,
                          {
                            color: isSelected
                              ? Brand.orange
                              : isDark
                              ? '#ffffff'
                              : '#0f172a',
                            fontWeight: isSelected ? '700' : '600',
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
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
                      {isSelected && (
                        <Feather name="check" size={12} color="#ffffff" />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Assigned Handler Selection */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#8c8c8c' : '#64748b', marginTop: 14 },
              ]}
            >
              ASSIGN RESOLUTION OFFICER / HANDLER
            </Text>

            <TouchableOpacity
              style={[
                styles.handlerPickerButton,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
              onPress={() => setShowHandlerPicker(!showHandlerPicker)}
              activeOpacity={0.7}
            >
              <View style={styles.handlerPickerLeft}>
                <Feather
                  name="shield"
                  size={14}
                  color={selectedHandlerId ? Brand.orange : isDark ? '#737373' : '#94a3b8'}
                />
                <Text
                  style={[
                    styles.handlerPickerText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {handlerDisplayName}
                </Text>
              </View>
              <Feather
                name={showHandlerPicker ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>

            {showHandlerPicker && (
              <View
                style={[
                  styles.handlerDropdown,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
                    borderColor: isDark ? '#333333' : '#e2e8f0',
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.handlerDropdownItem}
                  onPress={() => {
                    setSelectedHandlerId('');
                    setShowHandlerPicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.handlerDropdownItemText,
                      { color: !selectedHandlerId ? Brand.orange : isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    • None (Leave Unassigned)
                  </Text>
                </TouchableOpacity>

                {employees.slice(0, 30).map((emp) => {
                  const empUserId = emp.userId || emp.id;
                  const isCur = selectedHandlerId === empUserId;
                  const name = `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.username || 'Officer';
                  const designation = emp.designation ? ` (${emp.designation})` : '';

                  return (
                    <TouchableOpacity
                      key={emp.id}
                      style={styles.handlerDropdownItem}
                      onPress={() => {
                        setSelectedHandlerId(empUserId);
                        setShowHandlerPicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.handlerDropdownItemText,
                          {
                            color: isCur
                              ? Brand.orange
                              : isDark
                              ? '#ffffff'
                              : '#0f172a',
                            fontWeight: isCur ? '700' : '400',
                          },
                        ]}
                      >
                        {isCur ? '✓ ' : '  '}
                        {name}
                        {designation}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* Remarks Input */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#8c8c8c' : '#64748b', marginTop: 14 },
              ]}
            >
              STATUS REMARKS / RESOLUTION NOTES (OPTIONAL)
            </Text>
            <TextInput
              style={[
                styles.textArea,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                  color: isDark ? '#ffffff' : '#0f172a',
                },
              ]}
              placeholder="Add explanation, action taken, or response for the employee..."
              placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
              multiline
              numberOfLines={3}
              value={remarks}
              onChangeText={setRemarks}
              onFocus={() => {
                setTimeout(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 120);
              }}
            />
          </ScrollView>

          {/* Action Button at bottom */}
          <View
            style={[
              styles.footer,
              { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.primaryActionBtn,
                {
                  backgroundColor: Brand.orange,
                  opacity: submitting ? 0.7 : 1,
                },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.88}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <Feather
                    name="edit-3"
                    size={15}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.primaryActionBtnText}>
                    Update Ticket Status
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
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '85%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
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
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSub: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingTop: 12,
    paddingBottom: 16,
  },
  summaryCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  summaryDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  optionsList: {
    gap: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  optionIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionInfo: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 13,
    marginBottom: 2,
  },
  optionDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handlerPickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
  },
  handlerPickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  handlerPickerText: {
    fontSize: 13,
    fontWeight: '500',
  },
  handlerDropdown: {
    maxHeight: 150,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
    paddingVertical: 4,
  },
  handlerDropdownItem: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  handlerDropdownItemText: {
    fontSize: 12,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    minHeight: 70,
    textAlignVertical: 'top',
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    borderRadius: 12,
  },
  primaryActionBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
