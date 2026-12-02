// Breadcrumb: bas_mobile/src/components/admin/video/AdminVideoFiltersModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';

export type VideoSourceFilter = 'ALL' | 'APP' | 'ZOOM_SYNC';

export interface AdminVideoFiltersModalProps {
  visible: boolean;
  onClose: () => void;
  sourceFilter: VideoSourceFilter;
  setSourceFilter: (val: VideoSourceFilter) => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
  onResetAll: () => void;
}

const SOURCE_OPTIONS: { key: VideoSourceFilter; label: string }[] = [
  { key: 'ALL', label: 'All Sources' },
  { key: 'APP', label: 'Scheduled in BAS' },
  { key: 'ZOOM_SYNC', label: 'Synced from Zoom' },
];

export const AdminVideoFiltersModal: React.FC<AdminVideoFiltersModalProps> = ({
  visible,
  onClose,
  sourceFilter,
  setSourceFilter,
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

  const { androidPaddingBottom, scrollViewRef, handleContainerLayout } =
    useKeyboardOffset(visible);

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
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.handleZone}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Filter Video Meetings
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Narrow meetings by source & date window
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
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            onLayout={handleContainerLayout}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: 28 + androidPaddingBottom },
            ]}
          >
            {/* Meeting Source */}
            <Text style={styles.sectionTitle}>MEETING SOURCE</Text>
            <View style={styles.chipsWrap}>
              {SOURCE_OPTIONS.map((opt) => {
                const selected = sourceFilter === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected
                          ? Brand.orange
                          : isDark
                            ? '#141414'
                            : '#f8fafc',
                        borderColor: selected
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setSourceFilter(opt.key);
                    }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: selected
                            ? '#ffffff'
                            : isDark
                              ? '#d4d4d4'
                              : '#334155',
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Date Range Presets */}
            <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
              DATE RANGE PRESETS
            </Text>
            <View style={styles.presetsRow}>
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
                      backgroundColor: isDark ? '#141414' : '#f1f5f9',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => applyDatePreset(preset.days)}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Custom DateRangeCalendar trigger */}
            <View style={{ marginTop: 4 }}>
              <View style={styles.sectionHeaderRow}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#a3a3a3' : '#64748b', marginBottom: 6 },
                  ]}
                >
                  CUSTOM DATE RANGE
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
                    <Text style={[styles.clearText, { color: Brand.orange }]}>
                      Clear Date
                    </Text>
                  </TouchableOpacity>
                ) : null}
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
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setCalendarOpen(true);
                }}
                activeOpacity={0.75}
              >
                <Feather
                  name="calendar"
                  size={15}
                  color={
                    startDate || endDate
                      ? Brand.orange
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b'
                  }
                />
                <Text
                  style={[
                    styles.datePickerBtnText,
                    {
                      color:
                        startDate || endDate
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                            ? '#737373'
                            : '#94a3b8',
                    },
                  ]}
                >
                  {startDate && endDate
                    ? `${startDate}  →  ${endDate}`
                    : startDate
                      ? `From ${startDate}`
                      : endDate
                        ? `Up to ${endDate}`
                        : 'Select Date Range on Calendar'}
                </Text>
                <Feather
                  name="chevron-right"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>
            </View>
          </ScrollView>

          <View
            style={[
              styles.footer,
              {
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
                paddingBottom: Platform.OS === 'ios' ? 28 : 16,
              },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onResetAll();
              }}
              style={[
                styles.resetFooterBtn,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.resetFooterBtnText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Reset All
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={styles.applyBtn}
            >
              <Text style={styles.applyBtnText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>

      <DateRangeCalendar
        visible={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        startDate={startDate}
        endDate={endDate}
        title="Filter Meeting Date Range"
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
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    overflow: 'hidden',
  },
  handleZone: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: '#64748b',
    marginBottom: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clearText: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7.5,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  datePickerBtnText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  resetFooterBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetFooterBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  applyBtn: {
    flex: 2,
    height: 46,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
});
