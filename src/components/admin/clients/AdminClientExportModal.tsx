// Breadcrumb: bas_mobile/src/components/admin/clients/AdminClientExportModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  csvEscape,
  exportCsvFile,
  forceExcelText,
  formatCsvDate,
  shareOrOpenCsvFile,
} from '../../../utils/csvExportHelper';
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';
import {
  ClientListMeta,
  ClientRecord,
  ClientStatusFilter,
  adminClientService,
} from './adminClientService';

export type ClientExportScope = 'current' | 'active' | 'inactive' | 'all';

export interface AdminClientExportModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  meta: ClientListMeta;
  statusFilter: ClientStatusFilter;
  searchTerm?: string;
  selectedTypes?: string[];
  selectedLevels?: string[];
  initialStartDate?: string;
  initialEndDate?: string;
}

const formatReadableYmd = (ymd: string): string => {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (isNaN(dt.getTime())) return ymd;
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const AdminClientExportModal: React.FC<AdminClientExportModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  meta,
  statusFilter,
  searchTerm = '',
  selectedTypes = [],
  selectedLevels = [],
  initialStartDate = '',
  initialEndDate = '',
}) => {
  const { isDark } = useTheme();
  const [scope, setScope] = useState<ClientExportScope>('current');
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [exporting, setExporting] = useState<'download' | 'share' | null>(null);
  const [previewCount, setPreviewCount] = useState<number>(meta.total || 0);
  const [loadingCount, setLoadingCount] = useState(false);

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
      setScope('current');
      setStartDate(initialStartDate || '');
      setEndDate(initialEndDate || '');
      setCalendarOpen(false);
      setExporting(null);
    }
  }, [visible, initialStartDate, initialEndDate]);

  const queryParams = useMemo(() => {
    const start = startDate.trim() || undefined;
    const end = endDate.trim() || undefined;

    if (scope === 'current') {
      return {
        search: searchTerm.trim() || undefined,
        status: statusFilter,
        type: selectedTypes.length > 0 ? selectedTypes.join(',') : undefined,
        level: selectedLevels.length > 0 ? selectedLevels.join(',') : undefined,
        startDate: start,
        endDate: end,
      };
    }

    return {
      status: (scope === 'active'
        ? 'ACTIVE'
        : scope === 'inactive'
          ? 'INACTIVE'
          : 'ALL') as ClientStatusFilter,
      startDate: start,
      endDate: end,
    };
  }, [
    scope,
    searchTerm,
    statusFilter,
    selectedTypes,
    selectedLevels,
    startDate,
    endDate,
  ]);

  const fallbackCount = useMemo(() => {
    if (scope === 'current') return meta.total || 0;
    if (scope === 'active') return meta.activeCount || 0;
    if (scope === 'inactive') return meta.inactiveCount || 0;
    return meta.globalTotal || 0;
  }, [scope, meta]);

  useEffect(() => {
    if (!visible) return;
    setPreviewCount(fallbackCount);

    if (!apiUrl || !token) return;
    let active = true;
    setLoadingCount(true);

    adminClientService
      .listClients(apiUrl, token, {
        page: 1,
        limit: 1,
        ...queryParams,
      })
      .then((res) => {
        if (!active) return;
        setPreviewCount(res.meta?.total ?? res.data.length);
      })
      .catch(() => {
        if (active) setPreviewCount(fallbackCount);
      })
      .finally(() => {
        if (active) setLoadingCount(false);
      });

    return () => {
      active = false;
    };
  }, [visible, apiUrl, token, queryParams, fallbackCount]);

  const buildCsvContent = (rows: ClientRecord[]): string => {
    const headers = [
      'Display ID',
      'First Name',
      'Last Name',
      'Company Name',
      'Client Type',
      'Tier Level',
      'Status',
      'Email',
      'Alternate Email',
      'Phone',
      'Alternate Phone',
      'Address',
      'City',
      'State',
      'Country',
      'Pin Code',
      'Website',
      'File No',
      'Created At',
    ]
      .map(csvEscape)
      .join(',');

    const lines = rows.map((c) =>
      [
        csvEscape(forceExcelText(c.displayId)),
        csvEscape(c.firstName),
        csvEscape(c.lastName),
        csvEscape(c.companyName),
        csvEscape(c.clientType),
        csvEscape(c.clientlevel),
        csvEscape(c.clientStatus),
        csvEscape(c.emailId),
        csvEscape(c.alternateEmailId),
        csvEscape(forceExcelText(c.phoneNumber)),
        csvEscape(forceExcelText(c.alternatePhoneNumber)),
        csvEscape(c.address),
        csvEscape(c.city),
        csvEscape(c.state),
        csvEscape(c.country),
        csvEscape(forceExcelText(c.pinCode)),
        csvEscape(c.website),
        csvEscape(forceExcelText(c.fileNo)),
        csvEscape(formatCsvDate(c.createdAt)),
      ].join(',')
    );

    return `\uFEFF${[headers, ...lines].join('\n')}`;
  };

  const fetchExportRecords = async (): Promise<ClientRecord[]> => {
    if (!apiUrl || !token) return [];
    const res = await adminClientService.listClients(apiUrl, token, {
      page: 1,
      limit: 10000,
      ...queryParams,
    });
    return res.data || [];
  };

  const handleDownloadCsv = async () => {
    hapticFeedback.selection();
    if (previewCount === 0 && !loadingCount) {
      Alert.alert(
        'No Records',
        'No clients match the selected export criteria.'
      );
      return;
    }

    setExporting('download');
    try {
      const rows = await fetchExportRecords();
      if (rows.length === 0) {
        Alert.alert(
          'No Records',
          'No clients match the selected export criteria.'
        );
        return;
      }

      const csv = buildCsvContent(rows);
      const todayStamp = new Date().toISOString().split('T')[0];
      const fileName = `Client_Export_${scope}_${todayStamp}.csv`;

      const ok = await exportCsvFile({ csvContent: csv, fileName });
      if (ok) {
        closeWithAnimation();
      }
    } catch (err: any) {
      Alert.alert('Export Failed', err?.message || 'Unable to export CSV file.');
    } finally {
      setExporting(null);
    }
  };

  const handleShareCsv = async () => {
    hapticFeedback.selection();
    if (previewCount === 0 && !loadingCount) {
      Alert.alert(
        'No Records',
        'No clients match the selected export criteria.'
      );
      return;
    }

    setExporting('share');
    try {
      const rows = await fetchExportRecords();
      if (rows.length === 0) {
        Alert.alert(
          'No Records',
          'No clients match the selected export criteria.'
        );
        return;
      }

      const csv = buildCsvContent(rows);
      const todayStamp = new Date().toISOString().split('T')[0];
      const fileName = `Client_Export_${scope}_${todayStamp}.csv`;

      await shareOrOpenCsvFile({ csvContent: csv, fileName });
    } catch (err: any) {
      Alert.alert('Export Failed', err?.message || 'Unable to open or share CSV file.');
    } finally {
      setExporting(null);
    }
  };

  const dateRangeLabel = useMemo(() => {
    if (!startDate && !endDate) return 'All Dates';
    if (startDate && endDate && startDate === endDate) {
      return formatReadableYmd(startDate);
    }
    return `${formatReadableYmd(startDate) || 'Start'} - ${
      formatReadableYmd(endDate) || 'End'
    }`;
  }, [startDate, endDate]);

  const statusLabel =
    statusFilter === 'ACTIVE'
      ? 'Active'
      : statusFilter === 'INACTIVE'
        ? 'Inactive'
        : 'All';

  const scopeOptions: {
    id: ClientExportScope;
    title: string;
    subtitle: string;
    icon: keyof typeof Feather.glyphMap;
  }[] = [
    {
      id: 'current',
      title: `Current View (${statusLabel})`,
      subtitle: 'Respects your current search & active filters',
      icon: 'filter',
    },
    {
      id: 'active',
      title: 'Active Clients Only',
      subtitle: 'All active clients within selected date range',
      icon: 'user-check',
    },
    {
      id: 'inactive',
      title: 'Inactive Clients Only',
      subtitle: 'All inactive clients within selected date range',
      icon: 'user-x',
    },
    {
      id: 'all',
      title: 'All Clients',
      subtitle: 'Combined active & inactive client records',
      icon: 'layers',
    },
  ];

  const isActionDisabled = exporting !== null || (!loadingCount && previewCount === 0);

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
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Drag Handle */}
          <View {...panResponder.panHandlers} style={styles.handleZone}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            {...panResponder.panHandlers}
            style={[
              styles.headerBar,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Export Clients (CSV)
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Choose client scope and registration date range
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Scope Selection */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              SELECT EXPORT DATA
            </Text>

            <View style={styles.scopeList}>
              {scopeOptions.map((opt) => {
                const selected = scope === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[
                      styles.scopeCard,
                      {
                        backgroundColor: selected
                          ? isDark
                            ? 'rgba(249, 115, 22, 0.12)'
                            : '#fff7ed'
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
                    onPress={() => {
                      hapticFeedback.selection();
                      setScope(opt.id);
                    }}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.scopeIconBox,
                        {
                          backgroundColor: selected
                            ? Brand.orange
                            : isDark
                              ? '#262626'
                              : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather
                        name={opt.icon}
                        size={14}
                        color={selected ? '#ffffff' : isDark ? '#a3a3a3' : '#475569'}
                      />
                    </View>

                    <View style={styles.scopeTextCol}>
                      <Text
                        style={[
                          styles.scopeTitle,
                          {
                            color: selected
                              ? Brand.orange
                              : isDark
                                ? '#ffffff'
                                : '#0f172a',
                          },
                        ]}
                      >
                        {opt.title}
                      </Text>
                      <Text
                        style={[
                          styles.scopeSubtitle,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        {opt.subtitle}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.radioOuter,
                        {
                          borderColor: selected
                            ? Brand.orange
                            : isDark
                              ? '#525252'
                              : '#cbd5e1',
                        },
                      ]}
                    >
                      {selected && <View style={styles.radioInner} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Registration Date Range Filter */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 14 },
              ]}
            >
              REGISTRATION DATE RANGE
            </Text>

            <View style={styles.datePickerRow}>
              <TouchableOpacity
                style={[
                  styles.dateTrigger,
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
                activeOpacity={0.8}
              >
                <Feather
                  name="calendar"
                  size={15}
                  color={
                    startDate || endDate
                      ? Brand.orange
                      : isDark
                        ? '#737373'
                        : '#64748b'
                  }
                />
                <Text
                  style={[
                    styles.dateTriggerText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {dateRangeLabel}
                </Text>
                <Feather
                  name="chevron-down"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>

              {startDate || endDate ? (
                <TouchableOpacity
                  style={[
                    styles.clearDateBtn,
                    {
                      backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setStartDate('');
                    setEndDate('');
                  }}
                >
                  <Feather
                    name="x"
                    size={15}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Preview Summary Box */}
            <View
              style={[
                styles.summaryCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.summaryTop}>
                <Text
                  style={[
                    styles.summaryTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Ready to Export
                </Text>
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor:
                        previewCount > 0
                          ? isDark
                            ? 'rgba(16, 185, 129, 0.16)'
                            : '#ecfdf5'
                          : isDark
                            ? '#262626'
                            : '#f1f5f9',
                    },
                  ]}
                >
                  {loadingCount ? (
                    <ActivityIndicator size="small" color={Brand.orange} />
                  ) : (
                    <Text
                      style={[
                        styles.countBadgeText,
                        {
                          color:
                            previewCount > 0
                              ? '#059669'
                              : isDark
                                ? '#a3a3a3'
                                : '#64748b',
                        },
                      ]}
                    >
                      {previewCount} Client{previewCount === 1 ? '' : 's'}
                    </Text>
                  )}
                </View>
              </View>

              <Text
                style={[
                  styles.summaryCols,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Columns: Display ID, First & Last Name, Company, Client Type, Tier Level, Status, Emails, Phones, Address, City, State, Country, Pin Code, Website, File No, Created At
              </Text>
            </View>
          </ScrollView>

          {/* Footer Buttons */}
          <View
            style={[
              styles.footerBar,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.shareBtn,
                {
                  backgroundColor: isDark ? '#222222' : '#f1f5f9',
                  borderColor: isDark ? '#333333' : '#e2e8f0',
                },
                isActionDisabled && { opacity: 0.55 },
              ]}
              onPress={handleShareCsv}
              disabled={isActionDisabled}
              activeOpacity={0.8}
            >
              {exporting === 'share' ? (
                <ActivityIndicator
                  size="small"
                  color={isDark ? '#ffffff' : '#0f172a'}
                />
              ) : (
                <>
                  <Feather
                    name={Platform.OS === 'android' ? 'external-link' : 'share'}
                    size={15}
                    color={isDark ? '#ffffff' : '#0f172a'}
                  />
                  <Text
                    style={[
                      styles.shareBtnText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {Platform.OS === 'android' ? 'Open File' : 'Share File'}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.downloadBtn,
                isActionDisabled && { opacity: 0.55 },
              ]}
              onPress={handleDownloadCsv}
              disabled={isActionDisabled}
              activeOpacity={0.85}
            >
              {exporting === 'download' ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="download" size={15} color="#ffffff" />
                  <Text style={styles.downloadBtnText}>Download CSV</Text>
                </>
              )}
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
        }}
        title="Select Export Date Range"
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    maxHeight: '86%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  handleZone: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyScroll: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 18,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  scopeList: {
    gap: 8,
  },
  scopeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 11,
  },
  scopeIconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scopeTextCol: {
    flex: 1,
  },
  scopeTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  scopeSubtitle: {
    fontSize: 11.5,
    marginTop: 1,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Brand.orange,
  },
  datePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateTrigger: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  dateTriggerText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
  },
  clearDateBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  countBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    minHeight: 22,
    justifyContent: 'center',
  },
  countBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  summaryCols: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  shareBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  shareBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  downloadBtn: {
    flex: 2,
    height: 46,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  downloadBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
