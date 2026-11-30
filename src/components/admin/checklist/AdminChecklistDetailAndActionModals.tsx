// Breadcrumb: bas_mobile/src/components/admin/checklist/AdminChecklistDetailAndActionModals.tsx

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
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  ChecklistEmployeeRef,
  ChecklistGroup,
  ChecklistMaster,
  formatDisplayDate,
  formatPolicyLabel,
  getEmployeeFullName,
  getWeekdayName,
} from './adminChecklistService';
import { hapticFeedback } from '../../../utils/haptics';

/* -------------------------------------------------------------------------- */
/* 1. MASTER DETAIL MODAL (matching ViewTaskModal.tsx)                        */
/* -------------------------------------------------------------------------- */

interface DetailModalProps {
  visible: boolean;
  master: ChecklistMaster | null;
  groupName: string;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  canEdit: boolean;
  canDelete: boolean;
}

export const AdminChecklistDetailModal: React.FC<DetailModalProps> = ({
  visible,
  master,
  groupName,
  onClose,
  onEdit,
  onDelete,
  canEdit,
  canDelete,
}) => {
  const { theme, isDark } = useTheme();
  if (!master) return null;

  const scheduleLine =
    master.frequency === 'WEEKLY'
      ? `Every ${master.interval} week(s) on ${getWeekdayName(master.weekDay)}`
      : master.frequency === 'MONTHLY'
        ? `Every ${master.interval} month(s) on Day ${master.monthDay || 1}`
        : `Every ${master.interval} day(s)`;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View>
              <Text style={[styles.title, { color: theme.text }]}>Task Details</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {groupName}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 18, gap: 12 }}>
            <Text style={[styles.detailHeading, { color: theme.text }]}>
              {master.taskName}
            </Text>

            <View style={styles.twoCol}>
              <View
                style={[
                  styles.infoBox,
                  { backgroundColor: isDark ? 'rgba(59,130,246,0.14)' : '#eff6ff' },
                ]}
              >
                <Text style={[styles.infoBoxLabel, { color: '#2563eb' }]}>
                  FREQUENCY
                </Text>
                <Text style={[styles.infoBoxVal, { color: theme.text }]}>
                  {master.frequency}
                </Text>
                <Text style={[styles.infoBoxSub, { color: theme.textSecondary }]}>
                  {scheduleLine}
                </Text>
              </View>

              <View
                style={[
                  styles.infoBox,
                  { backgroundColor: isDark ? 'rgba(16,185,129,0.14)' : '#ecfdf5' },
                ]}
              >
                <Text style={[styles.infoBoxLabel, { color: '#059669' }]}>
                  SCHEDULE TIME
                </Text>
                <Text style={[styles.infoBoxVal, { color: theme.text }]}>
                  {master.plannedTime}
                </Text>
                <Text style={[styles.infoBoxSub, { color: theme.textSecondary }]}>
                  {master.bufferMinutes}m buffer allowed
                </Text>
              </View>
            </View>

            <View style={[styles.specCard, { backgroundColor: theme.cardAlt }]}>
              <Text style={[styles.specTitle, { color: theme.textSecondary }]}>
                ASSIGNMENT
              </Text>
              <Text style={[styles.specLine, { color: theme.text }]}>
                Primary Owner: {getEmployeeFullName(master.primaryEmp)}
              </Text>
              <Text style={[styles.specLine, { color: theme.textSecondary }]}>
                Buddy / Backup:{' '}
                {master.buddyEmp ? getEmployeeFullName(master.buddyEmp) : 'None'}
              </Text>
            </View>

            <View style={[styles.specCard, { backgroundColor: theme.cardAlt }]}>
              <Text style={[styles.specTitle, { color: theme.textSecondary }]}>
                POLICIES & SCORING
              </Text>
              <Text style={[styles.specLine, { color: theme.text }]}>
                Validity: {formatDisplayDate(master.validFrom)} →{' '}
                {master.validTo ? formatDisplayDate(master.validTo) : 'No Expiry'}
              </Text>
              <Text style={[styles.specLine, { color: theme.textSecondary }]}>
                Holiday: {formatPolicyLabel(master.holidayPolicy)} • Weekend:{' '}
                {formatPolicyLabel(master.weekendPolicy)}
              </Text>
              <Text style={[styles.specLine, { color: theme.textSecondary }]}>
                Proof: {master.requiresProof ? 'Required' : 'No'} • Approval:{' '}
                {master.requiresApproval ? 'Required' : 'No'}
              </Text>
              <Text style={[styles.specLine, { color: theme.textSecondary }]}>
                Weightage: {master.weightage} • Late Submission:{' '}
                {master.allowLate ? `${master.lateScorePct}% score` : 'Blocked'}
              </Text>
            </View>

            {master.dataFields && master.dataFields.length > 0 ? (
              <View style={[styles.specCard, { backgroundColor: theme.cardAlt }]}>
                <Text style={[styles.specTitle, { color: theme.textSecondary }]}>
                  CUSTOM DATA FIELDS ({master.dataFields.length})
                </Text>
                {master.dataFields.map((df) => (
                  <Text
                    key={df.id}
                    style={[styles.specLine, { color: theme.text }]}
                  >
                    • {df.label} ({df.type}){df.required ? ' *' : ''}
                  </Text>
                ))}
              </View>
            ) : null}

            {master.description ? (
              <View style={[styles.specCard, { backgroundColor: theme.cardAlt }]}>
                <Text style={[styles.specTitle, { color: theme.textSecondary }]}>
                  DESCRIPTION
                </Text>
                <Text style={[styles.specLine, { color: theme.text }]}>
                  {master.description}
                </Text>
              </View>
            ) : null}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            {canDelete ? (
              <TouchableOpacity
                style={[
                  styles.deleteBtn,
                  { backgroundColor: isDark ? 'rgba(239,68,68,0.16)' : '#fef2f2' },
                ]}
                onPress={() => {
                  onClose();
                  onDelete();
                }}
              >
                <Feather name="trash-2" size={15} color="#ef4444" />
                <Text style={styles.deleteBtnText}>Delete</Text>
              </TouchableOpacity>
            ) : (
              <View />
            )}

            {canEdit ? (
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  onClose();
                  onEdit();
                }}
              >
                <Feather name="edit-2" size={14} color="#ffffff" />
                <Text style={styles.primaryBtnText}>Edit Rule</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. SCHEDULER MODAL (Force generate today's tasks)                          */
/* -------------------------------------------------------------------------- */

interface SchedulerModalProps {
  visible: boolean;
  employees: ChecklistEmployeeRef[];
  groups: ChecklistGroup[];
  running: boolean;
  onClose: () => void;
  onConfirm: (filters: { employeeId: string; groupId: string }) => Promise<void>;
}

export const AdminChecklistSchedulerModal: React.FC<SchedulerModalProps> = ({
  visible,
  employees,
  groups,
  running,
  onClose,
  onConfirm,
}) => {
  const { theme } = useTheme();
  const [empId, setEmpId] = useState('ALL');
  const [groupId, setGroupId] = useState('ALL');

  useEffect(() => {
    if (visible) {
      setEmpId('ALL');
      setGroupId('ALL');
    }
  }, [visible]);

  const activeEmployees = useMemo(
    () =>
      employees.filter((e) => e.status === 'ACTIVE' || e.isActive !== false),
    [employees]
  );

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.centerBackdrop}>
        <View
          style={[
            styles.dialogCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={styles.schedulerIcon}>
            <Feather name="play" size={24} color="#059669" />
          </View>
          <Text style={[styles.dialogTitle, { color: theme.text }]}>
            Run Checklist Scheduler
          </Text>
          <Text style={[styles.dialogDesc, { color: theme.textSecondary }]}>
            Force generate due checklist tasks for today. Existing runs will not be duplicated.
          </Text>

          <Text style={[styles.label, { color: theme.textSecondary }]}>
            TARGET CHECKLIST GROUP
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <TouchableOpacity
              style={[
                styles.choiceChip,
                {
                  backgroundColor: groupId === 'ALL' ? '#0f172a' : theme.cardAlt,
                  borderColor: groupId === 'ALL' ? '#0f172a' : theme.border,
                },
              ]}
              onPress={() => setGroupId('ALL')}
            >
              <Text
                style={[
                  styles.choiceChipText,
                  { color: groupId === 'ALL' ? '#ffffff' : theme.text },
                ]}
              >
                All Groups
              </Text>
            </TouchableOpacity>
            {groups.map((g) => {
              const active = groupId === g.id;
              return (
                <TouchableOpacity
                  key={g.id}
                  style={[
                    styles.choiceChip,
                    {
                      backgroundColor: active ? '#0f172a' : theme.cardAlt,
                      borderColor: active ? '#0f172a' : theme.border,
                    },
                  ]}
                  onPress={() => setGroupId(g.id)}
                >
                  <Text
                    style={[
                      styles.choiceChipText,
                      { color: active ? '#ffffff' : theme.text },
                    ]}
                  >
                    {g.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text style={[styles.label, { color: theme.textSecondary }]}>
            TARGET EMPLOYEE
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <TouchableOpacity
              style={[
                styles.choiceChip,
                {
                  backgroundColor: empId === 'ALL' ? '#0f172a' : theme.cardAlt,
                  borderColor: empId === 'ALL' ? '#0f172a' : theme.border,
                },
              ]}
              onPress={() => setEmpId('ALL')}
            >
              <Text
                style={[
                  styles.choiceChipText,
                  { color: empId === 'ALL' ? '#ffffff' : theme.text },
                ]}
              >
                All Staff
              </Text>
            </TouchableOpacity>
            {activeEmployees.map((emp) => {
              const active = empId === emp.id;
              return (
                <TouchableOpacity
                  key={emp.id}
                  style={[
                    styles.choiceChip,
                    {
                      backgroundColor: active ? '#0f172a' : theme.cardAlt,
                      borderColor: active ? '#0f172a' : theme.border,
                    },
                  ]}
                  onPress={() => setEmpId(emp.id)}
                >
                  <Text
                    style={[
                      styles.choiceChipText,
                      { color: active ? '#ffffff' : theme.text },
                    ]}
                  >
                    {getEmployeeFullName(emp)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.dialogBtns}>
            <TouchableOpacity
              style={[styles.dialogCancel, { backgroundColor: theme.cardAlt }]}
              onPress={onClose}
              disabled={running}
            >
              <Text style={[styles.cancelText, { color: theme.textSecondary }]}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.dialogConfirm, { backgroundColor: '#059669' }]}
              onPress={() => {
                hapticFeedback.selection();
                onConfirm({ employeeId: empId, groupId });
              }}
              disabled={running}
            >
              {running ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="play" size={14} color="#ffffff" />
                  <Text style={styles.primaryBtnText}>Run Now</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. BULK UPDATE MODAL (Assignee or Planned Time / Buffer)                   */
/* -------------------------------------------------------------------------- */

interface BulkModalProps {
  visible: boolean;
  updateType: 'ASSIGNEE' | 'SCHEDULE' | null;
  selectedIds: string[];
  employees: ChecklistEmployeeRef[];
  onClose: () => void;
  onSubmit: (payload: Record<string, any>) => Promise<void>;
}

export const AdminChecklistBulkModal: React.FC<BulkModalProps> = ({
  visible,
  updateType,
  selectedIds,
  employees,
  onClose,
  onSubmit,
}) => {
  const { theme } = useTheme();
  const [primaryEmpId, setPrimaryEmpId] = useState('');
  const [buddyEmpId, setBuddyEmpId] = useState('');
  const [plannedTime, setPlannedTime] = useState('');
  const [bufferMinutes, setBufferMinutes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setPrimaryEmpId('');
      setBuddyEmpId('');
      setPlannedTime('');
      setBufferMinutes('');
    }
  }, [visible, updateType]);

  const activeEmployees = useMemo(
    () =>
      employees.filter((e) => e.status === 'ACTIVE' || e.isActive !== false),
    [employees]
  );

  if (!updateType) return null;

  const handleSave = async () => {
    if (updateType === 'ASSIGNEE' && !primaryEmpId) {
      Alert.alert('Required', 'Please select a new Primary Owner.');
      return;
    }
    if (updateType === 'SCHEDULE' && !plannedTime.trim() && !bufferMinutes.trim()) {
      Alert.alert('Required', 'Enter a new Planned Time or Buffer Minutes.');
      return;
    }
    const payload: Record<string, any> = {};
    if (updateType === 'ASSIGNEE') {
      payload.primaryEmpId = primaryEmpId;
      if (buddyEmpId) payload.buddyEmpId = buddyEmpId;
    } else {
      if (plannedTime.trim()) payload.plannedTime = plannedTime.trim();
      if (bufferMinutes.trim()) payload.bufferMinutes = Number(bufferMinutes);
    }

    setSaving(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err: any) {
      Alert.alert('Update Failed', err?.message || 'Unable to bulk update.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.centerBackdrop}>
        <View
          style={[
            styles.dialogCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <Text style={[styles.dialogTitle, { color: theme.text }]}>
            {updateType === 'ASSIGNEE'
              ? 'Bulk Reassign Tasks'
              : 'Bulk Update Schedule'}
          </Text>
          <Text style={[styles.dialogDesc, { color: theme.textSecondary }]}>
            Applying changes to {selectedIds.length} selected rule(s)
          </Text>

          {updateType === 'ASSIGNEE' ? (
            <>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                NEW PRIMARY OWNER *
              </Text>
              <ScrollView
                style={[
                  styles.empScroll,
                  { backgroundColor: theme.cardAlt, borderColor: theme.border },
                ]}
              >
                {activeEmployees.map((emp) => {
                  const active = primaryEmpId === emp.id;
                  return (
                    <TouchableOpacity
                      key={emp.id}
                      style={[
                        styles.empItem,
                        active && { backgroundColor: 'rgba(249,115,22,0.16)' },
                      ]}
                      onPress={() => setPrimaryEmpId(emp.id)}
                    >
                      <Text style={[styles.empName, { color: theme.text }]}>
                        {getEmployeeFullName(emp)}
                      </Text>
                      {active ? (
                        <Feather name="check" size={14} color={Brand.orange} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={[styles.label, { color: theme.textSecondary }]}>
                NEW BUDDY / BACKUP (OPTIONAL)
              </Text>
              <ScrollView
                style={[
                  styles.empScroll,
                  { backgroundColor: theme.cardAlt, borderColor: theme.border, maxHeight: 110 },
                ]}
              >
                {activeEmployees.map((emp) => {
                  const active = buddyEmpId === emp.id;
                  return (
                    <TouchableOpacity
                      key={`bb-${emp.id}`}
                      style={[
                        styles.empItem,
                        active && { backgroundColor: 'rgba(16,185,129,0.16)' },
                      ]}
                      onPress={() => setBuddyEmpId(active ? '' : emp.id)}
                    >
                      <Text style={[styles.empName, { color: theme.text }]}>
                        {getEmployeeFullName(emp)}
                      </Text>
                      {active ? (
                        <Feather name="check" size={14} color="#10b981" />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </>
          ) : (
            <>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                NEW PLANNED TIME (HH:MM)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.cardAlt,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                placeholder="e.g. 10:30"
                placeholderTextColor={theme.textMuted}
                value={plannedTime}
                onChangeText={setPlannedTime}
              />

              <Text style={[styles.label, { color: theme.textSecondary }]}>
                NEW BUFFER (MINUTES)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.cardAlt,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                keyboardType="number-pad"
                placeholder="e.g. 30"
                placeholderTextColor={theme.textMuted}
                value={bufferMinutes}
                onChangeText={setBufferMinutes}
              />
            </>
          )}

          <View style={styles.dialogBtns}>
            <TouchableOpacity
              style={[styles.dialogCancel, { backgroundColor: theme.cardAlt }]}
              onPress={onClose}
              disabled={saving}
            >
              <Text style={[styles.cancelText, { color: theme.textSecondary }]}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.dialogConfirm, { backgroundColor: Brand.orange }]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.primaryBtnText}>Apply Update</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. ADVANCED FILTERS MODAL (Frequency & Assignee matching AdminGstFilters)  */
/* -------------------------------------------------------------------------- */

interface FiltersModalProps {
  visible: boolean;
  onClose: () => void;
  frequencies: string[];
  frequencyFilter: string;
  onFrequencyChange: (f: string) => void;
  employees: ChecklistEmployeeRef[];
  assigneeFilter: string;
  onAssigneeChange: (empId: string) => void;
  onReset: () => void;
}

export const AdminChecklistFiltersModal: React.FC<FiltersModalProps> = ({
  visible,
  onClose,
  frequencies,
  frequencyFilter,
  onFrequencyChange,
  employees,
  assigneeFilter,
  onAssigneeChange,
  onReset,
}) => {
  const { theme, isDark } = useTheme();
  const freqChoices = [
    'ALL',
    ...(frequencies.length > 0 ? frequencies : ['DAILY', 'WEEKLY', 'MONTHLY']),
  ];
  const activeEmployees = useMemo(
    () =>
      employees.filter((e) => e.status === 'ACTIVE' || e.isActive !== false),
    [employees]
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View>
              <Text style={[styles.title, { color: theme.text }]}>
                Filter Checklists
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Narrow down by frequency or assigned owner
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 18, gap: 12 }}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              FREQUENCY
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {freqChoices.map((f) => {
                const active = frequencyFilter === f;
                return (
                  <TouchableOpacity
                    key={f}
                    style={[
                      styles.choiceChip,
                      {
                        backgroundColor: active
                          ? Brand.orange
                          : isDark
                            ? '#1c1c1c'
                            : '#f8fafc',
                        borderColor: active ? Brand.orange : theme.border,
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      onFrequencyChange(f);
                    }}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        { color: active ? '#ffffff' : theme.text },
                      ]}
                    >
                      {f === 'ALL' ? 'All Frequencies' : f}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: theme.textSecondary }]}>
              ASSIGNEE / OWNER
            </Text>
            <View
              style={[
                styles.empScroll,
                {
                  backgroundColor: theme.cardAlt,
                  borderColor: theme.border,
                  maxHeight: 220,
                },
              ]}
            >
              <ScrollView nestedScrollEnabled>
                <TouchableOpacity
                  style={[
                    styles.empItem,
                    assigneeFilter === 'ALL' && {
                      backgroundColor: 'rgba(249,115,22,0.16)',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    onAssigneeChange('ALL');
                  }}
                >
                  <Text style={[styles.empName, { color: theme.text }]}>
                    All Employees
                  </Text>
                  {assigneeFilter === 'ALL' ? (
                    <Feather name="check" size={14} color={Brand.orange} />
                  ) : null}
                </TouchableOpacity>

                {activeEmployees.map((emp) => {
                  const active = assigneeFilter === emp.id;
                  return (
                    <TouchableOpacity
                      key={`f-${emp.id}`}
                      style={[
                        styles.empItem,
                        active && { backgroundColor: 'rgba(249,115,22,0.16)' },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        onAssigneeChange(emp.id);
                      }}
                    >
                      <Text style={[styles.empName, { color: theme.text }]}>
                        {getEmployeeFullName(emp)}
                      </Text>
                      {active ? (
                        <Feather name="check" size={14} color={Brand.orange} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            <TouchableOpacity
              style={[styles.cancelBtn, { backgroundColor: theme.cardAlt }]}
              onPress={() => {
                hapticFeedback.selection();
                onReset();
              }}
            >
              <Text style={[styles.cancelText, { color: theme.textSecondary }]}>
                Reset All
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.primaryBtn} onPress={onClose}>
              <Text style={styles.primaryBtnText}>Apply Filters</Text>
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
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '86%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  detailHeading: {
    fontSize: 18,
    fontWeight: '900',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  infoBox: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
  },
  infoBoxLabel: {
    fontSize: 10,
    fontWeight: '800',
  },
  infoBoxVal: {
    fontSize: 16,
    fontWeight: '900',
    marginTop: 4,
  },
  infoBoxSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  specCard: {
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  specTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  specLine: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  deleteBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ef4444',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: 18,
  },
  dialogCard: {
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
  },
  schedulerIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 10,
  },
  dialogTitle: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  dialogDesc: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 12,
    lineHeight: 18,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
    marginTop: 8,
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  choiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  choiceChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  dialogBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  dialogCancel: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
  },
  dialogConfirm: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  empScroll: {
    maxHeight: 140,
    borderRadius: 12,
    borderWidth: 1,
    padding: 5,
    marginBottom: 6,
  },
  empItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 9,
    borderRadius: 8,
  },
  empName: {
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    fontWeight: '600',
  },
});

