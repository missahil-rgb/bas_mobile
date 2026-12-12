// Breadcrumb: bas_mobile/src/components/admin/attendance/AdminAttendanceDateRangeModal.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { DateRangePreset, DateRangeState, adminAttendanceService } from './adminAttendanceService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminAttendanceDateRangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRange: DateRangeState;
  onApplyRange: (range: DateRangeState) => void;
}

const PRESET_OPTIONS: { key: DateRangePreset; label: string; icon: string; desc: string }[] = [
  { key: 'ALL', label: 'All Time (No Filter)', icon: 'calendar', desc: 'Show complete unconstrained logs' },
  { key: 'TODAY', label: 'Today', icon: 'sun', desc: 'Current calendar day' },
  { key: 'YESTERDAY', label: 'Yesterday', icon: 'clock', desc: 'Previous calendar day' },
  { key: 'THIS_WEEK', label: 'This Week', icon: 'calendar', desc: 'Monday to today' },
  { key: 'THIS_MONTH', label: 'This Month', icon: 'calendar', desc: '1st of month to today' },
  { key: 'CUSTOM', label: 'Custom Date Range', icon: 'sliders', desc: 'Specify custom start & end dates' },
];

export const AdminAttendanceDateRangeModal: React.FC<AdminAttendanceDateRangeModalProps> = ({
  isOpen,
  onClose,
  currentRange,
  onApplyRange,
}) => {
  const { isDark } = useTheme();

  const [selectedPreset, setSelectedPreset] = useState<DateRangePreset>(currentRange.preset);
  const [startDate, setStartDate] = useState(currentRange.startDate || '');
  const [endDate, setEndDate] = useState(currentRange.endDate || '');

  if (!isOpen) return null;

  const handleSelectPreset = (preset: DateRangePreset) => {
    hapticFeedback.selection();
    setSelectedPreset(preset);
    if (preset === 'CUSTOM' && (!startDate || !endDate)) {
      const now = new Date();
      const thirtyDaysAgo = new Date(now);
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      setStartDate(adminAttendanceService.formatDateInput(thirtyDaysAgo));
      setEndDate(adminAttendanceService.formatDateInput(now));
    }
  };

  const handleApply = () => {
    hapticFeedback.selection();
    let label = 'All Time';
    if (selectedPreset === 'TODAY') label = 'Today';
    else if (selectedPreset === 'YESTERDAY') label = 'Yesterday';
    else if (selectedPreset === 'THIS_WEEK') label = 'This Week';
    else if (selectedPreset === 'THIS_MONTH') label = 'This Month';
    else if (selectedPreset === 'CUSTOM') {
      label = `${startDate || 'Start'} - ${endDate || 'End'}`;
    }

    onApplyRange({
      preset: selectedPreset,
      startDate: selectedPreset === 'CUSTOM' ? startDate.trim() : null,
      endDate: selectedPreset === 'CUSTOM' ? endDate.trim() : null,
      label,
    });
    onClose();
  };

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.modalCard,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          {/* Header */}
          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={styles.headerTitleRow}>
              <View
                style={[
                  styles.headerIconBox,
                  {
                    backgroundColor: isDark
                      ? primaryAlpha(0.15)
                      : Brand.orangeBg,
                  },
                ]}
              >
                <Feather name="calendar" size={17} color={Brand.orange} />
              </View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Filter By Date Range
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#202020' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#e2e8f0' : '#334155'}
              />
            </TouchableOpacity>
          </View>

          {/* Body */}
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {PRESET_OPTIONS.map((item) => {
              const isSelected = selectedPreset === item.key;

              return (
                <TouchableOpacity
                  key={item.key}
                  style={[
                    styles.presetRow,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? primaryAlpha(0.12)
                          : Brand.orangeBg
                        : isDark
                        ? '#1a1a1a'
                        : '#f8fafc',
                      borderColor: isSelected
                        ? Brand.orange
                        : isDark
                        ? '#2a2a2a'
                        : '#e2e8f0',
                    },
                  ]}
                  onPress={() => handleSelectPreset(item.key)}
                  activeOpacity={0.7}
                >
                  <View style={styles.presetLeft}>
                    <Feather
                      name={item.icon as any}
                      size={15}
                      color={isSelected ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
                    />
                    <View>
                      <Text
                        style={[
                          styles.presetLabel,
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
                        {item.label}
                      </Text>
                      <Text
                        style={[
                          styles.presetDesc,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        {item.desc}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.radioCircle,
                      {
                        borderColor: isSelected ? Brand.orange : isDark ? '#404040' : '#cbd5e1',
                        backgroundColor: isSelected ? Brand.orange : 'transparent',
                      },
                    ]}
                  >
                    {isSelected && <View style={styles.radioInnerDot} />}
                  </View>
                </TouchableOpacity>
              );
            })}

            {/* Custom Range Inputs */}
            {selectedPreset === 'CUSTOM' && (
              <View
                style={[
                  styles.customInputsBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.customTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Enter Custom Date Range (YYYY-MM-DD)
                </Text>

                <View style={styles.inputsRow}>
                  <View style={styles.inputCol}>
                    <Text
                      style={[
                        styles.inputLabel,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      FROM DATE
                    </Text>
                    <TextInput
                      value={startDate}
                      onChangeText={setStartDate}
                      placeholder="2026-11-01"
                      placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                      style={[
                        styles.dateTextInput,
                        {
                          backgroundColor: isDark ? '#222222' : '#ffffff',
                          borderColor: isDark ? '#333333' : '#cbd5e1',
                          color: isDark ? '#ffffff' : '#0f172a',
                        },
                      ]}
                      maxLength={10}
                    />
                  </View>

                  <View style={styles.inputCol}>
                    <Text
                      style={[
                        styles.inputLabel,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      TO DATE
                    </Text>
                    <TextInput
                      value={endDate}
                      onChangeText={setEndDate}
                      placeholder="2026-11-24"
                      placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                      style={[
                        styles.dateTextInput,
                        {
                          backgroundColor: isDark ? '#222222' : '#ffffff',
                          borderColor: isDark ? '#333333' : '#cbd5e1',
                          color: isDark ? '#ffffff' : '#0f172a',
                        },
                      ]}
                      maxLength={10}
                    />
                  </View>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View
            style={[
              styles.footer,
              {
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                setSelectedPreset('ALL');
                setStartDate('');
                setEndDate('');
                onApplyRange({ preset: 'ALL', label: 'All Time' });
                onClose();
              }}
              style={[
                styles.resetBtn,
                {
                  backgroundColor: isDark ? '#202020' : '#f1f5f9',
                  borderColor: isDark ? '#333333' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.resetBtnText,
                  { color: isDark ? '#e2e8f0' : '#334155' },
                ]}
              >
                Reset to All
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleApply}
              style={[styles.applyBtn, { backgroundColor: Brand.orange }]}
              activeOpacity={0.8}
            >
              <Feather name="check" size={15} color="#ffffff" />
              <Text style={styles.applyBtnText}>Apply Filter</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 20,
    borderWidth: 1,
    maxHeight: '82%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    gap: 8,
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  presetLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  presetLabel: {
    fontSize: 13.5,
  },
  presetDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInnerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ffffff',
  },
  customInputsBox: {
    marginTop: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  customTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 10,
  },
  inputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 4,
  },
  dateTextInput: {
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 12.5,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderTopWidth: 1,
  },
  resetBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  applyBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 10,
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
