// Breadcrumb: bas_mobile/src/components/admin/help/AdminHelpTemplateModal.tsx

import React, { useState, useEffect } from 'react';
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
  Animated,
  Switch,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminHelpTemplate,
  HelpTemplateField,
  TEMPLATE_FIELD_TYPES,
  adminHelpService,
} from './adminHelpService';

export interface AdminHelpTemplateModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  onTemplatesChanged?: () => void;
}

export const AdminHelpTemplateModal: React.FC<AdminHelpTemplateModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  onTemplatesChanged,
}) => {
  const { isDark } = useTheme();
  const [templates, setTemplates] = useState<AdminHelpTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState<'LIST' | 'EDIT'>('LIST');

  // Editor state
  const [editId, setEditId] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [fields, setFields] = useState<HelpTemplateField[]>([]);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  useEffect(() => {
    if (visible && apiUrl && token) {
      setView('LIST');
      loadTemplates();
    }
  }, [visible, apiUrl, token]);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const list = await adminHelpService.getTemplates(apiUrl, token);
      setTemplates(list);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to load templates.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEditor = (tmpl?: AdminHelpTemplate) => {
    hapticFeedback.selection();
    if (tmpl) {
      setEditId(tmpl.id);
      setTemplateName(tmpl.name);
      setIsDefault(!!tmpl.isDefault);
      setFields(
        (tmpl.fields || []).map((f) => ({
          ...f,
          options: Array.isArray(f.options)
            ? (f.options as any[]).join(', ')
            : f.options || '',
          maxAnswers: f.maxAnswers || 1,
          required: f.required !== false,
        }))
      );
    } else {
      setEditId(null);
      setTemplateName('');
      setIsDefault(templates.length === 0);
      setFields([]);
    }
    setView('EDIT');
  };

  const handleAddField = () => {
    hapticFeedback.selection();
    setFields((prev) => [
      ...prev,
      {
        id: `field-${Date.now()}-${prev.length}`,
        type: 'TEXT',
        label: '',
        required: true,
        options: '',
        maxAnswers: 1,
      },
    ]);
  };

  const updateField = (index: number, patch: Partial<HelpTemplateField>) => {
    setFields((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const removeField = (index: number) => {
    hapticFeedback.selection();
    setFields((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = async () => {
    if (!templateName.trim()) {
      Alert.alert('Missing Name', 'Template name is required.');
      return;
    }
    for (let i = 0; i < fields.length; i++) {
      if (!fields[i].label?.trim()) {
        Alert.alert(
          'Missing Label',
          `Please provide a label for field #${i + 1}.`
        );
        return;
      }
      if (
        (fields[i].type === 'DROPDOWN' || fields[i].type === 'CHECKLIST') &&
        !String(fields[i].options || '').trim()
      ) {
        Alert.alert(
          'Missing Options',
          `Please enter comma-separated options for "${fields[i].label.trim()}".`
        );
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        name: templateName.trim(),
        isDefault,
        fields: fields.map((f) => ({
          ...f,
          label: f.label.trim(),
        })),
      };

      if (editId) {
        await adminHelpService.updateTemplate(apiUrl, token, editId, payload);
      } else {
        await adminHelpService.createTemplate(apiUrl, token, payload);
      }
      hapticFeedback.success();
      await loadTemplates();
      onTemplatesChanged?.();
      setView('LIST');
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Unable to save template.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (tmpl: AdminHelpTemplate) => {
    Alert.alert(
      'Delete Template',
      `Are you sure you want to delete "${tmpl.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminHelpService.deleteTemplate(apiUrl, token, tmpl.id);
              hapticFeedback.success();
              await loadTemplates();
              onTemplatesChanged?.();
            } catch (err: any) {
              Alert.alert(
                'Delete Failed',
                err?.message || 'Unable to delete template.'
              );
            }
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={() => {
        if (view === 'EDIT') {
          setView('LIST');
        } else {
          closeWithAnimation();
        }
      }}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
      >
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
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.handleWrap} {...panResponder.panHandlers}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={styles.headerLeft}>
              <Feather name="sliders" size={16} color={Brand.orange} />
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {view === 'LIST'
                  ? 'Form Templates Manager'
                  : editId
                    ? 'Edit Form Template'
                    : 'New Form Template'}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={
                view === 'EDIT' ? () => setView('LIST') : closeWithAnimation
              }
            >
              <Feather
                name={view === 'EDIT' ? 'arrow-left' : 'x'}
                size={17}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {view === 'LIST' ? (
            <ScrollView
              ref={scrollViewRef}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listBody}
            >
              <View style={styles.listTopRow}>
                <Text
                  style={[
                    styles.helperCopy,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Configure reusable proof fields for incoming Help Slips.
                </Text>
                <TouchableOpacity
                  style={styles.newBtn}
                  onPress={() => handleOpenEditor()}
                >
                  <Feather name="plus" size={14} color="#ffffff" />
                  <Text style={styles.newBtnText}>New</Text>
                </TouchableOpacity>
              </View>

              {loading ? (
                <ActivityIndicator
                  size="small"
                  color={Brand.orange}
                  style={{ marginVertical: 28 }}
                />
              ) : templates.length === 0 ? (
                <View
                  style={[
                    styles.emptyBox,
                    { borderColor: isDark ? '#2e2e2e' : '#cbd5e1' },
                  ]}
                >
                  <Feather
                    name="layers"
                    size={26}
                    color={isDark ? '#525252' : '#94a3b8'}
                  />
                  <Text
                    style={[
                      styles.emptyText,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    No form templates found. Create one to get started.
                  </Text>
                </View>
              ) : (
                templates.map((t) => (
                  <View
                    key={t.id}
                    style={[
                      styles.templateRow,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <View style={styles.templateInfo}>
                      <View style={styles.templateTitleRow}>
                        <Text
                          style={[
                            styles.templateName,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                          numberOfLines={1}
                        >
                          {t.name}
                        </Text>
                        {t.isDefault && (
                          <View
                            style={[
                              styles.defaultBadge,
                              {
                                backgroundColor: isDark
                                  ? 'rgba(16, 185, 129, 0.14)'
                                  : '#ecfdf5',
                                borderColor: isDark
                                  ? 'rgba(16, 185, 129, 0.35)'
                                  : '#a7f3d0',
                              },
                            ]}
                          >
                            <Text style={styles.defaultText}>DEFAULT</Text>
                          </View>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.templateMeta,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        {(t.fields || []).length} dynamic{' '}
                        {(t.fields || []).length === 1 ? 'field' : 'fields'}
                      </Text>
                    </View>

                    <View style={styles.rowActions}>
                      <TouchableOpacity
                        style={[
                          styles.iconBtn,
                          {
                            backgroundColor: isDark
                              ? 'rgba(99, 102, 241, 0.14)'
                              : '#eef2ff',
                          },
                        ]}
                        onPress={() => handleOpenEditor(t)}
                      >
                        <Feather name="edit-2" size={14} color="#6366f1" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.iconBtn,
                          {
                            backgroundColor: isDark
                              ? 'rgba(244, 63, 94, 0.14)'
                              : '#fff1f2',
                          },
                        ]}
                        onPress={() => handleDelete(t)}
                      >
                        <Feather name="trash-2" size={14} color="#f43f5e" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          ) : (
            <ScrollView
              ref={scrollViewRef}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.editBody,
                { paddingBottom: Math.max(androidPaddingBottom, 28) },
              ]}
            >
              {/* Name + Default */}
              <View
                style={[
                  styles.cardBlock,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onLayout={(e) =>
                  registerFieldY('templateName', e.nativeEvent.layout.y)
                }
              >
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  TEMPLATE NAME
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: isDark ? '#141414' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  placeholder="e.g., IT Hardware Request"
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={templateName}
                  onChangeText={setTemplateName}
                  onFocus={() => handleFieldFocus('templateName')}
                />

                <View style={styles.switchRow}>
                  <Text
                    style={[
                      styles.switchLabel,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                  >
                    Set as Default Form
                  </Text>
                  <Switch
                    value={isDefault}
                    onValueChange={setIsDefault}
                    trackColor={{ false: '#64748b', true: Brand.orange }}
                    thumbColor="#ffffff"
                  />
                </View>
              </View>

              {/* Fields Builder */}
              <View style={styles.fieldsHeader}>
                <Text
                  style={[
                    styles.fieldsTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Configure Fields ({fields.length})
                </Text>
                <TouchableOpacity
                  style={[
                    styles.addFieldBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(232, 92, 35, 0.14)'
                        : Brand.orangeBg,
                      borderColor: isDark
                        ? 'rgba(232, 92, 35, 0.35)'
                        : '#fed7aa',
                    },
                  ]}
                  onPress={handleAddField}
                >
                  <Feather name="plus" size={13} color={Brand.orange} />
                  <Text style={styles.addFieldText}>Add Field</Text>
                </TouchableOpacity>
              </View>

              {fields.length === 0 ? (
                <View
                  style={[
                    styles.emptyBox,
                    { borderColor: isDark ? '#2e2e2e' : '#cbd5e1' },
                  ]}
                >
                  <Text
                    style={[
                      styles.emptyText,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    No custom fields. Tickets using this template act as general
                    text queries.
                  </Text>
                </View>
              ) : (
                fields.map((field, index) => (
                  <View
                    key={field.id}
                    style={[
                      styles.fieldEditorCard,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onLayout={(e) =>
                      registerFieldY(`field_${index}`, e.nativeEvent.layout.y)
                    }
                  >
                    <View style={styles.fieldTopBar}>
                      <Text
                        style={[
                          styles.fieldNum,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        FIELD #{index + 1}
                      </Text>
                      <TouchableOpacity
                        style={styles.removeBtn}
                        onPress={() => removeField(index)}
                      >
                        <Feather name="trash-2" size={12} color="#f43f5e" />
                        <Text style={styles.removeText}>Remove</Text>
                      </TouchableOpacity>
                    </View>

                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#333333' : '#cbd5e1',
                          color: isDark ? '#ffffff' : '#0f172a',
                        },
                      ]}
                      placeholder="Field Label (e.g., Asset ID)"
                      placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                      value={field.label}
                      onChangeText={(txt) => updateField(index, { label: txt })}
                      onFocus={() => handleFieldFocus(`field_${index}`)}
                    />

                    {/* Type Chips */}
                    <ScrollView
                      horizontal
                      nestedScrollEnabled
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.typeChipsRow}
                    >
                      {TEMPLATE_FIELD_TYPES.map((ft) => {
                        const active = field.type === ft.value;
                        return (
                          <TouchableOpacity
                            key={ft.value}
                            style={[
                              styles.typeChip,
                              {
                                backgroundColor: active
                                  ? Brand.orange
                                  : isDark
                                    ? '#141414'
                                    : '#ffffff',
                                borderColor: active
                                  ? Brand.orange
                                  : isDark
                                    ? '#333333'
                                    : '#cbd5e1',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              updateField(index, { type: ft.value });
                            }}
                          >
                            <Text
                              style={[
                                styles.typeChipText,
                                {
                                  color: active
                                    ? '#ffffff'
                                    : isDark
                                      ? '#d4d4d4'
                                      : '#475569',
                                },
                              ]}
                            >
                              {ft.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>

                    {(field.type === 'DROPDOWN' ||
                      field.type === 'CHECKLIST') && (
                      <TextInput
                        style={[
                          styles.input,
                          {
                            backgroundColor: isDark ? '#141414' : '#ffffff',
                            borderColor: isDark ? '#333333' : '#cbd5e1',
                            color: isDark ? '#ffffff' : '#0f172a',
                          },
                        ]}
                        placeholder="Options separated by commas (e.g., Option A, Option B)"
                        placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                        value={field.options || ''}
                        onChangeText={(txt) =>
                          updateField(index, { options: txt })
                        }
                        onFocus={() => handleFieldFocus(`field_${index}`)}
                      />
                    )}

                    {field.type === 'QA' && (
                      <View style={styles.qaConfigRow}>
                        <Text
                          style={[
                            styles.switchLabel,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          Answer Boxes (1-5):
                        </Text>
                        <View style={styles.qaStepper}>
                          {[1, 2, 3, 4, 5].map((cnt) => (
                            <TouchableOpacity
                              key={cnt}
                              style={[
                                styles.cntBtn,
                                {
                                  backgroundColor:
                                    (field.maxAnswers || 1) === cnt
                                      ? Brand.orange
                                      : isDark
                                        ? '#141414'
                                        : '#ffffff',
                                  borderColor:
                                    (field.maxAnswers || 1) === cnt
                                      ? Brand.orange
                                      : isDark
                                        ? '#333333'
                                        : '#cbd5e1',
                                },
                              ]}
                              onPress={() =>
                                updateField(index, { maxAnswers: cnt })
                              }
                            >
                              <Text
                                style={{
                                  fontSize: 11,
                                  fontWeight: '800',
                                  color:
                                    (field.maxAnswers || 1) === cnt
                                      ? '#ffffff'
                                      : isDark
                                        ? '#d4d4d4'
                                        : '#334155',
                                }}
                              >
                                {cnt}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
                    )}

                    <View
                      style={[
                        styles.switchRow,
                        {
                          borderTopWidth: 1,
                          borderTopColor: isDark ? '#262626' : '#e2e8f0',
                          paddingTop: 8,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.switchLabel,
                          { color: isDark ? '#d4d4d4' : '#475569' },
                        ]}
                      >
                        Required Field
                      </Text>
                      <Switch
                        value={field.required !== false}
                        onValueChange={(val) =>
                          updateField(index, { required: val })
                        }
                        trackColor={{ false: '#64748b', true: Brand.orange }}
                        thumbColor="#ffffff"
                      />
                    </View>
                  </View>
                ))
              )}

              {/* Save / Cancel */}
              <View style={styles.footerBtns}>
                <TouchableOpacity
                  style={[
                    styles.cancelBtn,
                    { borderColor: isDark ? '#333333' : '#cbd5e1' },
                  ]}
                  onPress={() => setView('LIST')}
                  disabled={saving}
                >
                  <Text
                    style={[
                      styles.cancelBtnText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    Back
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
                      <Text style={styles.saveBtnText}>Save Template</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    maxHeight: '90%',
    flexShrink: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handleBar: {
    width: 42,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listBody: {
    padding: 18,
    gap: 12,
    paddingBottom: 32,
  },
  listTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  helperCopy: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 17,
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Brand.orange,
  },
  newBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingVertical: 28,
    paddingHorizontal: 16,
    gap: 8,
  },
  emptyText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  templateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
  },
  templateInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  templateTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  templateName: {
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  defaultBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  defaultText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#10b981',
  },
  templateMeta: {
    fontSize: 11,
    fontWeight: '600',
  },
  rowActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBody: {
    padding: 18,
    gap: 14,
  },
  cardBlock: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  fieldsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldsTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  addFieldBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  addFieldText: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.orange,
  },
  fieldEditorCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  fieldTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldNum: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  removeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#f43f5e',
  },
  typeChipsRow: {
    gap: 6,
  },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  typeChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  qaConfigRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  qaStepper: {
    flexDirection: 'row',
    gap: 6,
  },
  cntBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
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
    flex: 2,
    height: 46,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});

