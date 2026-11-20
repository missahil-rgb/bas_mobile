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
  StatusBar,
  KeyboardAvoidingView,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { WebView } from 'react-native-webview';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  fmsService,
  FmsStepField,
  FmsStepConfig,
  FmsHeaderField,
  SimpleOption,
  parseJsonSafely,
  formatDateLocal,
  isHolidayOrWeekend,
  getPreviousWorkingDay,
} from '../../../services/fmsService';
import { getSocket, emitFmsTaskCompleted } from '../../../utils/socketClient';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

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
  const [departmentsList, setDepartmentsList] = useState<SimpleOption[]>([]);

  // Selection Sheet Modal state (for Dropdowns, Employees, Clients, Departments)
  const [activePickerField, setActivePickerField] = useState<{
    key: string;
    label: string;
    options: SimpleOption[];
    selected: string;
  } | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  // ScrollView & Keyboard Focus Refs
  const scrollViewRef = useRef<any>(null);
  const fieldsContainerYRef = useRef<number>(0);
  const fieldOffsetsRef = useRef<Record<string, number>>({});
  const activeFocusFieldRef = useRef<string | null>(null);

  // Date Picker Modal state
  const [activeDateField, setActiveDateField] = useState<string | null>(null);
  const [activeDateLabel, setActiveDateLabel] = useState<string>('');
  const [tempDateStr, setTempDateStr] = useState<string>('');
  const [calYear, setCalYear] = useState<number>(new Date().getFullYear());
  const [calMonth, setCalMonth] = useState<number>(new Date().getMonth());

  // Preview Document Modal state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewTitle, setPreviewTitle] = useState('Document Preview');

  // Monitor Keyboard Appearance to smoothly keep active field in view without full re-render
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        const activeKey = activeFocusFieldRef.current;
        if (activeKey) {
          const fieldRelativeY = fieldOffsetsRef.current[activeKey];
          if (typeof fieldRelativeY === 'number') {
            const targetY = fieldsContainerYRef.current + fieldRelativeY;
            scrollViewRef.current?.scrollTo({
              y: Math.max(0, targetY - 16),
              animated: true,
            });
          }
        }
      }
    );

    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        activeFocusFieldRef.current = null;
      }
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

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
    setActiveDateLabel('');
    setPreviewOpen(false);
    setPreviewHtml('');
    activeFocusFieldRef.current = null;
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

      // 3. Fetch Dynamic Employees, Clients, and Departments Lists
      const [emps, clients, depts] = await Promise.all([
        fmsService.listActiveEmployees(apiUrl, token),
        fmsService.listClients(apiUrl, token),
        fmsService.listDepartments(apiUrl, token),
      ]);
      setEmployeesList(emps);
      setClientsList(clients);
      setDepartmentsList(depts);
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

    if (!key) return null;
    const rawVal = String(headerData[key]);
    const mappedClient =
      fmsService.getClientMap()[rawVal] ||
      fmsService.getClientMap()[rawVal.toLowerCase()];
    const mappedDept =
      fmsService.getDepartmentMap()[rawVal] ||
      fmsService.getDepartmentMap()[rawVal.toLowerCase()];
    const mappedEmp =
      fmsService.getEmployeeMap()[rawVal] ||
      fmsService.getEmployeeMap()[rawVal.toLowerCase()];

    return { label: key.toUpperCase(), value: mappedClient || mappedDept || mappedEmp || rawVal };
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

  // Focus & Auto-scroll Handler for text inputs / textareas to smoothly position active input without over-scrolling
  const handleFieldFocus = (fieldKey: string) => {
    activeFocusFieldRef.current = fieldKey;
    setTimeout(() => {
      const fieldRelativeY = fieldOffsetsRef.current[fieldKey];
      if (typeof fieldRelativeY === 'number') {
        const targetY = fieldsContainerYRef.current + fieldRelativeY;
        scrollViewRef.current?.scrollTo({
          y: Math.max(0, targetY - 16),
          animated: true,
        });
      }
    }, 100);
  };

  // Open Date Picker Overlay with initialized year/month/day
  const openDatePicker = (fieldKey: string, fieldLabel: string, initialDateVal?: string) => {
    Keyboard.dismiss();
    const dateVal = initialDateVal ? String(initialDateVal).trim() : formatDateLocal(new Date());
    setTempDateStr(dateVal);
    setActiveDateLabel(fieldLabel);
    setActiveDateField(fieldKey);

    const parts = dateVal.split('-');
    if (parts.length >= 3) {
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      if (!isNaN(y) && !isNaN(m) && m >= 0 && m <= 11) {
        setCalYear(y);
        setCalMonth(m);
        return;
      }
    }
    const now = new Date();
    setCalYear(now.getFullYear());
    setCalMonth(now.getMonth());
  };

  const handlePrevMonth = () => {
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const mStr = String(calMonth + 1).padStart(2, '0');
    const dStr = String(day).padStart(2, '0');
    const formatted = `${calYear}-${mStr}-${dStr}`;
    setTempDateStr(formatted);
  };

  const calendarDays = useMemo(() => {
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const firstDayIndex = new Date(calYear, calMonth, 1).getDay();
    const days: (number | null)[] = [];

    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      days.push(d);
    }
    return days;
  }, [calYear, calMonth]);

  const readableSelectedDate = useMemo(() => {
    if (!tempDateStr) return 'No date selected';
    const parts = tempDateStr.split('-');
    if (parts.length < 3) return tempDateStr;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    const dateObj = new Date(y, m, d);
    if (isNaN(dateObj.getTime())) return tempDateStr;
    return dateObj.toLocaleDateString('en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }, [tempDateStr]);

  const todayStr = useMemo(() => formatDateLocal(new Date()), []);

  // Date selection with Holiday / Weekend Detection logic
  const handleDateSelect = (fieldKey: string, dateStr: string) => {
    if (!dateStr) return;
    let cleanStr = dateStr.trim();
    if (cleanStr && /^\d{4}-\d{1,2}-\d{1,2}$/.test(cleanStr)) {
      const parts = cleanStr.split('-');
      cleanStr = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
    }

    if (isHolidayOrWeekend(cleanStr, dbHolidays)) {
      const adjustedDate = getPreviousWorkingDay(new Date(cleanStr), dbHolidays);
      setNotice(
        `Selected date (${cleanStr}) falls on a Holiday or Weekend. Automatically adjusted to the previous working day: ${adjustedDate}`
      );
      handleInputChange(fieldKey, adjustedDate);
      setTimeout(() => setNotice(null), 6000);
    } else {
      handleInputChange(fieldKey, cleanStr);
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

  // Download Generated Document
  const handleDownloadPreviewHtml = async () => {
    if (!previewHtml) {
      Alert.alert('Notice', 'No document content to download.');
      return;
    }
    const cleanTitle = (previewTitle || 'document_preview').replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${cleanTitle}.html`;

    try {
      if (Platform.OS === 'web') {
        const blob = new Blob([previewHtml], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        Alert.alert('Download Started', `Downloading "${fileName}".`);
        return;
      }

      if (Platform.OS === 'android') {
        const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (!permissions.granted) {
          Alert.alert('Notice', 'Folder permission not granted.');
          return;
        }

        const createdUri = await FileSystem.StorageAccessFramework.createFileAsync(
          permissions.directoryUri,
          fileName,
          'text/html'
        );

        await FileSystem.StorageAccessFramework.writeAsStringAsync(createdUri, previewHtml, {
          encoding: FileSystem.EncodingType.UTF8,
        });

        Alert.alert('Download Complete', `"${fileName}" saved to your selected folder.`);
      } else {
        const fileUri = `${FileSystem.documentDirectory}${fileName}`;
        await FileSystem.writeAsStringAsync(fileUri, previewHtml, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        Alert.alert('Download Complete', `"${fileName}" saved to Documents.`);
      }
    } catch (err: any) {
      console.error('Download preview document error:', err);
      Alert.alert('Download Error', err.message || 'Unable to download document.');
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
      const submitResult = await fmsService.submitTask(
        apiUrl,
        token,
        taskId,
        actionToSubmit,
        cleanedData
      );

      // Emit real-time WebSocket event for FMS task completion
      emitFmsTaskCompleted({
        taskId,
        action: actionToSubmit,
        data: cleanedData,
        result: submitResult,
      });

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
    const normalizedType = String(field.type || '').toUpperCase();
    const fieldKeyLower = field.key.toLowerCase();
    const fieldLabelLower = (field.label || '').toLowerCase();

    // Check if this field should be treated as an interactive Date picker
    const isDateField =
      normalizedType === 'DATE' ||
      (!['NUMBER', 'TEXTAREA', 'FILE', 'BOOLEAN', 'CHECKLIST', 'EMPLOYEE_SELECT', 'CLIENT_SELECT', 'DEPARTMENT_SELECT', 'DROPDOWN'].includes(normalizedType) &&
        (fieldKeyLower.includes('lead_time') ||
          fieldLabelLower.includes('lead time') ||
          fieldKeyLower.includes('target_date') ||
          fieldKeyLower.includes('due_date')));

    if (isDateField) {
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
          onPress={() => openDatePicker(field.key, field.label, value)}
          activeOpacity={0.7}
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
    }

    switch (normalizedType) {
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
              Keyboard.dismiss();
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
        const displayText = selectedClient?.label || clientLookup[String(value)] || value || `Select ${field.label}...`;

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
              Keyboard.dismiss();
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

      case 'DEPARTMENT_SELECT': {
        const selectedDept = departmentsList.find((d) => d.value === String(value));
        const displayText = selectedDept?.label || deptLookup[String(value)] || value || `Select ${field.label}...`;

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
              Keyboard.dismiss();
              setActivePickerField({
                key: field.key,
                label: field.label,
                options: departmentsList,
                selected: String(value || ''),
              });
              setPickerSearch('');
            }}
          >
            <View style={styles.pickerContent}>
              <Feather name="layers" size={15} color={Brand.orange} />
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
              Keyboard.dismiss();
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
            onFocus={() => handleFieldFocus(field.key)}
            onBlur={() => {
              if (activeFocusFieldRef.current === field.key) {
                activeFocusFieldRef.current = null;
              }
            }}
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
            onFocus={() => handleFieldFocus(field.key)}
            onBlur={() => {
              if (activeFocusFieldRef.current === field.key) {
                activeFocusFieldRef.current = null;
              }
            }}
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
            onPress={() => openDatePicker(field.key, field.label, value)}
            activeOpacity={0.7}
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
            onFocus={() => handleFieldFocus(field.key)}
            onBlur={() => {
              if (activeFocusFieldRef.current === field.key) {
                activeFocusFieldRef.current = null;
              }
            }}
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

  // Workflow Header & Details mapping according to admin selection
  const workflowName =
    taskDetails?.templateName ||
    taskDetails?.task?.instance?.template?.name ||
    'Workflow Task';

  const schemaList: FmsHeaderField[] = useMemo(() => {
    const rawSchema =
      taskDetails?.task?.instance?.template?.headerSchema ||
      (taskDetails as any)?.headerSchema ||
      fmsService.getTemplateMap()[workflowName]?.headerSchema ||
      fmsService.getTemplateMap()[workflowName.toLowerCase()]?.headerSchema;

    if (rawSchema) {
      if (Array.isArray(rawSchema)) return rawSchema;
      if (typeof rawSchema === 'string') {
        return parseJsonSafely(rawSchema, []);
      }
    }
    return [];
  }, [taskDetails, workflowName]);

  const rawHeader = taskDetails?.headerData || taskDetails?.task?.instance?.headerData;
  const headerData = useMemo(() => {
    if (!rawHeader) return {};
    if (typeof rawHeader === 'object') return rawHeader;
    return parseJsonSafely(rawHeader, {});
  }, [rawHeader]);

  const empLookup: Record<string, string> = useMemo(() => {
    const map: Record<string, string> = { ...fmsService.getEmployeeMap() };
    if (Array.isArray(employeesList)) {
      employeesList.forEach((e) => {
        if (e.value && e.label) {
          map[String(e.value)] = e.label;
          map[String(e.value).toLowerCase()] = e.label;
        }
      });
    }
    return map;
  }, [employeesList]);

  const clientLookup: Record<string, string> = useMemo(() => {
    const map: Record<string, string> = { ...fmsService.getClientMap() };
    if (Array.isArray(clientsList)) {
      clientsList.forEach((c) => {
        if (c.value && c.label) {
          map[String(c.value)] = c.label;
          map[String(c.value).toLowerCase()] = c.label;
        }
      });
    }
    return map;
  }, [clientsList]);

  const clientContactLookup: Record<string, string> = useMemo(() => {
    const map: Record<string, string> = { ...fmsService.getClientContactMap() };
    if (Array.isArray(clientsList)) {
      clientsList.forEach((c: any) => {
        const contact = c.phoneNumber || c.contactNumber || c.alternatePhoneNumber || c.mobile || c.phone || c.emailId;
        if (contact) {
          if (c.value) {
            map[String(c.value)] = contact;
            map[String(c.value).toLowerCase()] = contact;
          }
          if (c.id) {
            map[String(c.id)] = contact;
            map[String(c.id).toLowerCase()] = contact;
          }
          if (c.label) {
            map[String(c.label)] = contact;
            map[String(c.label).toLowerCase()] = contact;
          }
        }
      });
    }
    return map;
  }, [clientsList]);

  const clientCompanyLookup: Record<string, string> = useMemo(() => {
    const map: Record<string, string> = { ...fmsService.getClientCompanyMap() };
    if (Array.isArray(clientsList)) {
      clientsList.forEach((c: any) => {
        const comp = c.companyName || c.firmName || c.label;
        if (comp) {
          if (c.value) {
            map[String(c.value)] = comp;
            map[String(c.value).toLowerCase()] = comp;
          }
          if (c.id) {
            map[String(c.id)] = comp;
            map[String(c.id).toLowerCase()] = comp;
          }
        }
      });
    }
    return map;
  }, [clientsList]);

  const deptLookup: Record<string, string> = useMemo(() => {
    const map: Record<string, string> = { ...fmsService.getDepartmentMap() };
    if (Array.isArray(departmentsList)) {
      departmentsList.forEach((d) => {
        if (d.value && d.label) {
          map[String(d.value)] = d.label;
          map[String(d.value).toLowerCase()] = d.label;
        }
      });
    }
    return map;
  }, [departmentsList]);

  const workflowHeaderDetails = useMemo(() => {
    if (!headerData || typeof headerData !== 'object') return [];

    const details: {
      key: string;
      label: string;
      value: string;
      isEmployee?: boolean;
      isClient?: boolean;
      isDepartment?: boolean;
    }[] = [];

    const resolveFieldValue = (fieldKey: string, fieldLabel: string, fieldType?: string) => {
      const normKey = (fieldKey || '').toLowerCase().replace(/[_-\s]/g, '');
      const normLabel = (fieldLabel || '').toLowerCase().replace(/[_-\s]/g, '');

      // Locate raw value in headerData (with case-insensitive / normalized fallback)
      let rawVal = headerData[fieldKey];
      if (rawVal === undefined) {
        for (const [k, v] of Object.entries(headerData)) {
          if (k.toLowerCase().replace(/[_-\s]/g, '') === normKey) {
            rawVal = v;
            break;
          }
        }
      }

      // Check field intent
      const isContactField =
        normKey.includes('contact') ||
        normKey.includes('phone') ||
        normKey.includes('mobile') ||
        normLabel.includes('contact') ||
        normLabel.includes('phone') ||
        normLabel.includes('mobile');

      const isCompanyField =
        normKey.includes('firm') ||
        normKey.includes('company') ||
        normLabel.includes('firm') ||
        normLabel.includes('company');

      // Determine actual type
      let actualType = fieldType || 'TEXT';
      if (
        actualType === 'DEPARTMENT' ||
        actualType === 'DEPARTMENT_SELECT' ||
        normKey === 'departmentid' ||
        normKey === 'department_id' ||
        normKey.includes('department') ||
        normKey.includes('dept') ||
        normLabel.includes('department') ||
        normLabel.includes('dept')
      ) {
        actualType = 'DEPARTMENT_SELECT';
      } else if (
        actualType === 'CLIENT' ||
        actualType === 'CLIENT_SELECT' ||
        normKey === 'clientid' ||
        normKey === 'client_id' ||
        normKey.includes('client') ||
        normLabel.includes('client')
      ) {
        actualType = 'CLIENT_SELECT';
      } else if (
        actualType === 'EMPLOYEE' ||
        actualType === 'EMPLOYEE_SELECT' ||
        normKey.includes('incharge') ||
        normKey.includes('crm') ||
        normKey.includes('pc') ||
        normKey.includes('employee') ||
        normKey.includes('assignee') ||
        normKey.includes('staff') ||
        normLabel.includes('incharge') ||
        normLabel.includes('assignee') ||
        normLabel.includes('employee') ||
        normLabel.includes('staff')
      ) {
        actualType = 'EMPLOYEE_SELECT';
      }

      if (rawVal === undefined || rawVal === null || rawVal === '') {
        if (isContactField) {
          const companionContact =
            (headerData.clientId ? clientContactLookup[String(headerData.clientId)] : null) ||
            headerData['clientContact'] ||
            headerData['client_contact'] ||
            headerData['contact'] ||
            headerData['contactNumber'] ||
            headerData['phoneNumber'] ||
            null;
          if (companionContact && String(companionContact).trim()) {
            return {
              displayVal: String(companionContact),
              isEmployee: false,
              isClient: true,
              isDepartment: false,
            };
          }
        }
        return {
          displayVal: '-',
          isEmployee: false,
          isClient: false,
          isDepartment: false,
        };
      }

      // If object, extract label/name/companyName/phone
      if (typeof rawVal === 'object') {
        const objVal =
          (isContactField ? rawVal.phoneNumber || rawVal.contactNumber || rawVal.phone || rawVal.mobile : null) ||
          rawVal.name ||
          rawVal.label ||
          rawVal.companyName ||
          rawVal.title;
        if (objVal) {
          return {
            displayVal: String(objVal),
            isEmployee: actualType === 'EMPLOYEE_SELECT',
            isClient: actualType === 'CLIENT_SELECT' || isContactField,
            isDepartment: actualType === 'DEPARTMENT_SELECT',
          };
        }
        if (rawVal.id || rawVal.value) {
          rawVal = rawVal.id || rawVal.value;
        } else {
          return {
            displayVal: JSON.stringify(rawVal),
            isEmployee: false,
            isClient: false,
            isDepartment: false,
          };
        }
      }

      const strRaw = String(rawVal).trim();

      // 1. SPECIFIC HANDLING FOR CLIENT CONTACT / PHONE FIELDS
      if (isContactField) {
        const isRawPhoneNumber =
          /^\+?[\d\s\-()]{7,20}$/.test(strRaw) && !/^[a-zA-Z]/.test(strRaw);
        if (isRawPhoneNumber) {
          return {
            displayVal: strRaw,
            isEmployee: false,
            isClient: true,
            isDepartment: false,
          };
        }

        const resolvedContact =
          clientContactLookup[strRaw] ||
          clientContactLookup[strRaw.toLowerCase()] ||
          (headerData.clientId ? clientContactLookup[String(headerData.clientId)] : null) ||
          (headerData.client_id ? clientContactLookup[String(headerData.client_id)] : null) ||
          (headerData.client ? clientContactLookup[String(headerData.client)] : null) ||
          (headerData.clientName ? clientContactLookup[String(headerData.clientName)] : null) ||
          headerData['clientContact'] ||
          headerData['client_contact'] ||
          headerData['contact'] ||
          headerData['contactNumber'] ||
          headerData['phoneNumber'] ||
          headerData['phone'] ||
          headerData['mobile'] ||
          null;

        const cleanContact = resolvedContact ? String(resolvedContact).trim() : '';
        if (cleanContact && cleanContact !== strRaw && !/^cl[a-z0-9]+/i.test(cleanContact)) {
          return {
            displayVal: cleanContact,
            isEmployee: false,
            isClient: true,
            isDepartment: false,
          };
        }

        if (strRaw.length > 14 || /^cl[a-z0-9]+/i.test(strRaw) || /^cm[a-z0-9]+/i.test(strRaw) || /^[a-z0-9_-]{20,}$/i.test(strRaw)) {
          return {
            displayVal: 'Not provided',
            isEmployee: false,
            isClient: true,
            isDepartment: false,
          };
        }

        return {
          displayVal: strRaw,
          isEmployee: false,
          isClient: true,
          isDepartment: false,
        };
      }

      // 2. SPECIFIC HANDLING FOR FIRM / COMPANY FIELDS
      if (isCompanyField) {
        const resolvedCompany =
          clientCompanyLookup[strRaw] ||
          clientCompanyLookup[strRaw.toLowerCase()] ||
          (headerData.clientId ? clientCompanyLookup[String(headerData.clientId)] : null) ||
          headerData['firmName'] ||
          headerData['firm_name'] ||
          headerData['companyName'] ||
          headerData['company_name'] ||
          null;

        const cleanCompany = resolvedCompany ? String(resolvedCompany).trim() : '';
        if (cleanCompany && cleanCompany !== strRaw && !/^cl[a-z0-9]+/i.test(cleanCompany)) {
          return {
            displayVal: cleanCompany,
            isEmployee: false,
            isClient: false,
            isDepartment: false,
          };
        }

        if (strRaw.length > 14 || /^cl[a-z0-9]+/i.test(strRaw) || /^cm[a-z0-9]+/i.test(strRaw) || /^[a-z0-9_-]{20,}$/i.test(strRaw)) {
          return {
            displayVal: 'Not provided',
            isEmployee: false,
            isClient: false,
            isDepartment: false,
          };
        }
      }

      // 3. Employee field lookup (resolves ID -> Name)
      if (actualType === 'EMPLOYEE_SELECT') {
        const mappedName =
          empLookup[strRaw] ||
          empLookup[strRaw.toLowerCase()] ||
          headerData[fieldKey + 'Name'] ||
          headerData[fieldKey + '_name'] ||
          (taskDetails?.task?.assigneeName && strRaw.toLowerCase() === taskDetails?.task?.stepTempId?.toLowerCase()
            ? taskDetails.task.assigneeName
            : null);

        const cleanName = mappedName ? String(mappedName).trim() : '';
        if (cleanName && cleanName !== strRaw && !/^emp[a-z0-9]+/i.test(cleanName)) {
          return {
            displayVal: cleanName,
            isEmployee: true,
            isClient: false,
            isDepartment: false,
          };
        }

        if (strRaw.length > 14 || /^emp[a-z0-9]+/i.test(strRaw) || /^usr[a-z0-9]+/i.test(strRaw) || /^[a-z0-9_-]{20,}$/i.test(strRaw)) {
          return {
            displayVal: 'Unknown Staff',
            isEmployee: true,
            isClient: false,
            isDepartment: false,
          };
        }

        return {
          displayVal: strRaw,
          isEmployee: true,
          isClient: false,
          isDepartment: false,
        };
      }

      // 4. Client field lookup (resolves Client ID -> Client Name)
      if (actualType === 'CLIENT_SELECT') {
        const mappedClient =
          clientLookup[strRaw] ||
          clientLookup[strRaw.toLowerCase()] ||
          (headerData.clientId ? clientLookup[String(headerData.clientId)] : null) ||
          headerData[fieldKey + 'Name'] ||
          headerData[fieldKey + '_name'] ||
          headerData[fieldKey + 'Label'] ||
          headerData['clientName'] ||
          headerData['client_name'] ||
          headerData['companyName'] ||
          headerData['company_name'] ||
          headerData['clientLabel'] ||
          null;

        const cleanClient = mappedClient ? String(mappedClient).trim() : '';
        if (cleanClient && cleanClient !== strRaw && !/^cl[a-z0-9]+/i.test(cleanClient)) {
          return {
            displayVal: cleanClient,
            isEmployee: false,
            isClient: true,
            isDepartment: false,
          };
        }

        if (strRaw.length > 14 || /^cl[a-z0-9]+/i.test(strRaw) || /^cm[a-z0-9]+/i.test(strRaw) || /^[a-z0-9_-]{20,}$/i.test(strRaw)) {
          return {
            displayVal: 'Unknown Client',
            isEmployee: false,
            isClient: true,
            isDepartment: false,
          };
        }

        return {
          displayVal: strRaw,
          isEmployee: false,
          isClient: true,
          isDepartment: false,
        };
      }

      // 5. Department field lookup (resolves Department ID -> Department Name)
      if (actualType === 'DEPARTMENT_SELECT') {
        const mappedDept =
          deptLookup[strRaw] ||
          deptLookup[strRaw.toLowerCase()] ||
          (headerData.departmentId ? deptLookup[String(headerData.departmentId)] : null) ||
          headerData[fieldKey + 'Name'] ||
          headerData[fieldKey + '_name'] ||
          headerData[fieldKey + 'Label'] ||
          headerData['departmentName'] ||
          headerData['department_name'] ||
          headerData['deptName'] ||
          headerData['dept_name'] ||
          null;

        const cleanDept = mappedDept ? String(mappedDept).trim() : '';
        if (cleanDept && cleanDept !== strRaw && !/^dept[a-z0-9]+/i.test(cleanDept)) {
          return {
            displayVal: cleanDept,
            isEmployee: false,
            isClient: false,
            isDepartment: true,
          };
        }

        if (strRaw.length > 14 || /^dept[a-z0-9]+/i.test(strRaw) || /^cm[a-z0-9]+/i.test(strRaw) || /^[a-z0-9_-]{20,}$/i.test(strRaw)) {
          return {
            displayVal: 'Unknown Department',
            isEmployee: false,
            isClient: false,
            isDepartment: true,
          };
        }

        return {
          displayVal: strRaw,
          isEmployee: false,
          isClient: false,
          isDepartment: true,
        };
      }

      // 6. Boolean
      if (actualType === 'BOOLEAN') {
        return {
          displayVal: rawVal === true || strRaw === 'true' ? 'Yes' : 'No',
          isEmployee: false,
          isClient: false,
          isDepartment: false,
        };
      }

      // 7. Date / Timestamp formatting
      if (actualType === 'DATE' || normKey.includes('date') || normKey.includes('timestamp')) {
        try {
          const d = new Date(strRaw);
          if (!isNaN(d.getTime())) {
            return {
              displayVal: d.toLocaleDateString(),
              isEmployee: false,
              isClient: false,
              isDepartment: false,
            };
          }
        } catch { }
      }

      return {
        displayVal: strRaw,
        isEmployee: false,
        isClient: false,
        isDepartment: false,
      };
    };

    if (schemaList.length > 0) {
      // Strictly follow schemaList and filter by showInList !== false && show !== false
      for (const field of schemaList) {
        if (!field || !field.key) continue;
        if (field.showInList === false || field.show === false) {
          continue;
        }
        const res = resolveFieldValue(field.key, field.label || field.key, field.type);
        details.push({
          key: field.key,
          label: field.label || field.key,
          value: res.displayVal,
          isEmployee: res.isEmployee,
          isClient: res.isClient,
          isDepartment: res.isDepartment,
        });
      }
    } else {
      // Fallback only if no schema exists
      for (const [key, val] of Object.entries(headerData)) {
        if (
          key.startsWith('__') ||
          key.toLowerCase() === 'id' ||
          key.toLowerCase() === 'instanceid'
        ) {
          continue;
        }
        const formattedLabel = key
          .replace(/([A-Z])/g, ' $1')
          .replace(/_/g, ' ')
          .trim();
        const res = resolveFieldValue(key, formattedLabel, undefined);
        details.push({
          key,
          label: formattedLabel,
          value: res.displayVal,
          isEmployee: res.isEmployee,
          isClient: res.isClient,
          isDepartment: res.isDepartment,
        });
      }
    }

    return details;
  }, [headerData, schemaList, empLookup, clientLookup, clientContactLookup, clientCompanyLookup, deptLookup, taskDetails]);

  if (!isOpen) return null;

  const stepDef = getStepDef();
  const rawTaskName = (taskDetails?.task?.name || taskDetails?.name || '').trim();
  const stepWhat = (stepDef.what || '').trim();
  const stepName = (stepDef.name || rawTaskName || 'Complete Step').trim();
  const stepHow = stepDef.how;
  const contextInfo = getContextInfo();
  const statusOptions = getStatusOptions();
  const visibleFields = getVisibleFields();
  const autoTemplates = getAutoTemplates();

  // Primary task title & secondary detail
  const mainTitle = stepWhat || rawTaskName || stepName || 'Execute Task';
  const secondaryDetail =
    rawTaskName && stepWhat && rawTaskName.toLowerCase() !== stepWhat.toLowerCase()
      ? (mainTitle === stepWhat ? rawTaskName : stepWhat)
      : null;

  const rawPlannedDate = taskDetails?.task?.plannedDate || taskDetails?.plannedDate;
  let plannedDateFormatted: string | null = null;
  if (rawPlannedDate) {
    try {
      const d = new Date(rawPlannedDate);
      plannedDateFormatted = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      plannedDateFormatted = null;
    }
  }

  const instanceId =
    taskDetails?.task?.instanceId ||
    taskDetails?.instanceId ||
    taskDetails?.task?.instance?.id;
  const shortInstanceId = instanceId ? String(instanceId).substring(0, 8).toUpperCase() : '';

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      transparent={false}
      statusBarTranslucent={true}
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.modalSafeArea, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}
        edges={['top', 'bottom']}
      >
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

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
          {/* Back Button */}
          <TouchableOpacity
            onPress={onClose}
            style={[
              styles.navBtn,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
              },
            ]}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="arrow-left" size={18} color={theme.text} />
          </TouchableOpacity>

          {/* Header Title */}
          <View style={styles.headerTitleContainer}>
            <Text style={[styles.headerModalTitle, { color: theme.text }]} numberOfLines={1}>
              Execute Task
            </Text>
          </View>

          {/* Close Button (Guaranteed Visible & Unsquishable) */}
          <TouchableOpacity
            onPress={onClose}
            style={[
              styles.navBtn,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
              },
            ]}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="x" size={18} color={theme.text} />
          </TouchableOpacity>
        </View>

        {/* Content Body wrapped in KeyboardAvoidingView */}
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        >
          {loading ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={Brand.orange} />
              <Text style={[styles.loadingText, { color: theme.textMuted }]}>
                Retrieving task step details...
              </Text>
            </View>
          ) : (
            <ScrollView
              ref={scrollViewRef}
              style={styles.scrollBody}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
            >
              {/* Task Overview Hero Card */}
              <View
                style={[
                  styles.taskHeroCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.taskHeroTopRow}>
                  <View style={styles.taskHeroBadge}>
                    <Text style={styles.taskHeroBadgeText}>{stepName}</Text>
                  </View>
                  <View style={styles.taskHeroWorkflowRow}>
                    <Feather name="layers" size={12} color={Brand.orange} />
                    <Text style={[styles.taskHeroWorkflowText, { color: theme.textMuted }]}>
                      {workflowName}
                    </Text>
                  </View>
                </View>

                {/* Full Task Name with zero truncation */}
                <Text
                  style={[styles.taskHeroTitle, { color: theme.text }]}
                  selectable={true}
                >
                  {mainTitle}
                </Text>

                {/* Secondary Detail (if task name and step action description differ) */}
                {secondaryDetail ? (
                  <View style={styles.taskHeroWhatContainer}>
                    <Text style={[styles.taskHeroWhatLabel, { color: Brand.orange }]}>
                      {mainTitle === stepWhat ? 'TASK' : 'ACTION REQUIRED'}
                    </Text>
                    <Text style={[styles.taskHeroWhatText, { color: theme.textSecondary }]}>
                      {secondaryDetail}
                    </Text>
                  </View>
                ) : null}

                {/* Footer row with Due Date & Instance ID if available */}
                {(plannedDateFormatted || shortInstanceId) ? (
                  <View
                    style={[
                      styles.taskHeroFooter,
                      { borderTopColor: isDark ? '#222222' : '#f1f5f9' },
                    ]}
                  >
                    {shortInstanceId ? (
                      <View style={styles.taskHeroMetaItem}>
                        <Feather name="hash" size={12} color={theme.textMuted} />
                        <Text style={[styles.taskHeroMetaLabel, { color: theme.textMuted }]}>
                          ID:
                        </Text>
                        <Text style={[styles.taskHeroMetaValue, { color: theme.text }]}>
                          {shortInstanceId}
                        </Text>
                      </View>
                    ) : null}

                    {plannedDateFormatted ? (
                      <View style={styles.taskHeroMetaItem}>
                        <Feather name="calendar" size={12} color={Brand.orange} />
                        <Text style={[styles.taskHeroMetaLabel, { color: theme.textMuted }]}>
                          Due:
                        </Text>
                        <Text style={[styles.taskHeroMetaValue, { color: theme.text }]}>
                          {plannedDateFormatted}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>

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

              {/* Instruction / Step How */}
              {stepHow ? (
                <View
                  style={[
                    styles.instructionCard,
                    {
                      backgroundColor: isDark ? '#141414' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.cardHeaderRow}>
                    <Feather name="info" size={13} color={Brand.orange} />
                    <Text style={[styles.cardHeaderLabel, { color: Brand.orange }]}>
                      INSTRUCTIONS
                    </Text>
                  </View>
                  <Text style={[styles.instructionText, { color: theme.text }]}>
                    {stepHow}
                  </Text>
                </View>
              ) : null}

              {/* Workflow Details (Header fields filtered by showInList !== false && show !== false) */}
              {workflowHeaderDetails.length > 0 ? (
                <View style={styles.workflowSection}>
                  <Text style={[styles.sectionHeaderLabel, { color: theme.textMuted }]}>
                    WORKFLOW DETAILS
                  </Text>
                  <View style={styles.detailsGrid}>
                    {workflowHeaderDetails.map((detail) => (
                      <View key={detail.key} style={styles.detailItem}>
                        <Text style={[styles.detailLabel, { color: theme.textMuted }]} numberOfLines={1}>
                          {detail.label.toUpperCase()}
                        </Text>
                        {detail.isEmployee && detail.value !== '-' ? (
                          <View
                            style={[
                              styles.pillBadge,
                              {
                                backgroundColor: isDark
                                  ? 'rgba(99, 102, 241, 0.16)'
                                  : '#eef2ff',
                              },
                            ]}
                          >
                            <Feather
                              name="user"
                              size={11}
                              color={isDark ? '#a5b4fc' : '#4f46e5'}
                            />
                            <Text
                              style={[
                                styles.pillBadgeText,
                                { color: isDark ? '#a5b4fc' : '#4338ca' },
                              ]}
                              numberOfLines={1}
                            >
                              {detail.value}
                            </Text>
                          </View>
                        ) : detail.isClient && detail.value !== '-' ? (
                          <View
                            style={[
                              styles.pillBadge,
                              {
                                backgroundColor: isDark
                                  ? 'rgba(16, 185, 129, 0.16)'
                                  : '#ecfdf5',
                              },
                            ]}
                          >
                            <Feather
                              name="briefcase"
                              size={11}
                              color={isDark ? '#6ee7b7' : '#059669'}
                            />
                            <Text
                              style={[
                                styles.pillBadgeText,
                                { color: isDark ? '#6ee7b7' : '#047857' },
                              ]}
                              numberOfLines={1}
                            >
                              {detail.value}
                            </Text>
                          </View>
                        ) : detail.isDepartment && detail.value !== '-' ? (
                          <View
                            style={[
                              styles.pillBadge,
                              {
                                backgroundColor: isDark
                                  ? 'rgba(139, 92, 246, 0.16)'
                                  : '#f5f3ff',
                              },
                            ]}
                          >
                            <Feather
                              name="layers"
                              size={11}
                              color={isDark ? '#c4b5fd' : '#7c3aed'}
                            />
                            <Text
                              style={[
                                styles.pillBadgeText,
                                { color: isDark ? '#c4b5fd' : '#6d28d9' },
                              ]}
                              numberOfLines={1}
                            >
                              {detail.value}
                            </Text>
                          </View>
                        ) : (
                          <Text
                            style={[styles.detailValue, { color: theme.text }]}
                            numberOfLines={1}
                          >
                            {detail.value}
                          </Text>
                        )}
                      </View>
                    ))}
                  </View>
                </View>
              ) : contextInfo ? (
                <View
                  style={[
                    styles.contextCard,
                    {
                      backgroundColor: isDark ? '#141414' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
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
                </View>
              ) : null}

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
              <View
                style={styles.fieldsContainer}
                onLayout={(e) => {
                  fieldsContainerYRef.current = e.nativeEvent.layout.y;
                }}
              >
                {visibleFields.map((field) => (
                  <View
                    key={field.key}
                    style={styles.fieldItem}
                    onLayout={(e) => {
                      fieldOffsetsRef.current[field.key] = e.nativeEvent.layout.y;
                    }}
                  >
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
        </KeyboardAvoidingView>

        {/* Option Picker Overlay (for Employee, Client, Department, Dropdown) */}
        {activePickerField ? (
          <View
            style={[
              StyleSheet.absoluteFill,
              styles.pickerOverlay,
              { zIndex: 9998, elevation: 9998 },
            ]}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => setActivePickerField(null)}
            />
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
                <TouchableOpacity
                  onPress={() => setActivePickerField(null)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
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

              <ScrollView style={{ maxHeight: 350 }} keyboardShouldPersistTaps="handled">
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
        ) : null}

        {/* Date Picker Overlay (Sheet with interactive calendar grid, quick presets & direct input) */}
        {activeDateField ? (
          <View
            style={[
              StyleSheet.absoluteFill,
              styles.pickerOverlay,
              { zIndex: 9999, elevation: 9999 },
            ]}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => setActiveDateField(null)}
            />
            <View
              style={[
                styles.pickerSheet,
                styles.datePickerSheet,
                { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
              ]}
            >
              <ScrollView
                showsVerticalScrollIndicator={false}
                bounces={false}
                contentContainerStyle={styles.datePickerScrollContent}
              >
                {/* Header */}
                <View style={styles.pickerSheetHeader}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Feather name="calendar" size={16} color={Brand.orange} />
                      <Text
                        style={[styles.pickerSheetTitle, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {activeDateLabel ? `Select ${activeDateLabel}` : 'Select Date'}
                      </Text>
                    </View>
                    <Text style={[styles.dateSelectedSubtitle, { color: Brand.orange }]}>
                      {readableSelectedDate}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setActiveDateField(null)}
                    style={styles.sheetCloseBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="x" size={20} color={theme.text} />
                  </TouchableOpacity>
                </View>

                {/* Month & Year Navigation Header */}
                <View
                  style={[
                    styles.calNavRow,
                    {
                      backgroundColor: isDark ? '#262626' : '#f8fafc',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.calNavArrow}
                    onPress={handlePrevMonth}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="chevron-left" size={20} color={theme.text} />
                  </TouchableOpacity>

                  <View style={styles.calMonthYearContainer}>
                    <Text style={[styles.calMonthYearText, { color: theme.text }]}>
                      {MONTH_NAMES[calMonth]} {calYear}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.calNavArrow}
                    onPress={handleNextMonth}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="chevron-right" size={20} color={theme.text} />
                  </TouchableOpacity>
                </View>

                {/* Days of Week Header */}
                <View style={styles.weekdayRow}>
                  {WEEKDAY_NAMES.map((name, i) => (
                    <Text
                      key={name}
                      style={[
                        styles.weekdayText,
                        {
                          color: i === 0 || i === 6 ? '#ef4444' : theme.textMuted,
                        },
                      ]}
                    >
                      {name}
                    </Text>
                  ))}
                </View>

                {/* Calendar Days Grid */}
                <View style={styles.calGrid}>
                  {calendarDays.map((day, idx) => {
                    if (day === null) {
                      return <View key={`empty-${idx}`} style={styles.calDayCell} />;
                    }

                    const mStr = String(calMonth + 1).padStart(2, '0');
                    const dStr = String(day).padStart(2, '0');
                    const fullDateStr = `${calYear}-${mStr}-${dStr}`;
                    const isSelected = fullDateStr === tempDateStr;
                    const isToday = fullDateStr === todayStr;
                    const isWeekendOrHoliday = isHolidayOrWeekend(fullDateStr, dbHolidays);

                    return (
                      <TouchableOpacity
                        key={`day-${day}`}
                        style={[
                          styles.calDayCell,
                          styles.calDayBtn,
                          isSelected && {
                            backgroundColor: Brand.orange,
                            borderRadius: 20,
                          },
                          !isSelected && isToday && {
                            borderWidth: 1.5,
                            borderColor: Brand.orange,
                            borderRadius: 20,
                          },
                        ]}
                        onPress={() => handleSelectDay(day)}
                        activeOpacity={0.6}
                      >
                        <Text
                          style={[
                            styles.calDayText,
                            {
                              color: isSelected
                                ? '#ffffff'
                                : isToday
                                ? Brand.orange
                                : isWeekendOrHoliday
                                ? '#f87171'
                                : theme.text,
                              fontWeight: isSelected || isToday ? '700' : '500',
                            },
                          ]}
                        >
                          {day}
                        </Text>
                        {isWeekendOrHoliday && !isSelected && (
                          <View style={styles.holidayDot} />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Quick Presets Chips */}
                <View style={styles.quickPresetsContainer}>
                  <Text style={[styles.presetsTitle, { color: theme.textMuted }]}>
                    QUICK SHORTCUTS:
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.quickChipsScroll}
                  >
                    <TouchableOpacity
                      style={[styles.quickChip, { borderColor: theme.border }]}
                      onPress={() => {
                        const now = new Date();
                        setCalYear(now.getFullYear());
                        setCalMonth(now.getMonth());
                        setTempDateStr(formatDateLocal(now));
                      }}
                    >
                      <Text style={[styles.quickChipText, { color: theme.text }]}>Today</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.quickChip, { borderColor: theme.border }]}
                      onPress={() => {
                        const tom = new Date();
                        tom.setDate(tom.getDate() + 1);
                        setCalYear(tom.getFullYear());
                        setCalMonth(tom.getMonth());
                        setTempDateStr(formatDateLocal(tom));
                      }}
                    >
                      <Text style={[styles.quickChipText, { color: theme.text }]}>Tomorrow</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.quickChip, { borderColor: theme.border }]}
                      onPress={() => {
                        const d = new Date();
                        d.setDate(d.getDate() + 3);
                        setCalYear(d.getFullYear());
                        setCalMonth(d.getMonth());
                        setTempDateStr(formatDateLocal(d));
                      }}
                    >
                      <Text style={[styles.quickChipText, { color: theme.text }]}>+3 Days</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.quickChip, { borderColor: theme.border }]}
                      onPress={() => {
                        const d = new Date();
                        d.setDate(d.getDate() + 7);
                        setCalYear(d.getFullYear());
                        setCalMonth(d.getMonth());
                        setTempDateStr(formatDateLocal(d));
                      }}
                    >
                      <Text style={[styles.quickChipText, { color: theme.text }]}>+7 Days</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.quickChip, { borderColor: theme.border }]}
                      onPress={() => {
                        const prev = getPreviousWorkingDay(new Date(), dbHolidays);
                        const parts = prev.split('-');
                        if (parts.length >= 3) {
                          setCalYear(parseInt(parts[0], 10));
                          setCalMonth(parseInt(parts[1], 10) - 1);
                        }
                        setTempDateStr(prev);
                      }}
                    >
                      <Text style={[styles.quickChipText, { color: theme.text }]}>
                        Prev Working Day
                      </Text>
                    </TouchableOpacity>
                  </ScrollView>
                </View>

                {/* Manual Input Row */}
                <View
                  style={[
                    styles.manualDateBox,
                    {
                      backgroundColor: isDark ? '#262626' : '#f8fafc',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="calendar" size={15} color={Brand.orange} />
                  <TextInput
                    value={tempDateStr}
                    onChangeText={setTempDateStr}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.manualDateInput, { color: theme.text }]}
                  />
                  {tempDateStr ? (
                    <TouchableOpacity onPress={() => setTempDateStr('')}>
                      <Feather name="x-circle" size={16} color={theme.textMuted} />
                    </TouchableOpacity>
                  ) : null}
                </View>

                {/* Action Buttons Row */}
                <View style={styles.dateActionRow}>
                  <TouchableOpacity
                    style={[
                      styles.dateCancelBtn,
                      { borderColor: isDark ? '#333333' : '#cbd5e1' },
                    ]}
                    onPress={() => setActiveDateField(null)}
                  >
                    <Text style={[styles.dateCancelBtnText, { color: theme.text }]}>
                      Cancel
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.confirmBtn, { backgroundColor: Brand.orange, flex: 1 }]}
                    onPress={() => activeDateField && handleDateSelect(activeDateField, tempDateStr)}
                  >
                    <Feather name="check" size={16} color="#ffffff" />
                    <Text style={styles.confirmText}>Apply Date</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </View>
        ) : null}

        {/* HTML Document Preview Viewer Overlay */}
        {previewOpen && (
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: isDark ? '#000000' : '#ffffff', zIndex: 10000, elevation: 10000 },
            ]}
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
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <TouchableOpacity
                    onPress={handleDownloadPreviewHtml}
                    style={styles.closeBtn}
                    accessibilityLabel="Download Document"
                  >
                    <Feather name="download" size={20} color={theme.text} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setPreviewOpen(false)} style={styles.closeBtn}>
                    <Feather name="x" size={20} color={theme.text} />
                  </TouchableOpacity>
                </View>
              </View>

              <WebView
                originWhitelist={['*']}
                source={{ html: previewHtml }}
                style={{ flex: 1 }}
              />
            </SafeAreaView>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalSafeArea: {
    flex: 1,
  },
  headerBar: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 20,
  },
  headerTitleContainer: {
    flex: 1,
    marginHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerModalTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  stepBadge: {
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    maxWidth: 120,
  },
  stepBadgeText: {
    color: Brand.orange,
    fontSize: 10,
    fontWeight: '800',
  },
  workflowSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },
  taskHeroCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  taskHeroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  taskHeroBadge: {
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  taskHeroBadgeText: {
    color: Brand.orange,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  taskHeroWorkflowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  taskHeroWorkflowText: {
    fontSize: 12,
    fontWeight: '600',
  },
  taskHeroTitle: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  taskHeroWhatContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.15)',
  },
  taskHeroWhatLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  taskHeroWhatText: {
    fontSize: 13,
    lineHeight: 18,
  },
  taskHeroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  taskHeroMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  taskHeroMetaLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  taskHeroMetaValue: {
    fontSize: 11,
    fontWeight: '700',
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
    paddingBottom: 40,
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
  instructionCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderLeftColor: Brand.orange,
    padding: 14,
    marginBottom: 16,
  },
  workflowSection: {
    marginBottom: 18,
  },
  sectionHeaderLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 12,
    columnGap: 16,
    paddingVertical: 2,
  },
  detailItem: {
    width: '46%',
    minWidth: 120,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
    alignSelf: 'flex-start',
    marginTop: 2,
    maxWidth: '100%',
  },
  pillBadgeText: {
    fontSize: 11,
    fontWeight: '700',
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
  datePickerSheet: {
    maxHeight: '92%',
    paddingBottom: 24,
  },
  datePickerScrollContent: {
    paddingBottom: 10,
  },
  dateSelectedSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  sheetCloseBtn: {
    padding: 6,
    borderRadius: 18,
  },
  calNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  calNavArrow: {
    padding: 6,
    borderRadius: 8,
  },
  calMonthYearContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  calMonthYearText: {
    fontSize: 15,
    fontWeight: '700',
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekdayText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 14,
  },
  calDayCell: {
    width: '14.28%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  calDayBtn: {
    marginVertical: 2,
  },
  calDayText: {
    fontSize: 13,
  },
  holidayDot: {
    position: 'absolute',
    bottom: 3,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#ef4444',
  },
  quickPresetsContainer: {
    marginBottom: 14,
  },
  presetsTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  quickChipsScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  manualDateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  manualDateInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  dateActionRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  dateCancelBtn: {
    height: 42,
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
