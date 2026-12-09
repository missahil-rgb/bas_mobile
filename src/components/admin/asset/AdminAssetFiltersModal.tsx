// Breadcrumb: bas_mobile/src/components/admin/asset/AdminAssetFiltersModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';

export interface AdminAssetFiltersModalProps {
  visible: boolean;
  onClose: () => void;
  statusFilter: string;
  onStatusChange: (status: string) => void;
  categoryFilter: string;
  onCategoryChange: (category: string) => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
  onResetAll: () => void;
}

const STATUS_OPTIONS = [
  { key: 'ALL', label: 'All Status' },
  { key: 'AVAILABLE', label: 'Available' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'UNDER_REPAIR', label: 'In Repair' },
  { key: 'SCRAPPED', label: 'Scrapped' },
];

const CATEGORY_OPTIONS = [
  { key: 'ALL', label: 'All Category' },
  { key: 'LAPTOP', label: 'Laptops' },
  { key: 'DESKTOP', label: 'Desktops' },
  { key: 'MONITOR', label: 'Monitors' },
  { key: 'MOBILE', label: 'Mobiles' },
  { key: 'ACCESSORY', label: 'Accessories' },
  { key: 'FURNITURE', label: 'Furniture' },
  { key: 'OTHER', label: 'Other' },
];

export const AdminAssetFiltersModal: React.FC<AdminAssetFiltersModalProps> = ({
  visible,
  onClose,
  statusFilter,
  onStatusChange,
  categoryFilter,
  onCategoryChange,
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
                Filter Assets
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Filter by status, category &amp; date range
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
            style={styles.scrollBody}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* All Status Section */}
            <Text style={styles.sectionTitle}>ALL STATUS</Text>
            <View style={styles.chipsWrap}>
              {STATUS_OPTIONS.map((item) => {
                const selected = statusFilter === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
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
                      onStatusChange(item.key);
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
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* All Category Section */}
            <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
              ALL CATEGORY
            </Text>
            <View style={styles.chipsWrap}>
              {CATEGORY_OPTIONS.map((item) => {
                const selected = categoryFilter === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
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
                      onCategoryChange(item.key);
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
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Date Range Presets */}
            <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
              PURCHASE DATE RANGE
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

            <View style={{ marginTop: 4 }}>
              <View style={styles.sectionHeaderRow}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#a3a3a3' : '#64748b', marginBottom: 6 },
                  ]}
                >
                  DATE RANGE
                </Text>
                {startDate || endDate ? (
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
          </ScrollView>

          <View
            style={[
              styles.footer,
              {
                backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.resetBtn,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onResetAll();
              }}
            >
              <Text
                style={[
                  styles.resetBtnText,
                  { color: isDark ? '#e5e5e5' : '#475569' },
                ]}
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
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  scrollBody: {
    flexShrink: 1,
  },
  handleZone: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 38,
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
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 24,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: '#64748b',
    marginBottom: 9,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  presetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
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
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  resetBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: {
    fontSize: 14,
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
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
});
