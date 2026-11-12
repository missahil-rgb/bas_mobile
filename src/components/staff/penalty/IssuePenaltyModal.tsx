// Breadcrumb: bas_mobile/src/components/staff/penalty/IssuePenaltyModal.tsx

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
  Alert,
  Animated,
  PanResponder,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { penaltyService, IssuePenaltyPayload } from './penaltyService';

interface IssuePenaltyModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: IssuePenaltyPayload) => Promise<void>;
  apiUrl: string;
  token: string;
}

export const IssuePenaltyModal: React.FC<IssuePenaltyModalProps> = ({
  visible,
  onClose,
  onSubmit,
  apiUrl,
  token,
}) => {
  const { theme, isDark } = useTheme();

  const [employees, setEmployees] = useState<
    { id: string; firstName: string; lastName: string; designation?: string }[]
  >([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [penaltyDate, setPenaltyDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showEmployeePicker, setShowEmployeePicker] = useState(false);

  // Gesture translateY for bottom-sheet slide-up and dragging down to dismiss
  const translateY = useRef(new Animated.Value(600)).current;
  const isClosingRef = useRef(false);
  const modalOpenedAtRef = useRef(0);
  const scrollOffsetRef = useRef(0);

  const closeWithAnimation = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    Animated.timing(translateY, {
      toValue: 600,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      isClosingRef.current = false;
      onClose();
    });
  }, [onClose, translateY]);

  const handleBackdropPress = useCallback(() => {
    if (Date.now() - modalOpenedAtRef.current < 450) {
      return;
    }
    closeWithAnimation();
  }, [closeWithAnimation]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return (
            scrollOffsetRef.current <= 0 &&
            gestureState.dy > 8 &&
            gestureState.dy > Math.abs(gestureState.dx) * 1.5
          );
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return (
            scrollOffsetRef.current <= 0 &&
            gestureState.dy > 8 &&
            gestureState.dy > Math.abs(gestureState.dx) * 1.5
          );
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dy > 75 || gestureState.vy > 0.5) {
            closeWithAnimation();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              bounciness: 4,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateY, {
            toValue: 0,
            bounciness: 4,
            useNativeDriver: true,
          }).start();
        },
      }),
    [closeWithAnimation, translateY]
  );

  useEffect(() => {
    if (visible) {
      modalOpenedAtRef.current = Date.now();
      isClosingRef.current = false;
      translateY.setValue(600);
      Animated.spring(translateY, {
        toValue: 0,
        bounciness: 3,
        speed: 14,
        useNativeDriver: true,
      }).start();

      if (apiUrl && token) {
        setLoadingEmployees(true);
        penaltyService
          .getEmployeesList(apiUrl, token)
          .then((list) => {
            setEmployees(list);
            if (list.length > 0 && !selectedEmployeeId) {
              setSelectedEmployeeId(list[0].id);
            }
          })
          .finally(() => setLoadingEmployees(false));
      }
    }
  }, [visible, apiUrl, token]);

  const handleSubmit = async () => {
    if (!selectedEmployeeId) {
      Alert.alert('Required', 'Please select an employee.');
      return;
    }
    const numAmount = Number(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid penalty fine amount.');
      return;
    }
    if (!reason.trim()) {
      Alert.alert('Required', 'Please enter the infraction reason.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        employeeId: selectedEmployeeId,
        amount: numAmount,
        reason: reason.trim(),
        penaltyDate: penaltyDate || new Date().toISOString(),
      });
      // Reset form
      setAmount('');
      setReason('');
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to issue penalty');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId);

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.touchOutside}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.modalSheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderTopColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Drag Handle (Pull down to dismiss) */}
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header Bar */}
          <View style={styles.modalHeader}>
            <View style={styles.headerTitleWrap}>
              <View style={styles.headerIcon}>
                <Feather name="alert-octagon" size={16} color="#ffffff" />
              </View>
              <View>
                <Text
                  style={[
                    styles.modalTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Issue Penalty
                </Text>
                <Text
                  style={[
                    styles.modalSub,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Record disciplinary action & policy fine
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.06)'
                    : '#f1f5f9',
                },
              ]}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formContent}
            scrollEventThrottle={16}
            onScroll={(e) => {
              scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
            }}
            onScrollEndDrag={(e) => {
              if (Date.now() - modalOpenedAtRef.current < 500) return;
              const y = e.nativeEvent.contentOffset.y;
              if (y < -40) {
                closeWithAnimation();
              }
            }}
          >
            {/* Employee Selector */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  TARGET EMPLOYEE
                </Text>
                <Text style={styles.requiredStar}>*</Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.selectorBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
                onPress={() => setShowEmployeePicker(!showEmployeePicker)}
                activeOpacity={0.7}
              >
                {loadingEmployees ? (
                  <ActivityIndicator size="small" color="#ef4444" />
                ) : (
                  <>
                    <View style={styles.selectorLeft}>
                      <View style={styles.empAvatarMini}>
                        <Feather
                          name="user"
                          size={13}
                          color="#ffffff"
                        />
                      </View>
                      <Text
                        style={[
                          styles.selectorText,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {selectedEmployee
                          ? `${selectedEmployee.firstName} ${selectedEmployee.lastName}`
                          : 'Select Employee'}
                      </Text>
                    </View>
                    <Feather
                      name={showEmployeePicker ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                  </>
                )}
              </TouchableOpacity>

              {/* Collapsible Employee List */}
              {showEmployeePicker && (
                <View
                  style={[
                    styles.pickerDropdown,
                    {
                      backgroundColor: isDark ? '#1c1c1c' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <ScrollView
                    style={{ maxHeight: 180 }}
                    nestedScrollEnabled
                    showsVerticalScrollIndicator
                  >
                    {employees.map((emp) => {
                      const isSelected = emp.id === selectedEmployeeId;
                      return (
                        <TouchableOpacity
                          key={emp.id}
                          style={[
                            styles.dropdownItem,
                            isSelected && {
                              backgroundColor: isDark
                                ? '#2e1518'
                                : '#fff1f2',
                            },
                          ]}
                          onPress={() => {
                            setSelectedEmployeeId(emp.id);
                            setShowEmployeePicker(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownItemText,
                              {
                                color: isSelected
                                  ? '#ef4444'
                                  : isDark
                                    ? '#d4d4d4'
                                    : '#334155',
                                fontWeight: isSelected ? '700' : '500',
                              },
                            ]}
                          >
                            {emp.firstName} {emp.lastName}{' '}
                            {emp.designation ? `(${emp.designation})` : ''}
                          </Text>
                          {isSelected && (
                            <Feather name="check" size={14} color="#ef4444" />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Amount Input */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  FINE AMOUNT
                </Text>
                <Text style={styles.requiredStar}>*</Text>
              </View>

              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.currencyPrefix,
                    { color: isDark ? '#ef4444' : '#dc2626' },
                  ]}
                >
                  ₹
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. 500"
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  keyboardType="numeric"
                  value={amount}
                  onChangeText={setAmount}
                />
              </View>
            </View>

            {/* Infraction Date */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  INCIDENT DATE (YYYY-MM-DD)
                </Text>
                <Text style={styles.requiredStar}>*</Text>
              </View>

              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="calendar"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 8 }}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  value={penaltyDate}
                  onChangeText={setPenaltyDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                />
              </View>

              {/* Quick Date Chips */}
              <View style={styles.quickDateRow}>
                <TouchableOpacity
                  style={[
                    styles.dateChip,
                    penaltyDate === new Date().toISOString().split('T')[0] &&
                    styles.dateChipActive,
                    {
                      backgroundColor: isDark ? '#222' : '#f1f5f9',
                      borderColor: isDark ? '#333' : '#e2e8f0',
                    },
                  ]}
                  onPress={() =>
                    setPenaltyDate(new Date().toISOString().split('T')[0])
                  }
                >
                  <Text
                    style={[
                      styles.dateChipText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    Today
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.dateChip,
                    {
                      backgroundColor: isDark ? '#222' : '#f1f5f9',
                      borderColor: isDark ? '#333' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    const y = new Date();
                    y.setDate(y.getDate() - 1);
                    setPenaltyDate(y.toISOString().split('T')[0]);
                  }}
                >
                  <Text
                    style={[
                      styles.dateChipText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    Yesterday
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Infraction Reason */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  REASON & INFRACTION DETAILS
                </Text>
                <Text style={styles.requiredStar}>*</Text>
              </View>

              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Describe the policy infraction, late punch, or conduct violation..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                value={reason}
                onChangeText={setReason}
              />
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="check" size={18} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Issue Penalty Now</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={{ height: 20 }} />
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  touchOutside: {
    ...StyleSheet.absoluteFill,
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    maxHeight: '88%',
    width: '100%',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  handleWrap: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.1)',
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
    backgroundColor: '#dc2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  modalSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formContent: {
    padding: 20,
    gap: 16,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  requiredStar: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '700',
  },
  selectorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
  },
  selectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  empAvatarMini: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#dc2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pickerDropdown: {
    marginTop: 4,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.08)',
  },
  dropdownItemText: {
    fontSize: 13,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
  },
  currencyPrefix: {
    fontSize: 17,
    fontWeight: '800',
    marginRight: 6,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  quickDateRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  dateChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  dateChipActive: {
    borderColor: '#ef4444',
  },
  dateChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  textArea: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    fontSize: 13,
    fontWeight: '500',
    minHeight: 95,
  },
  submitBtn: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#dc2626',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
