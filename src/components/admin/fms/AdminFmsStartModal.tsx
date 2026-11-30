// Breadcrumb: bas_mobile/src/components/admin/fms/AdminFmsStartModal.tsx

import React, { useEffect, useMemo, useState } from 'react';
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
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { fmsService } from '../../../services/fmsService';
import {
  AdminFmsHeaderField,
  AdminFmsInstanceRow,
  AdminFmsReferenceBundle,
  AdminFmsTemplate,
  adminFmsService,
  getAutoIdPreview,
  inferFmsFieldType,
  parseFmsHeaderSchema,
  parseFmsJson,
  sanitizeHeaderPayload,
} from './adminFmsService';

export interface AdminFmsStartModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  template: AdminFmsTemplate | null;
  allTemplates: AdminFmsTemplate[];
  references: AdminFmsReferenceBundle;
  editingInstance?: AdminFmsInstanceRow | null;
  onSuccess: () => void;
}

interface PickerState {
  key: string;
  label: string;
  options: { id: string; label: string; subtitle?: string }[];
}

const getNowDateYmd = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getNowDateTimeInput = (): string => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16).replace('T', ' ');
};

const buildInitialFormState = (
  targetTpl: AdminFmsTemplate | null,
  editingInstance?: AdminFmsInstanceRow | null
): Record<string, any> => {
  if (!targetTpl) return {};
  const schema = parseFmsHeaderSchema(targetTpl.headerSchema);
  if (editingInstance) {
    const rawData = parseFmsJson<Record<string, any>>(
      editingInstance.headerData,
      {}
    );
    const initial: Record<string, any> = { ...rawData };
    schema.forEach((f) => {
      const val = initial[f.key];
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        initial[f.key] = val.id || val._id || val.value || '';
      }
    });
    return initial;
  }

  const initial: Record<string, any> = {};
  schema.forEach((f) => {
    const sType = inferFmsFieldType(f);
    if (sType === 'TIMESTAMP') {
      initial[f.key] = getNowDateTimeInput();
    } else if (sType === 'BOOLEAN') {
      initial[f.key] = false;
    } else if (sType === 'CHECKLIST') {
      initial[f.key] = [];
    } else {
      initial[f.key] = '';
    }
  });
  return initial;
};

export const AdminFmsStartModal: React.FC<AdminFmsStartModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  template,
  allTemplates,
  references,
  editingInstance,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const isEditing = Boolean(editingInstance?.id);
  const templateId = template?.id;
  const needsSchemaHydrate = Boolean(
    visible &&
      templateId &&
      apiUrl &&
      token &&
      parseFmsHeaderSchema(template?.headerSchema).length === 0
  );

  const [loadingTemplate, setLoadingTemplate] = useState(needsSchemaHydrate);
  const [resolvedTemplate, setResolvedTemplate] =
    useState<AdminFmsTemplate | null>(template);
  const [formData, setFormData] = useState<Record<string, any>>(() =>
    buildInitialFormState(template, editingInstance)
  );
  const [uploadingKeys, setUploadingKeys] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [pickerState, setPickerState] = useState<PickerState | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  useEffect(() => {
    if (!needsSchemaHydrate || !templateId || !apiUrl || !token) return;
    let active = true;

    adminFmsService
      .getTemplateById(apiUrl, token, templateId)
      .then((fetchedTpl) => {
        if (!active) return;
        setResolvedTemplate(fetchedTpl);
        setFormData(buildInitialFormState(fetchedTpl, editingInstance));
      })
      .catch(() => {
        // Keep passed template cleanly
      })
      .finally(() => {
        if (active) setLoadingTemplate(false);
      });

    return () => {
      active = false;
    };
  }, [needsSchemaHydrate, templateId, editingInstance, apiUrl, token]);

  const headerSchema = useMemo(
    () => parseFmsHeaderSchema(resolvedTemplate?.headerSchema),
    [resolvedTemplate?.headerSchema]
  );

  const fmsTemplateOptions = useMemo(
    () =>
      allTemplates.map((t) => ({
        id: t.id,
        label: t.name,
        subtitle: `v${t.version || 1}`,
      })),
    [allTemplates]
  );

  const setFieldValue = (key: string, val: any) => {
    setFormData((prev) => ({ ...prev, [key]: val }));
    if (errorMsg) setErrorMsg(null);
  };

  const handleUploadFile = async (fieldKey: string) => {
    if (!apiUrl || !token) return;
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      setUploadingKeys((prev) => ({ ...prev, [fieldKey]: true }));
      const url = await fmsService.uploadTaskFile(
        apiUrl,
        token,
        asset.uri,
        asset.name || 'attachment',
        asset.mimeType
      );
      setFieldValue(fieldKey, url);
      hapticFeedback.success();
    } catch (err: any) {
      Alert.alert('Upload Failed', err?.message || 'Unable to upload document.');
    } finally {
      setUploadingKeys((prev) => ({ ...prev, [fieldKey]: false }));
    }
  };

  const handleSubmit = async () => {
    if (!resolvedTemplate || !apiUrl || !token) return;

    for (const f of headerSchema) {
      const sType = inferFmsFieldType(f);
      if (sType === 'AUTO_ID' || !f.required) continue;
      const val = formData[f.key];
      const empty =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && !val.trim()) ||
        (Array.isArray(val) && val.length === 0);
      if (empty) {
        setErrorMsg(`Field "${f.label || f.key}" is required.`);
        return;
      }
    }

    const payload = sanitizeHeaderPayload(formData, headerSchema);
    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (editingInstance?.id) {
        await adminFmsService.updateInstanceHeader(
          apiUrl,
          token,
          editingInstance.id,
          payload
        );
      } else {
        await adminFmsService.startInstance(
          apiUrl,
          token,
          resolvedTemplate.id,
          payload
        );
      }
      hapticFeedback.success();
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          (isEditing ? 'Failed to update entry.' : 'Failed to start workflow.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderFieldInput = (field: AdminFmsHeaderField) => {
    const sType = inferFmsFieldType(field);
    const value = formData[field.key];
    const inputBg = isDark ? '#1a1a1a' : '#f8fafc';
    const inputBorder = isDark ? '#2e2e2e' : '#e2e8f0';
    const textColor = isDark ? '#ffffff' : '#0f172a';
    const mutedColor = isDark ? '#737373' : '#94a3b8';

    if (sType === 'AUTO_ID') {
      return (
        <View
          style={[
            styles.autoIdBox,
            {
              backgroundColor: isDark ? '#1c1917' : '#fff7ed',
              borderColor: isDark ? '#292524' : '#fed7aa',
            },
          ]}
        >
          <Text
            style={[
              styles.autoIdText,
              { color: isDark ? '#d4d4d4' : '#7c2d12' },
            ]}
          >
            {value ? String(value) : `Auto: ${getAutoIdPreview(field)}`}
          </Text>
          <View style={styles.autoPill}>
            <Text style={styles.autoPillText}>AUTO</Text>
          </View>
        </View>
      );
    }

    if (sType === 'EMPLOYEE_SELECT') {
      const selectedLabel =
        references.employeeMap[String(value)] ||
        references.employees.find((e) => e.id === String(value))?.label;
      return (
        <TouchableOpacity
          style={[
            styles.selectBtn,
            { backgroundColor: inputBg, borderColor: inputBorder },
          ]}
          onPress={() => {
            setPickerSearch('');
            setPickerState({
              key: field.key,
              label: field.label || 'Employee',
              options: references.employees,
            });
          }}
        >
          <Feather name="user" size={14} color={Brand.orange} />
          <Text
            style={[
              styles.selectText,
              { color: value ? textColor : mutedColor },
            ]}
            numberOfLines={1}
          >
            {selectedLabel || `Select ${field.label || 'Employee'}...`}
          </Text>
          <Feather name="chevron-down" size={16} color={mutedColor} />
        </TouchableOpacity>
      );
    }

    if (sType === 'CLIENT_SELECT') {
      const selectedLabel =
        references.clientMap[String(value)] ||
        references.clients.find((c) => c.id === String(value))?.label;
      return (
        <TouchableOpacity
          style={[
            styles.selectBtn,
            { backgroundColor: inputBg, borderColor: inputBorder },
          ]}
          onPress={() => {
            setPickerSearch('');
            setPickerState({
              key: field.key,
              label: field.label || 'Client',
              options: references.clients,
            });
          }}
        >
          <Feather name="briefcase" size={14} color="#10b981" />
          <Text
            style={[
              styles.selectText,
              { color: value ? textColor : mutedColor },
            ]}
            numberOfLines={1}
          >
            {selectedLabel || `Select ${field.label || 'Client'}...`}
          </Text>
          <Feather name="chevron-down" size={16} color={mutedColor} />
        </TouchableOpacity>
      );
    }

    if (sType === 'DEPARTMENT_SELECT') {
      const selectedLabel =
        references.departmentMap[String(value)] ||
        references.departments.find((d) => d.id === String(value))?.label;
      return (
        <TouchableOpacity
          style={[
            styles.selectBtn,
            { backgroundColor: inputBg, borderColor: inputBorder },
          ]}
          onPress={() => {
            setPickerSearch('');
            setPickerState({
              key: field.key,
              label: field.label || 'Department',
              options: references.departments,
            });
          }}
        >
          <Feather name="grid" size={14} color="#3b82f6" />
          <Text
            style={[
              styles.selectText,
              { color: value ? textColor : mutedColor },
            ]}
            numberOfLines={1}
          >
            {selectedLabel || `Select ${field.label || 'Department'}...`}
          </Text>
          <Feather name="chevron-down" size={16} color={mutedColor} />
        </TouchableOpacity>
      );
    }

    if (sType === 'FMS_SELECT') {
      const selectedLabel = references.fmsMap[String(value)];
      return (
        <TouchableOpacity
          style={[
            styles.selectBtn,
            { backgroundColor: inputBg, borderColor: inputBorder },
          ]}
          onPress={() => {
            setPickerSearch('');
            setPickerState({
              key: field.key,
              label: field.label || 'Workflow',
              options: fmsTemplateOptions,
            });
          }}
        >
          <Feather name="git-merge" size={14} color={Brand.orange} />
          <Text
            style={[
              styles.selectText,
              { color: value ? textColor : mutedColor },
            ]}
            numberOfLines={1}
          >
            {selectedLabel || `Select ${field.label || 'Workflow'}...`}
          </Text>
          <Feather name="chevron-down" size={16} color={mutedColor} />
        </TouchableOpacity>
      );
    }

    if (
      (sType === 'DROPDOWN' || sType === 'SELECT') &&
      Array.isArray(field.options)
    ) {
      return (
        <TouchableOpacity
          style={[
            styles.selectBtn,
            { backgroundColor: inputBg, borderColor: inputBorder },
          ]}
          onPress={() => {
            setPickerSearch('');
            setPickerState({
              key: field.key,
              label: field.label || 'Option',
              options: (field.options || []).map((o) => ({ id: o, label: o })),
            });
          }}
        >
          <Feather name="list" size={14} color={Brand.orange} />
          <Text
            style={[
              styles.selectText,
              { color: value ? textColor : mutedColor },
            ]}
            numberOfLines={1}
          >
            {value ? String(value) : `Select ${field.label}...`}
          </Text>
          <Feather name="chevron-down" size={16} color={mutedColor} />
        </TouchableOpacity>
      );
    }

    if (sType === 'CHECKLIST' && Array.isArray(field.options)) {
      const selectedArr: string[] = Array.isArray(value) ? value : [];
      return (
        <View style={styles.checklistWrap}>
          {field.options.map((opt) => {
            const checked = selectedArr.includes(opt);
            return (
              <TouchableOpacity
                key={opt}
                style={[
                  styles.checkChip,
                  {
                    backgroundColor: checked ? Brand.orange : inputBg,
                    borderColor: checked ? Brand.orange : inputBorder,
                  },
                ]}
                onPress={() => {
                  const next = checked
                    ? selectedArr.filter((x) => x !== opt)
                    : [...selectedArr, opt];
                  setFieldValue(field.key, next);
                }}
              >
                <Feather
                  name={checked ? 'check-square' : 'square'}
                  size={12}
                  color={checked ? '#ffffff' : mutedColor}
                />
                <Text
                  style={[
                    styles.checkChipText,
                    { color: checked ? '#ffffff' : textColor },
                  ]}
                >
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      );
    }

    if (sType === 'BOOLEAN') {
      const boolVal =
        value === true || String(value).toLowerCase() === 'true';
      return (
        <View
          style={[
            styles.switchBox,
            { backgroundColor: inputBg, borderColor: inputBorder },
          ]}
        >
          <Text style={[styles.switchLabel, { color: textColor }]}>
            {boolVal ? 'Yes' : 'No'}
          </Text>
          <Switch
            value={boolVal}
            onValueChange={(v) => setFieldValue(field.key, v)}
            trackColor={{ false: '#64748b', true: Brand.orange }}
            thumbColor="#ffffff"
          />
        </View>
      );
    }

    if (sType === 'FILE') {
      const isUp = Boolean(uploadingKeys[field.key]);
      return (
        <TouchableOpacity
          style={[
            styles.selectBtn,
            { backgroundColor: inputBg, borderColor: inputBorder },
          ]}
          onPress={() => handleUploadFile(field.key)}
          disabled={isUp}
        >
          {isUp ? (
            <ActivityIndicator size="small" color={Brand.orange} />
          ) : (
            <Feather name="upload" size={14} color={Brand.orange} />
          )}
          <Text
            style={[
              styles.selectText,
              { color: value ? textColor : mutedColor },
            ]}
            numberOfLines={1}
          >
            {isUp
              ? 'Uploading...'
              : value
                ? String(value).split('/').pop() || 'Uploaded'
                : 'Tap to upload document...'}
          </Text>
          {value ? (
            <TouchableOpacity onPress={() => setFieldValue(field.key, '')}>
              <Feather name="x" size={14} color="#ef4444" />
            </TouchableOpacity>
          ) : null}
        </TouchableOpacity>
      );
    }

    if (sType === 'DATE' || sType === 'TIMESTAMP') {
      return (
        <View style={styles.dateInputWrap}>
          <TextInput
            value={value !== undefined && value !== null ? String(value) : ''}
            onChangeText={(t) => setFieldValue(field.key, t)}
            placeholder={
              sType === 'TIMESTAMP' ? 'YYYY-MM-DD HH:mm' : 'YYYY-MM-DD'
            }
            placeholderTextColor={mutedColor}
            style={[
              styles.textInput,
              {
                flex: 1,
                backgroundColor: inputBg,
                borderColor: inputBorder,
                color: textColor,
              },
            ]}
          />
          <TouchableOpacity
            style={[styles.todayBtn, { borderColor: Brand.orange }]}
            onPress={() =>
              setFieldValue(
                field.key,
                sType === 'TIMESTAMP' ? getNowDateTimeInput() : getNowDateYmd()
              )
            }
          >
            <Text style={styles.todayBtnText}>
              {sType === 'TIMESTAMP' ? 'Now' : 'Today'}
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (sType === 'TEXTAREA') {
      return (
        <TextInput
          value={value !== undefined && value !== null ? String(value) : ''}
          onChangeText={(t) => setFieldValue(field.key, t)}
          placeholder={`Enter ${field.label || field.key}...`}
          placeholderTextColor={mutedColor}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          style={[
            styles.textArea,
            {
              backgroundColor: inputBg,
              borderColor: inputBorder,
              color: textColor,
            },
          ]}
        />
      );
    }

    return (
      <TextInput
        value={value !== undefined && value !== null ? String(value) : ''}
        onChangeText={(t) => setFieldValue(field.key, t)}
        placeholder={
          sType === 'NUMBER' ? '0' : `Enter ${field.label || field.key}...`
        }
        placeholderTextColor={mutedColor}
        keyboardType={sType === 'NUMBER' ? 'numeric' : 'default'}
        style={[
          styles.textInput,
          {
            backgroundColor: inputBg,
            borderColor: inputBorder,
            color: textColor,
          },
        ]}
      />
    );
  };

  const filteredPickerOptions = useMemo(() => {
    if (!pickerState) return [];
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return pickerState.options;
    return pickerState.options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.subtitle || '').toLowerCase().includes(q)
    );
  }, [pickerState, pickerSearch]);

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[
          styles.safeArea,
          { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
        ]}
      >
        {/* Native BAS Modal Header */}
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
              styles.headerBadge,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.15)'
                  : '#fff7ed',
              },
            ]}
          >
            <Feather
              name={isEditing ? 'edit-3' : 'play'}
              size={16}
              color={Brand.orange}
            />
          </View>

          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text
              style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}
            >
              {isEditing ? 'Edit Entry Fields' : 'Start Workflow Case'}
            </Text>
            <Text
              style={[styles.sub, { color: isDark ? '#94a3b8' : '#64748b' }]}
              numberOfLines={1}
            >
              {resolvedTemplate?.name || 'Workflow'} • v
              {resolvedTemplate?.version || 1}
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

        {loadingTemplate ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Brand.orange} />
            <Text
              style={[
                styles.loadingTxt,
                { color: isDark ? '#94a3b8' : '#64748b' },
              ]}
            >
              Loading workflow fields...
            </Text>
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.scrollBody}
            keyboardShouldPersistTaps="handled"
          >
            {errorMsg ? (
              <View style={styles.errorBox}>
                <Feather name="alert-circle" size={15} color="#ef4444" />
                <Text style={styles.errorTxt}>{errorMsg}</Text>
              </View>
            ) : null}

            {headerSchema.length === 0 ? (
              <View
                style={[
                  styles.emptySchemaBox,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="play-circle" size={28} color={Brand.orange} />
                <Text
                  style={[
                    styles.emptySchemaTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  No Input Fields Required
                </Text>
                <Text
                  style={[
                    styles.emptySchemaSub,
                    { color: isDark ? '#94a3b8' : '#64748b' },
                  ]}
                >
                  Tap {isEditing ? 'Save Changes' : 'Launch Workflow'} below to
                  proceed immediately.
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.formCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                {headerSchema.map((field, idx) => (
                  <View key={`${field.key || idx}-${idx}`} style={styles.fieldGroup}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#e2e8f0' : '#1e293b' },
                      ]}
                    >
                      {field.label || field.key}
                      {field.required &&
                      inferFmsFieldType(field) !== 'AUTO_ID' ? (
                        <Text style={{ color: '#ef4444' }}> *</Text>
                      ) : null}
                    </Text>
                    {renderFieldInput(field)}
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        )}

        {/* Footer */}
        <View
          style={[
            styles.footer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderTopColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.cancelBtn,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
              },
            ]}
            onPress={onClose}
            disabled={submitting}
          >
            <Text
              style={[
                styles.cancelTxt,
                { color: isDark ? '#d4d4d4' : '#475569' },
              ]}
            >
              Cancel
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={submitting || loadingTemplate}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Feather
                  name={isEditing ? 'check' : 'play'}
                  size={15}
                  color="#ffffff"
                />
                <Text style={styles.submitTxt}>
                  {isEditing ? 'Save Changes' : 'Launch Workflow'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Searchable Option Picker Bottom Sheet */}
        {pickerState ? (
          <Modal
            visible={Boolean(pickerState)}
            transparent
            animationType="fade"
            onRequestClose={() => setPickerState(null)}
            statusBarTranslucent
          >
            <View style={styles.pickerOverlay}>
              <TouchableOpacity
                style={StyleSheet.absoluteFill}
                activeOpacity={1}
                onPress={() => setPickerState(null)}
              />
              <View
                style={[
                  styles.pickerSheet,
                  {
                    backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.pickerHandleZone}>
                  <View
                    style={[
                      styles.pickerHandleBar,
                      { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
                    ]}
                  />
                </View>

                <View
                  style={[
                    styles.pickerHead,
                    { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                >
                  <Text
                    style={[
                      styles.pickerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Select {pickerState.label}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setPickerState(null)}
                    style={[
                      styles.closeBtn,
                      { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                    ]}
                  >
                    <Feather
                      name="x"
                      size={16}
                      color={isDark ? '#a3a3a3' : '#64748b'}
                    />
                  </TouchableOpacity>
                </View>

                <View
                  style={[
                    styles.pickerSearchBox,
                    {
                      backgroundColor: isDark ? '#181818' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="search"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                  <TextInput
                    value={pickerSearch}
                    onChangeText={setPickerSearch}
                    placeholder="Search..."
                    placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                    style={[
                      styles.pickerSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  />
                </View>

                <ScrollView style={{ maxHeight: 340 }}>
                  {filteredPickerOptions.length === 0 ? (
                    <Text
                      style={[
                        styles.pickerEmpty,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      No matching options found.
                    </Text>
                  ) : (
                    filteredPickerOptions.map((opt) => {
                      const selected =
                        String(formData[pickerState.key]) === String(opt.id);
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          style={[
                            styles.pickerItem,
                            {
                              borderBottomColor: isDark ? '#222222' : '#f1f5f9',
                              backgroundColor: selected
                                ? isDark
                                  ? 'rgba(249, 115, 22, 0.14)'
                                  : '#fff7ed'
                                : 'transparent',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setFieldValue(pickerState.key, opt.id);
                            setPickerState(null);
                          }}
                        >
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.pickerItemLabel,
                                { color: isDark ? '#f1f5f9' : '#0f172a' },
                              ]}
                            >
                              {opt.label}
                            </Text>
                            {opt.subtitle ? (
                              <Text
                                style={[
                                  styles.pickerItemSub,
                                  { color: isDark ? '#737373' : '#64748b' },
                                ]}
                              >
                                {opt.subtitle}
                              </Text>
                            ) : null}
                          </View>
                          {selected ? (
                            <Feather name="check" size={16} color={Brand.orange} />
                          ) : null}
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>
              </View>
            </View>
          </Modal>
        ) : null}
      </SafeAreaView>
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
  headerBadge: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  sub: {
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
  scrollBody: {
    padding: 16,
    paddingBottom: 32,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    marginBottom: 14,
  },
  errorTxt: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#ef4444',
  },
  emptySchemaBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  emptySchemaTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptySchemaSub: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  formCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 13.5,
    fontWeight: '500',
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    minHeight: 84,
  },
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  selectText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
  },
  autoIdBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  autoIdText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  autoPill: {
    backgroundColor: 'rgba(249, 115, 22, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  autoPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: Brand.orange,
  },
  dateInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: 'rgba(249, 115, 22, 0.1)',
  },
  todayBtnText: {
    color: Brand.orange,
    fontSize: 12,
    fontWeight: '800',
  },
  switchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  switchLabel: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  checklistWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  checkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
  checkChipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 0.42,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelTxt: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 7,
    backgroundColor: Brand.orange,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitTxt: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  pickerOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  pickerSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingBottom: 24,
    maxHeight: '78%',
  },
  pickerHandleZone: {
    paddingTop: 10,
    paddingBottom: 6,
    alignItems: 'center',
  },
  pickerHandleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  pickerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  pickerTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 14,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    height: 40,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  pickerEmpty: {
    textAlign: 'center',
    padding: 24,
    fontSize: 13,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  pickerItemLabel: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  pickerItemSub: {
    fontSize: 11,
    marginTop: 2,
  },
});
