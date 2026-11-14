import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { WebView } from 'react-native-webview';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  fmsService,
  FmsStepField,
  FmsStepConfig,
  SimpleOption,
  parseJsonSafely,
  formatDateLocal,
  isHolidayOrWeekend,
  getPreviousWorkingDay,
} from '../../../services/fmsService';

interface FmsExecutionModalProps {
  isOpen: boolean;
  taskId: string | null;
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const FmsExecutionModal: React.FC<FmsExecutionModalProps> = ({
  isOpen,
  taskId,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
  const { theme, isDark } = useTheme();

  // Loaders & Errors
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Task & Step details
  const [taskDetails, setTaskDetails] = useState<any>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');

  // Dropdown data
  const [dbHolidays, setDbHolidays] = useState<string[]>([]);
  const [employeesList, setEmployeesList] = useState<SimpleOption[]>([]);
  const [clientsList, setClientsList] = useState<SimpleOption[]>([]);

  // Selection Sheet Modal state (for Dropdowns, Employees, Clients)
  const [activePickerField, setActivePickerField] = useState<{
    key: string;
    label: string;
    options: SimpleOption[];
    selected: string;
  } | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  // Date Picker Modal state
  const [activeDateField, setActiveDateField] = useState<string | null>(null);
  const [tempDateStr, setTempDateStr] = useState<string>('');

  // Preview Document Modal state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewTitle, setPreviewTitle] = useState('Document Preview');

  // Load Task Details, Holidays, and Dynamic Lists on Open
  useEffect(() => {
    if (isOpen && taskId && token && apiUrl) {
      loadTaskData();
    } else {
      resetForm();
    }
  }, [isOpen, taskId]);

  const resetForm = () => {
    setLoading(false);
    setSubmitting(false);
    setSavingDraft(false);
    setUploadingField(null);
    setError(null);
    setNotice(null);
    setTaskDetails(null);
    setFormData({});
    setSelectedStatus('');
    setSelectedTemplateId('');
    setActivePickerField(null);
    setActiveDateField(null);
    setPreviewOpen(false);
    setPreviewHtml('');
  };

  const loadTaskData = async () => {
    if (!taskId || !token || !apiUrl) return;
    setLoading(true);
    setError(null);

    try {
      // 1. Fetch Task Details
      const details = await fmsService.getTaskDetails(apiUrl, token, taskId);
      setTaskDetails(details);

      // Preload saved draft if present
      if (details?.draftData && typeof details.draftData === 'object') {
        setFormData(details.draftData);
      } else if (details?.outputData && typeof details.outputData === 'object') {
        setFormData(details.outputData);
      } else {
        setFormData({});
      }

      // Check status options and auto-select if only 1 option
      const stepDef = details?.stepDefinition || (details as any)?.step || {};
      let options = stepDef.statusOptions;
      if (typeof options === 'string') {
        options = parseJsonSafely(options, []);
      }
      if (Array.isArray(options) && options.length === 1) {
        setSelectedStatus(options[0]);
      }

      // 2. Fetch Holidays for current & next year
      const currentYear = new Date().getFullYear();
      const [hCurrent, hNext] = await Promise.all([
        fmsService.getHolidays(apiUrl, token, currentYear),
        fmsService.getHolidays(apiUrl, token, currentYear + 1),
      ]);
      setDbHolidays([...hCurrent, ...hNext]);

      // 3. Fetch Dynamic Employees and Clients Lists
      const [emps, clients] = await Promise.all([
        fmsService.listActiveEmployees(apiUrl, token),
        fmsService.listClients(apiUrl, token),
      ]);
      setEmployeesList(emps);
      setClientsList(clients);
    } catch (err: any) {
      console.error('FMS Task Load Error:', err);
      setError(err?.message || 'Failed to load task form details.');
    } finally {
      setLoading(false);
    }
  };

  // Helper getters
  const getStepDef = (): FmsStepConfig => {
    return taskDetails?.stepDefinition || taskDetails?.step || {};
  };

  const getContextInfo = () => {
    const headerData = parseJsonSafely(taskDetails?.headerData, {});
    const key =
      Object.keys(headerData).find((k) =>
        ['client', 'clientname', 'company', 'companyname', 'customer', 'project', 'person'].includes(
          k.toLowerCase()
        )
      ) || Object.keys(headerData)[0];

    return key ? { label: key.toUpperCase(), value: String(headerData[key]) } : null;
  };

  const getStatusOptions = (): string[] => {
    const stepDef = getStepDef();
    let opts = stepDef.statusOptions;
    if (typeof opts === 'string') {
      opts = parseJsonSafely(opts, []);
    }
    return Array.isArray(opts) ? opts : [];
  };

  const getAutoTemplates = () => {
    const stepDef = getStepDef();
    let autoConfig: any = stepDef?.autoCreateConfig;
    if (typeof autoConfig === 'string') {
      autoConfig = parseJsonSafely(autoConfig, null);
    }

    if (!autoConfig || !autoConfig.enabled) return [];
    if (Array.isArray(autoConfig.templates)) return autoConfig.templates;
    if (autoConfig.type || autoConfig.htmlTemplate || autoConfig.docxTemplateUrl) {
      return [autoConfig];
    }
    return [];
  };

  // Calculate Visible Fields based on visibilityCondition & current action
  const getVisibleFields = (): FmsStepField[] => {
    const stepDef = getStepDef();
    let parsedFields = stepDef.fields;
    if (typeof parsedFields === 'string') {
      parsedFields = parseJsonSafely(parsedFields, []);
    }
    const safeFields: FmsStepField[] = Array.isArray(parsedFields) ? parsedFields : [];

    const statusOpts = getStatusOptions();
    const currentAction = selectedStatus || (statusOpts.length === 0 ? 'COMPLETE' : '');

    return safeFields.filter((field) => {
      if (!field.visibilityCondition) return true;

      const cond = field.visibilityCondition;
      let targetStatuses: string[] = [];

      if (Array.isArray(cond.status)) {
        targetStatuses = cond.status;
      } else if (typeof cond.status === 'string') {
        targetStatuses = cond.status.split(',').map((s) => s.trim());
      }

      if (targetStatuses.length === 0) return true;
      return targetStatuses.includes(currentAction);
    });
  };

  // Value Handlers
  const handleInputChange = (key: string, value: any) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleChecklistToggle = (key: string, option: string) => {
    setFormData((prev) => {
      const currentList: string[] = Array.isArray(prev[key]) ? prev[key] : [];
      if (currentList.includes(option)) {
        return { ...prev, [key]: currentList.filter((item) => item !== option) };
      }
      return { ...prev, [key]: [...currentList, option] };
    });
  };

  // Date selection with Holiday / Weekend Detection logic
  const handleDateSelect = (fieldKey: string, dateStr: string) => {
    if (!dateStr) return;

    if (isHolidayOrWeekend(dateStr, dbHolidays)) {
      const adjustedDate = getPreviousWorkingDay(new Date(dateStr), dbHolidays);
      setNotice(
        `Selected date (${dateStr}) falls on a Holiday or Weekend. Automatically adjusted to the previous working day: ${adjustedDate}`
      );
      handleInputChange(fieldKey, adjustedDate);
      setTimeout(() => setNotice(null), 6000);
    } else {
      handleInputChange(fieldKey, dateStr);
    }
    setActiveDateField(null);
  };

  // Document & File Upload
  const handlePickDocument = async (fieldKey: string) => {
    if (!token || !apiUrl) return;

    Alert.alert('Upload Attachment', 'Choose the source of your document or image:', [
      {
        text: 'Camera / Photo Library',
        onPress: async () => {
          try {
            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.All,
              quality: 0.8,
            });

            if (!result.canceled && result.assets && result.assets[0]) {
              const asset = result.assets[0];
              const fileName = asset.fileName || `fms_attachment_${Date.now()}.jpg`;
              const mimeType = asset.mimeType || 'image/jpeg';
              await uploadAndSetFile(fieldKey, asset.uri, fileName, mimeType);
            }
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to select image');
          }
        },
      },
      {
        text: 'File / Document (PDF, DOCX)',
        onPress: async () => {
          try {
            const result = await DocumentPicker.getDocumentAsync({
              type: '*/*',
              copyToCacheDirectory: true,
            });

            if (!result.canceled && result.assets && result.assets[0]) {
              const asset = result.assets[0];
              await uploadAndSetFile(fieldKey, asset.uri, asset.name, asset.mimeType);
            }
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to select document');
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const uploadAndSetFile = async (fieldKey: string, uri: string, name: string, mime?: string) => {
    if (!token || !apiUrl) return;
    try {
      setUploadingField(fieldKey);
      const uploadedUrl = await fmsService.uploadTaskFile(apiUrl, token, uri, name, mime);
      handleInputChange(fieldKey, uploadedUrl);
      Alert.alert('Success', 'Document uploaded successfully!');
    } catch (err: any) {
      console.error('File upload error:', err);
      Alert.alert('Upload Error', err?.message || 'Failed to upload document. Please retry.');
    } finally {
      setUploadingField(null);
    }
  };

  // Document Auto-Preview
  const handlePreviewDocument = async () => {
    if (!taskId || !token || !apiUrl) return;
    try {
      setPreviewLoading(true);
      setError(null);

      const templates = getAutoTemplates();
      const templateId = selectedTemplateId || templates[0]?.id;

      const res = await fmsService.previewTaskDocument(apiUrl, token, taskId, {
        templateId,
        data: formData,
      });

      const content = res?.content;
      if (!content) {
        Alert.alert('Notice', 'No preview content returned by server.');
        return;
      }

      setPreviewHtml(content);
      setPreviewTitle(res?.fileName || templates[0]?.name || 'Document Preview');
      setPreviewOpen(true);
    } catch (err: any) {
      console.error('Preview error:', err);
      Alert.alert('Preview Error', err?.message || 'Could not generate document preview.');
    } finally {
      setPreviewLoading(false);
    }
  };

  // Save Draft
  const handleSaveDraft = async () => {
    if (!taskId || !token || !apiUrl) return;
    setSavingDraft(true);
    setError(null);
    try {
      await fmsService.saveDraft(apiUrl, token, taskId, formData);
      Alert.alert('Draft Saved', 'Your progress has been safely saved.');
    } catch (err: any) {
      setError(err?.message || 'Failed to save draft');
    } finally {
      setSavingDraft(false);
    }
  };

  // Submit / Confirm Task Completion
  const handleSubmitTask = async () => {
    if (!taskId || !token || !apiUrl) return;

    const statusOptions = getStatusOptions();
    if (statusOptions.length > 0 && !selectedStatus) {
      setError('Please select an Action / Status from the options above.');
      return;
    }

    // Validate visible required fields
    const visibleFields = getVisibleFields();
    for (const field of visibleFields) {
      if (field.required) {
        const val = formData[field.key];
        if (field.type === 'BOOLEAN') {
          if (val === undefined || val === null) {
            setError(`Field "${field.label}" is required.`);
            return;
          }
        } else if (
          val === undefined ||
          val === null ||
          val === '' ||
          (Array.isArray(val) && val.length === 0)
        ) {
          setError(`Field "${field.label}" is required.`);
          return;
        }
      }
    }

    // Strip hidden fields before submission
    const cleanedData: Record<string, any> = {};
    visibleFields.forEach((field) => {
      if (formData[field.key] !== undefined) {
        cleanedData[field.key] = formData[field.key];
      }
    });

    const actionToSubmit = selectedStatus || 'COMPLETE';

    setSubmitting(true);
    setError(null);

    try {
      await fmsService.submitTask(apiUrl, token, taskId, actionToSubmit, cleanedData);
      Alert.alert('Task Completed', 'The task step has been submitted successfully!', [
        {
          text: 'OK',
          onPress: () => {
            onSuccess();
            onClose();
          },
        },
      ]);
    } catch (err: any) {
      console.error('Submit task error:', err);
      setError(err?.message || 'Failed to submit task. Please review your entries.');
    } finally {
      setSubmitting(false);
    }
  };

  // Render individual form fields
  const renderField = (field: FmsStepField) => {
    const value = formData[field.key];
    const safeOptions: string[] = Array.isArray(field.options) ? field.options : [];

    switch (field.type) {
      case 'EMPLOYEE_SELECT': {
        const selectedEmp = employeesList.find((e) => e.value === String(value));
        const displayText = selectedEmp?.label || value || `Select ${field.label}...`;

        return (
          <TouchableOpacity
            style={[
              styles.inputBox,
              styles.pickerBtn,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                borderColor: isDark ? '#333333' : '#cbd5e1',
              },
            ]}
            onPress={() => {
              setActivePickerField({
                key: field.key,
                label: field.label,
                options: employeesList,
                selected: String(value || ''),
              });
              setPickerSearch('');
            }}
          >
            <View style={styles.pickerContent}>
              <Feather name="user" size={15} color={Brand.orange} />
              <Text
                style={[
                  styles.pickerText,
                  { color: value ? theme.text : theme.textMuted },
                ]}
                numberOfLines={1}
              >
                {displayText}
              </Text>
            </View>
            <Feather name="chevron-down" size={16} color={theme.textMuted} />
          </TouchableOpacity>
        );
      }

      case 'CLIENT_SELECT': {
        const selectedClient = clientsList.find((c) => c.value === String(value));
        const displayText = selectedClient?.label || value || `Select ${field.label}...`;

        return (
          <TouchableOpacity
            style={[
              styles.inputBox,
              styles.pickerBtn,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                borderColor: isDark ? '#333333' : '#cbd5e1',
              },
            ]}
            onPress={() => {
              setActivePickerField({
                key: field.key,
                label: field.label,
                options: clientsList,
                selected: String(value || ''),
              });
              setPickerSearch('');
            }}
          >
            <View style={styles.pickerContent}>
              <Feather name="briefcase" size={15} color={Brand.orange} />
              <Text
                style={[
                  styles.pickerText,
                  { color: value ? theme.text : theme.textMuted },
                ]}
                numberOfLines={1}
              >
                {displayText}
              </Text>
            </View>
            <Feather name="chevron-down" size={16} color={theme.textMuted} />
          </TouchableOpacity>
        );
      }

      case 'DROPDOWN': {
        const optionsList: SimpleOption[] = safeOptions.map((opt) => ({
          label: opt.replace(/_/g, ' '),
          value: opt,
        }));
        const displayText = value ? String(value).replace(/_/g, ' ') : `Select ${field.label}...`;

        return (
          <TouchableOpacity
            style={[
              styles.inputBox,
              styles.pickerBtn,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                borderColor: isDark ? '#333333' : '#cbd5e1',
              },
            ]}
            onPress={() => {
              setActivePickerField({
                key: field.key,
                label: field.label,
                options: optionsList,
                selected: String(value || ''),
              });
              setPickerSearch('');
            }}
          >
            <Text
              style={[
                styles.pickerText,
                { color: value ? theme.text : theme.textMuted },
              ]}
              numberOfLines={1}
            >
              {displayText}
            </Text>
            <Feather name="chevron-down" size={16} color={theme.textMuted} />
          </TouchableOpacity>
        );
      }

      case 'TEXTAREA':
        return (
          <TextInput
            value={value !== undefined && value !== null ? String(value) : ''}
            onChangeText={(txt) => handleInputChange(field.key, txt)}
            placeholder="Type details here..."
            placeholderTextColor={theme.textMuted}
            multiline
            numberOfLines={4}
            style={[
              styles.inputBox,
              styles.textArea,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                borderColor: isDark ? '#333333' : '#cbd5e1',
                color: theme.text,
              },
            ]}
          />
        );

      case 'NUMBER':
        return (
          <TextInput
            value={value !== undefined && value !== null ? String(value) : ''}
            onChangeText={(txt) => handleInputChange(field.key, txt)}
            placeholder="0"
            placeholderTextColor={theme.textMuted}
            keyboardType="numeric"
            style={[
              styles.inputBox,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                borderColor: isDark ? '#333333' : '#cbd5e1',
                color: theme.text,
              },
            ]}
          />
        );

      case 'DATE':
        return (
          <TouchableOpacity
            style={[
              styles.inputBox,
              styles.pickerBtn,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                borderColor: isDark ? '#333333' : '#cbd5e1',
              },
            ]}
            onPress={() => {
              setActiveDateField(field.key);
              setTempDateStr(value || formatDateLocal(new Date()));
            }}
          >
            <View style={styles.pickerContent}>
              <Feather name="calendar" size={15} color={Brand.orange} />
              <Text
                style={[
                  styles.pickerText,
                  { color: value ? theme.text : theme.textMuted },
                ]}
              >
                {value || 'Select date (YYYY-MM-DD)...'}
              </Text>
            </View>
            <Feather name="calendar" size={15} color={theme.textMuted} />
          </TouchableOpacity>
        );

      case 'BOOLEAN':
        return (
          <View style={styles.boolRow}>
            <TouchableOpacity
              style={[
                styles.boolBtn,
                value === true
                  ? { backgroundColor: '#10b981', borderColor: '#10b981' }
                  : {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#333333' : '#cbd5e1',
                    },
              ]}
              onPress={() => handleInputChange(field.key, true)}
              activeOpacity={0.8}
            >
              <Feather
                name="thumbs-up"
                size={15}
                color={value === true ? '#ffffff' : '#10b981'}
              />
              <Text
                style={[
                  styles.boolText,
                  { color: value === true ? '#ffffff' : theme.text },
                ]}
              >
                Yes
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.boolBtn,
                value === false
                  ? { backgroundColor: '#ef4444', borderColor: '#ef4444' }
                  : {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#333333' : '#cbd5e1',
                    },
              ]}
              onPress={() => handleInputChange(field.key, false)}
              activeOpacity={0.8}
            >
              <Feather
                name="thumbs-down"
                size={15}
                color={value === false ? '#ffffff' : '#ef4444'}
              />
              <Text
                style={[
                  styles.boolText,
                  { color: value === false ? '#ffffff' : theme.text },
                ]}
              >
                No
              </Text>
            </TouchableOpacity>
          </View>
        );

      case 'CHECKLIST':
        return (
          <View
            style={[
              styles.checklistContainer,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#333333' : '#e2e8f0',
              },
            ]}
          >
            {safeOptions.map((opt) => {
              const isChecked = Array.isArray(value) && value.includes(opt);
              return (
                <TouchableOpacity
                  key={opt}
                  style={[
                    styles.checklistItem,
                    isChecked && {
                      backgroundColor: isDark ? 'rgba(249, 115, 22, 0.15)' : '#fff7ed',
                      borderColor: Brand.orange,
                    },
                  ]}
                  onPress={() => handleChecklistToggle(field.key, opt)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.checkbox,
                      isChecked && {
                        backgroundColor: Brand.orange,
                        borderColor: Brand.orange,
                      },
                    ]}
                  >
                    {isChecked && <Feather name="check" size={13} color="#ffffff" />}
                  </View>
                  <Text
                    style={[
                      styles.checklistLabel,
                      { color: isChecked ? theme.text : theme.textSecondary },
                    ]}
                  >
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        );

      case 'FILE': {
        const isUploading = uploadingField === field.key;
        return (
          <View style={styles.fileContainer}>
            {isUploading ? (
              <View
                style={[
                  styles.uploadingBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#333333' : '#cbd5e1',
                  },
                ]}
              >
                <ActivityIndicator size="small" color={Brand.orange} />
                <Text style={[styles.uploadingText, { color: theme.textSecondary }]}>
                  Uploading attachment...
                </Text>
              </View>
            ) : value ? (
              <View
                style={[
                  styles.fileUploadedBox,
                  {
                    backgroundColor: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed',
                    borderColor: Brand.orange,
                  },
                ]}
              >
                <View style={styles.fileInfo}>
                  <Feather name="file-text" size={18} color={Brand.orange} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.fileName, { color: theme.text }]}
                      numberOfLines={1}
                    >
                      {String(value).split('/').pop() || 'Attachment'}
                    </Text>
                    <Text style={[styles.fileSub, { color: theme.textMuted }]}>
                      Uploaded document
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.fileRemoveBtn}
                  onPress={() => handleInputChange(field.key, null)}
                >
                  <Feather name="trash-2" size={16} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.uploadPlaceholder,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#333333' : '#cbd5e1',
                  },
                ]}
                onPress={() => handlePickDocument(field.key)}
                activeOpacity={0.7}
              >
                <Feather name="upload-cloud" size={24} color={Brand.orange} />
                <Text style={[styles.uploadPlaceholderText, { color: theme.text }]}>
                  Upload Document or Photo
                </Text>
                <Text style={[styles.uploadPlaceholderSub, { color: theme.textMuted }]}>
                  Supports PDF, Word, JPG, PNG
                </Text>
              </TouchableOpacity>
            )}
          </View>
        );
      }

      default:
        return (
          <TextInput
            value={value !== undefined && value !== null ? String(value) : ''}
            onChangeText={(txt) => handleInputChange(field.key, txt)}
            placeholder="Enter value..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.inputBox,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                borderColor: isDark ? '#333333' : '#cbd5e1',
                color: theme.text,
              },
            ]}
          />
        );
    }
  };

  if (!isOpen) return null;

  const stepDef = getStepDef();
  const stepName = stepDef.name || 'Complete Step';
  const stepWhat = stepDef.what || stepName;
  const stepHow = stepDef.how;
  const workflowName = taskDetails?.templateName || taskDetails?.task?.instance?.template?.name || 'Workflow Task';
  const contextInfo = getContextInfo();
  const statusOptions = getStatusOptions();
  const visibleFields = getVisibleFields();
  const autoTemplates = getAutoTemplates();

  return (
    <Modal visible={isOpen} animationType="slide" transparent={false} onRequestClose={onClose}>
      <SafeAreaView
        style={[styles.modalSafeArea, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}
        edges={['top', 'bottom']}
      >
        {/* Header */}
        <View
          style={[
            styles.headerBar,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderBottomColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.headerTitleContainer}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText} numberOfLines={1}>
                {stepName}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.stepTitle, { color: theme.text }]} numberOfLines={1}>
                {stepWhat}
              </Text>
              <Text style={[styles.workflowSubtitle, { color: theme.textMuted }]} numberOfLines={1}>
                {workflowName}
              </Text>
            </View>
          </View>

          <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
            <Feather name="x" size={20} color={theme.text} />
          </TouchableOpacity>
        </View>

        {/* Content Body */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={Brand.orange} />
            <Text style={[styles.loadingText, { color: theme.textMuted }]}>
              Retrieving task step details...
            </Text>
          </View>
        ) : (
          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* Error Notification */}
            {error && (
              <View style={styles.errorBox}>
                <Feather name="alert-circle" size={18} color="#ef4444" style={{ marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.errorTitle}>Action Required</Text>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              </View>
            )}

            {/* Holiday / Auto-Adjustment Notice */}
            {notice && (
              <View style={styles.noticeBox}>
                <Feather name="info" size={16} color={Brand.orange} style={{ marginTop: 2 }} />
                <Text style={styles.noticeText}>{notice}</Text>
              </View>
            )}

            {/* Instruction / Step How & Context */}
            {(stepHow || contextInfo) && (
              <View
                style={[
                  styles.contextCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                {stepHow ? (
                  <View style={styles.instructionSection}>
                    <View style={styles.cardHeaderRow}>
                      <Feather name="info" size={13} color={Brand.orange} />
                      <Text style={[styles.cardHeaderLabel, { color: Brand.orange }]}>
                        INSTRUCTION
                      </Text>
                    </View>
                    <Text style={[styles.instructionText, { color: theme.text }]}>
                      {stepHow}
                    </Text>
                  </View>
                ) : null}

                {stepHow && contextInfo ? (
                  <View style={[styles.divider, { backgroundColor: isDark ? '#262626' : '#e2e8f0' }]} />
                ) : null}

                {contextInfo ? (
                  <View style={styles.contextSection}>
                    <View style={styles.cardHeaderRow}>
                      <Feather name="user" size={13} color={Brand.orange} />
                      <Text style={[styles.cardHeaderLabel, { color: theme.textMuted }]}>
                        {contextInfo.label}
                      </Text>
                    </View>
                    <Text style={[styles.contextValueText, { color: theme.text }]}>
                      {contextInfo.value}
                    </Text>
                  </View>
                ) : null}
              </View>
            )}

            {/* Action / Outcome Selection (if multiple options) */}
            {statusOptions.length > 0 && (
              <View style={styles.actionSection}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Select Outcome / Action <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>

                <View style={styles.statusChipsContainer}>
                  {statusOptions.map((opt) => {
                    const isSelected = selectedStatus === opt;
                    return (
                      <TouchableOpacity
                        key={opt}
                        style={[
                          styles.statusChip,
                          {
                            backgroundColor: isSelected
                              ? Brand.orange
                              : isDark
                              ? '#1f1f1f'
                              : '#ffffff',
                            borderColor: isSelected
                              ? Brand.orange
                              : isDark
                              ? '#333333'
                              : '#cbd5e1',
                          },
                        ]}
                        onPress={() => setSelectedStatus(opt)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.statusChipText,
                            { color: isSelected ? '#ffffff' : theme.text },
                          ]}
                        >
                          {opt.replace(/_/g, ' ')}
                        </Text>
                        {isSelected && <Feather name="check" size={13} color="#ffffff" />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Dynamic Step Fields Form */}
            <View style={styles.fieldsContainer}>
              {visibleFields.map((field) => (
                <View key={field.key} style={styles.fieldItem}>
                  <Text style={[styles.fieldLabel, { color: theme.text }]}>
                    {field.label}
                    {field.required && <Text style={{ color: '#ef4444' }}> *</Text>}
                  </Text>
                  {renderField(field)}
                </View>
              ))}

              {visibleFields.length === 0 && statusOptions.length === 0 && (
                <View
                  style={[
                    styles.readyBox,
                    {
                      backgroundColor: isDark ? '#141414' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="check-circle" size={32} color="#10b981" />
                  <Text style={[styles.readyTitle, { color: theme.text }]}>
                    Ready to Complete
                  </Text>
                  <Text style={[styles.readySub, { color: theme.textMuted }]}>
                    No additional inputs required for this step.
                  </Text>
                </View>
              )}
            </View>

            {/* Document Auto-Generation Active Banner */}
            {autoTemplates.length > 0 && (
              <View
                style={[
                  styles.autoGenCard,
                  {
                    backgroundColor: isDark ? 'rgba(59, 130, 246, 0.12)' : '#eff6ff',
                    borderColor: isDark ? '#1e3a8a' : '#bfdbfe',
                  },
                ]}
              >
                <Feather name="file-text" size={18} color="#2563eb" style={{ marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.autoGenTitle, { color: isDark ? '#93c5fd' : '#1e40af' }]}>
                    Document Auto-Generation Active
                  </Text>
                  <Text style={[styles.autoGenSub, { color: isDark ? '#60a5fa' : '#2563eb' }]}>
                    You can preview the formatted document with your current inputs.
                  </Text>

                  <TouchableOpacity
                    style={styles.previewBtn}
                    onPress={handlePreviewDocument}
                    disabled={previewLoading}
                  >
                    {previewLoading ? (
                      <ActivityIndicator size="small" color="#2563eb" />
                    ) : (
                      <Feather name="eye" size={13} color="#2563eb" />
                    )}
                    <Text style={styles.previewBtnText}>Print & Preview Document</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>
        )}

        {/* Bottom Actions Bar */}
        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderTopColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.saveDraftBtn, { borderColor: isDark ? '#333333' : '#cbd5e1' }]}
            onPress={handleSaveDraft}
            disabled={savingDraft || submitting || loading}
          >
            {savingDraft ? (
              <ActivityIndicator size="small" color={theme.text} />
            ) : (
              <Feather name="save" size={14} color={theme.text} />
            )}
            <Text style={[styles.saveDraftText, { color: theme.text }]}>Save Draft</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.confirmBtn, { backgroundColor: Brand.orange }]}
            onPress={handleSubmitTask}
            disabled={submitting || savingDraft || loading}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Feather name="check" size={16} color="#ffffff" />
            )}
            <Text style={styles.confirmText}>Confirm Task</Text>
          </TouchableOpacity>
        </View>

        {/* Option Picker Modal (for Employee, Client, Dropdown) */}
        {activePickerField && (
          <Modal
            visible={Boolean(activePickerField)}
            transparent
            animationType="fade"
            onRequestClose={() => setActivePickerField(null)}
          >
            <View style={styles.pickerOverlay}>
              <View
                style={[
                  styles.pickerSheet,
                  { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
                ]}
              >
                <View style={styles.pickerSheetHeader}>
                  <Text style={[styles.pickerSheetTitle, { color: theme.text }]}>
                    Select {activePickerField.label}
                  </Text>
                  <TouchableOpacity onPress={() => setActivePickerField(null)}>
                    <Feather name="x" size={20} color={theme.text} />
                  </TouchableOpacity>
                </View>

                {/* Search in options */}
                <View
                  style={[
                    styles.pickerSearchBox,
                    {
                      backgroundColor: isDark ? '#262626' : '#f1f5f9',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="search" size={15} color={theme.textMuted} />
                  <TextInput
                    value={pickerSearch}
                    onChangeText={setPickerSearch}
                    placeholder="Search options..."
                    placeholderTextColor={theme.textMuted}
                    style={[styles.pickerSearchInput, { color: theme.text }]}
                  />
                  {pickerSearch ? (
                    <TouchableOpacity onPress={() => setPickerSearch('')}>
                      <Feather name="x" size={14} color={theme.textMuted} />
                    </TouchableOpacity>
                  ) : null}
                </View>

                <ScrollView style={{ maxHeight: 350 }}>
                  {activePickerField.options
                    .filter((opt) =>
                      opt.label.toLowerCase().includes(pickerSearch.toLowerCase())
                    )
                    .map((opt) => {
                      const isSelected = activePickerField.selected === opt.value;
                      return (
                        <TouchableOpacity
                          key={opt.value}
                          style={[
                            styles.pickerOptionRow,
                            isSelected && {
                              backgroundColor: isDark
                                ? 'rgba(249, 115, 22, 0.15)'
                                : '#fff7ed',
                            },
                          ]}
                          onPress={() => {
                            handleInputChange(activePickerField.key, opt.value);
                            setActivePickerField(null);
                          }}
                        >
                          <Text
                            style={[
                              styles.pickerOptionText,
                              {
                                color: isSelected ? Brand.orange : theme.text,
                                fontWeight: isSelected ? '700' : '500',
                              },
                            ]}
                          >
                            {opt.label}
                          </Text>
                          {isSelected && <Feather name="check" size={16} color={Brand.orange} />}
                        </TouchableOpacity>
                      );
                    })}
                </ScrollView>
              </View>
            </View>
          </Modal>
        )}

        {/* Date Input Modal with Quick Today / Working Day Buttons */}
        {activeDateField && (
          <Modal
            visible={Boolean(activeDateField)}
            transparent
            animationType="fade"
            onRequestClose={() => setActiveDateField(null)}
          >
            <View style={styles.pickerOverlay}>
              <View
                style={[
                  styles.pickerSheet,
                  { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
                ]}
              >
                <View style={styles.pickerSheetHeader}>
                  <Text style={[styles.pickerSheetTitle, { color: theme.text }]}>
                    Select Date (YYYY-MM-DD)
                  </Text>
                  <TouchableOpacity onPress={() => setActiveDateField(null)}>
                    <Feather name="x" size={20} color={theme.text} />
                  </TouchableOpacity>
                </View>

                <TextInput
                  value={tempDateStr}
                  onChangeText={setTempDateStr}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: isDark ? '#262626' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#cbd5e1',
                      color: theme.text,
                      fontSize: 16,
                      textAlign: 'center',
                      marginBottom: 15,
                    },
                  ]}
                />

                <View style={styles.quickDateRow}>
                  <TouchableOpacity
                    style={[styles.quickDateBtn, { borderColor: theme.border }]}
                    onPress={() => setTempDateStr(formatDateLocal(new Date()))}
                  >
                    <Text style={[styles.quickDateText, { color: theme.text }]}>Today</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.quickDateBtn, { borderColor: theme.border }]}
                    onPress={() => {
                      const prev = getPreviousWorkingDay(new Date(), dbHolidays);
                      setTempDateStr(prev);
                    }}
                  >
                    <Text style={[styles.quickDateText, { color: theme.text }]}>
                      Prev Working Day
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.confirmBtn, { backgroundColor: Brand.orange, marginTop: 15 }]}
                  onPress={() => handleDateSelect(activeDateField, tempDateStr)}
                >
                  <Text style={styles.confirmText}>Apply Date</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        )}

        {/* HTML Document Preview Viewer Modal */}
        <Modal
          visible={previewOpen}
          animationType="slide"
          transparent={false}
          onRequestClose={() => setPreviewOpen(false)}
        >
          <SafeAreaView
            style={[styles.modalSafeArea, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}
          >
            <View
              style={[
                styles.headerBar,
                {
                  backgroundColor: isDark ? '#121212' : '#ffffff',
                  borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.stepTitle, { color: theme.text }]}>{previewTitle}</Text>
                <Text style={[styles.workflowSubtitle, { color: theme.textMuted }]}>
                  Document Preview
                </Text>
              </View>
              <TouchableOpacity onPress={() => setPreviewOpen(false)} style={styles.closeBtn}>
                <Feather name="x" size={20} color={theme.text} />
              </TouchableOpacity>
            </View>

            <WebView
              originWhitelist={['*']}
              source={{ html: previewHtml }}
              style={{ flex: 1 }}
            />
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalSafeArea: {
    flex: 1,
  },
  headerBar: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  stepBadge: {
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    maxWidth: 90,
  },
  stepBadgeText: {
    color: Brand.orange,
    fontSize: 11,
    fontWeight: '800',
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  workflowSubtitle: {
    fontSize: 11,
    fontWeight: '500',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 20,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 30,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorTitle: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '700',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 2,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(249, 115, 22, 0.3)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  noticeText: {
    color: Brand.orange,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  contextCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderLeftColor: Brand.orange,
    padding: 14,
    marginBottom: 18,
  },
  instructionSection: {
    marginBottom: 6,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  cardHeaderLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  instructionText: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  contextSection: {},
  contextValueText: {
    fontSize: 13,
    fontWeight: '700',
  },
  actionSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  statusChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  fieldsContainer: {
    gap: 16,
  },
  fieldItem: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  inputBox: {
    height: 46,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  textArea: {
    height: 90,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  pickerText: {
    fontSize: 13,
    fontWeight: '500',
  },
  boolRow: {
    flexDirection: 'row',
    gap: 10,
  },
  boolBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  boolText: {
    fontSize: 13,
    fontWeight: '700',
  },
  checklistContainer: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 8,
    gap: 6,
  },
  checklistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#94a3b8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checklistLabel: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  fileContainer: {},
  uploadingBox: {
    height: 80,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  uploadingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  fileUploadedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderWidth: 1,
    borderRadius: 10,
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  fileName: {
    fontSize: 13,
    fontWeight: '700',
  },
  fileSub: {
    fontSize: 10,
    fontWeight: '500',
  },
  fileRemoveBtn: {
    padding: 6,
  },
  uploadPlaceholder: {
    height: 85,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  uploadPlaceholderText: {
    fontSize: 12,
    fontWeight: '700',
  },
  uploadPlaceholderSub: {
    fontSize: 10,
  },
  readyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  readyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  readySub: {
    fontSize: 12,
  },
  autoGenCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginTop: 20,
  },
  autoGenTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  autoGenSub: {
    fontSize: 11,
    marginTop: 2,
    marginBottom: 8,
  },
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  previewBtnText: {
    color: '#2563eb',
    fontSize: 11,
    fontWeight: '700',
  },
  bottomBar: {
    height: 65,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    gap: 10,
  },
  saveDraftBtn: {
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveDraftText: {
    fontSize: 13,
    fontWeight: '700',
  },
  confirmBtn: {
    height: 42,
    paddingHorizontal: 18,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  confirmText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    paddingBottom: 30,
  },
  pickerSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pickerSheetTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
  },
  pickerOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: '#33333320',
  },
  pickerOptionText: {
    fontSize: 13,
  },
  quickDateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickDateBtn: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickDateText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
