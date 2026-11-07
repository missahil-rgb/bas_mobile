import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
  PanResponder,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { FileAttachment } from '../../../utils/uploadHelper';
import { Calendar } from '../../common/Calendar';
import {
  LeaveType,
  LeaveBalance,
  leaveService,
} from './leaveService';

interface LeaveApplyModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  employeeId?: string;
  leaveTypes: LeaveType[];
  balances: LeaveBalance[];
  holidays?: any[];
  initialPreset?: { leaveTypeId?: string; isHalfDay?: boolean; isToday?: boolean } | null;
  onSuccess: () => void;
}

const formatDateStr = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getInitialWorkingDate = (minNoticeDays: number = 0): Date => {
  const d = new Date();
  if (minNoticeDays > 0) {
    d.setDate(d.getDate() + minNoticeDays);
  }
  // If Saturday (6), move forward to Monday (+2)
  if (d.getDay() === 6) {
    d.setDate(d.getDate() + 2);
  } else if (d.getDay() === 0) {
    // If Sunday (0), move forward to Monday (+1)
    d.setDate(d.getDate() + 1);
  }
  return d;
};

const formatReadable = (isoStr: string): string => {
  if (!isoStr) return 'Select Date';
  const [y, m, d] = isoStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const LeaveApplyModal: React.FC<LeaveApplyModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  employeeId,
  leaveTypes,
  balances,
  holidays,
  initialPreset,
  onSuccess,
}) => {
  const { theme, isDark } = useTheme();

  const [selectedTypeId, setSelectedTypeId] = useState<string>('');
  const [startDateStr, setStartDateStr] = useState<string>('');
  const [endDateStr, setEndDateStr] = useState<string>('');
  const [isHalfDay, setIsHalfDay] = useState<boolean>(false);
  const [halfDayType, setHalfDayType] = useState<'FIRST_HALF' | 'SECOND_HALF'>('FIRST_HALF');
  const [reason, setReason] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<FileAttachment | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Calendar State: which field is active ('start' or 'end' or null)
  const [activeCalendarField, setActiveCalendarField] = useState<'start' | 'end' | null>(null);

  // Gesture translateY for dragging / scrolling down to close
  const translateY = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);
  const modalOpenedAtRef = useRef(0);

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

  const scrollOffsetRef = useRef(0);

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

  // Initialize form when modal opens
  useEffect(() => {
    if (visible) {
      modalOpenedAtRef.current = Date.now();
      isClosingRef.current = false;
      translateY.setValue(0);
      const targetType = initialPreset?.leaveTypeId
        ? leaveTypes.find((t) => t.id === initialPreset.leaveTypeId)
        : leaveTypes[0];

      const initialType = targetType || (leaveTypes.length > 0 ? leaveTypes[0] : null);
      if (initialType) {
        setSelectedTypeId(initialType.id);
      }

      const defaultDate = getInitialWorkingDate(initialType?.minNoticeDays || 0);
      const defaultDateStr = formatDateStr(defaultDate);

      setStartDateStr(defaultDateStr);
      setEndDateStr(defaultDateStr);
      setIsHalfDay(!!initialPreset?.isHalfDay);
      setHalfDayType('FIRST_HALF');
      setReason('');
      setSelectedFile(null);
      setActiveCalendarField(null);
    }
  }, [visible, leaveTypes, initialPreset]);

  const selectedType = useMemo(
    () => leaveTypes.find((t) => t.id === selectedTypeId) || null,
    [leaveTypes, selectedTypeId]
  );

  const currentBalance = useMemo(() => {
    const found = balances.find((b) => b.leaveTypeId === selectedTypeId);
    return found ? found.available : 0;
  }, [balances, selectedTypeId]);

  const allowHalfDay = selectedType?.allowHalfDay ?? true;
  const isDocRequired = selectedType?.requiresDocument ?? false;

  const holidayDates = useMemo(() => {
    if (!holidays || !Array.isArray(holidays)) return [];
    return holidays
      .map((h) => {
        if (!h.date) return null;
        if (typeof h.date === 'string') return h.date.split('T')[0];
        return formatDateStr(new Date(h.date));
      })
      .filter(Boolean) as string[];
  }, [holidays]);

  // Calculate requested days
  const calculatedDays = useMemo(() => {
    if (isHalfDay) return 0.5;
    if (!startDateStr || !endDateStr) return 0;

    const start = new Date(startDateStr);
    const end = new Date(endDateStr);
    const diffTime = end.getTime() - start.getTime();
    if (diffTime < 0) return 0;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays + 1;
  }, [isHalfDay, startDateStr, endDateStr]);

  const isWeekendWarning = useMemo(() => {
    if (!startDateStr) return false;
    const [y, m, d] = startDateStr.split('-').map(Number);
    const startObj = new Date(y, m - 1, d);
    if (startObj.getDay() === 0 || startObj.getDay() === 6) return true;
    if (!isHalfDay && endDateStr) {
      const [ey, em, ed] = endDateStr.split('-').map(Number);
      const endObj = new Date(ey, em - 1, ed);
      if (endObj.getDay() === 0 || endObj.getDay() === 6) return true;
    }
    return false;
  }, [startDateStr, endDateStr, isHalfDay]);

  const isHolidayWarning = useMemo(() => {
    if (!startDateStr || holidayDates.length === 0) return false;
    if (holidayDates.includes(startDateStr)) return true;
    if (!isHalfDay && endDateStr && holidayDates.includes(endDateStr)) return true;
    return false;
  }, [startDateStr, endDateStr, isHalfDay, holidayDates]);

  const noticeDaysDiff = useMemo(() => {
    if (!startDateStr) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [y, m, d] = startDateStr.split('-').map(Number);
    const startObj = new Date(y, m - 1, d);
    startObj.setHours(0, 0, 0, 0);
    return Math.ceil((startObj.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  }, [startDateStr]);

  const hasNoticeViolation = useMemo(() => {
    if (!selectedType?.minNoticeDays || selectedType.minNoticeDays <= 0) return false;
    return noticeDaysDiff < selectedType.minNoticeDays;
  }, [selectedType, noticeDaysDiff]);

  // Quick Presets
  const handleQuickPreset = (preset: 'today' | 'tomorrow' | 'nextWeek') => {
    let d = new Date();
    if (preset === 'today') {
      if (d.getDay() === 6) d.setDate(d.getDate() + 2);
      else if (d.getDay() === 0) d.setDate(d.getDate() + 1);
    } else if (preset === 'tomorrow') {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 6) d.setDate(d.getDate() + 2);
      else if (d.getDay() === 0) d.setDate(d.getDate() + 1);
    } else if (preset === 'nextWeek') {
      d.setDate(d.getDate() + 7);
      if (d.getDay() === 6) d.setDate(d.getDate() + 2);
      else if (d.getDay() === 0) d.setDate(d.getDate() + 1);
    }
    const str = formatDateStr(d);
    setStartDateStr(str);
    setEndDateStr(str);
    setActiveCalendarField(null);
  };

  const handlePickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['*/*'],
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        setSelectedFile({
          uri: asset.uri,
          name: asset.name || 'document.pdf',
          type: asset.mimeType || 'application/octet-stream',
          size: asset.size,
        });
      }
    } catch (e: any) {
      Alert.alert('File Selection Failed', e.message || 'Unable to pick document');
    }
  };

  const handleDateSelectedFromCalendar = (selectedDateStr: string) => {
    if (activeCalendarField === 'start') {
      setStartDateStr(selectedDateStr);
      if (isHalfDay || new Date(selectedDateStr) > new Date(endDateStr)) {
        setEndDateStr(selectedDateStr);
      }
      setActiveCalendarField(null);
    } else if (activeCalendarField === 'end') {
      if (new Date(selectedDateStr) >= new Date(startDateStr)) {
        setEndDateStr(selectedDateStr);
        setActiveCalendarField(null);
      } else {
        Alert.alert('Invalid Date', 'End date cannot be earlier than start date.');
      }
    }
  };

  const handleSubmit = async () => {
    if (!selectedTypeId) {
      Alert.alert('Validation Error', 'Please select a leave type.');
      return;
    }
    if (!startDateStr) {
      Alert.alert('Validation Error', 'Please select a start date.');
      return;
    }
    if (!reason.trim()) {
      Alert.alert('Validation Error', 'Please write a reason for your leave.');
      return;
    }
    if (isDocRequired && !selectedFile) {
      Alert.alert(
        'Document Required',
        `Supporting document is mandatory for ${selectedType?.name || 'this leave type'}.`
      );
      return;
    }

    if (new Date(endDateStr) < new Date(startDateStr)) {
      Alert.alert('Date Error', 'End date cannot be earlier than start date.');
      return;
    }

    if (isWeekendWarning && startDateStr === (isHalfDay ? startDateStr : endDateStr)) {
      Alert.alert(
        'Weekly Off Conflict',
        `Cannot apply leave on ${formatReadable(startDateStr)} as it is a Weekly Off (Saturday/Sunday). Please select a working day.`
      );
      return;
    }

    if (isHolidayWarning && startDateStr === (isHalfDay ? startDateStr : endDateStr)) {
      Alert.alert(
        'Holiday Conflict',
        `Cannot apply leave on ${formatReadable(startDateStr)} as it is a designated company holiday.`
      );
      return;
    }

    if (calculatedDays > currentBalance) {
      Alert.alert(
        'Insufficient Balance',
        `You are applying for ${calculatedDays} day(s), but only have ${currentBalance} day(s) available for ${selectedType?.name || 'this category'}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await leaveService.applyLeave(apiUrl, token, {
        employeeId,
        leaveTypeId: selectedTypeId,
        startDate: startDateStr,
        endDate: isHalfDay ? startDateStr : endDateStr,
        reason: reason.trim(),
        isHalfDay,
        halfDayType: isHalfDay ? halfDayType : null,
        file: selectedFile,
      });

      if (Platform.OS === 'web') {
        window.alert(res.message || 'Leave request submitted successfully!');
      } else {
        Alert.alert('Success', res.message || 'Leave request submitted successfully!');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      const rawMsg = err.message || 'Failed to submit leave request. Please check balance and policies.';
      let alertTitle = 'Submission Failed';
      let cleanMsg = rawMsg;

      if (rawMsg.toLowerCase().includes('weekly off') || rawMsg.toLowerCase().includes('holiday') || rawMsg.toLowerCase().includes('weekend')) {
        alertTitle = 'Holiday / Weekend Conflict';
        cleanMsg = rawMsg;
      } else if (rawMsg.toLowerCase().includes('insufficient') || rawMsg.toLowerCase().includes('balance')) {
        alertTitle = 'Insufficient Balance';
        cleanMsg = rawMsg;
      } else if (rawMsg.toLowerCase().includes('forbidden') || rawMsg.toLowerCase().includes('permission') || rawMsg.toLowerCase().includes('capability')) {
        alertTitle = 'Permission Required';
        cleanMsg = `Your account does not have permission to submit leave requests ('create_leave_request'). Please contact your administrator.`;
      } else if (rawMsg.toLowerCase().includes('overlapping')) {
        alertTitle = 'Overlapping Leave';
        cleanMsg = 'You already have an active leave request covering these dates.';
      } else if (rawMsg.toLowerCase().includes('notice')) {
        alertTitle = 'Notice Policy';
        cleanMsg = rawMsg;
      }

      if (Platform.OS === 'web') {
        window.alert(`${alertTitle}: ${cleanMsg}`);
      } else {
        Alert.alert(alertTitle, cleanMsg);
      }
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
          style={styles.touchOutside}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.modalSheet,
            {
              backgroundColor: theme.card,
              borderTopColor: theme.border,
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Drag Handle (Swiping/dragging down closes the card) */}
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#4b5563' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header Bar */}
          <View style={styles.modalHeader}>
            <View style={styles.headerTitleWrap}>
              <View style={styles.headerIcon}>
                <Feather name="plus" size={16} color="#ffffff" />
              </View>
              <View>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  Apply for Leave
                </Text>
                <Text style={[styles.modalSub, { color: theme.textMuted }]}>
                  Fields with <Text style={styles.requiredStar}>*</Text> are required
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
              <Feather name="x" size={18} color={theme.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formScroll}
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
            {/* Field 1: Leave Type Selector */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                  LEAVE TYPE <Text style={styles.requiredStar}>*</Text>
                </Text>
                {selectedTypeId && (
                  <View
                    style={[
                      styles.balBadge,
                      {
                        backgroundColor:
                          currentBalance > 0
                            ? isDark
                              ? 'rgba(16,185,129,0.18)'
                              : '#dcfce7'
                            : isDark
                            ? 'rgba(239,68,68,0.18)'
                            : '#fee2e2',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.balBadgeText,
                        { color: currentBalance > 0 ? '#10b981' : '#ef4444' },
                      ]}
                    >
                      Available: {currentBalance} {currentBalance === 1 ? 'day' : 'days'}
                    </Text>
                  </View>
                )}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.typeChipsRow}
              >
                {leaveTypes.map((t) => {
                  const isSelected = t.id === selectedTypeId;
                  const balItem = balances.find((b) => b.leaveTypeId === t.id);
                  const balCount = balItem ? balItem.available : 0;

                  return (
                    <TouchableOpacity
                      key={t.id}
                      style={[
                        styles.typeChip,
                        {
                          backgroundColor: isSelected
                            ? isDark
                              ? 'rgba(249,115,22,0.16)'
                              : '#fff7ed'
                            : theme.headerBg,
                          borderColor: isSelected
                            ? Brand.orange
                            : theme.border,
                        },
                      ]}
                      activeOpacity={0.7}
                      onPress={() => {
                        setSelectedTypeId(t.id);
                        if (!t.allowHalfDay && isHalfDay) {
                          setIsHalfDay(false);
                        }
                      }}
                    >
                      <Text
                        style={[
                          styles.typeChipText,
                          {
                            color: isSelected ? Brand.orange : theme.text,
                            fontWeight: isSelected ? '800' : '600',
                          },
                        ]}
                      >
                        {t.name}
                      </Text>
                      <Text
                        style={[
                          styles.typeChipBal,
                          {
                            color: isSelected ? Brand.orange : theme.textMuted,
                          },
                        ]}
                      >
                        ({balCount} left)
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Field 2: Leave Mode (Full Day vs Half Day) */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                LEAVE DURATION
              </Text>
              <View style={styles.modeToggleRow}>
                <TouchableOpacity
                  style={[
                    styles.modeBtn,
                    !isHalfDay && styles.modeBtnActive,
                    {
                      backgroundColor: !isHalfDay
                        ? Brand.orange
                        : isDark
                        ? '#1e293b'
                        : '#f1f5f9',
                    },
                  ]}
                  onPress={() => setIsHalfDay(false)}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="calendar"
                    size={14}
                    color={!isHalfDay ? '#ffffff' : theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.modeBtnText,
                      { color: !isHalfDay ? '#ffffff' : theme.text },
                    ]}
                  >
                    Full Day(s)
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={!allowHalfDay}
                  style={[
                    styles.modeBtn,
                    isHalfDay && styles.modeBtnActive,
                    !allowHalfDay && { opacity: 0.4 },
                    {
                      backgroundColor: isHalfDay
                        ? Brand.orange
                        : isDark
                        ? '#1e293b'
                        : '#f1f5f9',
                    },
                  ]}
                  onPress={() => {
                    setIsHalfDay(true);
                    setEndDateStr(startDateStr);
                  }}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="sun"
                    size={14}
                    color={isHalfDay ? '#ffffff' : theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.modeBtnText,
                      { color: isHalfDay ? '#ffffff' : theme.text },
                    ]}
                  >
                    Half Day
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Half Day Sub-type */}
              {isHalfDay && (
                <View style={styles.halfDaySubRow}>
                  <TouchableOpacity
                    style={[
                      styles.halfTypeChip,
                      halfDayType === 'FIRST_HALF' && styles.halfTypeChipActive,
                      {
                        backgroundColor:
                          halfDayType === 'FIRST_HALF'
                            ? isDark
                              ? 'rgba(249,115,22,0.18)'
                              : '#fff7ed'
                            : theme.headerBg,
                        borderColor:
                          halfDayType === 'FIRST_HALF'
                            ? Brand.orange
                            : theme.border,
                      },
                    ]}
                    onPress={() => setHalfDayType('FIRST_HALF')}
                  >
                    <Feather
                      name="sunrise"
                      size={14}
                      color={
                        halfDayType === 'FIRST_HALF'
                          ? Brand.orange
                          : theme.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.halfTypeText,
                        {
                          color:
                            halfDayType === 'FIRST_HALF'
                              ? Brand.orange
                              : theme.text,
                        },
                      ]}
                    >
                      First Half (Morning)
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.halfTypeChip,
                      halfDayType === 'SECOND_HALF' && styles.halfTypeChipActive,
                      {
                        backgroundColor:
                          halfDayType === 'SECOND_HALF'
                            ? isDark
                              ? 'rgba(249,115,22,0.18)'
                              : '#fff7ed'
                            : theme.headerBg,
                        borderColor:
                          halfDayType === 'SECOND_HALF'
                            ? Brand.orange
                            : theme.border,
                      },
                    ]}
                    onPress={() => setHalfDayType('SECOND_HALF')}
                  >
                    <Feather
                      name="sunset"
                      size={14}
                      color={
                        halfDayType === 'SECOND_HALF'
                          ? Brand.orange
                          : theme.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.halfTypeText,
                        {
                          color:
                            halfDayType === 'SECOND_HALF'
                              ? Brand.orange
                              : theme.text,
                        },
                      ]}
                    >
                      Second Half (Afternoon)
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Quick Presets */}
            <View style={styles.presetsRow}>
              <TouchableOpacity
                style={[styles.presetBtn, { backgroundColor: theme.headerBg, borderColor: theme.border }]}
                onPress={() => handleQuickPreset('today')}
              >
                <Text style={[styles.presetBtnText, { color: theme.text }]}>Today</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.presetBtn, { backgroundColor: theme.headerBg, borderColor: theme.border }]}
                onPress={() => handleQuickPreset('tomorrow')}
              >
                <Text style={[styles.presetBtnText, { color: theme.text }]}>Tomorrow</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.presetBtn, { backgroundColor: theme.headerBg, borderColor: theme.border }]}
                onPress={() => handleQuickPreset('nextWeek')}
              >
                <Text style={[styles.presetBtnText, { color: theme.text }]}>In 1 Week</Text>
              </TouchableOpacity>
            </View>

            {/* Field 3: Date Trigger Buttons (Click to open Calendar) */}
            <View style={styles.datesGrid}>
              {/* Start Date Button */}
              <View style={styles.dateCol}>
                <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                  START DATE <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() =>
                    setActiveCalendarField((prev) => (prev === 'start' ? null : 'start'))
                  }
                  style={[
                    styles.dateTriggerBtn,
                    activeCalendarField === 'start' && styles.dateTriggerBtnActive,
                    {
                      backgroundColor: theme.headerBg,
                      borderColor: activeCalendarField === 'start' ? Brand.orange : theme.border,
                    },
                  ]}
                >
                  <View style={styles.dateTriggerIconBox}>
                    <Feather
                      name="calendar"
                      size={15}
                      color={activeCalendarField === 'start' ? Brand.orange : theme.textSecondary}
                    />
                  </View>
                  <View style={styles.dateTriggerTextCol}>
                    <Text style={[styles.dateTriggerMainText, { color: theme.text }]}>
                      {formatReadable(startDateStr)}
                    </Text>
                    <Text style={[styles.dateTriggerIsoText, { color: theme.textMuted }]}>
                      {startDateStr}
                    </Text>
                  </View>
                  <Feather
                    name={activeCalendarField === 'start' ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={activeCalendarField === 'start' ? Brand.orange : theme.textMuted}
                  />
                </TouchableOpacity>
              </View>

              {/* End Date Button (Hidden if Half Day) */}
              {!isHalfDay && (
                <View style={styles.dateCol}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                    END DATE <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() =>
                      setActiveCalendarField((prev) => (prev === 'end' ? null : 'end'))
                    }
                    style={[
                      styles.dateTriggerBtn,
                      activeCalendarField === 'end' && styles.dateTriggerBtnActive,
                      {
                        backgroundColor: theme.headerBg,
                        borderColor: activeCalendarField === 'end' ? Brand.orange : theme.border,
                      },
                    ]}
                  >
                    <View style={styles.dateTriggerIconBox}>
                      <Feather
                        name="calendar"
                        size={15}
                        color={activeCalendarField === 'end' ? Brand.orange : theme.textSecondary}
                      />
                    </View>
                    <View style={styles.dateTriggerTextCol}>
                      <Text style={[styles.dateTriggerMainText, { color: theme.text }]}>
                        {formatReadable(endDateStr)}
                      </Text>
                      <Text style={[styles.dateTriggerIsoText, { color: theme.textMuted }]}>
                        {endDateStr}
                      </Text>
                    </View>
                    <Feather
                      name={activeCalendarField === 'end' ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={activeCalendarField === 'end' ? Brand.orange : theme.textMuted}
                    />
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Interactive Calendar Component (from common/Calendar) */}
            {activeCalendarField && (
              <Calendar
                selectedDate={activeCalendarField === 'start' ? startDateStr : endDateStr}
                minDate={activeCalendarField === 'end' ? startDateStr : formatDateStr(new Date())}
                disabledDates={holidayDates}
                disableWeekends={true}
                title={`Picking ${activeCalendarField === 'start' ? 'Start Date' : 'End Date'}`}
                onClose={() => setActiveCalendarField(null)}
                onSelectDate={handleDateSelectedFromCalendar}
              />
            )}

            {/* Total Days Calculation Banner */}
            <View
              style={[
                styles.totalDaysBanner,
                {
                  backgroundColor: isDark ? '#141414' : '#0f172a',
                },
              ]}
            >
              <View>
                <Text style={styles.totalDaysLabel}>TOTAL LEAVE REQUESTED</Text>
                <Text style={styles.totalDaysValue}>
                  {calculatedDays} {calculatedDays === 1 ? 'Day' : 'Days'}
                </Text>
              </View>

              {calculatedDays > currentBalance && (
                <View style={styles.lowBalWarning}>
                  <Feather name="alert-triangle" size={13} color="#fca5a5" />
                  <Text style={styles.lowBalWarningText}>Exceeds Balance</Text>
                </View>
              )}
            </View>

            {/* Field 4: Document Attachment */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                  SUPPORTING DOCUMENT{' '}
                  {isDocRequired ? (
                    <Text style={styles.requiredStar}>*</Text>
                  ) : (
                    <Text style={styles.optionalText}>(Optional)</Text>
                  )}
                </Text>
                {isDocRequired && (
                  <View style={styles.mandatoryBadge}>
                    <Text style={styles.mandatoryBadgeText}>Mandatory</Text>
                  </View>
                )}
              </View>

              {selectedFile ? (
                <View
                  style={[
                    styles.filePreviewRow,
                    { backgroundColor: theme.headerBg, borderColor: theme.border },
                  ]}
                >
                  <Feather name="file-text" size={18} color={Brand.orange} />
                  <View style={styles.fileInfoCol}>
                    <Text
                      style={[styles.fileNameText, { color: theme.text }]}
                      numberOfLines={1}
                    >
                      {selectedFile.name}
                    </Text>
                    {selectedFile.size ? (
                      <Text style={[styles.fileSizeText, { color: theme.textMuted }]}>
                        {(selectedFile.size / 1024).toFixed(1)} KB
                      </Text>
                    ) : null}
                  </View>
                  <TouchableOpacity
                    onPress={() => setSelectedFile(null)}
                    style={styles.fileRemoveBtn}
                  >
                    <Feather name="trash-2" size={16} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.uploadTrigger,
                    { backgroundColor: theme.headerBg, borderColor: theme.border },
                  ]}
                  activeOpacity={0.7}
                  onPress={handlePickDocument}
                >
                  <Feather name="paperclip" size={16} color={Brand.orange} />
                  <Text style={[styles.uploadTriggerText, { color: theme.textSecondary }]}>
                    Attach certificate or medical receipt (PDF, image)
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Field 5: Reason */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                  REASON FOR LEAVE <Text style={styles.requiredStar}>*</Text>
                </Text>
              </View>
              <TextInput
                style={[
                  styles.reasonInput,
                  {
                    backgroundColor: theme.headerBg,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                placeholder="Briefly describe the reason for your time off..."
                placeholderTextColor={theme.textMuted}
                multiline
                numberOfLines={3}
                value={reason}
                onChangeText={setReason}
              />
            </View>

            {/* Weekend or Holiday Warning Banners */}
            {isWeekendWarning && (
              <View style={styles.warningNoteBox}>
                <Feather name="alert-triangle" size={13} color="#f59e0b" />
                <Text style={styles.warningNoteText}>
                  Weekly Off Warning: Selected date falls on a weekend (Saturday/Sunday). Leaves must be applied on working days.
                </Text>
              </View>
            )}

            {isHolidayWarning && (
              <View style={styles.warningNoteBox}>
                <Feather name="alert-circle" size={13} color="#ef4444" />
                <Text style={[styles.warningNoteText, { color: '#ef4444' }]}>
                  Holiday Warning: Selected date falls on an official company holiday. No leave is required.
                </Text>
              </View>
            )}

            {/* Notice Period Note */}
            {selectedType?.minNoticeDays && selectedType.minNoticeDays > 0 ? (
              <View
                style={[
                  styles.noticeNoteBox,
                  hasNoticeViolation && {
                    borderColor: '#f59e0b',
                    borderWidth: 1,
                    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.15)' : '#fffbeb',
                  },
                ]}
              >
                <Feather name="info" size={13} color="#f59e0b" />
                <Text style={styles.noticeNoteText}>
                  Notice Policy: {selectedType.name} requires at least{' '}
                  {selectedType.minNoticeDays} days advance notice.
                  {hasNoticeViolation ? ` (Currently selected date is only ${noticeDaysDiff <= 0 ? 'today' : `${noticeDaysDiff} day(s) ahead`})` : ''}
                </Text>
              </View>
            ) : null}

            {/* Submit CTA */}
            <TouchableOpacity
              style={[
                styles.submitBtn,
                submitting && { opacity: 0.7 },
              ]}
              disabled={submitting}
              activeOpacity={0.85}
              onPress={handleSubmit}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="send" size={15} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Submit Application</Text>
                </>
              )}
            </TouchableOpacity>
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
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 6,
    width: '100%',
  },
  dragHandle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.1)',
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 11,
    fontWeight: '500',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formScroll: {
    padding: 20,
    gap: 18,
  },
  inputGroup: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  balBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  balBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  typeChipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  typeChipText: {
    fontSize: 13,
  },
  typeChipBal: {
    fontSize: 11,
    fontWeight: '600',
  },
  modeToggleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  modeBtnActive: {
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  modeBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  halfDaySubRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  halfTypeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  halfTypeChipActive: {
    borderWidth: 1.5,
  },
  halfTypeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  presetBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  datesGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  dateCol: {
    flex: 1,
    gap: 6,
  },
  dateTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 8,
  },
  dateTriggerBtnActive: {
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  dateTriggerIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateTriggerTextCol: {
    flex: 1,
  },
  dateTriggerMainText: {
    fontSize: 12,
    fontWeight: '800',
  },
  dateTriggerIsoText: {
    fontSize: 10,
    fontWeight: '600',
  },
  totalDaysBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  totalDaysLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1,
  },
  totalDaysValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 2,
  },
  lowBalWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  lowBalWarningText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fca5a5',
  },
  requiredMark: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ef4444',
  },
  requiredStar: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '800',
  },
  optionalText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94a3b8',
    letterSpacing: 0,
    textTransform: 'none',
  },
  mandatoryBadge: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  mandatoryBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ef4444',
  },
  uploadTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  uploadTriggerText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  filePreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  fileInfoCol: {
    flex: 1,
  },
  fileNameText: {
    fontSize: 12,
    fontWeight: '700',
  },
  fileSizeText: {
    fontSize: 10,
  },
  fileRemoveBtn: {
    padding: 6,
  },
  reasonInput: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 13,
    minHeight: 70,
    textAlignVertical: 'top',
  },
  noticeNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    padding: 12,
    borderRadius: 12,
  },
  noticeNoteText: {
    fontSize: 11,
    color: '#d97706',
    fontWeight: '600',
    flex: 1,
  },
  warningNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  warningNoteText: {
    fontSize: 11,
    color: '#d97706',
    fontWeight: '600',
    flex: 1,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.orange,
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 6,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
