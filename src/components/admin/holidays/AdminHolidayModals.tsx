// Breadcrumb: bas_mobile/src/components/admin/holidays/AdminHolidayModals.tsx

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
  Platform,
  Animated,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import { Calendar } from '../../common/Calendar';
import { DateRangeCalendar } from '../../common/DateRangeCalendar';
import {
  HolidayItem,
  HolidayType,
  WEEKDAY_NAMES,
  adminHolidayService,
} from './adminHolidayService';

// ── 1. CREATE / EDIT HOLIDAY MODAL ──
export interface AdminHolidayFormModalProps {
  visible: boolean;
  editingHoliday: HolidayItem | null;
  initialDateYMD?: string;
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
}

const HOLIDAY_TYPES: { key: HolidayType; label: string }[] = [
  { key: 'HOLIDAY', label: 'Public Holiday' },
  { key: 'OPTIONAL', label: 'Optional' },
  { key: 'WEEKEND', label: 'Weekend Off' },
];

export const AdminHolidayFormModal: React.FC<AdminHolidayFormModalProps> = ({
  visible,
  editingHoliday,
  initialDateYMD,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const isEditing = Boolean(editingHoliday);

  const [name, setName] = useState('');
  const [dateYMD, setDateYMD] = useState(
    adminHolidayService.toLocalYMD(new Date())
  );
  const [type, setType] = useState<HolidayType>('HOLIDAY');
  const [isMandatory, setIsMandatory] = useState(true);
  const [showCalendarPicker, setShowCalendarPicker] = useState(false);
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

  useEffect(() => {
    if (visible) {
      setError(null);
      setShowCalendarPicker(false);
      if (editingHoliday) {
        setName(editingHoliday.name || '');
        setDateYMD(
          adminHolidayService.toLocalYMD(new Date(editingHoliday.date))
        );
        setType(editingHoliday.type || 'HOLIDAY');
        setIsMandatory(editingHoliday.isMandatory);
      } else {
        setName('');
        setDateYMD(
          initialDateYMD || adminHolidayService.toLocalYMD(new Date())
        );
        setType('HOLIDAY');
        setIsMandatory(true);
      }
    }
  }, [visible, editingHoliday, initialDateYMD]);

  const handleSubmit = async () => {
    if (!apiUrl || !token || saving) return;
    setError(null);
    if (!name.trim()) {
      setError('Holiday name is required.');
      return;
    }

    setSaving(true);
    try {
      if (isEditing && editingHoliday) {
        await adminHolidayService.updateHoliday(
          apiUrl,
          token,
          editingHoliday.id,
          { name, date: dateYMD, isMandatory, type }
        );
      } else {
        await adminHolidayService.createHoliday(apiUrl, token, {
          name,
          date: dateYMD,
          isMandatory,
          type,
        });
      }
      hapticFeedback.success();
      await onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      setError(err?.message || 'Operation failed.');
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
        style={styles.overlay}
      >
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
                        ? 'rgba(249, 115, 22, 0.14)'
                        : '#fff7ed',
                    },
                  ]}
                >
                  <Feather name="sun" size={18} color={Brand.orange} />
                </View>
                <View>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {isEditing ? 'Edit Holiday' : 'Add New Holiday'}
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    {isEditing
                      ? 'UPDATE SCHEDULE ENTRY'
                      : 'COMPANY HOLIDAY CALENDAR'}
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
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            contentContainerStyle={styles.scrollContent}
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

            {/* Name */}
            <Text
              style={[
                styles.fieldLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              HOLIDAY NAME *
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
                name="flag"
                size={15}
                color={isDark ? '#737373' : '#94a3b8'}
                style={{ marginRight: 10 }}
              />
              <TextInput
                style={[
                  styles.textInput,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                placeholder="e.g. Founder's Day"
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Date Picker Toggle */}
            <Text
              style={[
                styles.fieldLabel,
                { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 16 },
              ]}
            >
              DATE *
            </Text>
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                setShowCalendarPicker((prev) => !prev);
              }}
              style={[
                styles.inputBox,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: showCalendarPicker
                    ? Brand.orange
                    : isDark
                    ? '#2e2e2e'
                    : '#e2e8f0',
                  justifyContent: 'space-between',
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Feather
                  name="calendar"
                  size={15}
                  color={Brand.orange}
                  style={{ marginRight: 10 }}
                />
                <Text
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a', flex: 0 },
                  ]}
                >
                  {dateYMD}
                </Text>
              </View>
              <Feather
                name={showCalendarPicker ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={isDark ? '#737373' : '#64748b'}
              />
            </TouchableOpacity>

            {showCalendarPicker ? (
              <View style={{ marginTop: 10 }}>
                <Calendar
                  selectedDate={dateYMD}
                  onSelectDate={(selected) => {
                    hapticFeedback.selection();
                    setDateYMD(selected);
                    setShowCalendarPicker(false);
                  }}
                />
              </View>
            ) : null}

            {/* Holiday Classification */}
            <Text
              style={[
                styles.fieldLabel,
                { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 16 },
              ]}
            >
              HOLIDAY CLASSIFICATION
            </Text>
            <View style={styles.typeChipsRow}>
              {HOLIDAY_TYPES.map((t) => {
                const selected = type === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    onPress={() => {
                      hapticFeedback.selection();
                      setType(t.key);
                      if (t.key === 'OPTIONAL') setIsMandatory(false);
                      else setIsMandatory(true);
                    }}
                    style={[
                      styles.typeOptionChip,
                      {
                        backgroundColor: selected
                          ? Brand.orange
                          : isDark
                          ? '#1a1a1a'
                          : '#f8fafc',
                        borderColor: selected
                          ? Brand.orange
                          : isDark
                          ? '#262626'
                          : '#e2e8f0',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeOptionText,
                        {
                          color: selected
                            ? '#ffffff'
                            : isDark
                            ? '#d4d4d4'
                            : '#475569',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Mandatory vs Optional Card (matches Web lines 801-847) */}
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                setIsMandatory((prev) => !prev);
              }}
              activeOpacity={0.8}
              style={[
                styles.mandatoryCard,
                {
                  backgroundColor: isMandatory
                    ? isDark
                      ? 'rgba(244, 63, 94, 0.12)'
                      : '#fff1f2'
                    : isDark
                    ? 'rgba(16, 185, 129, 0.12)'
                    : '#ecfdf5',
                  borderColor: isMandatory
                    ? isDark
                      ? 'rgba(244, 63, 94, 0.35)'
                      : '#fecdd3'
                    : isDark
                    ? 'rgba(16, 185, 129, 0.35)'
                    : '#a7f3d0',
                },
              ]}
            >
              <View
                style={[
                  styles.mandatoryIconBox,
                  { backgroundColor: isMandatory ? '#ef4444' : '#10b981' },
                ]}
              >
                <Feather
                  name={isMandatory ? 'check-circle' : 'clock'}
                  size={18}
                  color="#ffffff"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.mandatoryTitle,
                    {
                      color: isMandatory
                        ? isDark
                          ? '#fda4af'
                          : '#be123c'
                        : isDark
                        ? '#6ee7b7'
                        : '#047857',
                    },
                  ]}
                >
                  {isMandatory ? 'Mandatory Holiday' : 'Optional / Restricted'}
                </Text>
                <Text
                  style={[
                    styles.mandatorySub,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {isMandatory
                    ? 'Full office shutdown. All employees are off.'
                    : 'Office stays open; optional holiday leave.'}
                </Text>
              </View>
            </TouchableOpacity>
          </ScrollView>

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
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={saving || !name.trim()}
              style={[
                styles.primaryBtn,
                { opacity: saving || !name.trim() ? 0.55 : 1 },
              ]}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="check" size={15} color="#ffffff" />
              )}
              <Text style={styles.primaryBtnText}>
                {isEditing ? 'Update Entry' : 'Save Entry'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ── 2. WEEKLY OFFS GENERATOR MODAL (matches Web lines 605-711) ──
export interface AdminWeekendPolicyModalProps {
  visible: boolean;
  year: number;
  initialWeekendDays: number[];
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onApplied: (newDays: number[]) => Promise<void> | void;
}

export const AdminWeekendPolicyModal: React.FC<
  AdminWeekendPolicyModalProps
> = ({
  visible,
  year,
  initialWeekendDays,
  apiUrl,
  token,
  onClose,
  onApplied,
}) => {
  const { isDark } = useTheme();
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [useCustomRange, setUseCustomRange] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showRangePicker, setShowRangePicker] = useState(false);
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

  useEffect(() => {
    if (visible) {
      setSelectedDays(initialWeekendDays);
      setUseCustomRange(false);
      setStartDate('');
      setEndDate('');
      setError(null);
    }
  }, [visible, initialWeekendDays]);

  const toggleDay = (dayIndex: number) => {
    hapticFeedback.selection();
    setSelectedDays((prev) =>
      prev.includes(dayIndex)
        ? prev.filter((d) => d !== dayIndex)
        : [...prev, dayIndex].sort((a, b) => a - b)
    );
  };

  const handleApply = async () => {
    if (!apiUrl || !token || saving) return;
    if (useCustomRange && (!startDate || !endDate)) {
      setError('Please pick a start and end date range.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await adminHolidayService.generateWeekends(
        apiUrl,
        token,
        selectedDays,
        year,
        useCustomRange ? { startDate, endDate } : undefined
      );
      hapticFeedback.success();
      await onApplied(selectedDays);
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      setError(err?.message || 'Failed to apply weekly off policy.');
    } finally {
      setSaving(false);
    }
  };

  const todayYMD = adminHolidayService.toLocalYMD(new Date());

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
                        ? 'rgba(99, 102, 241, 0.14)'
                        : '#eef2ff',
                    },
                  ]}
                >
                  <Feather name="sliders" size={18} color="#6366f1" />
                </View>
                <View>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Weekly Offs Policy
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    AUTO-GENERATE RECURRING WEEKENDS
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
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            contentContainerStyle={styles.scrollContent}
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

            <Text
              style={[
                styles.fieldLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              SELECT WEEKLY OFF DAYS
            </Text>

            <View style={styles.daysGrid}>
              {WEEKDAY_NAMES.map((dayName, idx) => {
                const isSelected = selectedDays.includes(idx);
                return (
                  <TouchableOpacity
                    key={dayName}
                    onPress={() => toggleDay(idx)}
                    style={[
                      styles.dayChip,
                      {
                        backgroundColor: isSelected
                          ? '#6366f1'
                          : isDark
                          ? '#1a1a1a'
                          : '#f8fafc',
                        borderColor: isSelected
                          ? '#6366f1'
                          : isDark
                          ? '#262626'
                          : '#e2e8f0',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayChipText,
                        {
                          color: isSelected
                            ? '#ffffff'
                            : isDark
                            ? '#d4d4d4'
                            : '#334155',
                        },
                      ]}
                    >
                      {dayName}
                    </Text>
                    {isSelected ? (
                      <Feather name="check" size={14} color="#ffffff" />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Range Toggle */}
            <View
              style={[
                styles.rangeToggleCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text
                  style={[
                    styles.rangeTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Apply to Specific Date Range?
                </Text>
                <Text
                  style={[
                    styles.rangeSub,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  If disabled, applies to full year {year}.
                </Text>
              </View>
              <Switch
                value={useCustomRange}
                onValueChange={(val) => {
                  hapticFeedback.selection();
                  setUseCustomRange(val);
                }}
                trackColor={{ false: '#94a3b8', true: '#6366f1' }}
                thumbColor="#ffffff"
              />
            </View>

            {useCustomRange ? (
              <TouchableOpacity
                onPress={() => setShowRangePicker(true)}
                style={[
                  styles.rangePickerBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                    borderColor:
                      startDate && endDate
                        ? '#6366f1'
                        : isDark
                        ? '#2e2e2e'
                        : '#cbd5e1',
                  },
                ]}
              >
                <Feather name="calendar" size={15} color="#6366f1" />
                <Text
                  style={[
                    styles.rangePickerText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {startDate && endDate
                    ? `${startDate}  →  ${endDate}`
                    : 'Tap to Select Start & End Dates'}
                </Text>
              </TouchableOpacity>
            ) : null}

            <Text
              style={[
                styles.rangeNote,
                { color: isDark ? '#fbbf24' : '#d97706' },
              ]}
            >
              * Existing manual public holidays will not be overwritten by
              weekly offs.
            </Text>
          </ScrollView>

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
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleApply}
              disabled={saving || (useCustomRange && (!startDate || !endDate))}
              style={[
                styles.primaryBtn,
                {
                  opacity:
                    saving || (useCustomRange && (!startDate || !endDate))
                      ? 0.5
                      : 1,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="check" size={15} color="#ffffff" />
              )}
              <Text style={styles.primaryBtnText}>
                {useCustomRange ? 'Apply Range' : `Apply to ${year}`}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <DateRangeCalendar
          visible={showRangePicker}
          onClose={() => setShowRangePicker(false)}
          startDate={startDate}
          endDate={endDate}
          minDate={todayYMD}
          title="Select Weekly Off Range"
          onApply={(range) => {
            setStartDate(range.startDate);
            setEndDate(range.endDate);
            setShowRangePicker(false);
          }}
        />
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
    maxHeight: '90%',
    overflow: 'hidden',
  },
  dragArea: {
    paddingTop: 10,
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
  typeChipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeOptionChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  typeOptionText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  mandatoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    marginTop: 16,
  },
  mandatoryIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mandatoryTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  mandatorySub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  dayChip: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  dayChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  rangeToggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  rangeTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  rangeSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  rangePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    marginTop: 10,
  },
  rangePickerText: {
    fontSize: 13,
    fontWeight: '700',
  },
  rangeNote: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 12,
    lineHeight: 16,
  },
  footerRow: {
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
});

