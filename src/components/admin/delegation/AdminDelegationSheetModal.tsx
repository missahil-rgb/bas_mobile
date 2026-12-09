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
  FlatList,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { AdaptiveKeyboardAvoidingView } from '../../common';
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
  const [showStaffPicker, setShowStaffPicker] = useState(false);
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
    setShowStaffPicker(false);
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
              height: showStaffPicker ? '90%' : undefined,
              overflow: 'hidden',
            },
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

            {/* Authorized Staff Section (Work Memos-style list trigger) */}
            <View style={styles.staffHeader}>
              <Text style={[styles.label, { color: theme.textSecondary, marginTop: 14 }]}>
                AUTHORIZED STAFF (OPTIONAL)
              </Text>
              <Text style={[styles.countHint, { color: Brand.orange }]}>
                {allowedIds.length} Selected
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.pickerTrigger,
                {
                  backgroundColor: theme.cardAlt,
                  borderColor: allowedIds.length > 0 ? Brand.orange : theme.border,
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setEmpSearch('');
                setShowStaffPicker(true);
              }}
              activeOpacity={0.75}
            >
              <View style={styles.pickerTriggerLeft}>
                <Feather
                  name="users"
                  size={15}
                  color={allowedIds.length > 0 ? Brand.orange : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.pickerTriggerText,
                    { color: allowedIds.length > 0 ? theme.text : theme.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {allowedIds.length > 0
                    ? `${allowedIds.length} Employee(s) Selected`
                    : 'All Active Employees (Tap to select)'}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={theme.textSecondary} />
            </TouchableOpacity>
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

          {/* In-modal Searchable Authorized Staff List Overlay */}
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
                    value={empSearch}
                    onChangeText={setEmpSearch}
                    placeholder="Search staff..."
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    style={[
                      styles.pickerSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  />
                  {empSearch ? (
                    <TouchableOpacity onPress={() => setEmpSearch('')}>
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
                keyExtractor={(item) => String(item.id)}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item: emp }) => {
                  const selected = allowedIds.includes(String(emp.id));
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerOptionRow,
                        { borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                      ]}
                      onPress={() => toggleEmp(String(emp.id))}
                    >
                      <View style={styles.pickerOptionCol}>
                        <Text
                          style={[
                            styles.pickerOptionLabel,
                            {
                              color: selected
                                ? Brand.orange
                                : isDark
                                ? '#f5f5f5'
                                : '#0f172a',
                            },
                          ]}
                        >
                          {getEmployeeDisplayName(emp)}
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
                        <Feather name="check" size={16} color={Brand.orange} />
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
                      No employees found.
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
                    Done ({allowedIds.length} Selected)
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
    justifyContent: 'space-between',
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

