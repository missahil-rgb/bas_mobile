// Breadcrumb: bas_mobile/src/components/admin/memo/AdminMemoFormModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  Keyboard,
  KeyboardAvoidingView,
  Animated,
  FlatList,
  Image,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { Calendar } from '../../common';
import { FileAttachment } from '../../../utils/uploadHelper';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminMemoClientOption,
  AdminMemoDepartmentOption,
  AdminMemoEmployeeOption,
  AdminMemoRecord,
  AdminWorkTypeOption,
  adminMemoService,
  getMemoPersonName,
} from './adminMemoService';

export interface AdminMemoFormModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  editorName?: string;
  clients: AdminMemoClientOption[];
  employees: AdminMemoEmployeeOption[];
  departments: AdminMemoDepartmentOption[];
  workTypes: AdminWorkTypeOption[];
  initialData?: AdminMemoRecord | null;
  onSaved: (saved: AdminMemoRecord) => void;
}

type PickerKind =
  | 'client'
  | 'workType'
  | 'priority'
  | 'paymentMode'
  | 'primary'
  | 'secondary'
  | 'crm'
  | 'pc'
  | 'department'
  | null;

interface PickerItem {
  value: string;
  label: string;
  subtitle?: string;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const PRIORITY_ITEMS: PickerItem[] = [
  { value: 'HIGH', label: 'High Priority' },
  { value: 'MEDIUM', label: 'Medium Priority' },
  { value: 'LOW', label: 'Low Priority' },
];

const PAYMENT_ITEMS: PickerItem[] = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'NEFT', label: 'NEFT / UPI' },
  { value: 'PENDING', label: 'Pending' },
];

const toYmd = (val?: string | null): string => {
  if (!val) return '';
  if (DATE_RE.test(val.trim())) return val.trim();
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

const ymdToUtcIso = (ymd: string): string => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toISOString();
};

const clientLabel = (c?: AdminMemoClientOption | null): string => {
  if (!c) return '';
  const full = `${c.firstName || ''} ${c.lastName || ''}`.trim();
  return full || c.companyName || c.displayId || 'Client';
};

export const AdminMemoFormModal: React.FC<AdminMemoFormModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  editorName = 'Admin',
  clients,
  employees,
  departments,
  workTypes,
  initialData,
  onSaved,
}) => {
  const { isDark } = useTheme();
  const isEditing = Boolean(initialData?.id);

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

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pickerKind, setPickerKind] = useState<PickerKind>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);

  // Form states matching MemoModal.tsx
  const [clientId, setClientId] = useState('');
  const [clientName, setClientName] = useState('');
  const [firmName, setFirmName] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [fileNo, setFileNo] = useState('');
  const [workType, setWorkType] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [primaryInChargeId, setPrimaryInChargeId] = useState('');
  const [secondaryInChargeId, setSecondaryInChargeId] = useState('');
  const [assignedCrmId, setAssignedCrmId] = useState('');
  const [assignedPcId, setAssignedPcId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [tentativeFees, setTentativeFees] = useState('');
  const [advance, setAdvance] = useState('');
  const [paymentMode, setPaymentMode] = useState('CASH');
  const [specialNotes, setSpecialNotes] = useState('');
  const [editRemark, setEditRemark] = useState('');
  const [existingAttachments, setExistingAttachments] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<FileAttachment[]>([]);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    setPickerKind(null);
    setPickerSearch('');
    setShowCalendar(false);
    setSelectedFiles([]);
    setEditRemark('');

    if (initialData) {
      const c = clients.find((item) => item.id === initialData.clientId);
      setClientId(initialData.clientId || '');
      setClientName(
        initialData.clientName || (c ? clientLabel(c) : '')
      );
      setFirmName(initialData.firmName || c?.companyName || '');
      setClientContact(
        initialData.clientContact ||
        c?.phoneNumber ||
        c?.emailId ||
        initialData.client?.phoneNumber ||
        ''
      );
      setFileNo(initialData.fileNo || c?.fileNo || initialData.client?.fileNo || '');
      setWorkType(initialData.workType || '');
      setPriority(initialData.priority || 'MEDIUM');
      setDueDate(toYmd(initialData.dueDate));
      setDescription(initialData.description || '');
      setPrimaryInChargeId(initialData.primaryInChargeId || '');
      setSecondaryInChargeId(initialData.secondaryInChargeId || '');
      setAssignedCrmId(initialData.assignedCrmId || '');
      setAssignedPcId(initialData.assignedPcId || '');
      setDepartmentId(initialData.departmentId || '');
      setTentativeFees(
        initialData.tentativeFees ? String(initialData.tentativeFees) : ''
      );
      setAdvance(initialData.advance ? String(initialData.advance) : '');
      setPaymentMode(initialData.paymentMode || 'CASH');
      setSpecialNotes(initialData.specialNotes || '');
      setExistingAttachments(
        Array.isArray(initialData.attachments) ? initialData.attachments : []
      );
    } else {
      setClientId('');
      setClientName('');
      setFirmName('');
      setClientContact('');
      setFileNo('');
      setWorkType('');
      setPriority('MEDIUM');
      setDueDate('');
      setDescription('');
      setPrimaryInChargeId('');
      setSecondaryInChargeId('');
      setAssignedCrmId('');
      setAssignedPcId('');
      setDepartmentId('');
      setTentativeFees('');
      setAdvance('');
      setPaymentMode('CASH');
      setSpecialNotes('');
      setExistingAttachments([]);
    }
  }, [visible, initialData, clients]);

  const pickerItems = useMemo<PickerItem[]>(() => {
    const q = pickerSearch.trim().toLowerCase();
    let list: PickerItem[] = [];

    if (pickerKind === 'client') {
      list = clients
        .map((c) => ({
          value: c.id,
          label: clientLabel(c),
          subtitle: [c.displayId, c.companyName, c.phoneNumber]
            .filter(Boolean)
            .join(' • '),
        }))
        .sort((a, b) => a.label.localeCompare(b.label));
    } else if (pickerKind === 'workType') {
      list = workTypes
        .filter((w) => w.isActive !== false)
        .map((w) => ({ value: w.name, label: w.name }))
        .sort((a, b) => a.label.localeCompare(b.label));
    } else if (pickerKind === 'priority') {
      list = PRIORITY_ITEMS;
    } else if (pickerKind === 'paymentMode') {
      list = PAYMENT_ITEMS;
    } else if (pickerKind === 'department') {
      list = departments
        .map((d) => ({ value: d.id, label: d.name }))
        .sort((a, b) => a.label.localeCompare(b.label));
    } else if (
      pickerKind === 'primary' ||
      pickerKind === 'secondary' ||
      pickerKind === 'crm' ||
      pickerKind === 'pc'
    ) {
      list = employees
        .map((e) => ({
          value: e.id,
          label: getMemoPersonName(e) || 'Staff',
          subtitle: e.designation || '',
        }))
        .sort((a, b) => a.label.localeCompare(b.label));
      if (pickerKind !== 'primary') {
        list.unshift({ value: '', label: 'None (Unassigned)' });
      }
    }

    if (!q) return list;
    return list.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        (i.subtitle || '').toLowerCase().includes(q)
    );
  }, [pickerKind, pickerSearch, clients, workTypes, departments, employees]);

  const handleSelectPicker = (item: PickerItem) => {
    hapticFeedback.selection();
    if (pickerKind === 'client') {
      const c = clients.find((x) => x.id === item.value);
      setClientId(item.value);
      setClientName(item.label);
      setFirmName(c?.companyName || '');
      setClientContact(c?.phoneNumber || c?.emailId || 'N/A');
      setFileNo(c?.fileNo || '');
    } else if (pickerKind === 'workType') {
      setWorkType(item.value);
    } else if (pickerKind === 'priority') {
      setPriority(item.value);
    } else if (pickerKind === 'paymentMode') {
      setPaymentMode(item.value);
    } else if (pickerKind === 'department') {
      setDepartmentId(item.value);
    } else if (pickerKind === 'primary') {
      setPrimaryInChargeId(item.value);
    } else if (pickerKind === 'secondary') {
      setSecondaryInChargeId(item.value);
    } else if (pickerKind === 'crm') {
      setAssignedCrmId(item.value);
    } else if (pickerKind === 'pc') {
      setAssignedPcId(item.value);
    }
    setPickerKind(null);
    setPickerSearch('');
  };

  const normalizeImageName = (rawName: string, uri: string): string => {
    const clean = rawName.trim() || `photo_${Date.now()}.jpg`;
    const dot = clean.lastIndexOf('.');
    const stem = dot > 0 ? clean.slice(0, dot) : clean;
    const ext = dot > 0 ? clean.slice(dot).toLowerCase() : '';
    if (ext === '.heic' || ext === '.heif' || !ext) {
      const uriClean = uri.split('?')[0].split('#')[0];
      const uriDot = uriClean.lastIndexOf('.');
      const uriExt = uriDot > 0 ? uriClean.slice(uriDot).toLowerCase() : '';
      return `${stem}${uriExt === '.png' || uriExt === '.webp' ? uriExt : '.jpg'}`;
    }
    return clean;
  };

  const handlePickFiles = async () => {
    hapticFeedback.selection();
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets) return;
      const mapped: FileAttachment[] = result.assets.map((a) => ({
        uri: a.uri,
        name: a.name || `doc-${Date.now()}`,
        type: a.mimeType || 'application/octet-stream',
        size: a.size,
      }));
      setSelectedFiles((prev) => [...prev, ...mapped]);
    } catch {
      setErrorMsg('Unable to open document picker.');
    }
  };

  const handlePickPhotos = async () => {
    hapticFeedback.selection();
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 10,
        orderedSelection: true,
        allowsEditing: false,
        quality: 0.9,
        preferredAssetRepresentationMode:
          ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
        shouldDownloadFromNetwork: true,
      });
      if (result.canceled || !result.assets) return;
      const mapped: FileAttachment[] = result.assets.map((a) => {
        const uriSeg = a.uri.split('?')[0].split('/').pop() || '';
        const name = normalizeImageName(
          a.fileName || uriSeg || `photo_${Date.now()}.jpg`,
          a.uri
        );
        const safeMime =
          a.mimeType && !/image\/(heic|heif)/i.test(a.mimeType)
            ? a.mimeType
            : 'image/jpeg';
        return {
          uri: a.uri,
          name,
          type: safeMime,
          size: a.fileSize,
        };
      });
      setSelectedFiles((prev) => [...prev, ...mapped]);
    } catch {
      setErrorMsg('Unable to open photo library.');
    }
  };

  const resolveEmpLabel = (id: string) => {
    if (!id) return '';
    const match = employees.find((e) => e.id === id);
    return match ? getMemoPersonName(match) : id;
  };

  const resolveDeptLabel = (id: string) => {
    if (!id) return '';
    const match = departments.find((d) => d.id === id);
    return match ? match.name : id;
  };

  const handleSubmit = async () => {
    setErrorMsg(null);

    if (!clientId) {
      setErrorMsg('Please select a Client.');
      return;
    }
    if (!workType.trim()) {
      setErrorMsg('Please select a Work Type.');
      return;
    }
    if (!dueDate.trim() || !DATE_RE.test(dueDate.trim())) {
      setErrorMsg('Target Date is required (YYYY-MM-DD).');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('Work Description is required.');
      return;
    }
    if (!primaryInChargeId) {
      setErrorMsg('Please assign a Primary In-Charge.');
      return;
    }
    if (!departmentId) {
      setErrorMsg('Please select a Department.');
      return;
    }
    if (isEditing && !editRemark.trim()) {
      setErrorMsg('Updation Remark is mandatory when editing a memo.');
      return;
    }

    const payload: Record<string, any> = {
      clientId,
      clientName: clientName.trim(),
      firmName: firmName.trim(),
      clientContact: clientContact.trim(),
      fileNo: fileNo.trim(),
      workType: workType.trim(),
      priority,
      dueDate: ymdToUtcIso(dueDate.trim()),
      description: description.trim(),
      specialNotes: specialNotes.trim(),
      departmentId,
      primaryInChargeId,
      secondaryInChargeId: secondaryInChargeId || undefined,
      assignedCrmId: assignedCrmId || undefined,
      assignedPcId: assignedPcId || undefined,
      tentativeFees: tentativeFees ? Number(tentativeFees) || 0 : 0,
      advance: advance ? Number(advance) || 0 : 0,
      paymentMode,
      attachments: existingAttachments,
    };

    if (isEditing && initialData) {
      const changes: string[] = [];
      if (clientId !== initialData.clientId) changes.push('Client updated');
      if (workType.trim() !== (initialData.workType || '').trim()) {
        changes.push(`Work Type: '${initialData.workType}' → '${workType.trim()}'`);
      }
      if (priority !== (initialData.priority || 'MEDIUM')) {
        changes.push(`Priority: '${initialData.priority}' → '${priority}'`);
      }
      if (dueDate.trim() !== toYmd(initialData.dueDate)) {
        changes.push(`Target Date: '${toYmd(initialData.dueDate) || 'None'}' → '${dueDate.trim()}'`);
      }
      if (
        Number(tentativeFees || 0) !== Number(initialData.tentativeFees || 0)
      ) {
        changes.push(
          `Fees: ₹${Number(initialData.tentativeFees || 0)} → ₹${Number(
            tentativeFees || 0
          )}`
        );
      }
      if (Number(advance || 0) !== Number(initialData.advance || 0)) {
        changes.push(
          `Advance: ₹${Number(initialData.advance || 0)} → ₹${Number(
            advance || 0
          )}`
        );
      }
      if (primaryInChargeId !== initialData.primaryInChargeId) {
        changes.push('Primary In-Charge updated');
      }
      if (departmentId !== initialData.departmentId) {
        changes.push('Department updated');
      }
      if (description.trim() !== (initialData.description || '').trim()) {
        changes.push('Description updated');
      }
      if (selectedFiles.length > 0) {
        changes.push(`Added ${selectedFiles.length} attachment(s)`);
      }

      const timeNow = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const dateNow = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
      const summary =
        changes.length > 0 ? changes.join('; ') : 'General details updated';
      const editLog = `[Memo Edited] on ${dateNow} at ${timeNow} by ${editorName} | Remark: "${editRemark.trim()}" | Changes: ${summary}`;

      payload.systemNotes = initialData.systemNotes
        ? `${initialData.systemNotes}\n${editLog}`
        : editLog;
    }

    setSubmitting(true);
    try {
      const saved =
        isEditing && initialData?.id
          ? await adminMemoService.updateMemo(
            apiUrl,
            token,
            initialData.id,
            payload,
            selectedFiles
          )
          : await adminMemoService.createMemo(
            apiUrl,
            token,
            payload,
            selectedFiles
          );

      hapticFeedback.success();
      onSaved(saved);
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      setErrorMsg(err?.message || 'Failed to save work memo.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderSelect = (
    label: string,
    displayVal: string,
    placeholder: string,
    kind: PickerKind,
    required = false
  ) => (
    <View style={styles.fieldGroup}>
      <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
        {label}
        {required ? <Text style={styles.reqStar}> *</Text> : null}
      </Text>
      <TouchableOpacity
        onPress={() => {
          hapticFeedback.selection();
          setPickerSearch('');
          setPickerKind(kind);
        }}
        style={[
          styles.selectBtn,
          {
            backgroundColor: isDark ? '#141414' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <Text
          style={[
            styles.selectBtnText,
            {
              color: displayVal
                ? isDark
                  ? '#ffffff'
                  : '#0f172a'
                : isDark
                  ? '#525252'
                  : '#94a3b8',
            },
          ]}
          numberOfLines={1}
        >
          {displayVal || placeholder}
        </Text>
        <Feather
          name="chevron-down"
          size={15}
          color={isDark ? '#737373' : '#64748b'}
        />
      </TouchableOpacity>
    </View>
  );

  const pickerTitleMap: Record<Exclude<PickerKind, null>, string> = {
    client: 'Select Client',
    workType: 'Select Work Type',
    priority: 'Select Priority',
    paymentMode: 'Select Payment Mode',
    primary: 'Select Primary In-Charge',
    secondary: 'Select Secondary In-Charge',
    crm: 'Select Assigned CRM',
    pc: 'Select Assigned PC',
    department: 'Select Department',
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (showCalendar) {
          setShowCalendar(false);
        } else if (pickerKind) {
          setPickerKind(null);
        } else {
          closeWithAnimation();
        }
      }}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.flexSheet}
          >
            <View {...panResponder.panHandlers} style={styles.handleZone}>
              <View
                style={[
                  styles.handleBar,
                  { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
                ]}
              />
            </View>

            <View
              style={[
                styles.header,
                { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View style={styles.headerCol}>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {isEditing
                    ? `Update Memo ${initialData?.memoNo || ''}`
                    : 'Create New Work Memo'}
                </Text>
                <Text
                  style={[
                    styles.headerSub,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Assign client work, staff in-charge, fees & attachments
                </Text>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>
            </View>

            {errorMsg ? (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.14)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.35)'
                      : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-circle" size={14} color="#ef4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <ScrollView
              ref={scrollViewRef}
              onLayout={handleContainerLayout}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: 240 + androidPaddingBottom },
              ]}
            >
              <Text
                style={[
                  styles.sectionHeading,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                CLIENT INFORMATION
              </Text>

              {renderSelect(
                'Select Client',
                clientName,
                'Search & select client...',
                'client',
                true
              )}

              {clientId ? (
                <View
                  style={[
                    styles.clientPreviewBox,
                    {
                      backgroundColor: isDark ? '#141414' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.previewLine,
                      { color: isDark ? '#e5e5e5' : '#0f172a' },
                    ]}
                  >
                    Firm: {firmName || 'Individual / Direct'}
                  </Text>
                  <Text
                    style={[
                      styles.previewSub,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Contact: {clientContact || 'N/A'} • File:{' '}
                    {fileNo || '---'}
                  </Text>
                </View>
              ) : null}

              <Text
                style={[
                  styles.sectionHeading,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                WORK DETAILS
              </Text>

              <View style={styles.rowTwo}>
                <View style={styles.halfCol}>
                  {renderSelect(
                    'Work Type',
                    workType,
                    'Select work type',
                    'workType',
                    true
                  )}
                </View>
                <View style={styles.halfCol}>
                  {renderSelect(
                    'Priority',
                    priority,
                    'MEDIUM',
                    'priority'
                  )}
                </View>
              </View>

              <View
                style={styles.fieldGroup}
                onLayout={(e) => registerFieldY('dueDate', e.nativeEvent.layout.y)}
              >
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Target Date (YYYY-MM-DD)<Text style={styles.reqStar}> *</Text>
                </Text>
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={() => {
                    Keyboard.dismiss();
                    hapticFeedback.selection();
                    setShowCalendar(true);
                  }}
                  style={[
                    styles.selectBtn,
                    {
                      backgroundColor: isDark ? '#141414' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="calendar"
                    size={15}
                    color={dueDate ? Brand.orange : isDark ? '#737373' : '#64748b'}
                  />
                  <Text
                    style={[
                      styles.selectBtnText,
                      {
                        color: dueDate
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                            ? '#525252'
                            : '#94a3b8',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {dueDate || 'Select Target Date (YYYY-MM-DD)'}
                  </Text>
                  {dueDate ? (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        hapticFeedback.selection();
                        setDueDate('');
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Feather
                        name="x"
                        size={14}
                        color={isDark ? '#737373' : '#64748b'}
                      />
                    </TouchableOpacity>
                  ) : (
                    <Feather
                      name="chevron-down"
                      size={15}
                      color={isDark ? '#737373' : '#64748b'}
                    />
                  )}
                </TouchableOpacity>
              </View>

              <View
                style={styles.fieldGroup}
                onLayout={(e) =>
                  registerFieldY('description', e.nativeEvent.layout.y)
                }
              >
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Work Description<Text style={styles.reqStar}> *</Text>
                </Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  onFocus={() => handleFieldFocus('description')}
                  placeholder="Detailed scope of work..."
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  multiline
                  textAlignVertical="top"
                  style={[
                    styles.textarea,
                    {
                      backgroundColor: isDark ? '#141414' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                />
              </View>

              <Text
                style={[
                  styles.sectionHeading,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                STAFF ALLOCATION
              </Text>

              <View style={styles.rowTwo}>
                <View style={styles.halfCol}>
                  {renderSelect(
                    'Primary In-Charge',
                    resolveEmpLabel(primaryInChargeId),
                    'Assign staff',
                    'primary',
                    true
                  )}
                </View>
                <View style={styles.halfCol}>
                  {renderSelect(
                    'Department',
                    resolveDeptLabel(departmentId),
                    'Select department',
                    'department',
                    true
                  )}
                </View>
              </View>

              <View style={styles.rowTwo}>
                <View style={styles.halfCol}>
                  {renderSelect(
                    'Secondary In-Charge',
                    resolveEmpLabel(secondaryInChargeId),
                    'Optional',
                    'secondary'
                  )}
                </View>
                <View style={styles.halfCol}>
                  {renderSelect(
                    'Assigned CRM',
                    resolveEmpLabel(assignedCrmId),
                    'Optional',
                    'crm'
                  )}
                </View>
              </View>

              {renderSelect(
                'Assigned PC',
                resolveEmpLabel(assignedPcId),
                'Optional',
                'pc'
              )}

              <Text
                style={[
                  styles.sectionHeading,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                FEES & NOTES
              </Text>

              <View style={styles.rowTwo}>
                <View
                  style={[styles.halfCol, styles.fieldGroup]}
                  onLayout={(e) => registerFieldY('fees', e.nativeEvent.layout.y)}
                >
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Tentative Fees (₹)
                  </Text>
                  <TextInput
                    value={tentativeFees}
                    onChangeText={setTentativeFees}
                    onFocus={() => handleFieldFocus('fees')}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    style={[
                      styles.input,
                      {
                        backgroundColor: isDark ? '#141414' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                        color: isDark ? '#ffffff' : '#0f172a',
                      },
                    ]}
                  />
                </View>

                <View
                  style={[styles.halfCol, styles.fieldGroup]}
                  onLayout={(e) => registerFieldY('advance', e.nativeEvent.layout.y)}
                >
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Advance (₹)
                  </Text>
                  <TextInput
                    value={advance}
                    onChangeText={setAdvance}
                    onFocus={() => handleFieldFocus('advance')}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    style={[
                      styles.input,
                      {
                        backgroundColor: isDark ? '#141414' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                        color: isDark ? '#ffffff' : '#0f172a',
                      },
                    ]}
                  />
                </View>
              </View>

              {renderSelect(
                'Payment Mode',
                paymentMode,
                'CASH',
                'paymentMode'
              )}

              <View
                style={styles.fieldGroup}
                onLayout={(e) =>
                  registerFieldY('specialNotes', e.nativeEvent.layout.y)
                }
              >
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Special Instructions
                </Text>
                <TextInput
                  value={specialNotes}
                  onChangeText={setSpecialNotes}
                  onFocus={() => {
                    handleFieldFocus('specialNotes');
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 120);
                  }}
                  placeholder="Any specific client instructions..."
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  style={[
                    styles.input,
                    {
                      backgroundColor: isDark ? '#141414' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                />
              </View>

              {/* Attachments */}
              <View style={styles.fieldGroup}>
                <View style={styles.attachHeader}>
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#d4d4d4' : '#334155', marginBottom: 0 },
                    ]}
                  >
                    Attachments ({existingAttachments.length + selectedFiles.length})
                  </Text>
                  <View style={styles.attachActionsRow}>
                    <TouchableOpacity
                      onPress={handlePickPhotos}
                      style={[
                        styles.addPhotoBtn,
                        {
                          backgroundColor: isDark
                            ? primaryAlpha(0.14)
                            : Brand.orangeBg,
                          borderColor: isDark
                            ? primaryAlpha(0.35)
                            : '#fed7aa',
                        },
                      ]}
                      activeOpacity={0.8}
                    >
                      <Feather name="image" size={12} color={Brand.orange} />
                      <Text
                        style={[styles.addFileBtnText, { color: Brand.orange }]}
                      >
                        Photo
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={handlePickFiles}
                      style={styles.addFileBtn}
                      activeOpacity={0.8}
                    >
                      <Feather name="paperclip" size={12} color="#ffffff" />
                      <Text style={styles.addFileBtnText}>Document</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {existingAttachments.map((att, idx) => (
                  <View
                    key={`exist-${idx}`}
                    style={[
                      styles.fileRow,
                      {
                        backgroundColor: isDark ? '#141414' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather name="file" size={13} color="#3b82f6" />
                    <Text
                      style={[
                        styles.fileName,
                        { color: isDark ? '#e5e5e5' : '#334155' },
                      ]}
                      numberOfLines={1}
                    >
                      {att.split('/').pop() || att}
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        setExistingAttachments((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                    >
                      <Feather name="x" size={14} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                ))}

                {selectedFiles.map((f, idx) => {
                  const isImageFile =
                    String(f.type || '').toLowerCase().startsWith('image/') ||
                    /\.(jpg|jpeg|png|gif|webp|bmp|heic)$/i.test(f.name || f.uri);
                  return (
                    <View
                      key={`new-${idx}`}
                      style={[
                        styles.fileRow,
                        {
                          backgroundColor: isDark ? '#141414' : Brand.orangeBg,
                          borderColor: isDark ? '#262626' : '#fed7aa',
                        },
                      ]}
                    >
                      {isImageFile ? (
                        <Image
                          source={{ uri: f.uri }}
                          style={styles.fileThumb}
                          resizeMode="cover"
                        />
                      ) : (
                        <Feather name="upload" size={13} color={Brand.orange} />
                      )}
                      <Text
                        style={[
                          styles.fileName,
                          { color: isDark ? '#e5e5e5' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {f.name}
                      </Text>
                      <TouchableOpacity
                        onPress={() =>
                          setSelectedFiles((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                      >
                        <Feather name="x" size={14} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>

              {/* Mandatory Edit Remark matching MemoModal.tsx */}
              {isEditing ? (
                <View
                  style={styles.fieldGroup}
                  onLayout={(e) =>
                    registerFieldY('editRemark', e.nativeEvent.layout.y)
                  }
                >
                  <Text style={[styles.label, { color: '#f59e0b' }]}>
                    Updation Remark (Mandatory)<Text style={styles.reqStar}> *</Text>
                  </Text>
                  <TextInput
                    value={editRemark}
                    onChangeText={setEditRemark}
                    onFocus={() => {
                      handleFieldFocus('editRemark');
                      setTimeout(() => {
                        scrollViewRef.current?.scrollToEnd({ animated: true });
                      }, 120);
                    }}
                    placeholder="Reason for modifying this work memo..."
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    style={[
                      styles.input,
                      {
                        backgroundColor: isDark
                          ? 'rgba(245, 158, 11, 0.08)'
                          : '#fffbeb',
                        borderColor: '#f59e0b',
                        color: isDark ? '#ffffff' : '#0f172a',
                      },
                    ]}
                  />
                </View>
              ) : null}
            </ScrollView>

            {/* Footer */}
            <View
              style={[
                styles.footer,
                {
                  backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                  borderTopColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onPress={closeWithAnimation}
                disabled={submitting}
              >
                <Text
                  style={[
                    styles.cancelBtnText,
                    { color: isDark ? '#e5e5e5' : '#475569' },
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  submitting && { opacity: 0.65 },
                ]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Feather name="save" size={15} color="#ffffff" />
                )}
                <Text style={styles.saveBtnText}>
                  {submitting
                    ? 'Saving...'
                    : isEditing
                      ? 'Save Changes'
                      : 'Create Memo'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* In-modal Searchable Selector Overlay */}
            {pickerKind ? (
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
                    onPress={() => setPickerKind(null)}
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
                    {pickerTitleMap[pickerKind]}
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
                      value={pickerSearch}
                      onChangeText={setPickerSearch}
                      placeholder="Search options..."
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      style={[
                        styles.pickerSearchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    />
                    {pickerSearch ? (
                      <TouchableOpacity onPress={() => setPickerSearch('')}>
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
                  data={pickerItems}
                  keyExtractor={(it, idx) => `${pickerKind}-${it.value}-${idx}`}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[
                        styles.pickerOptionRow,
                        { borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                      ]}
                      onPress={() => handleSelectPicker(item)}
                    >
                      <View style={styles.pickerOptionCol}>
                        <Text
                          style={[
                            styles.pickerOptionLabel,
                            { color: isDark ? '#f5f5f5' : '#0f172a' },
                          ]}
                        >
                          {item.label}
                        </Text>
                        {item.subtitle ? (
                          <Text
                            style={[
                              styles.pickerOptionSub,
                              { color: isDark ? '#a3a3a3' : '#64748b' },
                            ]}
                          >
                            {item.subtitle}
                          </Text>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  )}
                  ListEmptyComponent={
                    <View style={styles.pickerEmpty}>
                      <Text
                        style={[
                          styles.pickerEmptyText,
                          { color: isDark ? '#737373' : '#64748b' },
                        ]}
                      >
                        No options available.
                      </Text>
                    </View>
                  }
                />
              </View>
            ) : null}

            {/* Calendar Overlay for Target Date */}
            {showCalendar ? (
              <View style={styles.calOverlay}>
                <TouchableOpacity
                  style={styles.calBackdrop}
                  activeOpacity={1}
                  onPress={() => setShowCalendar(false)}
                />
                <View
                  style={[
                    styles.calCard,
                    { backgroundColor: isDark ? '#141414' : '#ffffff' },
                  ]}
                >
                  <Calendar
                    title="Select Target Date"
                    selectedDate={dueDate}
                    onSelectDate={(dateStr) => {
                      setDueDate(dateStr);
                      setShowCalendar(false);
                    }}
                    onClose={() => setShowCalendar(false)}
                  />
                </View>
              </View>
            ) : null}
          </KeyboardAvoidingView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
    height: '90%',
    overflow: 'hidden',
  },
  flexSheet: {
    flex: 1,
  },
  handleZone: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerCol: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 12,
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#ef4444',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 10,
    marginTop: 6,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 10,
  },
  halfCol: {
    flex: 1,
  },
  fieldGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
  },
  reqStar: {
    color: '#ef4444',
  },
  input: {
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
    fontWeight: '500',
  },
  textarea: {
    height: 86,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    fontWeight: '500',
  },
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 8,
  },
  selectBtnText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
  },
  clientPreviewBox: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 14,
  },
  previewLine: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  previewSub: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  attachHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  attachActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addPhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  addFileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Brand.orange,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addFileBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '700',
  },
  fileThumb: {
    width: 24,
    height: 24,
    borderRadius: 5,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 6,
  },
  fileName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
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
    fontSize: 14,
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
    gap: 8,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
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
    paddingHorizontal: 18,
    paddingVertical: 13,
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
  calOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    elevation: 24,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  calBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  calCard: {
    borderRadius: 18,
    padding: 12,
    overflow: 'hidden',
  },
});

