// Breadcrumb: bas_mobile/src/components/admin/parcel/AdminParcelFiltersModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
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
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';
import { COURIER_FILTER_OPTIONS } from './adminParcelService';

export interface AdminParcelFiltersModalProps {
  visible: boolean;
  onClose: () => void;
  typeFilter: string;
  setTypeFilter: (val: string) => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
  onResetAll: () => void;
}

export const AdminParcelFiltersModal: React.FC<
  AdminParcelFiltersModalProps
> = ({
  visible,
  onClose,
  typeFilter,
  setTypeFilter,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  onResetAll,
}) => {
  const { isDark } = useTheme();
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
  } = useKeyboardOffset(visible);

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
                Filter Parcels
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
            ref={scrollViewRef}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            contentContainerStyle={[
              styles.body,
              { paddingBottom: 24 + androidPaddingBottom },
            ]}
          >
            {/* Courier Type Section */}
            <View style={styles.section}>
              <Text
                style={[
                  styles.sectionLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                COURIER SERVICE / TYPE
              </Text>
              <View style={styles.wrapRow}>
                {COURIER_FILTER_OPTIONS.map((opt) => {
                  const active = typeFilter === opt;
                  return (
                    <TouchableOpacity
                      key={opt}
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
                        setTypeFilter(opt);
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
                        {opt === 'ALL' ? 'All Types' : opt}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Date Presets */}
            <View style={styles.section}>
              <Text
                style={[
                  styles.sectionLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                QUICK DATE RANGE
              </Text>
              <View style={styles.presetRow}>
                {[
                  { label: 'All Time', days: null },
                  { label: 'Today', days: 0 },
                  { label: 'Last 7d', days: 7 },
                  { label: 'Last 30d', days: 30 },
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
                        fontSize: 11.5,
                        fontWeight: '700',
                        color: isDark ? '#e5e5e5' : '#334155',
                      }}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Date Range Filter */}
            <View
              style={styles.section}
              onLayout={(e) => registerFieldY('dates', e.nativeEvent.layout.y)}
            >
              <View style={styles.dateHeaderRow}>
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b', marginBottom: 0 },
                  ]}
                >
                  DATE RANGE
                </Text>
                {(startDate || endDate) ? (
                  <TouchableOpacity
                    onPress={() => {
                      hapticFeedback.selection();
                      setStartDate('');
                      setEndDate('');
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: Brand.orange }}>
                      Clear Date
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              <TouchableOpacity
                style={[
                  styles.dateRangeBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor:
                      startDate || endDate
                        ? Brand.orange
                        : isDark
                          ? '#262626'
                          : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setCalendarOpen(true);
                }}
              >
                <Feather name="calendar" size={15} color={Brand.orange} />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 13,
                    fontWeight: '600',
                    color:
                      startDate || endDate
                        ? isDark
                          ? '#ffffff'
                          : '#0f172a'
                        : isDark
                          ? '#737373'
                          : '#94a3b8',
                  }}
                  numberOfLines={1}
                >
                  {startDate || endDate
                    ? `${startDate || 'Any'} → ${endDate || 'Any'}`
                    : 'Select date range...'}
                </Text>
                <Feather
                  name="chevron-right"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.footerRow}>
              <TouchableOpacity
                style={[
                  styles.resetBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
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
                  Reset
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.applyBtn}
                onPress={() => {
                  hapticFeedback.selection();
                  closeWithAnimation();
                }}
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
        title="Filter Parcels by Date Range"
        onApply={(range: DateRange) => {
          setStartDate(range.startDate);
          setEndDate(range.endDate);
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
    maxHeight: '86%',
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
  dateHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dateRangeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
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

