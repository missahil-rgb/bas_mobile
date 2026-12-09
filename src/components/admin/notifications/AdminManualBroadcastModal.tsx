// Breadcrumb: bas_mobile/src/components/admin/notifications/AdminManualBroadcastModal.tsx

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
  Animated,
  KeyboardAvoidingView,
  Share,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import {
  EmployeeOption,
  ClientOption,
  NotificationTemplate,
  adminNotificationControlService,
} from './adminNotificationControlService';
import { TemplateAttachment } from './AdminTemplateEditorModal';

interface ExtractedContact {
  value: string;
  type: 'PHONE' | 'EMAIL';
  variables?: Record<string, string>;
}

const AUDIENCE_TYPES = [
  { value: 'ALL_USERS', label: 'All System Users' },
  { value: 'ALL_EMPLOYEES', label: 'All Employees' },
  { value: 'ALL_CLIENTS', label: 'All Clients' },
  { value: 'EMPLOYEE', label: 'Specific Employee(s)' },
  { value: 'CLIENT', label: 'Specific Client(s)' },
  { value: 'CUSTOM_NUMBER', label: 'Single Custom Number(s)' },
  { value: 'CUSTOM_EMAIL', label: 'Single Custom Email(s)' },
  { value: 'BULK_CUSTOM_NUMBERS', label: 'Bulk CSV / Text Upload' },
];

export interface AdminManualBroadcastModalProps {
  visible: boolean;
  employees: EmployeeOption[];
  clients: ClientOption[];
  templates: NotificationTemplate[];
  apiUrl: string;
  token: string | null;
  onClose: () => void;
}

export const AdminManualBroadcastModal: React.FC<
  AdminManualBroadcastModalProps
> = ({ visible, employees, clients, templates, apiUrl, token, onClose }) => {
  const { isDark } = useTheme();

  const [targetType, setTargetType] = useState('EMPLOYEE');
  const [audiencePickerOpen, setAudiencePickerOpen] = useState(false);
  const [targetId, setTargetId] = useState('');
  const [targetIds, setTargetIds] = useState<string[]>([]);
  const [recipientSearch, setRecipientSearch] = useState('');
  const [recipientPickerOpen, setRecipientPickerOpen] = useState(false);

  const [extractedContacts, setExtractedContacts] = useState<
    ExtractedContact[]
  >([]);
  const [fileHeaders, setFileHeaders] = useState<string[]>([]);
  const [showContactsPreview, setShowContactsPreview] = useState(false);

  const [inApp, setInApp] = useState(true);
  const [email, setEmail] = useState(false);
  const [whatsapp, setWhatsapp] = useState(false);

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [waTemplateName, setWaTemplateName] = useState('');
  const [waPickerOpen, setWaPickerOpen] = useState(false);
  const [waTemplateVars, setWaTemplateVars] = useState<Record<string, string>>(
    {}
  );
  const [waHeaderMediaUrl, setWaHeaderMediaUrl] = useState('');
  const [attachments, setAttachments] = useState<TemplateAttachment[]>([]);

  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [reportDetails, setReportDetails] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const {
    keyboardHeight,
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  useEffect(() => {
    if (visible) {
      setError(null);
      setReportDetails(null);
      setProgress(null);
      setAudiencePickerOpen(false);
      setRecipientPickerOpen(false);
      setWaPickerOpen(false);
    }
  }, [visible]);

  const isOnlyWhatsapp = whatsapp && !email && !inApp;
  const whatsappTemplates = useMemo(
    () => templates.filter((t) => t.channel === 'WHATSAPP'),
    [templates]
  );

  const selectedWaTemplate = useMemo(
    () =>
      whatsappTemplates.find(
        (t) => (t.waTemplateName || t.code) === waTemplateName
      ) || null,
    [whatsappTemplates, waTemplateName]
  );

  const templateHeaderFormat = useMemo(() => {
    const att = selectedWaTemplate?.attachments as any;
    if (att?.format) return String(att.format).toUpperCase();
    if (att?.header?.format) return String(att.header.format).toUpperCase();
    return null;
  }, [selectedWaTemplate]);

  const activeWaVariables = useMemo(() => {
    if (!selectedWaTemplate) return [];
    const rawVars = (selectedWaTemplate as any).variables;
    if (Array.isArray(rawVars) && rawVars.length > 0) {
      return rawVars.map((v: any) =>
        typeof v === 'object' ? v.name || v.key || String(v) : String(v)
      );
    }
    return adminNotificationControlService.extractTemplateVariables([
      selectedWaTemplate.body || '',
    ]);
  }, [selectedWaTemplate]);

  const dynamicTags = useMemo(() => {
    if (targetType === 'BULK_CUSTOM_NUMBERS') {
      return fileHeaders.map((h) => ({
        value: `{{${h}}}`,
        label: `Col: ${h}`,
      }));
    }
    const base = [
      { value: '{{firstName}}', label: 'First Name' },
      { value: '{{lastName}}', label: 'Last Name' },
      { value: '{{phone}}', label: 'Phone' },
      { value: '{{email}}', label: 'Email' },
    ];
    if (['EMPLOYEE', 'ALL_EMPLOYEES'].includes(targetType)) {
      return [...base, { value: '{{designation}}', label: 'Designation' }];
    }
    if (['CLIENT', 'ALL_CLIENTS'].includes(targetType)) {
      return [...base, { value: '{{companyName}}', label: 'Company' }];
    }
    return base;
  }, [targetType, fileHeaders]);

  const recipientOptions = useMemo(() => {
    if (targetType === 'EMPLOYEE') {
      return employees.map((e) => ({ value: e.id, label: e.name }));
    }
    if (targetType === 'CLIENT') {
      return clients.map((c) => ({
        value: c.id,
        label: c.name || c.companyName || 'Client',
      }));
    }
    return [];
  }, [targetType, employees, clients]);

  const filteredRecipients = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    return recipientOptions.filter(
      (o) => !q || o.label.toLowerCase().includes(q)
    );
  }, [recipientOptions, recipientSearch]);

  const toggleRecipientId = (id: string) => {
    hapticFeedback.selection();
    setTargetIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleMediaUpload = async () => {
    if (!apiUrl || !token || uploading) return;
    try {
      const res = await DocumentPicker.getDocumentAsync({
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.length) return;
      setUploading(true);
      const uploadedItems: TemplateAttachment[] = [];
      for (const asset of res.assets) {
        const uploaded = await adminNotificationControlService.uploadFile(
          apiUrl,
          token,
          {
            uri: asset.uri,
            name: asset.name,
            type: asset.mimeType || 'application/octet-stream',
          }
        );
        uploadedItems.push({
          name: uploaded.name,
          url: uploaded.url,
          type: uploaded.type,
          size: uploaded.size,
        });
      }
      setAttachments((prev) => [...prev, ...uploadedItems]);
      hapticFeedback.success();
    } catch (err: any) {
      hapticFeedback.error();
      setError(err?.message || 'Media upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleBulkFilePick = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/plain', 'text/*'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.length) return;
      const uri = res.assets[0].uri;
      const text = await FileSystem.readAsStringAsync(uri);
      const parsedRows = text
        .split(/[\n\r]+/)
        .map((r) => r.split(',').map((c) => c.trim()))
        .filter((r) => r.length > 0 && r[0] !== '');

      if (parsedRows.length === 0) {
        setError('CSV / text file is empty.');
        return;
      }

      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const firstCell = parsedRows[0][0];
      const firstDigits = firstCell.replace(/\D/g, '');
      const firstIsData = emailRe.test(firstCell) || firstDigits.length >= 10;

      const headers = firstIsData
        ? parsedRows[0].slice(1).map((_, i) => `Column_${i + 2}`)
        : parsedRows[0].slice(1).map((h, i) => h.replace(/[{}]/g, '') || `Column_${i + 2}`);

      const startIdx = firstIsData ? 0 : 1;
      const contacts: ExtractedContact[] = [];

      for (let i = startIdx; i < parsedRows.length; i++) {
        const row = parsedRows[i];
        const val = row[0];
        if (!val) continue;
        const vars: Record<string, string> = {};
        headers.forEach((h, idx) => {
          const cell = row[idx + 1] || '';
          vars[h] = cell;
          vars[String(idx + 1)] = cell;
        });
        contacts.push({
          value: val,
          type: emailRe.test(val) ? 'EMAIL' : 'PHONE',
          variables: vars,
        });
      }

      if (contacts.length === 0) {
        setError('No valid phone numbers or emails found in file rows.');
        return;
      }

      setFileHeaders(headers);
      setExtractedContacts(contacts);
      setShowContactsPreview(true);
      setEmail(contacts.some((c) => c.type === 'EMAIL'));
      setWhatsapp(contacts.some((c) => c.type === 'PHONE'));
      setInApp(false);
      setError(null);
      hapticFeedback.success();
    } catch (err: any) {
      hapticFeedback.error();
      setError(err?.message || 'Could not parse contact CSV/TXT file.');
    }
  };

  const handleHeaderMediaUpload = async () => {
    if (!apiUrl || !token || uploading) return;
    try {
      const res = await DocumentPicker.getDocumentAsync({
        multiple: false,
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      setUploading(true);
      const uploaded = await adminNotificationControlService.uploadFile(
        apiUrl,
        token,
        {
          uri: asset.uri,
          name: asset.name,
          type: asset.mimeType || 'application/octet-stream',
        }
      );
      setWaHeaderMediaUrl(uploaded.url);
      setAttachments((prev) => [
        ...prev,
        {
          name: uploaded.name,
          url: uploaded.url,
          type: uploaded.type,
          size: uploaded.size,
        },
      ]);
      hapticFeedback.success();
    } catch (err: any) {
      hapticFeedback.error();
      setError(err?.message || 'Header media upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSend = async () => {
    if (!apiUrl || !token || sending) return;
    setError(null);
    setReportDetails(null);

    if (
      targetType === 'BULK_CUSTOM_NUMBERS' &&
      extractedContacts.length === 0
    ) {
      setError('Upload a CSV / text file with contacts.');
      return;
    }
    if (
      ['EMPLOYEE', 'CLIENT'].includes(targetType) &&
      targetIds.length === 0
    ) {
      setError('Select at least one recipient.');
      return;
    }
    if (targetType === 'CUSTOM_NUMBER' && !targetId.trim()) {
      setError('Enter one or more phone numbers.');
      return;
    }
    if (targetType === 'CUSTOM_EMAIL' && !targetId.trim()) {
      setError('Enter one or more email addresses.');
      return;
    }
    if (!inApp && !email && !whatsapp) {
      setError('Select at least one delivery channel.');
      return;
    }
    if (email && !subject.trim()) {
      setError('Subject is required for Email broadcasts.');
      return;
    }
    if (!isOnlyWhatsapp && !message.trim()) {
      setError('Message body cannot be empty.');
      return;
    }
    if (whatsapp && !waTemplateName.trim()) {
      setError('Select a WhatsApp template.');
      return;
    }

    const formattedChannels = [
      inApp ? 'IN_APP' : '',
      email ? 'EMAIL' : '',
      whatsapp ? 'WHATSAPP' : '',
    ].filter(Boolean);

    let targetsToProcess: {
      type: string;
      id?: string;
      contact?: ExtractedContact;
    }[] = [];

    if (targetType === 'BULK_CUSTOM_NUMBERS') {
      targetsToProcess = extractedContacts.map((c) => ({
        type: 'BULK_CUSTOM_NUMBERS',
        contact: c,
      }));
    } else if (targetType === 'CUSTOM_NUMBER') {
      targetsToProcess = targetId
        .split(',')
        .map((s) => ({ type: 'CUSTOM_NUMBER', id: s.trim() }))
        .filter((x) => x.id);
    } else if (targetType === 'CUSTOM_EMAIL') {
      targetsToProcess = targetId
        .split(',')
        .map((s) => ({ type: 'CUSTOM_EMAIL', id: s.trim() }))
        .filter((x) => x.id);
    } else if (targetType === 'EMPLOYEE' || targetType === 'CLIENT') {
      targetsToProcess = targetIds.map((id) => ({ type: targetType, id }));
    } else if (targetType === 'ALL_EMPLOYEES') {
      targetsToProcess = employees.map((e) => ({
        type: 'EMPLOYEE',
        id: e.id,
      }));
    } else if (targetType === 'ALL_CLIENTS') {
      targetsToProcess = clients.map((c) => ({ type: 'CLIENT', id: c.id }));
    } else if (targetType === 'ALL_USERS') {
      targetsToProcess = [
        ...employees.map((e) => ({ type: 'EMPLOYEE', id: e.id })),
        ...clients.map((c) => ({ type: 'CLIENT', id: c.id })),
      ];
    }

    if (targetsToProcess.length === 0) {
      setError('No valid recipients found.');
      return;
    }

    setSending(true);
    setProgress({ current: 0, total: targetsToProcess.length });
    const allDetails: any[] = [];

    try {
      for (let i = 0; i < targetsToProcess.length; i++) {
        const t = targetsToProcess[i];
        const headerUrl =
          waHeaderMediaUrl.trim() ||
          attachments.find((a) => a.url)?.url ||
          undefined;

        const payload = {
          targetType: t.type,
          targetId: t.id || 'BULK',
          targetIds: t.id ? [t.id] : [],
          channels: formattedChannels,
          subject: isOnlyWhatsapp ? 'WhatsApp Broadcast' : subject,
          message: isOnlyWhatsapp ? 'WA Template' : message,
          attachments,
          bulkNumbers: t.type === 'CUSTOM_NUMBER' ? [t.id] : [],
          bulkEmails: t.type === 'CUSTOM_EMAIL' ? [t.id] : [],
          bulkContacts: t.contact ? [t.contact] : [],
          waTemplateName: waTemplateName.trim() || undefined,
          waTemplateVariables: activeWaVariables.map((vn, idx) => {
            const val = waTemplateVars[vn]?.trim();
            if (val) return val;
            if (fileHeaders[idx]) return `{{${fileHeaders[idx]}}}`;
            return `{{${vn}}}`;
          }),
          headerMediaUrl: headerUrl,
          headerMediaType:
            templateHeaderFormat === 'VIDEO'
              ? 'video'
              : templateHeaderFormat === 'DOCUMENT'
                ? 'document'
                : 'image',
        };

        try {
          const res = await adminNotificationControlService.sendBroadcast(
            apiUrl,
            token,
            payload
          );
          const rep = res?.report || res?.data?.report || res?.data;
          if (rep?.details?.length) {
            allDetails.push(...rep.details);
          } else {
            allDetails.push({
              recipient: t.id || t.contact?.value || 'Recipient',
              channel: formattedChannels.join(', '),
              status: res?.success === false ? 'FAILED' : 'SUCCESS',
              reason:
                res?.message ||
                (res?.success === false ? 'Rejected' : 'Dispatched'),
            });
          }
        } catch (err: any) {
          allDetails.push({
            recipient: t.id || t.contact?.value || 'Recipient',
            channel: formattedChannels.join(', '),
            status: 'FAILED',
            reason: err?.message || 'Dispatch failed',
          });
        }
        setProgress({ current: i + 1, total: targetsToProcess.length });
      }
      hapticFeedback.success();
    } finally {
      setReportDetails(allDetails);
      setSending(false);
      setProgress(null);
    }
  };

  const handleShareReport = async () => {
    if (!reportDetails?.length) return;
    const csvLines = [
      '#,Recipient,Channel,Status,Reason',
      ...reportDetails.map(
        (d, idx) =>
          `${idx + 1},"${String(d.recipient || '').replace(/"/g, '""')}","${d.channel || ''
          }","${d.status || ''}","${String(d.reason || '').replace(
            /"/g,
            '""'
          )}"`
      ),
    ];
    await Share.share({
      title: 'Broadcast Dispatch Report',
      message: csvLines.join('\n'),
    }).catch(() => { });
  };

  const audienceLabel =
    AUDIENCE_TYPES.find((a) => a.value === targetType)?.label || targetType;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (recipientPickerOpen) {
          setRecipientPickerOpen(false);
        } else {
          closeWithAnimation();
        }
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
        style={[
          styles.overlay,
          androidPaddingBottom > 0
            ? { paddingBottom: androidPaddingBottom }
            : null,
        ]}
      >
        <TouchableOpacity
          style={{ flex: 1, minHeight: 24 }}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              maxHeight: keyboardHeight > 0 ? '94%' : '90%',
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Header */}
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View
              style={[
                styles.dragBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
            <View
              style={[
                styles.headerRow,
                { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View style={styles.headerLeft}>
                <View
                  style={[
                    styles.headerIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.14)'
                        : '#fff7ed',
                    },
                  ]}
                >
                  <Feather name="send" size={18} color={Brand.orange} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Universal Broadcast
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    DISPATCH MULTI-CHANNEL MESSAGES
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            ref={scrollViewRef}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
            style={styles.modalScroll}
            contentContainerStyle={[
              styles.scrollContent,
              keyboardHeight > 0 ? { paddingBottom: 24 } : null,
            ]}
          >
            {error ? (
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
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Dispatch Report Summary */}
            {reportDetails ? (
              <View
                style={[
                  styles.reportCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#fff7ed',
                    borderColor: isDark
                      ? 'rgba(249, 115, 22, 0.3)'
                      : '#fed7aa',
                  },
                ]}
              >
                <View style={styles.reportTop}>
                  <Text
                    style={[
                      styles.reportTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Broadcast Summary ({reportDetails.length})
                  </Text>
                  <TouchableOpacity
                    style={styles.shareReportBtn}
                    onPress={handleShareReport}
                  >
                    <Feather name="share-2" size={12} color="#ffffff" />
                    <Text style={styles.shareReportText}>Share CSV</Text>
                  </TouchableOpacity>
                </View>

                <Text
                  style={[
                    styles.reportStats,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Success:{' '}
                  {reportDetails.filter((d) => d.status === 'SUCCESS').length} •
                  Failed:{' '}
                  {reportDetails.filter((d) => d.status === 'FAILED').length} •
                  Skipped:{' '}
                  {reportDetails.filter((d) => d.status === 'SKIPPED').length}
                </Text>

                {reportDetails.slice(0, 12).map((item, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.reportRow,
                      {
                        borderTopColor: isDark ? '#262626' : '#fed7aa',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.reportRecip,
                        { color: isDark ? '#e5e5e5' : '#1e293b' },
                      ]}
                      numberOfLines={1}
                    >
                      {idx + 1}. {item.recipient} ({item.channel})
                    </Text>
                    <Text
                      style={[
                        styles.reportBadge,
                        {
                          color:
                            item.status === 'SUCCESS'
                              ? '#10b981'
                              : item.status === 'SKIPPED'
                                ? '#f59e0b'
                                : '#ef4444',
                        },
                      ]}
                    >
                      {item.status}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {/* Audience Type */}
            <Text
              style={[
                styles.fieldLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              AUDIENCE TYPE *
            </Text>
            <TouchableOpacity
              style={[
                styles.selectTrigger,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setAudiencePickerOpen((o) => !o);
              }}
            >
              <Text
                style={[
                  styles.selectText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {audienceLabel}
              </Text>
              <Feather
                name={audiencePickerOpen ? 'chevron-up' : 'chevron-down'}
                size={15}
                color={isDark ? '#737373' : '#64748b'}
              />
            </TouchableOpacity>
            {audiencePickerOpen ? (
              <View
                style={[
                  styles.dropdownBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                {AUDIENCE_TYPES.map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    style={styles.dropdownItem}
                    onPress={() => {
                      hapticFeedback.selection();
                      setTargetType(opt.value);
                      setTargetId('');
                      setTargetIds([]);
                      setExtractedContacts([]);
                      setFileHeaders([]);
                      setAudiencePickerOpen(false);
                      if (
                        opt.value === 'BULK_CUSTOM_NUMBERS' ||
                        opt.value === 'CUSTOM_NUMBER'
                      ) {
                        setInApp(false);
                        setEmail(false);
                        setWhatsapp(true);
                      } else if (opt.value === 'CUSTOM_EMAIL') {
                        setInApp(false);
                        setEmail(true);
                        setWhatsapp(false);
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        {
                          color:
                            opt.value === targetType
                              ? Brand.orange
                              : isDark
                                ? '#e5e5e5'
                                : '#1e293b',
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            {/* Recipient Selection */}
            {['EMPLOYEE', 'CLIENT'].includes(targetType) ? (
              <View
                style={{ marginTop: 14 }}
                onLayout={(e) =>
                  registerFieldY('recips', e.nativeEvent.layout.y)
                }
              >
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  SELECT RECIPIENTS ({targetIds.length} SELECTED)
                </Text>

                <TouchableOpacity
                  style={[
                    styles.selectTrigger,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor:
                        targetIds.length > 0
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setRecipientSearch('');
                    setRecipientPickerOpen(true);
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    <Feather
                      name="users"
                      size={15}
                      color={targetIds.length > 0 ? Brand.orange : isDark ? '#737373' : '#94a3b8'}
                    />
                    <Text
                      style={[
                        styles.selectText,
                        {
                          color:
                            targetIds.length > 0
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
                      {targetIds.length > 0
                        ? `${targetIds.length} ${
                            targetType === 'EMPLOYEE' ? 'Employee(s)' : 'Client(s)'
                          } Selected`
                        : `Select ${
                            targetType === 'EMPLOYEE' ? 'Employees' : 'Clients'
                          }...`}
                    </Text>
                  </View>
                  <Feather
                    name="chevron-right"
                    size={16}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>

                {targetIds.length > 0 ? (
                  <View style={[styles.selectedChipsWrap, { marginTop: 8, marginBottom: 0 }]}>
                    {targetIds.map((id) => {
                      const label =
                        recipientOptions.find((o) => o.value === id)?.label ||
                        id;
                      return (
                        <TouchableOpacity
                          key={id}
                          style={styles.selectedChip}
                          onPress={() => toggleRecipientId(id)}
                        >
                          <Text style={styles.selectedChipText}>{label}</Text>
                          <Feather name="x" size={11} color={Brand.orange} />
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            ) : targetType === 'BULK_CUSTOM_NUMBERS' ? (
              <View style={{ marginTop: 14 }}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  UPLOAD CONTACTS (.CSV / .TXT)
                </Text>
                <TouchableOpacity
                  style={[
                    styles.bulkUploadBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: extractedContacts.length
                        ? '#10b981'
                        : isDark
                          ? '#333333'
                          : '#cbd5e1',
                    },
                  ]}
                  onPress={handleBulkFilePick}
                >
                  <Feather
                    name="upload-cloud"
                    size={16}
                    color={extractedContacts.length ? '#10b981' : Brand.orange}
                  />
                  <Text
                    style={[
                      styles.bulkUploadText,
                      {
                        color: extractedContacts.length
                          ? '#10b981'
                          : isDark
                            ? '#d4d4d4'
                            : '#475569',
                      },
                    ]}
                  >
                    {extractedContacts.length
                      ? `${extractedContacts.length} Contacts Ready (Tap to replace)`
                      : 'Choose CSV or Text Contact File'}
                  </Text>
                </TouchableOpacity>

                {showContactsPreview && extractedContacts.length > 0 ? (
                  <View
                    style={[
                      styles.dropdownBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.subHint,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      Columns: {fileHeaders.join(', ') || 'None'}
                    </Text>
                    {extractedContacts.slice(0, 5).map((c, idx) => (
                      <Text
                        key={idx}
                        style={{
                          fontSize: 11,
                          color: isDark ? '#d4d4d4' : '#334155',
                          paddingVertical: 2,
                        }}
                      >
                        • {c.value} ({c.type})
                      </Text>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : ['CUSTOM_NUMBER', 'CUSTOM_EMAIL'].includes(targetType) ? (
              <View
                style={{ marginTop: 14 }}
                onLayout={(e) =>
                  registerFieldY('customRecip', e.nativeEvent.layout.y)
                }
              >
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {targetType === 'CUSTOM_EMAIL'
                    ? 'EMAIL ADDRESSES (COMMA SEPARATED) *'
                    : 'PHONE NUMBERS (COMMA SEPARATED) *'}
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.textInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder={
                      targetType === 'CUSTOM_EMAIL'
                        ? 'user1@company.com, user2@company.com'
                        : '919876543210, 919876543211'
                    }
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={targetId}
                    onChangeText={setTargetId}
                    onFocus={() => handleFieldFocus('customRecip')}
                  />
                </View>
              </View>
            ) : null}

            {/* Channels */}
            <Text
              style={[
                styles.fieldLabel,
                { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 16 },
              ]}
            >
              DELIVERY CHANNELS
            </Text>
            <View style={styles.channelsRow}>
              {[
                {
                  key: 'inApp',
                  label: 'In-App',
                  val: inApp,
                  toggle: () => setInApp((v) => !v),
                  color: Brand.orange,
                },
                {
                  key: 'email',
                  label: 'Email',
                  val: email,
                  toggle: () => setEmail((v) => !v),
                  color: '#3b82f6',
                },
                {
                  key: 'whatsapp',
                  label: 'WhatsApp',
                  val: whatsapp,
                  toggle: () => setWhatsapp((v) => !v),
                  color: '#10b981',
                },
              ].map((ch) => (
                <TouchableOpacity
                  key={ch.key}
                  disabled={[
                    'BULK_CUSTOM_NUMBERS',
                    'CUSTOM_NUMBER',
                    'CUSTOM_EMAIL',
                  ].includes(targetType)}
                  style={[
                    styles.channelToggleBtn,
                    {
                      backgroundColor: ch.val
                        ? `${ch.color}18`
                        : isDark
                          ? '#1a1a1a'
                          : '#f8fafc',
                      borderColor: ch.val
                        ? ch.color
                        : isDark
                          ? '#262626'
                          : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    ch.toggle();
                  }}
                >
                  <Feather
                    name={ch.val ? 'check-square' : 'square'}
                    size={13}
                    color={ch.val ? ch.color : isDark ? '#737373' : '#94a3b8'}
                  />
                  <Text
                    style={[
                      styles.channelToggleText,
                      {
                        color: ch.val
                          ? ch.color
                          : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                      },
                    ]}
                  >
                    {ch.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* WhatsApp Template Section */}
            {whatsapp ? (
              <View
                style={[
                  styles.waCard,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.08)'
                      : '#ecfdf5',
                    borderColor: isDark
                      ? 'rgba(16, 185, 129, 0.25)'
                      : '#a7f3d0',
                  },
                ]}
                onLayout={(e) => registerFieldY('wa', e.nativeEvent.layout.y)}
              >
                <Text style={styles.waCardTitle}>
                  META WHATSAPP TEMPLATE *
                </Text>
                <TouchableOpacity
                  style={[
                    styles.selectTrigger,
                    {
                      backgroundColor: isDark ? '#121212' : '#ffffff',
                      borderColor: isDark
                        ? 'rgba(16, 185, 129, 0.35)'
                        : '#a7f3d0',
                    },
                  ]}
                  onPress={() => setWaPickerOpen((o) => !o)}
                >
                  <Text
                    style={[
                      styles.selectText,
                      {
                        color: waTemplateName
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
                    {selectedWaTemplate
                      ? `${selectedWaTemplate.name} (${waTemplateName})`
                      : 'Select Approved WhatsApp Template...'}
                  </Text>
                  <Feather name="chevron-down" size={14} color="#10b981" />
                </TouchableOpacity>

                {waPickerOpen ? (
                  <View
                    style={[
                      styles.dropdownBox,
                      {
                        backgroundColor: isDark ? '#121212' : '#ffffff',
                        borderColor: isDark ? '#2e2e2e' : '#a7f3d0',
                      },
                    ]}
                  >
                    <ScrollView style={{ maxHeight: 140 }} nestedScrollEnabled>
                      {whatsappTemplates.map((t) => {
                        const codeKey = t.waTemplateName || t.code;
                        return (
                          <TouchableOpacity
                            key={t.id}
                            style={styles.dropdownItem}
                            onPress={() => {
                              setWaTemplateName(codeKey);
                              setWaTemplateVars({});
                              setWaHeaderMediaUrl('');
                              setWaPickerOpen(false);
                            }}
                          >
                            <Text
                              style={[
                                styles.dropdownItemText,
                                {
                                  color:
                                    waTemplateName === codeKey
                                      ? '#10b981'
                                      : isDark
                                        ? '#e5e5e5'
                                        : '#1e293b',
                                },
                              ]}
                            >
                              {t.name} ({codeKey})
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : null}

                {waTemplateName ? (
                  <View style={{ marginTop: 10 }}>
                    <View style={styles.mediaHeaderRow}>
                      <Text
                        style={[
                          styles.fieldLabel,
                          { color: isDark ? '#6ee7b7' : '#047857', marginBottom: 0 },
                        ]}
                      >
                        HEADER MEDIA URL{' '}
                        {templateHeaderFormat
                          ? `(${templateHeaderFormat} REQUIRED)`
                          : '(OPTIONAL)'}
                      </Text>
                      <TouchableOpacity
                        onPress={handleHeaderMediaUpload}
                        disabled={uploading}
                      >
                        <Text style={styles.uploadInlineText}>
                          {uploading ? 'Uploading...' : '+ Upload File'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <View
                      style={[
                        styles.inputBox,
                        {
                          backgroundColor: isDark ? '#121212' : '#ffffff',
                          borderColor: isDark
                            ? 'rgba(16, 185, 129, 0.3)'
                            : '#a7f3d0',
                          marginTop: 6,
                        },
                      ]}
                    >
                      <TextInput
                        style={[
                          styles.textInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        placeholder="https://... or upload header image"
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={waHeaderMediaUrl}
                        onChangeText={setWaHeaderMediaUrl}
                        onFocus={() => handleFieldFocus('wa')}
                      />
                    </View>

                    {activeWaVariables.map((varName) => (
                      <View key={varName} style={{ marginTop: 8 }}>
                        <Text
                          style={[
                            styles.fieldLabel,
                            { color: isDark ? '#6ee7b7' : '#047857' },
                          ]}
                        >
                          {`{{${varName}}}`} VALUE
                        </Text>
                        <View
                          style={[
                            styles.inputBox,
                            {
                              backgroundColor: isDark ? '#121212' : '#ffffff',
                              borderColor: isDark
                                ? 'rgba(16, 185, 129, 0.3)'
                                : '#a7f3d0',
                            },
                          ]}
                        >
                          <TextInput
                            style={[
                              styles.textInput,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                            placeholder={`Enter value or {{tag}} for ${varName}`}
                            placeholderTextColor={
                              isDark ? '#525252' : '#94a3b8'
                            }
                            value={waTemplateVars[varName] || ''}
                            onChangeText={(val) =>
                              setWaTemplateVars((prev) => ({
                                ...prev,
                                [varName]: val,
                              }))
                            }
                            onFocus={() => handleFieldFocus('wa')}
                          />
                        </View>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* Subject & Message (when not WhatsApp-only) */}
            {!isOnlyWhatsapp ? (
              <View
                onLayout={(e) =>
                  registerFieldY('msg', e.nativeEvent.layout.y)
                }
                style={{ marginTop: 14 }}
              >
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  SUBJECT LINE {email ? '*' : '(OPTIONAL)'}
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      marginBottom: 12,
                    },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.textInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="Announcement Title"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={subject}
                    onChangeText={setSubject}
                    onFocus={() => handleFieldFocus('msg')}
                  />
                </View>

                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  MESSAGE CONTENT *
                </Text>
                <View
                  style={[
                    styles.bodyInputBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.bodyTextInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="Write message content..."
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={message}
                    onChangeText={setMessage}
                    multiline
                    textAlignVertical="top"
                    onFocus={() => handleFieldFocus('msg')}
                  />
                </View>

                {/* Personalization Tags */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  nestedScrollEnabled
                  contentContainerStyle={styles.tagChipsRow}
                >
                  {dynamicTags.map((tag) => (
                    <TouchableOpacity
                      key={tag.value}
                      style={[
                        styles.tagChip,
                        {
                          backgroundColor: isDark ? '#1e1e1e' : '#fff7ed',
                          borderColor: isDark
                            ? 'rgba(249, 115, 22, 0.35)'
                            : '#fed7aa',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setMessage((prev) => `${prev}${tag.value}`);
                      }}
                    >
                      <Text style={styles.tagChipText}>+ {tag.label}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {/* Media Upload Section */}
            <View style={{ marginTop: 16 }}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                MEDIA UPLOAD ({attachments.length})
              </Text>
              <TouchableOpacity
                style={[
                  styles.bulkUploadBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor:
                      attachments.length > 0
                        ? Brand.orange
                        : isDark
                          ? '#333333'
                          : '#cbd5e1',
                  },
                ]}
                onPress={handleMediaUpload}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator size="small" color={Brand.orange} />
                ) : (
                  <Feather name="upload-cloud" size={16} color={Brand.orange} />
                )}
                <Text
                  style={[
                    styles.bulkUploadText,
                    { color: isDark ? '#d4d4d4' : '#475569' },
                  ]}
                >
                  {uploading
                    ? 'Uploading media...'
                    : 'Upload Image, Video, or Document'}
                </Text>
              </TouchableOpacity>

              {attachments.length > 0 ? (
                <View style={styles.mediaListWrap}>
                  {attachments.map((att, idx) => (
                    <View
                      key={`${att.url || att.name}_${idx}`}
                      style={[
                        styles.mediaItemRow,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather name="paperclip" size={13} color={Brand.orange} />
                      <Text
                        style={[
                          styles.mediaItemName,
                          { color: isDark ? '#e5e5e5' : '#1e293b' },
                        ]}
                        numberOfLines={1}
                      >
                        {att.name || 'Uploaded file'}
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
                          hapticFeedback.selection();
                          setAttachments((prev) =>
                            prev.filter((_, i) => i !== idx)
                          );
                        }}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Feather name="x" size={14} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </ScrollView>

          {/* Pinned Footer */}
          <View
            style={[
              styles.footerRow,
              {
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
                backgroundColor: isDark ? '#141414' : '#ffffff',
                paddingBottom:
                  keyboardHeight > 0
                    ? 12
                    : Platform.OS === 'ios'
                      ? 28
                      : 16,
              },
            ]}
          >
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.cancelBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Close
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSend}
              disabled={sending || uploading}
              style={[
                styles.primaryBtn,
                { opacity: sending || uploading ? 0.65 : 1 },
              ]}
              activeOpacity={0.85}
            >
              {sending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="send" size={14} color="#ffffff" />
              )}
              <Text style={styles.primaryBtnText}>
                {progress
                  ? `Sending ${progress.current}/${progress.total}...`
                  : 'Send Broadcast'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Full-Sheet Multi-Select Recipients Picker Overlay */}
          {recipientPickerOpen ? (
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
                  onPress={() => setRecipientPickerOpen(false)}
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
                  numberOfLines={1}
                >
                  Select {targetType === 'EMPLOYEE' ? 'Employees' : 'Clients'}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    hapticFeedback.selection();
                    if (
                      recipientOptions.length > 0 &&
                      targetIds.length === recipientOptions.length
                    ) {
                      setTargetIds([]);
                    } else {
                      setTargetIds(recipientOptions.map((o) => o.value));
                    }
                  }}
                >
                  <Text style={styles.pickerSelectAllText}>
                    {recipientOptions.length > 0 &&
                    targetIds.length === recipientOptions.length
                      ? 'Clear'
                      : 'Select All'}
                  </Text>
                </TouchableOpacity>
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
                    placeholder={`Search ${
                      targetType === 'EMPLOYEE' ? 'employees' : 'clients'
                    }...`}
                    placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                    value={recipientSearch}
                    onChangeText={setRecipientSearch}
                    autoCapitalize="none"
                  />
                  {recipientSearch ? (
                    <TouchableOpacity onPress={() => setRecipientSearch('')}>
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
                data={filteredRecipients}
                keyExtractor={(item) => item.value}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  paddingHorizontal: 16,
                  paddingBottom: 20,
                }}
                renderItem={({ item }) => {
                  const selected = targetIds.includes(item.value);
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItem,
                        {
                          backgroundColor: selected
                            ? isDark
                              ? 'rgba(249,115,22,0.14)'
                              : '#fff7ed'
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
                      onPress={() => toggleRecipientId(item.value)}
                    >
                      <Text
                        style={[
                          styles.pickerItemTitle,
                          {
                            color: selected
                              ? Brand.orange
                              : isDark
                                ? '#ffffff'
                                : '#0f172a',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                      <Feather
                        name={selected ? 'check-square' : 'square'}
                        size={17}
                        color={
                          selected
                            ? Brand.orange
                            : isDark
                              ? '#525252'
                              : '#94a3b8'
                        }
                      />
                    </TouchableOpacity>
                  );
                }}
              />

              <View
                style={[
                  styles.pickerFooter,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderTopColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.pickerDoneBtn}
                  onPress={() => setRecipientPickerOpen(false)}
                >
                  <Text style={styles.pickerDoneBtnText}>
                    Done ({targetIds.length} Selected)
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    maxHeight: '90%',
    flexShrink: 1,
    overflow: 'hidden',
  },
  dragArea: {
    paddingTop: 10,
    flexShrink: 0,
  },
  dragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  headerRow: {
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
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  headerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    flexShrink: 1,
  },
  scrollContent: {
    padding: 18,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  reportCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
  },
  reportTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  reportTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  shareReportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#10b981',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  shareReportText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  reportStats: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 8,
  },
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderTopWidth: 1,
  },
  reportRecip: {
    fontSize: 11.5,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  reportBadge: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  selectTrigger: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  dropdownBox: {
    marginTop: 6,
    borderRadius: 12,
    borderWidth: 1,
    padding: 6,
  },
  dropdownItem: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  dropdownItemText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  selectedChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(249, 115, 22, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(249, 115, 22, 0.35)',
  },
  selectedChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.orange,
  },
  inputBox: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  textInput: {
    fontSize: 13.5,
    fontWeight: '600',
    paddingVertical: 0,
  },
  bulkUploadBtn: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bulkUploadText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  subHint: {
    fontSize: 10.5,
    fontWeight: '700',
    marginBottom: 4,
  },
  channelsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  channelToggleBtn: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  channelToggleText: {
    fontSize: 12,
    fontWeight: '800',
  },
  waCard: {
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  waCardTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  mediaHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  uploadInlineText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Brand.orange,
  },
  bodyInputBox: {
    minHeight: 110,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  bodyTextInput: {
    fontSize: 13,
    fontWeight: '500',
    minHeight: 86,
  },
  tagChipsRow: {
    gap: 6,
    paddingTop: 8,
  },
  tagChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  tagChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  footerRow: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  mediaListWrap: {
    marginTop: 8,
    gap: 6,
  },
  mediaItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  mediaItemName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    flexDirection: 'column',
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  pickerBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  pickerSelectAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.orange,
  },
  pickerSearchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  pickerItemTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  pickerFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  pickerDoneBtn: {
    backgroundColor: Brand.orange,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  pickerDoneBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});

