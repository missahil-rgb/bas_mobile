// Breadcrumb: bas_mobile/src/components/staff/clientDelegation/CreateClientSheetModal.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Switch,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  ClientItem,
  consumerDelegationService,
} from '../../../services/consumerDelegationService';

interface CreateClientSheetModalProps {
  visible: boolean;
  clients: ClientItem[];
  apiUrl: string;
  token: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface DraftField {
  id: string;
  name: string;
  type: 'TEXT' | 'NUMBER' | 'DATE' | 'FILE' | 'DROPDOWN' | 'BOOLEAN';
  required: boolean;
  optionsStr: string;
}

export const CreateClientSheetModal: React.FC<CreateClientSheetModalProps> = ({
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
  const [fields, setFields] = useState<DraftField[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setName('');
      setDescription('');
      setFields([
        {
          id: 'f_1',
          name: '',
          type: 'TEXT',
          required: true,
          optionsStr: '',
        },
      ]);
    }
  }, [visible]);

  const addField = () => {
    setFields((prev) => [
      ...prev,
      {
        id: `f_${Date.now()}`,
        name: '',
        type: 'TEXT',
        required: false,
        optionsStr: '',
      },
    ]);
  };

  const removeField = (id: string) => {
    if (fields.length <= 1) {
      Alert.alert('Required', 'A template sheet must have at least one field.');
      return;
    }
    setFields((prev) => prev.filter((f) => f.id !== id));
  };

  const updateField = (id: string, updates: Partial<DraftField>) => {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...updates } : f))
    );
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Please enter a template sheet name.');
      return;
    }

    const validFields = fields.filter((f) => f.name.trim().length > 0);
    if (validFields.length === 0) {
      Alert.alert('Validation Error', 'Please provide at least one valid field label.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        fields: validFields.map((f, idx) => ({
          name: f.name.trim(),
          key: f.name.trim().toLowerCase().replace(/[^a-z0-9]/g, '_'),
          type: f.type,
          required: f.required,
          options:
            f.type === 'DROPDOWN'
              ? f.optionsStr
                  .split(',')
                  .map((o) => o.trim())
                  .filter(Boolean)
              : undefined,
          order: idx,
        })),
      };

      await consumerDelegationService.createSheet(apiUrl, token, payload);
      Alert.alert('Template Saved', 'Form template sheet created successfully!');
      onSuccess();
      onClose();
    } catch (e: any) {
      Alert.alert('Creation Failed', e.message || 'Unable to create template.');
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
        if (!submitting) onClose();
      }}
    >
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => {
            if (!submitting) onClose();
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
          {/* Sheet Handle */}
          <View style={styles.handleWrapper}>
            <View
              style={[
                styles.handle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.headerBar,
              {
                borderBottomColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            <View style={styles.headerTitleRow}>
              <View
                style={[
                  styles.headerIconBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(249, 115, 22, 0.15)'
                      : '#fff7ed',
                  },
                ]}
              >
                <Feather name="layers" size={16} color={Brand.orange} />
              </View>
              <View>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Create Form Template
                </Text>
                <Text
                  style={[
                    styles.headerSub,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  Define custom fields for client collection
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather name="x" size={16} color={isDark ? '#d4d4d4' : '#475569'} />
            </TouchableOpacity>
          </View>

          {/* Form Scroll Area */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Sheet Name */}
            <View style={styles.formGroup}>
              <Text style={[styles.fieldLabel, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                TEMPLATE NAME *
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g. GST Registration Data Sheet"
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Description */}
            <View style={styles.formGroup}>
              <Text style={[styles.fieldLabel, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                DESCRIPTION / INSTRUCTIONS
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Brief explanation on how this template should be used..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                multiline
                numberOfLines={2}
                value={description}
                onChangeText={setDescription}
              />
            </View>

            {/* Dynamic Fields Section */}
            <View style={styles.fieldsSectionHeader}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#ffffff' : '#0f172a', fontSize: 13 },
                ]}
              >
                Form Fields ({fields.length})
              </Text>
              <TouchableOpacity
                style={styles.addFieldPill}
                onPress={addField}
                activeOpacity={0.8}
              >
                <Feather name="plus" size={13} color="#ffffff" />
                <Text style={styles.addFieldPillText}>Add Field</Text>
              </TouchableOpacity>
            </View>

            {fields.map((f, index) => (
              <View
                key={f.id}
                style={[
                  styles.fieldCard,
                  {
                    backgroundColor: isDark ? '#181818' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.fieldCardHeader}>
                  <Text style={[styles.fieldCardIndex, { color: Brand.orange }]}>
                    Field #{index + 1}
                  </Text>
                  {fields.length > 1 && (
                    <TouchableOpacity onPress={() => removeField(f.id)}>
                      <Feather name="trash-2" size={15} color="#ef4444" />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Field Label */}
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#121212' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      color: isDark ? '#ffffff' : '#0f172a',
                      marginBottom: 10,
                    },
                  ]}
                  placeholder="Field Label (e.g. Purchase Invoice)"
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={f.name}
                  onChangeText={(val) => updateField(f.id, { name: val })}
                />

                {/* Field Type Selector */}
                <Text style={[styles.subFieldLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
                  DATA TYPE
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.typeRow}
                >
                  {(['TEXT', 'FILE', 'NUMBER', 'DATE', 'DROPDOWN', 'BOOLEAN'] as const).map(
                    (t) => {
                      const isSelected = f.type === t;
                      return (
                        <TouchableOpacity
                          key={t}
                          style={[
                            styles.typeChip,
                            {
                              backgroundColor: isSelected
                                ? isDark ? 'rgba(249, 115, 22, 0.2)' : '#fff7ed'
                                : isDark ? '#121212' : '#ffffff',
                              borderColor: isSelected
                                ? Brand.orange
                                : isDark ? '#262626' : '#e2e8f0',
                            },
                          ]}
                          onPress={() => updateField(f.id, { type: t })}
                        >
                          <Text
                            style={[
                              styles.typeChipText,
                              {
                                color: isSelected
                                  ? Brand.orange
                                  : isDark ? '#a3a3a3' : '#64748b',
                                fontWeight: isSelected ? '800' : '500',
                              },
                            ]}
                          >
                            {t}
                          </Text>
                        </TouchableOpacity>
                      );
                    }
                  )}
                </ScrollView>

                {/* Dropdown Options */}
                {f.type === 'DROPDOWN' && (
                  <View style={{ marginTop: 10 }}>
                    <Text style={[styles.subFieldLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
                      OPTIONS (COMMA SEPARATED)
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: isDark ? '#121212' : '#ffffff',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                          color: isDark ? '#ffffff' : '#0f172a',
                        },
                      ]}
                      placeholder="Option 1, Option 2, Option 3"
                      placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                      value={f.optionsStr}
                      onChangeText={(val) => updateField(f.id, { optionsStr: val })}
                    />
                  </View>
                )}

                {/* Mandatory / Required Toggle */}
                <View
                  style={[
                    styles.requiredRow,
                    {
                      borderTopColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.requiredLabel,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Mandatory (Required Field)
                  </Text>
                  <Switch
                    value={f.required}
                    onValueChange={(val) => updateField(f.id, { required: val })}
                    trackColor={{ false: isDark ? '#333333' : '#e2e8f0', true: Brand.orange }}
                    thumbColor="#ffffff"
                  />
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Pinned Action Button */}
          <View
            style={[
              styles.footerActions,
              {
                borderTopColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            <TouchableOpacity
              style={[styles.submitBtn, { opacity: submitting ? 0.6 : 1 }]}
              disabled={submitting}
              onPress={handleSubmit}
              activeOpacity={0.88}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <Feather name="save" size={16} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Save Template Sheet</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '92%',
    minHeight: 460,
    overflow: 'hidden',
  },
  handleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSub: {
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 24,
    gap: 14,
  },
  formGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  subFieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
  },
  textArea: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  fieldsSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  addFieldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  addFieldPillText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '700',
  },
  fieldCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },
  fieldCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  fieldCardIndex: {
    fontSize: 12,
    fontWeight: '800',
  },
  typeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  typeChip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  typeChipText: {
    fontSize: 11,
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
    fontSize: 12,
    fontWeight: '600',
  },
  footerActions: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.orange,
    height: 46,
    borderRadius: 14,
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
});
