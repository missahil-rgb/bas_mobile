// Breadcrumb: bas_mobile/src/components/admin/fms/AdminFmsFiltersModal.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { DateRangeCalendar } from '../../common/DateRangeCalendar';
import { hapticFeedback } from '../../../utils/haptics';
import { FmsSortOrder } from './adminFmsService';

export interface AdminFmsFiltersModalProps {
  visible: boolean;
  onClose: () => void;
  sortOrder: FmsSortOrder;
  fromDate: string;
  toDate: string;
  onApply: (opts: {
    sortOrder: FmsSortOrder;
    fromDate: string;
    toDate: string;
  }) => void;
  onReset: () => void;
}

const toYyyyMmDd = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const AdminFmsFiltersModal: React.FC<AdminFmsFiltersModalProps> = ({
  visible,
  onClose,
  sortOrder,
  fromDate,
  toDate,
  onApply,
  onReset,
}) => {
  const { isDark } = useTheme();
  const [draftSort, setDraftSort] = useState<FmsSortOrder>(sortOrder);
  const [draftFrom, setDraftFrom] = useState(fromDate);
  const [draftTo, setDraftTo] = useState(toDate);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const applyPreset = (days: number) => {
    hapticFeedback.selection();
    const now = new Date();
    const start = new Date();
    start.setDate(now.getDate() - days);
    setDraftFrom(toYyyyMmDd(start));
    setDraftTo(toYyyyMmDd(now));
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
          {/* Swipe Handle */}
          <View {...panResponder.panHandlers} style={styles.handleZone}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={styles.headerTitleWrap}>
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
                <Feather name="sliders" size={16} color={Brand.orange} />
              </View>
              <View>
                <Text
                  style={[
                    styles.title,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Filter & Sort Workflows
                </Text>
                <Text
                  style={[
                    styles.subTitle,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  Refine list by creation date or order
                </Text>
              </View>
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
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
          >
            {/* Sort Direction */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              SORT ORDER
            </Text>
            <View style={styles.rowGap}>
              {[
                {
                  key: 'desc' as const,
                  label: 'Newest First',
                  icon: 'arrow-down' as const,
                },
                {
                  key: 'asc' as const,
                  label: 'Oldest First',
                  icon: 'arrow-up' as const,
                },
              ].map((opt) => {
                const active = draftSort === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.sortChip,
                      {
                        backgroundColor: active
                          ? Brand.orange
                          : isDark
                            ? '#181818'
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
                      setDraftSort(opt.key);
                    }}
                  >
                    <Feather
                      name={opt.icon}
                      size={13}
                      color={
                        active
                          ? '#ffffff'
                          : isDark
                            ? '#94a3b8'
                            : '#64748b'
                      }
                    />
                    <Text
                      style={[
                        styles.sortChipText,
                        {
                          color: active
                            ? '#ffffff'
                            : isDark
                              ? '#e5e5e5'
                              : '#1e293b',
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Quick Presets */}
            <View style={styles.sectionHeaderRow}>
              <Text
                style={[
                  styles.sectionLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 18 },
                ]}
              >
                CREATED DATE RANGE
              </Text>
              <TouchableOpacity
                style={styles.calendarTrigger}
                onPress={() => {
                  hapticFeedback.selection();
                  setCalendarOpen(true);
                }}
              >
                <Feather name="calendar" size={12} color={Brand.orange} />
                <Text style={styles.calendarTriggerTxt}>Open Calendar</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.presetsRow}>
              {[
                { label: 'Last 7d', days: 7 },
                { label: 'Last 30d', days: 30 },
                { label: 'Last 90d', days: 90 },
              ].map((p) => (
                <TouchableOpacity
                  key={p.days}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: isDark ? '#181818' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => applyPreset(p.days)}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    {p.label}
                  </Text>
                </TouchableOpacity>
              ))}
              {draftFrom || draftTo ? (
                <TouchableOpacity
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.14)'
                        : '#fef2f2',
                      borderColor: isDark
                        ? 'rgba(239, 68, 68, 0.3)'
                        : '#fecaca',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setDraftFrom('');
                    setDraftTo('');
                  }}
                >
                  <Text style={[styles.presetText, { color: '#ef4444' }]}>
                    Clear Dates
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* From & To Inputs */}
            <View style={styles.dateGrid}>
              <View style={styles.dateCol}>
                <Text
                  style={[
                    styles.dateSubLabel,
                    { color: isDark ? '#94a3b8' : '#64748b' },
                  ]}
                >
                  From (YYYY-MM-DD)
                </Text>
                <TextInput
                  value={draftFrom}
                  onChangeText={setDraftFrom}
                  placeholder="2025-01-01"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  style={[
                    styles.dateInput,
                    {
                      backgroundColor: isDark ? '#181818' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                />
              </View>

              <View style={styles.dateCol}>
                <Text
                  style={[
                    styles.dateSubLabel,
                    { color: isDark ? '#94a3b8' : '#64748b' },
                  ]}
                >
                  To (YYYY-MM-DD)
                </Text>
                <TextInput
                  value={draftTo}
                  onChangeText={setDraftTo}
                  placeholder="2026-12-31"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  style={[
                    styles.dateInput,
                    {
                      backgroundColor: isDark ? '#181818' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                />
              </View>
            </View>
          </ScrollView>

          {/* Footer CTA */}
          <View
            style={[
              styles.footer,
              {
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
                backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.resetBtn,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setDraftSort('desc');
                setDraftFrom('');
                setDraftTo('');
                onReset();
                closeWithAnimation();
              }}
            >
              <Text
                style={[
                  styles.resetText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Reset
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => {
                hapticFeedback.success();
                onApply({
                  sortOrder: draftSort,
                  fromDate: draftFrom.trim(),
                  toDate: draftTo.trim(),
                });
                closeWithAnimation();
              }}
            >
              <Feather name="check" size={15} color="#ffffff" />
              <Text style={styles.applyText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>

      {calendarOpen ? (
        <DateRangeCalendar
          visible={calendarOpen}
          onClose={() => setCalendarOpen(false)}
          startDate={draftFrom}
          endDate={draftTo}
          title="Select Workflow Date Range"
          onApply={(range) => {
            setDraftFrom(range.startDate);
            setDraftTo(range.endDate);
          }}
        />
      ) : null}
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 18,
  },
  handleZone: {
    paddingTop: 10,
    paddingBottom: 6,
    alignItems: 'center',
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
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitleWrap: {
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
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  subTitle: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    maxHeight: 380,
  },
  bodyContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  calendarTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    marginBottom: 6,
  },
  calendarTriggerTxt: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Brand.orange,
  },
  rowGap: {
    flexDirection: 'row',
    gap: 10,
  },
  sortChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  sortChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
  },
  dateGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  dateCol: {
    flex: 1,
  },
  dateSubLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 5,
  },
  dateInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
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
  resetBtn: {
    flex: 0.4,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  applyBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    backgroundColor: Brand.orange,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
