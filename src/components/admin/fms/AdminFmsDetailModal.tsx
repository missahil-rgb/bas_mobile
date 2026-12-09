// Breadcrumb: bas_mobile/src/components/admin/fms/AdminFmsDetailModal.tsx

import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  Share,
  Linking,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { buildFileUrl } from '../../../utils/fileHelper';
import { FmsViewModal } from '../../staff/fms/FmsViewModal';
import {
  AdminFmsHeaderField,
  AdminFmsInstanceRow,
  AdminFmsReferenceBundle,
  AdminFmsStep,
  AdminFmsTemplate,
  adminFmsService,
  formatFmsDateOnly,
  formatFmsDateTime,
  getFmsCreatorName,
  parseFmsHeaderSchema,
  parseFmsJson,
  resolveFmsFieldDisplay,
} from './adminFmsService';

export interface AdminFmsDetailModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  template: AdminFmsTemplate | null;
  refreshNonce?: number;
  references: AdminFmsReferenceBundle;
  canStart: boolean;
  canCancelInstance: boolean;
  onStartEntry: (template: AdminFmsTemplate) => void;
  onEditEntry: (template: AdminFmsTemplate, instance: AdminFmsInstanceRow) => void;
  onRefreshParent: () => void;
}

const ENTRY_LIMIT_OPTIONS: (number | 'ALL')[] = [10, 50, 100, 500, 'ALL'];

const csvEscape = (val: unknown): string => {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

const normSpace = (val?: string): string =>
  String(val || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const normCompact = (val?: string): string =>
  String(val || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/**
 * Picks up to 3 summary fields for compact entry cards:
 * Priority: Client Name, Firm Name, Memo Number.
 * If fewer than 3 of those exist, tops up with any remaining fields up to 3.
 */
const pickEntryPreviewFields = (
  schema: AdminFmsHeaderField[],
  sampleHeaderData?: Record<string, any>
): AdminFmsHeaderField[] => {
  const pool: AdminFmsHeaderField[] =
    schema.length > 0
      ? schema
      : Object.keys(sampleHeaderData || {}).map((k) => ({
          key: k,
          label: k
            .replace(/[_-]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase()),
          type: 'TEXT',
        }));

  if (pool.length <= 3) return pool;

  const picked: AdminFmsHeaderField[] = [];
  const usedKeys = new Set<string>();

  const claimBest = (matchers: ((f: AdminFmsHeaderField) => boolean)[]) => {
    for (const matcher of matchers) {
      const found = pool.find((f) => !usedKeys.has(f.key) && matcher(f));
      if (found) {
        usedKeys.add(found.key);
        picked.push(found);
        return;
      }
    }
  };

  const textOf = (f: AdminFmsHeaderField) =>
    `${normSpace(f.label)} ${normSpace(f.key)}`;

  // 1. Client Name
  claimBest([
    (f) =>
      normSpace(f.label) === 'client name' ||
      normCompact(f.key) === 'clientname',
    (f) => textOf(f).includes('client') && textOf(f).includes('name'),
    (f) =>
      String(f.type || '').toUpperCase() === 'CLIENT_SELECT' ||
      normCompact(f.key) === 'clientid',
    (f) => textOf(f).includes('client') || textOf(f).includes('party name'),
  ]);

  // 2. Firm Name
  claimBest([
    (f) =>
      normSpace(f.label) === 'firm name' || normCompact(f.key) === 'firmname',
    (f) => textOf(f).includes('firm') && textOf(f).includes('name'),
    (f) => textOf(f).includes('firm'),
    (f) =>
      textOf(f).includes('company') ||
      textOf(f).includes('entity') ||
      textOf(f).includes('business') ||
      textOf(f).includes('organisation') ||
      textOf(f).includes('organization'),
  ]);

  // 3. Memo Number
  claimBest([
    (f) =>
      normSpace(f.label) === 'memo number' ||
      normSpace(f.label) === 'memo no' ||
      normCompact(f.key) === 'memonumber' ||
      normCompact(f.key) === 'memono',
    (f) =>
      textOf(f).includes('memo') &&
      (textOf(f).includes('number') ||
        textOf(f).includes('num') ||
        textOf(f).includes('no')),
    (f) => textOf(f).includes('memo') && !textOf(f).includes('date'),
    (f) => textOf(f).includes('memo'),
  ]);

  // Fill remaining slots up to 3 with any available fields
  for (const field of pool) {
    if (picked.length >= 3) break;
    if (!usedKeys.has(field.key)) {
      usedKeys.add(field.key);
      picked.push(field);
    }
  }

  return picked;
};

const getStatusBadgeColors = (status: string, isDark: boolean) => {
  const s = String(status || '').toUpperCase();
  if (s === 'COMPLETED' || s === 'COMPLETE' || s === 'DONE') {
    return {
      bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ecfdf5',
      border: isDark ? 'rgba(16, 185, 129, 0.28)' : '#a7f3d0',
      color: '#10b981',
    };
  }
  if (s === 'CANCELLED' || s === 'REJECTED') {
    return {
      bg: isDark ? 'rgba(239, 68, 68, 0.16)' : '#fef2f2',
      border: isDark ? 'rgba(239, 68, 68, 0.28)' : '#fecaca',
      color: '#ef4444',
    };
  }
  return {
    bg: isDark ? 'rgba(249, 115, 22, 0.16)' : '#fff7ed',
    border: isDark ? 'rgba(249, 115, 22, 0.3)' : '#fed7aa',
    color: Brand.orange,
  };
};

export const AdminFmsDetailModal: React.FC<AdminFmsDetailModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  template,
  refreshNonce = 0,
  references,
  canStart,
  canCancelInstance,
  onStartEntry,
  onEditEntry,
  onRefreshParent,
}) => {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const modalTopInset =
    Platform.OS === 'android'
      ? Math.max(insets.top, StatusBar.currentHeight || 24)
      : insets.top;
  const modalBottomInset = insets.bottom;
  const [activeTab, setActiveTab] = useState<'DATA' | 'SCHEMA'>('DATA');
  const [entriesLimit, setEntriesLimit] = useState<number | 'ALL'>(100);
  const [searchQuery, setSearchQuery] = useState('');

  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [fullTemplate, setFullTemplate] = useState<AdminFmsTemplate | null>(null);
  const [instances, setInstances] = useState<AdminFmsInstanceRow[]>([]);
  const [timelineInstanceId, setTimelineInstanceId] = useState<string | null>(
    null
  );
  const [selectedDetailEntry, setSelectedDetailEntry] =
    useState<AdminFmsInstanceRow | null>(null);

  const templateId = template?.id;
  const activeTemplate = fullTemplate || template;
  const headerSchema = useMemo(
    () => parseFmsHeaderSchema(activeTemplate?.headerSchema),
    [activeTemplate?.headerSchema]
  );
  const stepsList: AdminFmsStep[] = useMemo(() => {
    const raw = activeTemplate?.steps;
    if (!Array.isArray(raw)) return [];
    return [...raw].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [activeTemplate?.steps]);

  const loadTemplateDetails = useCallback(async () => {
    if (!templateId || !apiUrl || !token) return;
    setLoadingTemplate(true);
    try {
      const detail = await adminFmsService.getTemplateById(
        apiUrl,
        token,
        templateId
      );
      setFullTemplate(detail);
    } catch {
      // Keep summary template
    } finally {
      setLoadingTemplate(false);
    }
  }, [templateId, apiUrl, token]);

  const loadInstances = useCallback(async () => {
    if (!templateId || !apiUrl || !token) return;
    setLoadingEntries(true);
    try {
      const limitNum = entriesLimit === 'ALL' ? 999999 : entriesLimit;
      const rows = await adminFmsService.searchInstances(apiUrl, token, {
        templateId,
        limit: limitNum,
      });
      setInstances(rows);
    } catch (err) {
      console.warn('Failed to load FMS entries:', err);
      setInstances([]);
    } finally {
      setLoadingEntries(false);
    }
  }, [templateId, apiUrl, token, entriesLimit]);

  useEffect(() => {
    if (!visible || !templateId) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadTemplateDetails();
    });
    return () => {
      cancelled = true;
    };
  }, [visible, templateId, loadTemplateDetails]);

  useEffect(() => {
    if (!visible || !templateId) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadInstances();
    });
    return () => {
      cancelled = true;
    };
  }, [visible, templateId, refreshNonce, loadInstances]);

  const filteredInstances = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return instances;
    return instances.filter((row) => {
      const refStr = String(row.reference_no || row.id || '').toLowerCase();
      const statusStr = String(row.status || '').toLowerCase();
      if (refStr.includes(q) || statusStr.includes(q)) return true;

      const headerData = parseFmsJson<Record<string, any>>(row.headerData, {});
      return Object.values(headerData || {}).some((val) => {
        if (val === null || val === undefined) return false;
        const rawStr = typeof val === 'object' ? JSON.stringify(val) : String(val);
        let lookupId = rawStr;
        if (typeof val === 'object' && val !== null) {
          lookupId = String((val as any).id || (val as any)._id || rawStr);
        }
        if (rawStr.toLowerCase().includes(q)) return true;
        if (references.employeeMap[lookupId]?.toLowerCase().includes(q)) return true;
        if (references.clientMap[lookupId]?.toLowerCase().includes(q)) return true;
        if (references.departmentMap[lookupId]?.toLowerCase().includes(q)) return true;
        if (references.fmsMap[lookupId]?.toLowerCase().includes(q)) return true;
        return false;
      });
    });
  }, [instances, searchQuery, references]);

  const handleExportCsv = async () => {
    if (filteredInstances.length === 0) {
      Alert.alert('Export CSV', 'No entries available to export.');
      return;
    }
    const headers = [
      'Ref No',
      ...headerSchema.map((f) => f.label || f.key),
      'Status',
      'Created At',
    ].map(csvEscape);

    const rows = filteredInstances.map((row) => {
      const refNo = row.reference_no || row.id.substring(0, 8).toUpperCase();
      const fieldCols = headerSchema.map((f) => {
        const res = resolveFmsFieldDisplay(row, f, references);
        return csvEscape(res.text);
      });
      return [
        csvEscape(refNo),
        ...fieldCols,
        csvEscape(row.status),
        csvEscape(formatFmsDateOnly(row.createdAt)),
      ].join(',');
    });

    try {
      await Share.share({
        title: `${activeTemplate?.name || 'Workflow'} Entries (${filteredInstances.length})`,
        message: [headers.join(','), ...rows].join('\n'),
      });
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Unable to export CSV.');
    }
  };

  const confirmCancelInstance = (row: AdminFmsInstanceRow) => {
    const refNo = row.reference_no || row.id.substring(0, 8).toUpperCase();
    Alert.alert(
      'Cancel Workflow Instance',
      `Cancel running entry "${refNo}"? Pending steps will be cancelled.`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Cancel Entry',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminFmsService.cancelInstance(
                apiUrl,
                token,
                row.id,
                'Cancelled by Admin'
              );
              hapticFeedback.success();
              setSelectedDetailEntry(null);
              await loadInstances();
              onRefreshParent();
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Failed to cancel workflow.');
            }
          },
        },
      ]
    );
  };

  const openAttachment = (rawPath: string) => {
    const full = buildFileUrl(rawPath, apiUrl);
    if (!full) return;
    Linking.openURL(full).catch(() => {
      Alert.alert('Open File', 'Unable to open attachment URL.');
    });
  };

  // Build full list of fields for the Complete Entry Details view
  const detailEntryFields: AdminFmsHeaderField[] = useMemo(() => {
    if (!selectedDetailEntry) return headerSchema;
    const rawData = parseFmsJson<Record<string, any>>(
      selectedDetailEntry.headerData,
      {}
    );
    const seen = new Set(headerSchema.map((f) => f.key));
    const extras: AdminFmsHeaderField[] = Object.keys(rawData || {})
      .filter((k) => !seen.has(k))
      .map((k) => ({
        key: k,
        label: k
          .replace(/[_-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase()),
        type: 'TEXT',
      }));
    return [...headerSchema, ...extras];
  }, [selectedDetailEntry, headerSchema]);

  if (!visible || !activeTemplate) return null;

  const initials =
    (activeTemplate.name || 'F').trim().charAt(0).toUpperCase() || 'F';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View
        style={[
          styles.safeArea,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#f8fafc',
            paddingTop: modalTopInset,
            paddingBottom: modalBottomInset,
          },
        ]}
      >
        {/* Native BAS Top Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderBottomColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.15)'
                  : '#fff7ed',
              },
            ]}
          >
            <Text style={styles.avatarText}>{initials}</Text>
          </View>

          <View style={{ flex: 1, paddingRight: 10 }}>
            <View style={styles.titleRow}>
              <Text
                style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}
                numberOfLines={1}
              >
                {activeTemplate.name}
              </Text>
              <View style={styles.verBadge}>
                <Text style={styles.verText}>
                  v{activeTemplate.version || 1}
                </Text>
              </View>
            </View>
            <Text
              style={[styles.subTitle, { color: isDark ? '#94a3b8' : '#64748b' }]}
              numberOfLines={1}
            >
              {loadingEntries
                ? 'Loading entries...'
                : `${filteredInstances.length} Entries`}
              {activeTemplate.isActive ? ' • Active Workflow' : ' • Draft Workflow'}
            </Text>
          </View>

          <TouchableOpacity
            onPress={onClose}
            style={[
              styles.closeBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
            ]}
          >
            <Feather
              name="x"
              size={18}
              color={isDark ? '#e5e5e5' : '#475569'}
            />
          </TouchableOpacity>
        </View>

        {/* Sub-Tabs & Start CTA */}
        <View
          style={[
            styles.tabBar,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderBottomColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View
            style={[
              styles.tabsGroup,
              { backgroundColor: isDark ? '#1c1917' : '#f1f5f9' },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.tabBtn,
                activeTab === 'DATA' && {
                  backgroundColor: isDark ? '#2b2b2b' : '#ffffff',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setActiveTab('DATA');
              }}
            >
              <Feather
                name="layers"
                size={12}
                color={
                  activeTab === 'DATA'
                    ? Brand.orange
                    : isDark
                      ? '#94a3b8'
                      : '#64748b'
                }
              />
              <Text
                style={[
                  styles.tabTxt,
                  {
                    color:
                      activeTab === 'DATA'
                        ? isDark
                          ? '#ffffff'
                          : '#0f172a'
                        : isDark
                          ? '#94a3b8'
                          : '#64748b',
                  },
                ]}
              >
                Entries ({filteredInstances.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabBtn,
                activeTab === 'SCHEMA' && {
                  backgroundColor: isDark ? '#2b2b2b' : '#ffffff',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setActiveTab('SCHEMA');
              }}
            >
              <Feather
                name="git-commit"
                size={12}
                color={
                  activeTab === 'SCHEMA'
                    ? Brand.orange
                    : isDark
                      ? '#94a3b8'
                      : '#64748b'
                }
              />
              <Text
                style={[
                  styles.tabTxt,
                  {
                    color:
                      activeTab === 'SCHEMA'
                        ? isDark
                          ? '#ffffff'
                          : '#0f172a'
                        : isDark
                          ? '#94a3b8'
                          : '#64748b',
                  },
                ]}
              >
                Steps & Fields ({stepsList.length})
              </Text>
            </TouchableOpacity>
          </View>

          {activeTemplate.isActive && canStart ? (
            <TouchableOpacity
              style={styles.addEntryBtn}
              onPress={() => {
                hapticFeedback.selection();
                onStartEntry(activeTemplate);
              }}
            >
              <Feather name="plus" size={13} color="#ffffff" />
              <Text style={styles.addEntryTxt}>Start</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {activeTab === 'DATA' ? (
          <View style={{ flex: 1 }}>
            {/* Search & Show Limit Strip */}
            <View
              style={[
                styles.toolsBar,
                {
                  backgroundColor: isDark ? '#121212' : '#ffffff',
                  borderBottomColor: isDark ? '#242424' : '#e2e8f0',
                },
              ]}
            >
              <View
                style={[
                  styles.searchWrap,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2b2b2b' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="search"
                  size={13}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search entries, ref no, staff, client..."
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  style={[
                    styles.searchInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                />
                {searchQuery ? (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Feather name="x-circle" size={13} color="#94a3b8" />
                  </TouchableOpacity>
                ) : null}
              </View>

              <View style={styles.toolsActionRow}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ alignItems: 'center', gap: 6 }}
                >
                  <Text
                    style={[
                      styles.limitLabel,
                      { color: isDark ? '#94a3b8' : '#64748b' },
                    ]}
                  >
                    Show:
                  </Text>
                  {ENTRY_LIMIT_OPTIONS.map((opt) => {
                    const selected = entriesLimit === opt;
                    return (
                      <TouchableOpacity
                        key={String(opt)}
                        style={[
                          styles.limitChip,
                          {
                            backgroundColor: selected
                              ? Brand.orange
                              : isDark
                                ? '#1c1c1c'
                                : '#f1f5f9',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setEntriesLimit(opt);
                        }}
                      >
                        <Text
                          style={[
                            styles.limitChipTxt,
                            {
                              color: selected
                                ? '#ffffff'
                                : isDark
                                  ? '#cbd5e1'
                                  : '#475569',
                            },
                          ]}
                        >
                          {String(opt)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <TouchableOpacity
                  style={[
                    styles.exportBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.14)'
                        : '#ecfdf5',
                      borderColor: isDark
                        ? 'rgba(16, 185, 129, 0.3)'
                        : '#a7f3d0',
                    },
                  ]}
                  onPress={handleExportCsv}
                >
                  <Feather name="download" size={12} color="#10b981" />
                  <Text style={styles.exportTxt}>CSV</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.iconToolBtn,
                    {
                      backgroundColor: isDark ? '#1c1c1c' : '#f1f5f9',
                      borderColor: isDark ? '#2c2c2c' : '#e2e8f0',
                    },
                  ]}
                  onPress={loadInstances}
                >
                  <Feather
                    name="refresh-cw"
                    size={13}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {loadingEntries ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={Brand.orange} />
                <Text
                  style={[
                    styles.loadingTxt,
                    { color: isDark ? '#94a3b8' : '#64748b' },
                  ]}
                >
                  Fetching workflow entries...
                </Text>
              </View>
            ) : (
              <ScrollView contentContainerStyle={styles.entriesContent}>
                {filteredInstances.length === 0 ? (
                  <View
                    style={[
                      styles.emptyCard,
                      {
                        backgroundColor: isDark ? '#141414' : '#ffffff',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="database"
                      size={28}
                      color={isDark ? '#525252' : '#94a3b8'}
                    />
                    <Text
                      style={[
                        styles.emptyTitle,
                        { color: isDark ? '#e5e5e5' : '#334155' },
                      ]}
                    >
                      {searchQuery
                        ? `No entries match "${searchQuery}"`
                        : 'No Entries Found'}
                    </Text>
                    <Text
                      style={[
                        styles.emptySub,
                        { color: isDark ? '#737373' : '#64748b' },
                      ]}
                    >
                      {activeTemplate.isActive
                        ? 'Tap Start above to launch a new workflow case.'
                        : 'No entries recorded for this draft workflow.'}
                    </Text>
                  </View>
                ) : (
                  filteredInstances.map((row, idx) => {
                    const refNo =
                      row.reference_no || row.id.substring(0, 8).toUpperCase();
                    const statusStyle = getStatusBadgeColors(row.status, isDark);
                    const isRunning =
                      String(row.status || '').toUpperCase() === 'IN_PROGRESS';
                    const rawRowHeader = parseFmsJson<Record<string, any>>(
                      row.headerData,
                      {}
                    );
                    const previewFields = pickEntryPreviewFields(
                      headerSchema,
                      rawRowHeader
                    );

                    return (
                      <View
                        key={row.id}
                        style={[
                          styles.entryCard,
                          {
                            backgroundColor: isDark ? '#141414' : '#ffffff',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                      >
                        {/* Compact Top Header */}
                        <View style={styles.entryTopRow}>
                          <View style={styles.entryRefWrap}>
                            <Text style={styles.entryIdx}>#{idx + 1}</Text>
                            <Text style={styles.entryRef}>{refNo}</Text>
                          </View>

                          <View
                            style={[
                              styles.entryStatusPill,
                              {
                                backgroundColor: statusStyle.bg,
                                borderColor: statusStyle.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.entryStatusTxt,
                                { color: statusStyle.color },
                              ]}
                            >
                              {row.status}
                            </Text>
                          </View>
                        </View>

                        {/* Compact 3-Field Preview Strip */}
                        {previewFields.length > 0 ? (
                          <View
                            style={[
                              styles.kvMetaStrip,
                              {
                                backgroundColor: isDark ? '#1c1917' : '#f8fafc',
                                borderColor: isDark ? '#292524' : '#e2e8f0',
                              },
                            ]}
                          >
                            {previewFields.map((f, fIdx) => {
                              const resolved = resolveFmsFieldDisplay(
                                row,
                                f,
                                references
                              );
                              return (
                                <View
                                  key={`${f.key || fIdx}-${fIdx}`}
                                  style={styles.kvRow}
                                >
                                  <Text
                                    style={[
                                      styles.kvLabel,
                                      { color: isDark ? '#a3a3a3' : '#64748b' },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {f.label || f.key}
                                  </Text>
                                  {resolved.isFile && resolved.text !== '—' ? (
                                    <TouchableOpacity
                                      style={[
                                        styles.fileViewBtn,
                                        {
                                          backgroundColor: isDark
                                            ? 'rgba(249, 115, 22, 0.14)'
                                            : '#fff7ed',
                                        },
                                      ]}
                                      onPress={() => openAttachment(resolved.text)}
                                    >
                                      <Feather
                                        name="eye"
                                        size={11}
                                        color={Brand.orange}
                                      />
                                      <Text style={styles.fileViewTxt}>
                                        View File
                                      </Text>
                                    </TouchableOpacity>
                                  ) : (
                                    <Text
                                      style={[
                                        styles.kvVal,
                                        { color: isDark ? '#f1f5f9' : '#0f172a' },
                                      ]}
                                      numberOfLines={1}
                                    >
                                      {resolved.text}
                                    </Text>
                                  )}
                                </View>
                              );
                            })}
                          </View>
                        ) : null}

                        {/* Bottom Bar: Date + Complete Details + Quick Actions */}
                        <View
                          style={[
                            styles.entryFooter,
                            { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.entryDate,
                              { color: isDark ? '#737373' : '#94a3b8' },
                            ]}
                          >
                            {formatFmsDateOnly(row.createdAt)}
                          </Text>

                          <View style={styles.entryActions}>
                            <TouchableOpacity
                              style={[
                                styles.entryIconBtn,
                                {
                                  backgroundColor: isDark ? '#1c1c1c' : '#f1f5f9',
                                },
                              ]}
                              onPress={() => {
                                hapticFeedback.selection();
                                onEditEntry(activeTemplate, row);
                              }}
                              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            >
                              <Feather
                                name="edit-2"
                                size={12.5}
                                color={isDark ? '#d4d4d4' : '#475569'}
                              />
                            </TouchableOpacity>

                            {isRunning && canCancelInstance ? (
                              <TouchableOpacity
                                style={[
                                  styles.entryIconBtn,
                                  {
                                    backgroundColor: isDark
                                      ? 'rgba(239, 68, 68, 0.14)'
                                      : '#fef2f2',
                                  },
                                ]}
                                onPress={() => confirmCancelInstance(row)}
                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                              >
                                <Feather
                                  name="slash"
                                  size={12.5}
                                  color="#ef4444"
                                />
                              </TouchableOpacity>
                            ) : null}

                            <TouchableOpacity
                              style={[
                                styles.entryOutlineBtn,
                                {
                                  backgroundColor: isDark
                                    ? 'rgba(249, 115, 22, 0.14)'
                                    : '#fff7ed',
                                  borderColor: isDark
                                    ? 'rgba(249, 115, 22, 0.3)'
                                    : '#fed7aa',
                                },
                              ]}
                              onPress={() => {
                                hapticFeedback.selection();
                                setTimelineInstanceId(row.id);
                              }}
                            >
                              <Feather
                                name="git-branch"
                                size={11.5}
                                color={Brand.orange}
                              />
                              <Text
                                style={[
                                  styles.entryOutlineTxt,
                                  { color: Brand.orange },
                                ]}
                              >
                                Timeline
                              </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={styles.completeDetailsBtn}
                              onPress={() => {
                                hapticFeedback.selection();
                                setSelectedDetailEntry(row);
                              }}
                            >
                              <Text style={styles.completeDetailsTxt}>
                                Complete Details
                              </Text>
                              <Feather
                                name="chevron-right"
                                size={12.5}
                                color="#ffffff"
                              />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            )}
          </View>
        ) : (
          /* READ-ONLY SCHEMA & PROCESS STEPS VIEW */
          <ScrollView contentContainerStyle={styles.schemaContent}>
            {loadingTemplate ? (
              <ActivityIndicator
                size="small"
                color={Brand.orange}
                style={{ marginVertical: 14 }}
              />
            ) : null}

            {/* Summary Metadata */}
            <View
              style={[
                styles.schemaSection,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.schemaHeading,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Workflow Information
              </Text>
              <View style={styles.kvRow}>
                <Text
                  style={[
                    styles.kvLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  Created By
                </Text>
                <Text
                  style={[
                    styles.kvVal,
                    { color: isDark ? '#f1f5f9' : '#0f172a' },
                  ]}
                >
                  {getFmsCreatorName(activeTemplate, references.creatorMap)}
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text
                  style={[
                    styles.kvLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  Created At
                </Text>
                <Text
                  style={[
                    styles.kvVal,
                    { color: isDark ? '#f1f5f9' : '#0f172a' },
                  ]}
                >
                  {formatFmsDateTime(activeTemplate.createdAt)}
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text
                  style={[
                    styles.kvLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  Auto-Archive
                </Text>
                <Text
                  style={[
                    styles.kvVal,
                    { color: isDark ? '#f1f5f9' : '#0f172a' },
                  ]}
                >
                  {activeTemplate.autoArchive
                    ? `Enabled${activeTemplate.archiveAfterDays ? ` (${activeTemplate.archiveAfterDays}d)` : ''}`
                    : 'Disabled'}
                </Text>
              </View>
            </View>

            {/* 1. Data Fields Configuration */}
            <View
              style={[
                styles.schemaSection,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.schemaHeading,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                1. Header Fields ({headerSchema.length})
              </Text>

              {headerSchema.length === 0 ? (
                <Text
                  style={[
                    styles.emptySub,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  No header fields defined.
                </Text>
              ) : (
                headerSchema.map((field, idx) => (
                  <View
                    key={`${field.key || idx}-${idx}`}
                    style={[
                      styles.schemaFieldRow,
                      { borderTopColor: isDark ? '#222222' : '#f1f5f9' },
                    ]}
                  >
                    <Text style={styles.schemaIdx}>#{idx + 1}</Text>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.schemaFieldLabel,
                          { color: isDark ? '#f1f5f9' : '#0f172a' },
                        ]}
                      >
                        {field.label || field.key}
                      </Text>
                      <Text
                        style={[
                          styles.schemaFieldMeta,
                          { color: isDark ? '#8c8c8c' : '#64748b' },
                        ]}
                      >
                        {field.type} • Key: {field.key}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.reqBadge,
                        {
                          backgroundColor:
                            field.type === 'AUTO_ID'
                              ? 'rgba(249, 115, 22, 0.14)'
                              : field.required
                                ? 'rgba(239, 68, 68, 0.14)'
                                : isDark
                                  ? '#1f1f1f'
                                  : '#f1f5f9',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.reqText,
                          {
                            color:
                              field.type === 'AUTO_ID'
                                ? Brand.orange
                                : field.required
                                  ? '#ef4444'
                                  : isDark
                                    ? '#94a3b8'
                                    : '#64748b',
                          },
                        ]}
                      >
                        {field.type === 'AUTO_ID'
                          ? 'System'
                          : field.required
                            ? 'Required'
                            : 'Optional'}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>

            {/* 2. Configured Steps */}
            <View
              style={[
                styles.schemaSection,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.schemaHeading,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                2. Process Steps ({stepsList.length})
              </Text>

              {stepsList.length === 0 ? (
                <Text
                  style={[
                    styles.emptySub,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  No steps configured on this template yet.
                </Text>
              ) : (
                stepsList.map((step, sIdx) => {
                  const sFields = parseFmsJson<any[]>(step.fields, []);
                  const statusOpts = parseFmsJson<string[]>(
                    step.statusOptions,
                    []
                  );
                  return (
                    <View
                      key={step.id || step.tempId || String(sIdx)}
                      style={[
                        styles.stepRow,
                        { borderTopColor: isDark ? '#222222' : '#f1f5f9' },
                      ]}
                    >
                      <View style={styles.stepNumBadge}>
                        <Text style={styles.stepNumText}>
                          {(step.order ?? sIdx) + (step.order === 0 ? 1 : 0)}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.stepTitleRow}>
                          <Text
                            style={[
                              styles.stepTitle,
                              { color: isDark ? '#f1f5f9' : '#0f172a' },
                            ]}
                          >
                            {step.what || step.name || `Step ${sIdx + 1}`}
                          </Text>
                          {step.isScorable ? (
                            <View style={styles.scorableBadge}>
                              <Text style={styles.scorableText}>Scorable</Text>
                            </View>
                          ) : null}
                        </View>
                        {step.how ? (
                          <Text
                            style={[
                              styles.stepHow,
                              { color: isDark ? '#94a3b8' : '#64748b' },
                            ]}
                          >
                            {step.how}
                          </Text>
                        ) : null}
                        <View style={styles.stepMetaChips}>
                          {Array.isArray(sFields) && sFields.length > 0 ? (
                            <Text style={styles.stepMetaPill}>
                              {sFields.length} Form Field
                              {sFields.length > 1 ? 's' : ''}
                            </Text>
                          ) : null}
                          {step.timeConfig?.duration ? (
                            <Text style={styles.stepMetaPill}>
                              TAT: {step.timeConfig.duration}{' '}
                              {step.timeConfig.unit || 'hrs'}
                            </Text>
                          ) : null}
                          {Array.isArray(statusOpts) && statusOpts.length > 0 ? (
                            <Text style={styles.stepMetaPill}>
                              Outcomes: {statusOpts.join(', ')}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>
        )}

        {/* Complete Entry Details Modal (all fields + quick actions) */}
        {selectedDetailEntry ? (
          <Modal
            visible={Boolean(selectedDetailEntry)}
            animationType="slide"
            onRequestClose={() => setSelectedDetailEntry(null)}
            statusBarTranslucent
          >
            <View
              style={[
                styles.safeArea,
                {
                  backgroundColor: isDark ? '#0a0a0a' : '#f8fafc',
                  paddingTop: modalTopInset,
                  paddingBottom: modalBottomInset,
                },
              ]}
            >
              <View
                style={[
                  styles.header,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View
                  style={[
                    styles.avatarBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.15)'
                        : '#fff7ed',
                    },
                  ]}
                >
                  <Feather name="file-text" size={17} color={Brand.orange} />
                </View>

                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text
                    style={[
                      styles.title,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedDetailEntry.reference_no ||
                      selectedDetailEntry.id.substring(0, 8).toUpperCase()}
                  </Text>
                  <Text
                    style={[
                      styles.subTitle,
                      { color: isDark ? '#94a3b8' : '#64748b' },
                    ]}
                    numberOfLines={1}
                  >
                    Complete Entry Details • {activeTemplate.name}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => setSelectedDetailEntry(null)}
                  style={[
                    styles.closeBtn,
                    { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                  ]}
                >
                  <Feather
                    name="x"
                    size={18}
                    color={isDark ? '#e5e5e5' : '#475569'}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={styles.fullDetailScroll}>
                {/* Summary Box */}
                <View
                  style={[
                    styles.schemaSection,
                    {
                      backgroundColor: isDark ? '#141414' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.schemaHeading,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Entry Summary
                  </Text>
                  <View style={styles.fullKvRow}>
                    <Text
                      style={[
                        styles.fullKvLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      Reference No
                    </Text>
                    <Text style={[styles.fullKvVal, { color: Brand.orange }]}>
                      {selectedDetailEntry.reference_no ||
                        selectedDetailEntry.id.substring(0, 8).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.fullKvRow}>
                    <Text
                      style={[
                        styles.fullKvLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      Status
                    </Text>
                    <View
                      style={[
                        styles.entryStatusPill,
                        {
                          backgroundColor: getStatusBadgeColors(
                            selectedDetailEntry.status,
                            isDark
                          ).bg,
                          borderColor: getStatusBadgeColors(
                            selectedDetailEntry.status,
                            isDark
                          ).border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.entryStatusTxt,
                          {
                            color: getStatusBadgeColors(
                              selectedDetailEntry.status,
                              isDark
                            ).color,
                          },
                        ]}
                      >
                        {selectedDetailEntry.status}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.fullKvRow}>
                    <Text
                      style={[
                        styles.fullKvLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      Created At
                    </Text>
                    <Text
                      style={[
                        styles.fullKvVal,
                        { color: isDark ? '#f1f5f9' : '#0f172a' },
                      ]}
                    >
                      {formatFmsDateTime(selectedDetailEntry.createdAt)}
                    </Text>
                  </View>
                </View>

                {/* All Form Fields */}
                <View
                  style={[
                    styles.schemaSection,
                    {
                      backgroundColor: isDark ? '#141414' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.schemaHeading,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    All Form Fields ({detailEntryFields.length})
                  </Text>

                  {detailEntryFields.length === 0 ? (
                    <Text
                      style={[
                        styles.emptySub,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      No form data recorded for this entry.
                    </Text>
                  ) : (
                    detailEntryFields.map((f, fIdx) => {
                      const resolved = resolveFmsFieldDisplay(
                        selectedDetailEntry,
                        f,
                        references
                      );
                      return (
                        <View
                          key={`${f.key || fIdx}-${fIdx}`}
                          style={[
                            styles.fullFieldRow,
                            { borderTopColor: isDark ? '#222222' : '#f1f5f9' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.fullFieldLabel,
                              { color: isDark ? '#a3a3a3' : '#64748b' },
                            ]}
                          >
                            {f.label || f.key}
                          </Text>
                          {resolved.isFile && resolved.text !== '—' ? (
                            <TouchableOpacity
                              style={[
                                styles.fileViewBtn,
                                {
                                  alignSelf: 'flex-start',
                                  marginTop: 4,
                                  backgroundColor: isDark
                                    ? 'rgba(249, 115, 22, 0.14)'
                                    : '#fff7ed',
                                },
                              ]}
                              onPress={() => openAttachment(resolved.text)}
                            >
                              <Feather
                                name="eye"
                                size={12}
                                color={Brand.orange}
                              />
                              <Text style={styles.fileViewTxt}>
                                View Attachment
                              </Text>
                            </TouchableOpacity>
                          ) : (
                            <Text
                              style={[
                                styles.fullFieldVal,
                                { color: isDark ? '#f1f5f9' : '#0f172a' },
                              ]}
                            >
                              {resolved.text}
                            </Text>
                          )}
                        </View>
                      );
                    })
                  )}
                </View>
              </ScrollView>

              {/* Bottom Footer Actions */}
              <View
                style={[
                  styles.fullDetailFooter,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderTopColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.fullFooterSecondaryBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.14)'
                        : '#fff7ed',
                      borderColor: isDark
                        ? 'rgba(249, 115, 22, 0.3)'
                        : '#fed7aa',
                    },
                  ]}
                  onPress={() => {
                    const row = selectedDetailEntry;
                    setSelectedDetailEntry(null);
                    hapticFeedback.selection();
                    onEditEntry(activeTemplate, row);
                  }}
                >
                  <Feather name="edit-2" size={14} color={Brand.orange} />
                  <Text
                    style={[
                      styles.fullFooterSecondaryTxt,
                      { color: Brand.orange },
                    ]}
                  >
                    Edit Fields
                  </Text>
                </TouchableOpacity>

                {String(selectedDetailEntry.status || '').toUpperCase() ===
                  'IN_PROGRESS' && canCancelInstance ? (
                  <TouchableOpacity
                    style={[
                      styles.fullFooterCancelBtn,
                      {
                        backgroundColor: isDark
                          ? 'rgba(239, 68, 68, 0.14)'
                          : '#fef2f2',
                      },
                    ]}
                    onPress={() => confirmCancelInstance(selectedDetailEntry)}
                  >
                    <Feather name="slash" size={15} color="#ef4444" />
                  </TouchableOpacity>
                ) : null}

                <TouchableOpacity
                  style={styles.fullFooterPrimaryBtn}
                  onPress={() => {
                    const rowId = selectedDetailEntry.id;
                    setSelectedDetailEntry(null);
                    hapticFeedback.selection();
                    setTimelineInstanceId(rowId);
                  }}
                >
                  <Feather name="git-branch" size={14} color="#ffffff" />
                  <Text style={styles.fullFooterPrimaryTxt}>View Timeline</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        ) : null}

        {/* Full Workflow Execution Timeline Viewer (Shared Staff Component) */}
        <FmsViewModal
          isOpen={Boolean(timelineInstanceId)}
          taskId={null}
          instanceId={timelineInstanceId}
          apiUrl={apiUrl}
          token={token}
          onClose={() => setTimelineInstanceId(null)}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: Brand.orange,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    flexShrink: 1,
  },
  verBadge: {
    backgroundColor: 'rgba(249, 115, 22, 0.14)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  verText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Brand.orange,
  },
  subTitle: {
    fontSize: 11.5,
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
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  tabsGroup: {
    flex: 1,
    flexDirection: 'row',
    padding: 3,
    borderRadius: 12,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
  },
  tabTxt: {
    fontSize: 12,
    fontWeight: '700',
  },
  addEntryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Brand.orange,
    paddingHorizontal: 13,
    paddingVertical: 8.5,
    borderRadius: 10,
  },
  addEntryTxt: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  toolsBar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 9,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 11,
    height: 39,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  toolsActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  limitLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  limitChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  limitChipTxt: {
    fontSize: 11,
    fontWeight: '700',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  exportTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: '#10b981',
  },
  iconToolBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingTxt: {
    fontSize: 13,
    fontWeight: '500',
  },
  entriesContent: {
    padding: 16,
    paddingBottom: 32,
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  entryCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  entryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  entryRefWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  entryIdx: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#94a3b8',
  },
  entryRef: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Brand.orange,
  },
  entryStatusPill: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  entryStatusTxt: {
    fontSize: 10,
    fontWeight: '800',
  },
  kvMetaStrip: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 5,
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 2,
  },
  kvLabel: {
    flex: 0.42,
    fontSize: 11.5,
    fontWeight: '600',
  },
  kvVal: {
    flex: 0.58,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'right',
  },
  fileViewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  fileViewTxt: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  entryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
    paddingTop: 9,
    borderTopWidth: 1,
    gap: 8,
  },
  entryDate: {
    fontSize: 11,
    fontWeight: '500',
  },
  entryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 6,
  },
  entryIconBtn: {
    width: 29,
    height: 29,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  entryOutlineTxt: {
    fontSize: 11,
    fontWeight: '800',
  },
  completeDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Brand.orange,
    paddingHorizontal: 10,
    paddingVertical: 6.5,
    borderRadius: 8,
  },
  completeDetailsTxt: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  schemaContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  schemaSection: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  schemaHeading: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
  },
  schemaFieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderTopWidth: 1,
  },
  schemaIdx: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Brand.orange,
    width: 26,
  },
  schemaFieldLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  schemaFieldMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  reqBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  reqText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 11,
    borderTopWidth: 1,
  },
  stepNumBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: 'rgba(249, 115, 22, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    flex: 1,
  },
  scorableBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  scorableText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10b981',
  },
  stepHow: {
    fontSize: 12,
    marginTop: 3,
    lineHeight: 17,
  },
  stepMetaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  stepMetaPill: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#94a3b8',
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  fullDetailScroll: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  fullKvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  fullKvLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  fullKvVal: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  fullFieldRow: {
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  fullFieldLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 3,
  },
  fullFieldVal: {
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 19,
  },
  fullDetailFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  fullFooterSecondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  fullFooterSecondaryTxt: {
    fontSize: 13,
    fontWeight: '800',
  },
  fullFooterCancelBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullFooterPrimaryBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingVertical: 12,
    borderRadius: 12,
  },
  fullFooterPrimaryTxt: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});
