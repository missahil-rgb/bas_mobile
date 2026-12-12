// Breadcrumb: bas_mobile/src/components/admin/clientDelegation/AdminClientSheetModal.tsx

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
  Switch,
  Platform,
  KeyboardAvoidingView,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  ClientItem,
  consumerDelegationService,
} from '../../../services/consumerDelegationService';
import { hapticFeedback } from '../../../utils/haptics';
import {
  getClientDisplayName,
  getClientSubtitle,
} from './adminClientDelegationHelpers';

interface AdminClientSheetModalProps {
  visible: boolean;
  clients: ClientItem[];
  apiUrl: string;
  token: string;
  onClose: () => void;
  onSuccess: () => void;
}

type FieldType = 'TEXT' | 'FILE' | 'NUMBER' | 'DATE' | 'DROPDOWN' | 'BOOLEAN';

interface DraftField {
  id: string;
  name: string;
  type: FieldType;
  required: boolean;
  optionsStr: string;
}

const FIELD_TYPES: FieldType[] = [
  'TEXT',
  'NUMBER',
  'DATE',
  'FILE',
  'DROPDOWN',
  'BOOLEAN',
];

export const AdminClientSheetModal: React.FC<AdminClientSheetModalProps> = ({
  visible,
  clients,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
  const { isDark } = useTheme();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [fields, setFields] = useState<DraftField[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [showClientPicker, setShowClientPicker] = useState(false);
  const [clientSearch, setClientSearch] = useState('');

  useEffect(() => {
    if (!visible) return;
    setName('');
    setDescription('');
    setSelectedClientId('');
    setFields([]);
    setShowClientPicker(false);
    setClientSearch('');
  }, [visible]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) => {
      const title = getClientDisplayName(c).toLowerCase();
      const sub = getClientSubtitle(c).toLowerCase();
      return title.includes(q) || sub.includes(q);
    });
  }, [clients, clientSearch]);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId),
    [clients, selectedClientId]
  );

  const addField = () => {
    hapticFeedback.selection();
    setFields((prev) => [
      ...prev,
      {
        id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        type: 'TEXT',
        required: false,
        optionsStr: '',
      },
    ]);
  };

  const removeField = (id: string) => {
    hapticFeedback.selection();
    setFields((prev) => prev.filter((f) => f.id !== id));
  };

  const updateField = (id: string, updates: Partial<DraftField>) => {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...updates } : f))
    );
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Template name is required');
      return;
    }
    if (!selectedClientId) {
      Alert.alert('Validation Error', 'Please assign this template to a Client');
      return;
    }
    if (fields.some((f) => !f.name.trim())) {
      Alert.alert('Validation Error', 'All custom fields must have a Field Label.');
      return;
    }

    const usedKeys = new Set<string>();
    const formattedFields = fields.map((f, idx) => {
      let key =
        f.name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '_') || `field_${idx + 1}`;
      if (usedKeys.has(key)) {
        key = `${key}_${idx + 1}`;
      }
      usedKeys.add(key);

      const base: any = {
        name: f.name.trim(),
        key,
        type: f.type,
        required: !!f.required,
        order: idx,
      };
      if (f.type === 'DROPDOWN') {
        base.options = f.optionsStr
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean);
      }
      return base;
    });

    setSubmitting(true);
    hapticFeedback.medium();
    try {
      await consumerDelegationService.createSheet(apiUrl, token, {
        name: name.trim(),
        description: description.trim() || undefined,
        allowedConsumerIds: [selectedClientId],
        fields: formattedFields,
      });
      hapticFeedback.success();
      Alert.alert('Success', 'Client Template Created!');
      onSuccess();
      onClose();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Error',
        err?.message || 'Error creating template'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!submitting) {
          if (showClientPicker) setShowClientPicker(false);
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
            if (!submitting) {
              if (showClientPicker) setShowClientPicker(false);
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
                <Feather name="layers" size={16} color={Brand.orange} />
              </View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Create Client Template
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              disabled={submitting}
              style={[
                styles.closeBtn,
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

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Template Name */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                TEMPLATE NAME *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g. Monthly GST Data"
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Assign to Client (Single Client required in portal) */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                ASSIGN TO CLIENT *
              </Text>
              <TouchableOpacity
                style={[
                  styles.selectorBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setClientSearch('');
                  setShowClientPicker(true);
                }}
              >
                <Feather name="user" size={15} color={Brand.orange} />
                <Text
                  style={[
                    styles.selectorText,
                    {
                      color: selectedClient
                        ? isDark
                          ? '#ffffff'
                          : '#0f172a'
                        : isDark
                          ? '#737373'
                          : '#94a3b8',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {selectedClient
                    ? getClientDisplayName(selectedClient)
                    : '-- Select Client --'}
                </Text>
                <Feather
                  name="chevron-right"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>
            </View>

            {/* Description */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                DESCRIPTION
              </Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Template description..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                multiline
                numberOfLines={2}
                textAlignVertical="top"
                value={description}
                onChangeText={setDescription}
              />
            </View>

            {/* Custom Fields */}
            <View style={styles.fieldsHeader}>
              <Text
                style={[
                  styles.label,
                  {
                    color: isDark ? '#ffffff' : '#0f172a',
                    fontSize: 12.5,
                    marginBottom: 0,
                  },
                ]}
              >
                FORM FIELDS ({fields.length})
              </Text>
              <TouchableOpacity style={styles.addFieldBtn} onPress={addField}>
                <Feather name="plus" size={13} color="#ffffff" />
                <Text style={styles.addFieldBtnText}>Add Field</Text>
              </TouchableOpacity>
            </View>

            {fields.length === 0 ? (
              <View
                style={[
                  styles.emptyFieldsBox,
                  { borderColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <Text
                  style={{
                    color: isDark ? '#737373' : '#94a3b8',
                    fontSize: 12.5,
                  }}
                >
                  Tap "+ Add Field" to add custom inputs (optional)
                </Text>
              </View>
            ) : (
              fields.map((f, index) => (
                <View
                  key={f.id}
                  style={[
                    styles.fieldCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.fieldCardTop}>
                    <Text style={styles.fieldIndex}>Field #{index + 1}</Text>
                    <TouchableOpacity
                      onPress={() => removeField(f.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Feather name="trash-2" size={15} color="#ef4444" />
                    </TouchableOpacity>
                  </View>

                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: isDark ? '#121212' : '#ffffff',
                        borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                        color: isDark ? '#ffffff' : '#0f172a',
                        marginBottom: 10,
                      },
                    ]}
                    placeholder="Field Label"
                    placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                    value={f.name}
                    onChangeText={(val) => updateField(f.id, { name: val })}
                  />

                  <Text
                    style={[
                      styles.subLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    TYPE
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.typeRow}
                  >
                    {FIELD_TYPES.map((t) => {
                      const active = f.type === t;
                      return (
                        <TouchableOpacity
                          key={t}
                          style={[
                            styles.typeChip,
                            {
                              backgroundColor: active
                                ? isDark
                                  ? primaryAlpha(0.18)
                                  : Brand.orangeBg
                                : isDark
                                  ? '#121212'
                                  : '#ffffff',
                              borderColor: active
                                ? Brand.orange
                                : isDark
                                  ? '#2e2e2e'
                                  : '#e2e8f0',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            updateField(f.id, { type: t });
                          }}
                        >
                          <Text
                            style={[
                              styles.typeChipText,
                              {
                                color: active
                                  ? Brand.orange
                                  : isDark
                                    ? '#a3a3a3'
                                    : '#64748b',
                              },
                            ]}
                          >
                            {t}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  {f.type === 'DROPDOWN' && (
                    <View style={{ marginTop: 10 }}>
                      <Text
                        style={[
                          styles.subLabel,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        OPTIONS (COMMA SEPARATED)
                      </Text>
                      <TextInput
                        style={[
                          styles.input,
                          {
                            backgroundColor: isDark ? '#121212' : '#ffffff',
                            borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                            color: isDark ? '#ffffff' : '#0f172a',
                          },
                        ]}
                        placeholder="Option 1, Option 2, Option 3"
                        placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                        value={f.optionsStr}
                        onChangeText={(val) =>
                          updateField(f.id, { optionsStr: val })
                        }
                      />
                    </View>
                  )}

                  <View
                    style={[
                      styles.requiredRow,
                      { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.requiredLabel,
                        { color: isDark ? '#e5e5e5' : '#0f172a' },
                      ]}
                    >
                      Required Field
                    </Text>
                    <Switch
                      value={f.required}
                      onValueChange={(val) =>
                        updateField(f.id, { required: val })
                      }
                      trackColor={{
                        false: isDark ? '#333333' : '#e2e8f0',
                        true: Brand.orange,
                      }}
                      thumbColor="#ffffff"
                    />
                  </View>
                </View>
              ))
            )}
          </ScrollView>

          <View
            style={[
              styles.footerBar,
              { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                { borderColor: isDark ? '#2e2e2e' : '#e2e8f0' },
              ]}
              onPress={onClose}
              disabled={submitting}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, { opacity: submitting ? 0.7 : 1 }]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="save" size={15} color="#ffffff" />
                  <Text style={styles.saveBtnText}>Save Template</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Full-sheet Searchable Client Selector */}
          {showClientPicker ? (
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
                  onPress={() => setShowClientPicker(false)}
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
                  Assign to Client
                </Text>
                <View style={{ width: 34 }} />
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
                    style={[
                      styles.pickerSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="Search clients..."
                    placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                    value={clientSearch}
                    onChangeText={setClientSearch}
                    autoCapitalize="none"
                  />
                  {clientSearch ? (
                    <TouchableOpacity onPress={() => setClientSearch('')}>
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
                data={filteredClients}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  paddingHorizontal: 16,
                  paddingBottom: 24,
                }}
                renderItem={({ item }) => {
                  const selected = selectedClientId === item.id;
                  const subtitle = getClientSubtitle(item);
                  return (
                    <TouchableOpacity
                      style={[
                        styles.clientRow,
                        {
                          backgroundColor: selected
                            ? isDark
                              ? primaryAlpha(0.14)
                              : Brand.orangeBg
                            : isDark
                              ? '#1a1a1a'
                              : '#ffffff',
                          borderColor: selected
                            ? Brand.orange
                            : isDark
                              ? '#262626'
                              : '#e2e8f0',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setSelectedClientId(item.id);
                        setShowClientPicker(false);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.clientRowName,
                            {
                              color: selected
                                ? Brand.orange
                                : isDark
                                  ? '#ffffff'
                                  : '#0f172a',
                            },
                          ]}
                        >
                          {getClientDisplayName(item)}
                        </Text>
                        {subtitle ? (
                          <Text
                            style={[
                              styles.clientRowSub,
                              { color: isDark ? '#737373' : '#94a3b8' },
                            ]}
                            numberOfLines={1}
                          >
                            {subtitle}
                          </Text>
                        ) : null}
                      </View>
                      {selected ? (
                        <Feather name="check" size={16} color={Brand.orange} />
                      ) : null}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.emptyPicker}>
                    <Text
                      style={{
                        color: isDark ? '#737373' : '#94a3b8',
                        fontSize: 13,
                      }}
                    >
                      No clients found
                    </Text>
                  </View>
                }
              />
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
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 30,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 13.5,
    fontWeight: '500',
  },
  textArea: {
    minHeight: 74,
  },
  selectorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  selectorText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
  },
  fieldsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 12,
  },
  addFieldBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Brand.orange,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  addFieldBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  emptyFieldsBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  fieldCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    marginBottom: 12,
  },
  fieldCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  fieldIndex: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  subLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  typeRow: {
    gap: 7,
    paddingBottom: 2,
  },
  typeChip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  typeChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  requiredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  requiredLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  footerBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 1.5,
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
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
  pickerSearchWrap: {
    padding: 14,
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    gap: 10,
  },
  clientRowName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  clientRowSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  emptyPicker: {
    alignItems: 'center',
    paddingVertical: 32,
  },
});
