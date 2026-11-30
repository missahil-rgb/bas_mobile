// Breadcrumb: bas_mobile/src/components/admin/checklist/AdminChecklistGroupModal.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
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
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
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

            {/* Authorized Staff Header */}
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

            {/* Staff Search */}
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.cardAlt, borderColor: theme.border, marginBottom: 10 },
              ]}
            >
              <Feather name="search" size={14} color={theme.textSecondary} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="Search staff..."
                placeholderTextColor={theme.textMuted}
                value={searchTerm}
                onChangeText={setSearchTerm}
              />
            </View>

            {/* Staff List */}
            <ScrollView
              style={[
                styles.staffBox,
                { backgroundColor: theme.cardAlt, borderColor: theme.border },
              ]}
              nestedScrollEnabled
            >
              {filteredEmployees.length === 0 ? (
                <Text style={[styles.emptyStaff, { color: theme.textMuted }]}>
                  No active employees match search.
                </Text>
              ) : (
                filteredEmployees.map((emp) => {
                  const selected = selectedEmpIds.includes(emp.id);
                  const inactive =
                    emp.status === 'INACTIVE' || emp.isActive === false;
                  return (
                    <TouchableOpacity
                      key={emp.id}
                      style={[
                        styles.staffRow,
                        selected && {
                          backgroundColor: isDark
                            ? 'rgba(16,185,129,0.18)'
                            : '#dcfce7',
                        },
                      ]}
                      onPress={() => toggleEmployee(emp.id)}
                      activeOpacity={0.75}
                    >
                      <View style={styles.staffLeft}>
                        <View
                          style={[
                            styles.avatar,
                            {
                              backgroundColor: selected
                                ? '#10b981'
                                : theme.border,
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
                        <View>
                          <Text style={[styles.staffName, { color: theme.text }]}>
                            {getEmployeeFullName(emp)}{' '}
                            {inactive ? '(Inactive)' : ''}
                          </Text>
                          {emp.designation ? (
                            <Text
                              style={[
                                styles.staffDesig,
                                { color: theme.textSecondary },
                              ]}
                            >
                              {emp.designation}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                      {selected ? (
                        <Feather name="check" size={16} color="#059669" />
                      ) : null}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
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
    maxHeight: '88%',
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
});

