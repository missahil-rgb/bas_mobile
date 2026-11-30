// Breadcrumb: bas_mobile/src/components/admin/appointment/AdminAppointmentRequestModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  ActivityIndicator,
  Animated,
  PanResponder,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import { AdminEmployee } from '../../../services/adminEmployeeService';
import {
  AppointmentRequest,
  adminAppointmentService,
  formatAppointmentDate,
  formatAppointmentTimeOnly,
} from './adminAppointmentService';

export interface AdminAppointmentRequestModalProps {
  visible: boolean;
  request: AppointmentRequest | null;
  employees: AdminEmployee[];
  onClose: () => void;
  apiUrl: string;
  token: string;
  onSuccess: () => void;
}

export const AdminAppointmentRequestModal: React.FC<AdminAppointmentRequestModalProps> = ({
  visible,
  request,
  employees,
  onClose,
  apiUrl,
  token,
  onSuccess,
}) => {
  const { isDark } = useTheme();

  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [comment, setComment] = useState('');
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  // Staff picker dropdown
  const [staffDropdownOpen, setStaffDropdownOpen] = useState(false);
  const [staffSearch, setStaffSearch] = useState('');

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
    backdropOpacity,
  } = useBottomSheetDismiss({ visible, onClose });

  // Dedicated PanResponder for instant drag handle dismiss
  const headerPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 0,
        onMoveShouldSetPanResponderCapture: (_, gestureState) => gestureState.dy > 0,
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dy > 45 || gestureState.vy > 0.3) {
            closeWithAnimation();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              bounciness: 3,
              speed: 16,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateY, {
            toValue: 0,
            bounciness: 3,
            speed: 16,
            useNativeDriver: true,
          }).start();
        },
      }),
    [translateY, closeWithAnimation]
  );

  useEffect(() => {
    if (!visible) return;
    setComment('');
    setStaffDropdownOpen(false);
    setStaffSearch('');
    setLoadingAction(null);

    if (request) {
      setSelectedEmployeeId(
        request.preferredEmployeeId || request.preferredEmployee?.id || ''
      );
    } else {
      setSelectedEmployeeId('');
    }
  }, [visible, request]);

  if (!request) return null;

  const cardBg = isDark ? '#141414' : '#ffffff';
  const dividerColor = isDark ? '#262626' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const textMutedColor = isDark ? '#94a3b8' : '#64748b';

  const clientName =
    request.client?.companyName ||
    request.client?.clientName ||
    `${request.client?.firstName || ''} ${request.client?.lastName || ''}`.trim() ||
    'Client';

  const dateStr = formatAppointmentDate(request.preferredStart);
  const timeStr = formatAppointmentTimeOnly(request.preferredStart);

  const selectedEmployeeName = useMemo(() => {
    if (!selectedEmployeeId) return '';
    const emp = employees.find((e) => e.id === selectedEmployeeId);
    if (!emp) return '';
    return `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
  }, [employees, selectedEmployeeId]);

  const filteredEmployees = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    const activeList = employees.filter((e) => e.status === 'ACTIVE' || e.id === selectedEmployeeId);
    if (!q) return activeList.slice(0, 30);
    return activeList
      .filter((e) => {
        const full = `${e.firstName || ''} ${e.lastName || ''}`.toLowerCase();
        const dept = typeof e.department === 'string' ? e.department : e.department?.name || '';
        return full.includes(q) || dept.toLowerCase().includes(q);
      })
      .slice(0, 30);
  }, [employees, staffSearch, selectedEmployeeId]);

  const handleAction = async (type: 'APPROVE' | 'REJECT' | 'RETURN') => {
    if (type === 'APPROVE' && !selectedEmployeeId) {
      Alert.alert('Required', 'Please assign a staff member before approving.');
      hapticFeedback.error();
      return;
    }

    try {
      setLoadingAction(type);
      hapticFeedback.selection();

      if (type === 'APPROVE') {
        await adminAppointmentService.approveRequest(apiUrl, token, request.id, {
          employeeId: selectedEmployeeId,
          startTime: request.preferredStart,
          endTime: request.preferredEnd || undefined,
          notes: comment.trim() || undefined,
        });
        hapticFeedback.success();
      } else if (type === 'REJECT') {
        await adminAppointmentService.rejectRequest(apiUrl, token, request.id, comment.trim() || undefined);
        hapticFeedback.success();
      } else {
        await adminAppointmentService.returnRequest(apiUrl, token, request.id, comment.trim() || undefined);
        hapticFeedback.success();
      }

      closeWithAnimation();
      onSuccess();
    } catch (err: any) {
      console.error('[AdminAppointmentRequestModal] Action error:', err);
      hapticFeedback.error();
      Alert.alert('Operation Failed', err?.message || 'Failed to process request.');
    } finally {
      setLoadingAction(null);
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
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: 'rgba(0, 0, 0, 0.65)', opacity: backdropOpacity },
          ]}
        />
        <TouchableOpacity
          style={styles.touchOutside}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.modalSheet,
            {
              backgroundColor: cardBg,
              borderTopColor: dividerColor,
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Top Drag Handle */}
          <View style={styles.handleWrap} {...headerPanResponder.panHandlers}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#4b5563' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View style={styles.modalHeader} {...headerPanResponder.panHandlers}>
            <View style={styles.headerTitleWrap}>
              <View style={[styles.headerIcon, { backgroundColor: '#0284c7' }]}>
                <Feather name="inbox" size={16} color="#ffffff" />
              </View>
              <View style={styles.headerTextWrap}>
                <Text style={[styles.modalTitle, { color: textColor }]}>
                  Process Client Request
                </Text>
                <Text style={[styles.modalSub, { color: textMutedColor }]}>
                  Review and schedule client appointment
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.06)'
                    : '#f1f5f9',
                },
              ]}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Feather name="x" size={18} color={textColor} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bounces={true}
            overScrollMode="always"
            style={[styles.formScroll, { backgroundColor: cardBg }]}
            contentContainerStyle={styles.formContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Request Summary Card */}
            <View
              style={[
                styles.summaryCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: dividerColor,
                },
              ]}
            >
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: textMutedColor }]}>Client:</Text>
                <Text style={[styles.summaryValue, { color: textColor }]}>{clientName}</Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: textMutedColor }]}>Requested:</Text>
                <Text style={[styles.summaryValue, { color: '#0284c7', fontWeight: '700' }]}>
                  {dateStr}, {timeStr}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: textMutedColor }]}>Subject:</Text>
                <Text style={[styles.summaryValue, { color: textColor }]}>
                  {request.title || 'Client Meeting'}
                </Text>
              </View>

              {request.description ? (
                <View style={[styles.summaryRow, { alignItems: 'flex-start' }]}>
                  <Text style={[styles.summaryLabel, { color: textMutedColor }]}>Notes:</Text>
                  <Text style={[styles.summaryValue, { color: textMutedColor, flex: 1 }]}>
                    {request.description}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Field: Assign Staff */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: textColor }]}>
                ASSIGN STAFF <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>

              <TouchableOpacity
                style={[
                  styles.pickerTrigger,
                  { backgroundColor: cardBg, borderColor: dividerColor },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setStaffDropdownOpen((prev) => !prev);
                }}
                activeOpacity={0.7}
              >
                <View style={styles.pickerLeftWrap}>
                  <Feather
                    name="user"
                    size={16}
                    color={selectedEmployeeId ? '#0284c7' : textMutedColor}
                    style={styles.fieldLeftIcon}
                  />
                  <Text
                    style={[
                      styles.pickerTriggerText,
                      { color: selectedEmployeeId ? textColor : textMutedColor },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedEmployeeName || 'Select Staff Member...'}
                  </Text>
                </View>
                <Feather
                  name={staffDropdownOpen ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={textMutedColor}
                />
              </TouchableOpacity>

              {staffDropdownOpen && (
                <View
                  style={[
                    styles.dropdownBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: dividerColor,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.dropdownSearchRow,
                      { borderBottomColor: dividerColor },
                    ]}
                  >
                    <Feather name="search" size={13} color={textMutedColor} />
                    <TextInput
                      style={[styles.dropdownSearchInput, { color: textColor }]}
                      placeholder="Search employee..."
                      placeholderTextColor={textMutedColor}
                      value={staffSearch}
                      onChangeText={setStaffSearch}
                      autoCapitalize="none"
                    />
                  </View>

                  <ScrollView
                    style={styles.dropdownList}
                    nestedScrollEnabled
                    keyboardShouldPersistTaps="handled"
                  >
                    {filteredEmployees.map((emp) => {
                      const isChosen = emp.id === selectedEmployeeId;
                      return (
                        <TouchableOpacity
                          key={emp.id}
                          style={[
                            styles.dropdownItem,
                            isChosen && {
                              backgroundColor: isDark
                                ? 'rgba(2, 132, 199, 0.15)'
                                : '#e0f2fe',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setSelectedEmployeeId(emp.id);
                            setStaffDropdownOpen(false);
                          }}
                        >
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.dropdownItemName,
                                {
                                  color: isChosen ? '#0284c7' : textColor,
                                  fontWeight: isChosen ? '700' : '500',
                                },
                              ]}
                            >
                              {emp.firstName} {emp.lastName}
                            </Text>
                            <Text style={[styles.dropdownItemSub, { color: textMutedColor }]}>
                              {emp.designation || 'Staff'}
                            </Text>
                          </View>
                          {isChosen && <Feather name="check" size={14} color="#0284c7" />}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Field: Reason / Comment (Optional) */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: textColor }]}>
                REASON / COMMENT (OPTIONAL)
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: cardBg,
                    borderColor: dividerColor,
                    color: textColor,
                  },
                ]}
                placeholder="Provide a reason for return or rejection..."
                placeholderTextColor={textMutedColor}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                value={comment}
                onChangeText={setComment}
              />
            </View>
          </ScrollView>

          {/* Bottom Action Buttons: Reject, Return, Confirm matching website */}
          <View style={[styles.bottomBar, { backgroundColor: cardBg, borderTopColor: dividerColor }]}>
            <View style={styles.actionsRow}>
              {/* Reject Button */}
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2',
                    borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
                  },
                ]}
                onPress={() => handleAction('REJECT')}
                disabled={Boolean(loadingAction)}
                activeOpacity={0.7}
              >
                {loadingAction === 'REJECT' ? (
                  <ActivityIndicator size="small" color="#ef4444" />
                ) : (
                  <Text style={[styles.actionBtnText, { color: '#ef4444' }]}>Reject</Text>
                )}
              </TouchableOpacity>

              {/* Return Button */}
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.15)' : '#fffbeb',
                    borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
                  },
                ]}
                onPress={() => handleAction('RETURN')}
                disabled={Boolean(loadingAction)}
                activeOpacity={0.7}
              >
                {loadingAction === 'RETURN' ? (
                  <ActivityIndicator size="small" color="#f59e0b" />
                ) : (
                  <Text style={[styles.actionBtnText, { color: '#f59e0b' }]}>Return</Text>
                )}
              </TouchableOpacity>

              {/* Confirm / Approve Button */}
              <TouchableOpacity
                style={[styles.actionBtn, styles.confirmBtn, { backgroundColor: '#0284c7' }]}
                onPress={() => handleAction('APPROVE')}
                disabled={Boolean(loadingAction)}
                activeOpacity={0.8}
              >
                {loadingAction === 'APPROVE' ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={[styles.actionBtnText, { color: '#ffffff' }]}>Confirm</Text>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.cancelLinkBtn}
              onPress={closeWithAnimation}
              disabled={Boolean(loadingAction)}
              activeOpacity={0.7}
            >
              <Text style={[styles.cancelLinkText, { color: textMutedColor }]}>Cancel</Text>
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
    justifyContent: 'flex-end',
  },
  touchOutside: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    height: '75%',
    maxHeight: '75%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
  },
  handleWrap: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 40,
    height: 4.5,
    borderRadius: 3,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    gap: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  modalSub: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formScroll: {
    flex: 1,
  },
  formContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 14,
  },
  summaryCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summaryLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    width: 74,
  },
  summaryValue: {
    fontSize: 12.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  pickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    borderRadius: 10,
    borderWidth: 1.2,
    paddingHorizontal: 12,
  },
  pickerLeftWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldLeftIcon: {
    marginRight: 8,
  },
  pickerTriggerText: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  dropdownBox: {
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  dropdownSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 12.5,
    paddingVertical: 2,
  },
  dropdownList: {
    maxHeight: 160,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  dropdownItemName: {
    fontSize: 12.5,
  },
  dropdownItemSub: {
    fontSize: 10.5,
    marginTop: 1,
  },
  textArea: {
    borderRadius: 10,
    borderWidth: 1.2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    minHeight: 64,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 6,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtn: {
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  cancelLinkBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  cancelLinkText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
