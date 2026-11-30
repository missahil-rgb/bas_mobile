// Breadcrumb: bas_mobile/src/components/admin/delegation/AdminDelegationSheetModal.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  DelegationEmployeeRef,
  DelegationField,
  DelegationSheet,
  getEmployeeDisplayName,
  slugifyFieldKey,
} from './adminDelegationService';
import { hapticFeedback } from '../../../utils/haptics';

interface AdminDelegationSheetModalProps {
  visible: boolean;
  initialData: DelegationSheet | null;
  employees: DelegationEmployeeRef[];
  fieldTypes: string[];
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    description: string;
    fields: DelegationField[];
    allowedEmployeeIds: string[];
  }) => Promise<void>;
  onDelete?: (sheet: DelegationSheet) => void;
  canDelete?: boolean;
}

interface EditableField extends DelegationField {
  optionsString?: string;
}

export const AdminDelegationSheetModal: React.FC<AdminDelegationSheetModalProps> = ({
  visible,
  initialData,
  employees,
  fieldTypes,
  onClose,
  onSubmit,
  onDelete,
  canDelete,
}) => {
  const { theme, isDark } = useTheme();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [fields, setFields] = useState<EditableField[]>([]);
  const [allowedIds, setAllowedIds] = useState<string[]>([]);
  const [empSearch, setEmpSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const availableTypes = useMemo(() => {
    const base = new Set(
      fieldTypes.length > 0
        ? fieldTypes
        : ['TEXT', 'NUMBER', 'DATE', 'DROPDOWN', 'BOOLEAN', 'FILE']
    );
    base.add('DROPDOWN');
    base.add('FILE');
    return Array.from(base);
  }, [fieldTypes]);

  useEffect(() => {
    if (!visible) return;
    setEmpSearch('');
    if (initialData) {
      setName(initialData.name || '');
      setDescription(initialData.description || '');
      setFields(
        (initialData.fields || []).map((f: any) => {
          const opts = Array.isArray(f.options) ? f.options : [];
          return {
            name: f.name || '',
            key: f.key || slugifyFieldKey(f.name || 'field'),
            type: f.type || 'TEXT',
            required: Boolean(f.required),
            options: opts,
            optionsString: opts.join(', '),
          };
        })
      );
      setAllowedIds(
        (initialData.allowedEmployees || []).map((e) => String(e.id))
      );
    } else {
      setName('');
      setDescription('');
      setFields([]);
      setAllowedIds([]);
    }
  }, [visible, initialData]);

  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    return employees.filter((e) => {
      const ok =
        (e.isActive !== false &&
          String(e.status || 'ACTIVE').toUpperCase() !== 'INACTIVE') ||
        allowedIds.includes(String(e.id));
      if (!ok) return false;
      if (!q) return true;
      return getEmployeeDisplayName(e).toLowerCase().includes(q);
    });
  }, [employees, allowedIds, empSearch]);

  const addField = () => {
    hapticFeedback.selection();
    setFields((prev) => [
      ...prev,
      {
        name: '',
        key: '',
        type: availableTypes[0] || 'TEXT',
        required: false,
        options: [],
        optionsString: '',
      },
    ]);
  };

  const updateField = (idx: number, key: keyof EditableField, val: any) => {
    setFields((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const next: EditableField = { ...item, [key]: val };
        if (key === 'name') {
          next.key = slugifyFieldKey(val);
        }
        if (key === 'optionsString') {
          next.options = String(val)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        }
        return next;
      })
    );
  };

  const removeField = (idx: number) => {
    hapticFeedback.selection();
    setFields((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleEmp = (id: string) => {
    hapticFeedback.selection();
    setAllowedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Template Name is required.');
      return;
    }
    if (fields.some((f) => !f.name.trim())) {
      Alert.alert('Required', 'All custom fields must have a name.');
      return;
    }
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        fields: fields.map((f, idx) => ({
          name: f.name.trim(),
          key: f.key || slugifyFieldKey(f.name),
          type: f.type,
          required: f.required,
          options: f.type === 'DROPDOWN' ? f.options || [] : undefined,
          order: idx,
        })),
        allowedEmployeeIds: allowedIds,
      });
      onClose();
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Unable to save template.');
    } finally {
      setSaving(false);
    }
  };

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
                {initialData ? 'Edit Delegation Template' : 'New Delegation Template'}
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Configure reusable fields & authorized staff
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 28 }}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              TEMPLATE NAME *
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
              placeholder="e.g. Monthly GST Audit Checklist"
              placeholderTextColor={theme.textMuted}
              value={name}
              onChangeText={setName}
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>
              DESCRIPTION
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.cardAlt,
                  borderColor: theme.border,
                  color: theme.text,
                  height: 76,
                  paddingTop: 10,
                },
              ]}
              multiline
              textAlignVertical="top"
              placeholder="Purpose or template instructions..."
              placeholderTextColor={theme.textMuted}
              value={description}
              onChangeText={setDescription}
            />

            {/* Custom Fields Section */}
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              CUSTOM DATA FIELDS ({fields.length})
            </Text>
            {fields.map((f, idx) => (
              <View
                key={`sf-${idx}`}
                style={[
                  styles.fieldBox,
                  { backgroundColor: theme.cardAlt, borderColor: theme.border },
                ]}
              >
                <View style={styles.fieldTop}>
                  <TextInput
                    style={[
                      styles.fieldNameInput,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                    placeholder="Field Label"
                    placeholderTextColor={theme.textMuted}
                    value={f.name}
                    onChangeText={(txt) => updateField(idx, 'name', txt)}
                  />
                  <TouchableOpacity onPress={() => removeField(idx)} style={{ padding: 6 }}>
                    <Feather name="trash-2" size={15} color="#ef4444" />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6, marginVertical: 6 }}
                >
                  {availableTypes.map((tp) => {
                    const active = f.type === tp;
                    return (
                      <TouchableOpacity
                        key={tp}
                        style={[
                          styles.typePill,
                          {
                            backgroundColor: active ? '#0f172a' : theme.card,
                            borderColor: active ? '#0f172a' : theme.border,
                          },
                        ]}
                        onPress={() => updateField(idx, 'type', tp)}
                      >
                        <Text
                          style={[
                            styles.typeText,
                            { color: active ? '#ffffff' : theme.textSecondary },
                          ]}
                        >
                          {tp}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {f.type === 'DROPDOWN' ? (
                  <TextInput
                    style={[
                      styles.fieldNameInput,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                        color: theme.text,
                        marginBottom: 6,
                      },
                    ]}
                    placeholder="Comma options (e.g. Filed, Pending, NA)"
                    placeholderTextColor={theme.textMuted}
                    value={f.optionsString || ''}
                    onChangeText={(txt) => updateField(idx, 'optionsString', txt)}
                  />
                ) : null}

                <View style={styles.reqRow}>
                  <Text style={[styles.reqLabel, { color: theme.textSecondary }]}>
                    Required upon completion
                  </Text>
                  <Switch
                    value={f.required}
                    onValueChange={(v) => updateField(idx, 'required', v)}
                    trackColor={{ false: theme.border, true: Brand.orange }}
                  />
                </View>
              </View>
            ))}

            <TouchableOpacity style={styles.addBtn} onPress={addField}>
              <Feather name="plus-circle" size={14} color={Brand.orange} />
              <Text style={styles.addBtnText}>Add Custom Field</Text>
            </TouchableOpacity>

            {/* Authorized Staff Section */}
            <View style={styles.staffHeader}>
              <Text style={[styles.label, { color: theme.textSecondary, marginTop: 14 }]}>
                AUTHORIZED STAFF (OPTIONAL)
              </Text>
              <Text style={[styles.countHint, { color: Brand.orange }]}>
                {allowedIds.length} Selected
              </Text>
            </View>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.cardAlt,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
              placeholder="Search staff..."
              placeholderTextColor={theme.textMuted}
              value={empSearch}
              onChangeText={setEmpSearch}
            />

            <View
              style={[
                styles.staffBox,
                { backgroundColor: theme.cardAlt, borderColor: theme.border },
              ]}
            >
              {filteredEmployees.map((emp) => {
                const selected = allowedIds.includes(String(emp.id));
                return (
                  <TouchableOpacity
                    key={emp.id}
                    style={[
                      styles.staffRow,
                      selected && {
                        backgroundColor: isDark
                          ? 'rgba(249,115,22,0.16)'
                          : '#fff7ed',
                      },
                    ]}
                    onPress={() => toggleEmp(String(emp.id))}
                  >
                    <Text style={[styles.staffName, { color: theme.text }]}>
                      {getEmployeeDisplayName(emp)}
                    </Text>
                    {selected ? (
                      <Feather name="check" size={15} color={Brand.orange} />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            {initialData && onDelete && canDelete ? (
              <TouchableOpacity
                style={[
                  styles.deleteBtn,
                  { backgroundColor: isDark ? 'rgba(239,68,68,0.16)' : '#fef2f2' },
                ]}
                onPress={() => onDelete(initialData)}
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
                disabled={saving}
              >
                <Text style={[styles.cancelText, { color: theme.textSecondary }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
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
    height: '88%',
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
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  fieldBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    marginBottom: 8,
  },
  fieldTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fieldNameInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    height: 38,
    fontSize: 13,
    fontWeight: '600',
  },
  typePill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  reqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reqLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Brand.orange,
    borderRadius: 12,
    paddingVertical: 11,
    marginTop: 4,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  staffHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  countHint: {
    fontSize: 11,
    fontWeight: '800',
  },
  staffBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 6,
  },
  staffRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 9,
    borderRadius: 9,
  },
  staffName: {
    fontSize: 13,
    fontWeight: '700',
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

