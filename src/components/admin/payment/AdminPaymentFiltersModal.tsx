// Breadcrumb: bas_mobile/src/components/admin/payment/AdminPaymentFiltersModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { ClientOption, PAYMENT_MODE_OPTIONS } from './adminPaymentService';
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';

export interface AdminPaymentFiltersModalProps {
  visible: boolean;
  onClose: () => void;
  clients: ClientOption[];
  clientFilter: string;
  setClientFilter: (val: string) => void;
  modeFilter: string;
  setModeFilter: (val: string) => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
  onResetAll: () => void;
}

export const AdminPaymentFiltersModal: React.FC<
  AdminPaymentFiltersModalProps
> = ({
  visible,
  onClose,
  clients,
  clientFilter,
  setClientFilter,
  modeFilter,
  setModeFilter,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  onResetAll,
}) => {
  const { isDark } = useTheme();
  const [clientSearch, setClientSearch] = useState('');
  const [calendarOpen, setCalendarOpen] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  const filteredClients = clients.filter(
    (c) =>
      !clientSearch.trim() ||
      c.displayName.toLowerCase().includes(clientSearch.toLowerCase()) ||
      (c.fileNo || '').toLowerCase().includes(clientSearch.toLowerCase())
  );

  const applyDatePreset = (daysBack: number | null) => {
    hapticFeedback.selection();
    if (daysBack === null) {
      setStartDate('');
      setEndDate('');
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - daysBack);
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
    setStartDate(fmt(start));
    setEndDate(fmt(end));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
      >
        <TouchableOpacity
          style={styles.backdropDismiss}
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
        >
          <View style={styles.grabberWrapper} {...panResponder.panHandlers}>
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
            <View style={styles.headerLeft}>
              <Feather name="sliders" size={16} color={Brand.orange} />
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Filter Payments
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.body,
              { paddingBottom: Math.max(androidPaddingBottom, 28) },
            ]}
          >
            {/* Mode Chips */}
            <View style={styles.section}>
              <Text
                style={[
                  styles.sectionLabel,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                PAYMENT MODE
              </Text>
              <View style={styles.wrapRow}>
                {PAYMENT_MODE_OPTIONS.map((mode) => {
                  const active = modeFilter === mode;
                  return (
                    <TouchableOpacity
                      key={mode}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active
                            ? Brand.orange
                            : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                          borderColor: active
                            ? Brand.orange
                            : isDark
                              ? '#262626'
                              : '#e2e8f0',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setModeFilter(mode);
                      }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: active
                              ? '#ffffff'
                              : isDark
                                ? '#d4d4d4'
                                : '#334155',
                          },
                        ]}
                      >
                        {mode === 'ALL' ? 'All Modes' : mode}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Client Picker */}
            <View
              style={styles.section}
              onLayout={(e) =>
                registerFieldY('clientSearch', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.sectionLabel,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                CLIENT
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Search client..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={clientSearch}
                onChangeText={setClientSearch}
                onFocus={() => handleFieldFocus('clientSearch')}
              />

              <ScrollView
                style={[
                  styles.clientListBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                nestedScrollEnabled
              >
                <TouchableOpacity
                  style={[
                    styles.clientRow,
                    {
                      borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                      backgroundColor:
                        clientFilter === 'ALL'
                          ? isDark
                            ? 'rgba(249, 115, 22, 0.14)'
                            : '#fff7ed'
                          : 'transparent',
                    },
                  ]}
                  onPress={() => setClientFilter('ALL')}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color:
                        clientFilter === 'ALL'
                          ? Brand.orange
                          : isDark
                            ? '#e5e5e5'
                            : '#0f172a',
                    }}
                  >
                    All Clients
                  </Text>
                  {clientFilter === 'ALL' && (
                    <Feather name="check" size={14} color={Brand.orange} />
                  )}
                </TouchableOpacity>

                {filteredClients.slice(0, 40).map((c) => {
                  const selected = clientFilter === c.id;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      style={[
                        styles.clientRow,
                        {
                          borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                          backgroundColor: selected
                            ? isDark
                              ? 'rgba(249, 115, 22, 0.14)'
                              : '#fff7ed'
                            : 'transparent',
                        },
                      ]}
                      onPress={() => setClientFilter(c.id)}
                    >
                      <Text
                        style={{
                          flex: 1,
                          fontSize: 12,
                          fontWeight: selected ? '700' : '600',
                          color: selected
                            ? Brand.orange
                            : isDark
                              ? '#e5e5e5'
                              : '#0f172a',
                        }}
                        numberOfLines={1}
                      >
                        {c.displayName}
                      </Text>
                      {selected && (
                        <Feather name="check" size={14} color={Brand.orange} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Date Range */}
            <View
              style={styles.section}
              onLayout={(e) =>
                registerFieldY('dateRange', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.sectionLabel,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                DATE RANGE (YYYY-MM-DD)
              </Text>
              <View style={styles.presetRow}>
                {[
                  { label: 'Today', days: 0 },
                  { label: '7 Days', days: 7 },
                  { label: '30 Days', days: 30 },
                  { label: 'Clear', days: null },
                ].map((preset) => (
                  <TouchableOpacity
                    key={preset.label}
                    style={[
                      styles.presetBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => applyDatePreset(preset.days)}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color:
                          preset.days === null
                            ? '#ef4444'
                            : isDark
                              ? '#d4d4d4'
                              : '#334155',
                      }}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

                <TouchableOpacity
                  style={[
                    styles.datePickerBtn,
                    {
                      backgroundColor: isDark ? '#141414' : '#f8fafc',
                      borderColor:
                        startDate || endDate
                          ? Brand.orange
                          : isDark
                          ? '#262626'
                          : '#e2e8f0',
                      marginTop: 8,
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setCalendarOpen(true);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={styles.datePickerLeft}>
                    <Feather
                      name="calendar"
                      size={15}
                      color={Brand.orange}
                      style={{ marginRight: 8 }}
                    />
                    <Text
                      style={[
                        styles.datePickerValueText,
                        {
                          color:
                            startDate || endDate
                              ? isDark
                                ? '#ffffff'
                                : '#0f172a'
                              : isDark
                              ? '#64748b'
                              : '#94a3b8',
                        },
                      ]}
                    >
                      {startDate && endDate
                        ? `${startDate}  ➔  ${endDate}`
                        : startDate
                        ? `From: ${startDate}`
                        : endDate
                        ? `Until: ${endDate}`
                        : 'Select Date Range (All Time)'}
                    </Text>
                  </View>

                  <Feather
                    name="chevron-right"
                    size={16}
                    color={isDark ? '#64748b' : '#94a3b8'}
                  />
                </TouchableOpacity>
              </View>

            <View style={styles.footerRow}>
              <TouchableOpacity
                style={[
                  styles.resetBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  onResetAll();
                  closeWithAnimation();
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color: isDark ? '#d4d4d4' : '#475569',
                  }}
                >
                  Reset All
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.applyBtn}
                onPress={closeWithAnimation}
              >
                <Text style={styles.applyText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>

      <DateRangeCalendar
        visible={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        startDate={startDate}
        endDate={endDate}
        onApply={(range: DateRange) => {
          setStartDate(range.startDate);
          setEndDate(range.endDate);
          setCalendarOpen(false);
        }}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    maxHeight: '88%',
    flexShrink: 1,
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 18,
    gap: 16,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    fontWeight: '600',
  },
  clientListBox: {
    maxHeight: 145,
    borderRadius: 12,
    borderWidth: 1,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  datePickerBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  datePickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  datePickerValueText: {
    fontSize: 13,
    fontWeight: '600',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dateInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 12,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  resetBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtn: {
    flex: 2,
    height: 46,
    borderRadius: 14,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});

