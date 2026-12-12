// Breadcrumb: bas_mobile/src/components/admin/clientDelegation/AdminClientTemplateWorkspaceModal.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { Calendar } from '../../common/Calendar';
import {
  ClientItem,
  ConsumerDelegation,
  ConsumerSheet,
  CreateDelegationPayload,
  DelegationField,
  consumerDelegationService,
} from '../../../services/consumerDelegationService';
import { hapticFeedback } from '../../../utils/haptics';
import {
  formatDateShort,
  getClientDisplayName,
  getClientTaskStatusTheme,
  getPriorityColor,
  isClientTaskOverdue,
  toYmdDate,
  ymdToDueIso,
} from './adminClientDelegationHelpers';

interface AdminClientTemplateWorkspaceModalProps {
  visible: boolean;
  sheet: ConsumerSheet | null;
  initialTab?: 'LIST' | 'BULK';
  tasks: ConsumerDelegation[];
  clients: ClientItem[];
  apiUrl: string;
  token: string;
  canCreateTask: boolean;
  onClose: () => void;
  onOpenTask: (task: ConsumerDelegation) => void;
  onBulkCreated: () => void;
}

interface BulkDraftRow {
  id: string;
  title: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  dueYmd: string;
  customData: Record<string, any>;
}

const PRIORITIES: ('LOW' | 'MEDIUM' | 'HIGH')[] = ['LOW', 'MEDIUM', 'HIGH'];

export const AdminClientTemplateWorkspaceModal: React.FC<
  AdminClientTemplateWorkspaceModalProps
> = ({
  visible,
  sheet,
  initialTab = 'BULK',
  tasks,
  apiUrl,
  token,
  canCreateTask,
  onClose,
  onOpenTask,
  onBulkCreated,
}) => {
  const { isDark } = useTheme();
  const [tab, setTab] = useState<'LIST' | 'BULK'>(initialTab);
  const [rows, setRows] = useState<BulkDraftRow[]>([]);
  const [submittingBulk, setSubmittingBulk] = useState(false);

  const [activePicker, setActivePicker] = useState<{
    rowId: string;
    kind: 'CALENDAR' | 'DROPDOWN';
    field?: DelegationField;
  } | null>(null);

  const defaultClientId = sheet?.allowedConsumers?.[0]?.id || '';

  const createEmptyRow = (s: ConsumerSheet | null): BulkDraftRow => {
    const customData: Record<string, any> = {};
    s?.fields?.forEach((f) => {
      customData[f.key] = '';
    });
    return {
      id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: '',
      priority: 'MEDIUM',
      dueYmd: '',
      customData,
    };
  };

  useEffect(() => {
    if (!visible || !sheet) return;
    setTab(canCreateTask ? initialTab : 'LIST');
    setRows([createEmptyRow(sheet)]);
    setActivePicker(null);
  }, [visible, sheet?.id, initialTab, canCreateTask]);

  const sheetTasks = useMemo(() => {
    if (!sheet) return [];
    return tasks.filter((t) => t.sheetId === sheet.id);
  }, [tasks, sheet]);

  if (!visible || !sheet) return null;

  const fields = Array.isArray(sheet.fields) ? sheet.fields : [];
  const assignedClient = sheet.allowedConsumers?.[0];

  const addRows = (count: number) => {
    hapticFeedback.selection();
    const extra = Array.from({ length: count }, () => createEmptyRow(sheet));
    setRows((prev) => [...prev, ...extra]);
  };

  const removeRow = (rowId: string) => {
    if (rows.length <= 1) {
      Alert.alert('Minimum One Row', 'Minimum one row required.');
      return;
    }
    hapticFeedback.selection();
    setRows((prev) => prev.filter((r) => r.id !== rowId));
  };

  const updateRow = (rowId: string, patch: Partial<BulkDraftRow>) => {
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, ...patch } : r))
    );
  };

  const updateRowCustom = (rowId: string, key: string, val: any) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? { ...r, customData: { ...r.customData, [key]: val } }
          : r
      )
    );
  };

  const handleBulkSubmit = async () => {
    if (!defaultClientId) {
      Alert.alert(
        'No Client Assigned',
        'Assign a client when creating this template before bulk uploading.'
      );
      return;
    }

    const invalidRow = rows.find((r) => !r.title.trim() || !r.dueYmd.trim());
    if (invalidRow) {
      Alert.alert(
        'Validation Error',
        'Title and Due Date are required for all rows.'
      );
      return;
    }

    setSubmittingBulk(true);
    hapticFeedback.medium();
    try {
      const payload: CreateDelegationPayload[] = rows.map((r) => ({
        title: r.title.trim(),
        priority: r.priority,
        dueDate: ymdToDueIso(r.dueYmd),
        assigneeId: defaultClientId,
        sheetId: sheet.id,
        customData: r.customData,
      }));
      await consumerDelegationService.createBulkDelegations(
        apiUrl,
        token,
        payload
      );
      hapticFeedback.success();
      Alert.alert('Success', `Created ${rows.length} tasks successfully!`);
      setRows([createEmptyRow(sheet)]);
      setTab('LIST');
      onBulkCreated();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Bulk Upload Failed', err?.message || 'Failed to create tasks');
    } finally {
      setSubmittingBulk(false);
    }
  };

  const activePickerRow = activePicker
    ? rows.find((r) => r.id === activePicker.rowId)
    : undefined;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!submittingBulk) {
          if (activePicker) setActivePicker(null);
          else onClose();
        }
      }}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => {
            if (!submittingBulk) {
              if (activePicker) setActivePicker(null);
              else onClose();
            }
          }}
        >
          <View style={styles.backdropBg} />
        </TouchableOpacity>

        <View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.handleWrapper}>
            <View
              style={[
                styles.handle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          <View
            style={[
              styles.headerBar,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerIconBox,
                  {
                    backgroundColor: isDark
                      ? primaryAlpha(0.14)
                      : Brand.orangeBg,
                  },
                ]}
              >
                <Feather name="layers" size={17} color={Brand.orange} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {sheet.name}
                </Text>
                <Text
                  style={[
                    styles.headerSub,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                  numberOfLines={1}
                >
                  Client:{' '}
                  {assignedClient
                    ? getClientDisplayName(assignedClient)
                    : 'N/A'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.iconBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {/* Portal Tabs: Bulk Upload | Active Tasks (N) */}
          <View
            style={[
              styles.tabsRow,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            {canCreateTask ? (
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  tab === 'BULK' && { borderBottomColor: Brand.orange },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setTab('BULK');
                }}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    {
                      color:
                        tab === 'BULK'
                          ? Brand.orange
                          : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                    },
                  ]}
                >
                  Bulk Upload
                </Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[
                styles.tabBtn,
                tab === 'LIST' && { borderBottomColor: Brand.orange },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setTab('LIST');
              }}
            >
              <Text
                style={[
                  styles.tabBtnText,
                  {
                    color:
                      tab === 'LIST'
                        ? Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                  },
                ]}
              >
                Active Tasks ({sheetTasks.length})
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {tab === 'BULK' ? (
              <>
                <View style={styles.bulkTopBar}>
                  <TouchableOpacity
                    style={[
                      styles.addRowBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                        borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => addRows(1)}
                  >
                    <Text
                      style={[
                        styles.addRowBtnText,
                        { color: isDark ? '#e5e5e5' : '#334155' },
                      ]}
                    >
                      +1 Row
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.addRowBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                        borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => addRows(5)}
                  >
                    <Text
                      style={[
                        styles.addRowBtnText,
                        { color: isDark ? '#e5e5e5' : '#334155' },
                      ]}
                    >
                      +5 Rows
                    </Text>
                  </TouchableOpacity>
                </View>

                {rows.map((r, idx) => (
                  <View
                    key={r.id}
                    style={[
                      styles.bulkRowCard,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <View style={styles.bulkRowHeader}>
                      <Text style={styles.bulkRowTitle}>Row #{idx + 1}</Text>
                      <TouchableOpacity onPress={() => removeRow(r.id)}>
                        <Feather name="trash-2" size={14} color="#ef4444" />
                      </TouchableOpacity>
                    </View>

                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: isDark ? '#121212' : '#ffffff',
                          borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                          color: isDark ? '#ffffff' : '#0f172a',
                          marginBottom: 8,
                        },
                      ]}
                      placeholder="Task Title *"
                      placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                      value={r.title}
                      onChangeText={(txt) => updateRow(r.id, { title: txt })}
                    />

                    <TouchableOpacity
                      style={[
                        styles.rowSelector,
                        {
                          backgroundColor: isDark ? '#121212' : '#ffffff',
                          borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                          marginBottom: 8,
                        },
                      ]}
                      onPress={() =>
                        setActivePicker({ rowId: r.id, kind: 'CALENDAR' })
                      }
                    >
                      <Feather name="calendar" size={13} color={Brand.orange} />
                      <Text
                        style={[
                          styles.rowSelectorText,
                          {
                            color: r.dueYmd
                              ? isDark
                                ? '#ffffff'
                                : '#0f172a'
                              : isDark
                                ? '#737373'
                                : '#94a3b8',
                          },
                        ]}
                      >
                        {r.dueYmd
                          ? `Due: ${formatDateShort(r.dueYmd)}`
                          : 'Due Date *'}
                      </Text>
                      <Feather
                        name="chevron-right"
                        size={14}
                        color={isDark ? '#737373' : '#94a3b8'}
                      />
                    </TouchableOpacity>

                    <View style={[styles.prioRow, fields.length > 0 && { marginBottom: 10 }]}>
                      {PRIORITIES.map((p) => {
                        const active = r.priority === p;
                        const col = getPriorityColor(p);
                        return (
                          <TouchableOpacity
                            key={p}
                            style={[
                              styles.prioBtn,
                              {
                                backgroundColor: active
                                  ? isDark
                                    ? primaryAlpha(0.16)
                                    : Brand.orangeBg
                                  : isDark
                                    ? '#121212'
                                    : '#ffffff',
                                borderColor: active
                                  ? col
                                  : isDark
                                    ? '#2e2e2e'
                                    : '#e2e8f0',
                              },
                            ]}
                            onPress={() => updateRow(r.id, { priority: p })}
                          >
                            <Text
                              style={[
                                styles.prioBtnText,
                                {
                                  color: active
                                    ? col
                                    : isDark
                                      ? '#a3a3a3'
                                      : '#64748b',
                                },
                              ]}
                            >
                              {p}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {/* Sheet custom fields per row matching TemplateDetailsModal */}
                    {fields.map((f) =>
                      f.type === 'DROPDOWN' ? (
                        <TouchableOpacity
                          key={f.key}
                          style={[
                            styles.rowSelector,
                            {
                              backgroundColor: isDark ? '#121212' : '#ffffff',
                              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                              marginBottom: 8,
                            },
                          ]}
                          onPress={() =>
                            setActivePicker({
                              rowId: r.id,
                              kind: 'DROPDOWN',
                              field: f,
                            })
                          }
                        >
                          <Text
                            style={[
                              styles.rowSelectorText,
                              {
                                color: r.customData[f.key]
                                  ? isDark
                                    ? '#ffffff'
                                    : '#0f172a'
                                  : isDark
                                    ? '#737373'
                                    : '#94a3b8',
                              },
                            ]}
                          >
                            {r.customData[f.key]
                              ? `${f.name}: ${r.customData[f.key]}`
                              : `Select ${f.name}...`}
                          </Text>
                          <Feather
                            name="chevron-right"
                            size={14}
                            color={isDark ? '#737373' : '#94a3b8'}
                          />
                        </TouchableOpacity>
                      ) : (
                        <TextInput
                          key={f.key}
                          style={[
                            styles.input,
                            {
                              backgroundColor: isDark ? '#121212' : '#ffffff',
                              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                              color: isDark ? '#ffffff' : '#0f172a',
                              marginBottom: 8,
                            },
                          ]}
                          placeholder={f.name}
                          placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                          keyboardType={
                            f.type === 'NUMBER' ? 'numeric' : 'default'
                          }
                          value={String(r.customData[f.key] || '')}
                          onChangeText={(val) =>
                            updateRowCustom(r.id, f.key, val)
                          }
                        />
                      )
                    )}
                  </View>
                ))}
              </>
            ) : sheetTasks.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { borderColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <Feather name="clock" size={24} color={Brand.orange} />
                <Text
                  style={[
                    styles.emptyTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  No tasks created for this template yet.
                </Text>
              </View>
            ) : (
              sheetTasks.map((t) => {
                const overdue = isClientTaskOverdue(t);
                const stTheme = getClientTaskStatusTheme(
                  t.status,
                  overdue,
                  isDark
                );
                return (
                  <TouchableOpacity
                    key={t.id}
                    style={[
                      styles.taskRowCard,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      onOpenTask(t);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.taskRowTitle,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {t.title}
                      </Text>
                      <Text
                        style={[
                          styles.taskRowSub,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        {getClientDisplayName(t.assignee)} • Due{' '}
                        {formatDateShort(t.dueDate)}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.miniStatus,
                        {
                          backgroundColor: stTheme.bg,
                          borderColor: stTheme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.miniStatusText,
                          { color: stTheme.color },
                        ]}
                      >
                        {stTheme.label}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>

          <View
            style={[
              styles.footerBar,
              { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            {tab === 'BULK' ? (
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { opacity: submittingBulk ? 0.7 : 1 },
                ]}
                onPress={handleBulkSubmit}
                disabled={submittingBulk}
              >
                {submittingBulk ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather name="save" size={14} color="#ffffff" />
                    <Text style={styles.primaryBtnText}>Submit All Tasks</Text>
                  </>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[
                  styles.closeFooterBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
                onPress={onClose}
              >
                <Text
                  style={{
                    fontWeight: '700',
                    color: isDark ? '#e5e5e5' : '#334155',
                  }}
                >
                  Close
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {activePicker ? (
            <View
              style={[
                styles.pickerOverlay,
                { backgroundColor: isDark ? '#141414' : '#ffffff' },
              ]}
            >
              <View
                style={[
                  styles.pickerHeader,
                  { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setActivePicker(null)}
                  style={[
                    styles.pickerBackBtn,
                    { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
                  ]}
                >
                  <Feather
                    name="arrow-left"
                    size={17}
                    color={isDark ? '#e5e5e5' : '#334155'}
                  />
                </TouchableOpacity>
                <Text
                  style={[
                    styles.pickerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {activePicker.kind === 'CALENDAR'
                    ? 'Select Due Date'
                    : activePicker.field?.name || 'Select Option'}
                </Text>
                <View style={{ width: 34 }} />
              </View>

              {activePicker.kind === 'CALENDAR' ? (
                <ScrollView contentContainerStyle={{ padding: 16 }}>
                  <Calendar
                    selectedDate={activePickerRow?.dueYmd || toYmdDate()}
                    minDate={toYmdDate()}
                    onSelectDate={(ymd) => {
                      updateRow(activePicker.rowId, { dueYmd: ymd });
                      setActivePicker(null);
                    }}
                  />
                </ScrollView>
              ) : (
                <FlatList
                  data={activePicker.field?.options || []}
                  keyExtractor={(o, i) => `${o}_${i}`}
                  contentContainerStyle={{ padding: 16 }}
                  renderItem={({ item: opt }) => {
                    const active =
                      activePicker.field &&
                      activePickerRow?.customData[activePicker.field.key] === opt;
                    return (
                      <TouchableOpacity
                        style={[
                          styles.pickerItem,
                          {
                            backgroundColor: active
                              ? isDark
                                ? primaryAlpha(0.14)
                                : Brand.orangeBg
                              : isDark
                                ? '#1a1a1a'
                                : '#ffffff',
                            borderColor: active
                              ? Brand.orange
                              : isDark
                                ? '#262626'
                                : '#e2e8f0',
                          },
                        ]}
                        onPress={() => {
                          if (activePicker.field) {
                            updateRowCustom(
                              activePicker.rowId,
                              activePicker.field.key,
                              opt
                            );
                          }
                          setActivePicker(null);
                        }}
                      >
                        <Text
                          style={[
                            styles.pickerItemTitle,
                            {
                              color: active
                                ? Brand.orange
                                : isDark
                                  ? '#ffffff'
                                  : '#0f172a',
                            },
                          ]}
                        >
                          {opt}
                        </Text>
                        {active ? (
                          <Feather
                            name="check"
                            size={16}
                            color={Brand.orange}
                          />
                        ) : null}
                      </TouchableOpacity>
                    );
                  }}
                />
              )}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    height: '92%',
    overflow: 'hidden',
  },
  handleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginRight: 10,
  },
  headerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    paddingHorizontal: 12,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 28,
  },
  bulkTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  addRowBtn: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9,
  },
  addRowBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  bulkRowCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  bulkRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  bulkRowTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  rowSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  rowSelectorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  prioRow: {
    flexDirection: 'row',
    gap: 6,
  },
  prioBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 7,
    alignItems: 'center',
  },
  prioBtnText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  emptyCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: 10,
    textAlign: 'center',
  },
  taskRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  taskRowTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  taskRowSub: {
    fontSize: 11.5,
    marginTop: 3,
  },
  miniStatus: {
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  miniStatusText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  footerBar: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  primaryBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  closeFooterBtn: {
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 30,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  pickerBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  pickerItemTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
