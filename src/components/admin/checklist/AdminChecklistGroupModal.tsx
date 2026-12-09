// Breadcrumb: bas_mobile/src/components/admin/checklist/AdminChecklistGroupModal.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { AdaptiveKeyboardAvoidingView } from '../../common';
import {
  ChecklistEmployeeRef,
  ChecklistGroup,
  getEmployeeFullName,
} from './adminChecklistService';
import { hapticFeedback } from '../../../utils/haptics';

interface AdminChecklistGroupModalProps {
  visible: boolean;
  initialData: ChecklistGroup | null;
  employees: ChecklistEmployeeRef[];
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    allowedEmployeeIds: string[];
  }) => Promise<void>;
  onDelete?: (group: ChecklistGroup) => void;
  canDelete?: boolean;
}

export const AdminChecklistGroupModal: React.FC<AdminChecklistGroupModalProps> = ({
  visible,
  initialData,
  employees,
  onClose,
  onSubmit,
  onDelete,
  canDelete,
}) => {
  const { theme, isDark } = useTheme();
  const [name, setName] = useState('');
  const [selectedEmpIds, setSelectedEmpIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showStaffPicker, setShowStaffPicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      if (initialData) {
        setName(initialData.name || '');
        setSelectedEmpIds(
          (initialData.allowedEmployees || []).map((e) => String(e.id))
        );
      } else {
        setName('');
        setSelectedEmpIds([]);
      }
      setSearchTerm('');
      setShowStaffPicker(false);
    }
  }, [visible, initialData]);

  const filteredEmployees = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return employees.filter((e) => {
      const isAllowed =
        e.status === 'ACTIVE' ||
        e.isActive === true ||
        selectedEmpIds.includes(e.id);
      if (!isAllowed) return false;
      if (!q) return true;
      return getEmployeeFullName(e).toLowerCase().includes(q);
    });
  }, [employees, selectedEmpIds, searchTerm]);

  const toggleEmployee = (id: string) => {
    hapticFeedback.selection();
    setSelectedEmpIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      hapticFeedback.error();
      Alert.alert('Required Field', 'Group Name is required.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({ name: name.trim(), allowedEmployeeIds: selectedEmpIds });
      onClose();
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Unable to save group.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={() => {
        if (showStaffPicker) {
          setShowStaffPicker(false);
        } else {
          onClose();
        }
      }}
      statusBarTranslucent
    >
      <AdaptiveKeyboardAvoidingView style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.card,
              borderColor: theme.cardBorder,
              height: showStaffPicker ? '86%' : undefined,
            },
          ]}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View>
              <Text style={[styles.title, { color: theme.text }]}>
                {initialData ? 'Edit Checklist Group' : 'New Checklist Group'}
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Define category & optionally restrict staff access
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            {/* Group Name */}
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              GROUP NAME *
            </Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.cardAlt, borderColor: theme.border },
              ]}
            >
              <Feather name="layers" size={15} color={theme.textSecondary} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="e.g. Housekeeping Morning"
                placeholderTextColor={theme.textMuted}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Authorized Staff Selector Trigger (Opens Work Memos-style list) */}
            <View style={styles.staffHeader}>
              <Text style={[styles.label, { color: theme.textSecondary, marginBottom: 0 }]}>
                AUTHORIZED STAFF (OPTIONAL)
              </Text>
              <View
                style={[
                  styles.countPill,
                  { backgroundColor: isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5' },
                ]}
              >
                <Text style={styles.countPillText}>
                  {selectedEmpIds.length} Selected
                </Text>
              </View>
            </View>

            <Text style={[styles.helperText, { color: theme.textMuted }]}>
              Leave empty to allow all active employees in tasks under this group.
            </Text>

            <TouchableOpacity
              style={[
                styles.pickerTrigger,
                {
                  backgroundColor: theme.cardAlt,
                  borderColor: selectedEmpIds.length > 0 ? '#10b981' : theme.border,
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setSearchTerm('');
                setShowStaffPicker(true);
              }}
              activeOpacity={0.75}
            >
              <View style={styles.pickerTriggerLeft}>
                <Feather
                  name="users"
                  size={15}
                  color={selectedEmpIds.length > 0 ? '#10b981' : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.pickerTriggerText,
                    {
                      color:
                        selectedEmpIds.length > 0 ? theme.text : theme.textMuted,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {selectedEmpIds.length > 0
                    ? `${selectedEmpIds.length} Employee(s) Selected`
                    : 'All Active Employees (Tap to select)'}
                </Text>
              </View>
              <Feather
                name="chevron-right"
                size={16}
                color={theme.textSecondary}
              />
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            {initialData && onDelete && canDelete ? (
              <TouchableOpacity
                style={[
                  styles.deleteBtn,
                  { backgroundColor: isDark ? 'rgba(239,68,68,0.16)' : '#fef2f2' },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  onDelete(initialData);
                }}
              >
                <Feather name="trash-2" size={16} color="#ef4444" />
              </TouchableOpacity>
            ) : (
              <View />
            )}

            <View style={styles.footerBtns}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: theme.cardAlt }]}
                onPress={onClose}
                disabled={submitting}
              >
                <Text style={[styles.cancelText, { color: theme.textSecondary }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSave}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather name="save" size={14} color="#ffffff" />
                    <Text style={styles.saveText}>
                      {initialData ? 'Update' : 'Create'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* In-modal Searchable Authorized Staff List Overlay (matching Work Memos) */}
          {showStaffPicker ? (
            <View
              style={[
                styles.pickerOverlay,
                { backgroundColor: isDark ? '#0f0f0f' : '#ffffff' },
              ]}
            >
              <View
                style={[
                  styles.pickerHeader,
                  { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setShowStaffPicker(false)}
                  style={[
                    styles.pickerBackBtn,
                    { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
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
                  Select Authorized Staff
                </Text>
              </View>

              <View style={styles.pickerSearchWrap}>
                <View
                  style={[
                    styles.pickerSearchBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="search"
                    size={15}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                  <TextInput
                    value={searchTerm}
                    onChangeText={setSearchTerm}
                    placeholder="Search staff..."
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    style={[
                      styles.pickerSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  />
                  {searchTerm ? (
                    <TouchableOpacity onPress={() => setSearchTerm('')}>
                      <Feather
                        name="x"
                        size={15}
                        color={isDark ? '#737373' : '#64748b'}
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <FlatList
                data={filteredEmployees}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item: emp }) => {
                  const selected = selectedEmpIds.includes(emp.id);
                  const inactive =
                    emp.status === 'INACTIVE' || emp.isActive === false;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerOptionRow,
                        { borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                      ]}
                      onPress={() => toggleEmployee(emp.id)}
                    >
                      <View
                        style={[
                          styles.avatar,
                          {
                            backgroundColor: selected ? '#10b981' : theme.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.avatarText,
                            { color: selected ? '#ffffff' : theme.text },
                          ]}
                        >
                          {emp.firstName?.[0]?.toUpperCase() || 'S'}
                        </Text>
                      </View>
                      <View style={styles.pickerOptionCol}>
                        <Text
                          style={[
                            styles.pickerOptionLabel,
                            {
                              color: selected
                                ? '#10b981'
                                : isDark
                                ? '#f5f5f5'
                                : '#0f172a',
                            },
                          ]}
                        >
                          {getEmployeeFullName(emp)} {inactive ? '(Inactive)' : ''}
                        </Text>
                        {emp.designation ? (
                          <Text
                            style={[
                              styles.pickerOptionSub,
                              { color: isDark ? '#a3a3a3' : '#64748b' },
                            ]}
                          >
                            {emp.designation}
                          </Text>
                        ) : null}
                      </View>
                      {selected && (
                        <Feather name="check" size={16} color="#10b981" />
                      )}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.pickerEmpty}>
                    <Text
                      style={[
                        styles.pickerEmptyText,
                        { color: isDark ? '#737373' : '#64748b' },
                      ]}
                    >
                      No active employees match search.
                    </Text>
                  </View>
                }
              />

              <View
                style={[
                  styles.pickerFooter,
                  {
                    backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                    borderTopColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.pickerDoneBtn}
                  onPress={() => setShowStaffPicker(false)}
                >
                  <Text style={styles.pickerDoneBtnText}>
                    Done ({selectedEmpIds.length} Selected)
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </View>
      </AdaptiveKeyboardAvoidingView>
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
    overflow: 'hidden',
    flexDirection: 'column',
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
  body: {
    padding: 18,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 14,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  staffHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#059669',
  },
  helperText: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 10,
  },
  staffBox: {
    maxHeight: 220,
    borderRadius: 12,
    borderWidth: 1,
    padding: 6,
  },
  emptyStaff: {
    textAlign: 'center',
    paddingVertical: 28,
    fontSize: 12,
  },
  staffRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 9,
    borderRadius: 10,
    marginBottom: 4,
  },
  staffLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 11,
    fontWeight: '800',
  },
  staffName: {
    fontSize: 13,
    fontWeight: '700',
  },
  staffDesig: {
    fontSize: 10,
    fontWeight: '500',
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
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtns: {
    flexDirection: 'row',
    gap: 10,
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
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  saveText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  pickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  pickerTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  pickerTriggerText: {
    fontSize: 13.5,
    fontWeight: '600',
    flex: 1,
  },
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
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
    fontSize: 16,
    fontWeight: '800',
  },
  pickerSearchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 11,
    height: 42,
    paddingHorizontal: 12,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
  },
  pickerOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  pickerOptionCol: {
    flex: 1,
  },
  pickerOptionLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  pickerOptionSub: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  pickerEmpty: {
    padding: 30,
    alignItems: 'center',
  },
  pickerEmptyText: {
    fontSize: 13,
    fontWeight: '500',
  },
  pickerFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  pickerDoneBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerDoneBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
});

