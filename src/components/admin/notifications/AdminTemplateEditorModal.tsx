// Breadcrumb: bas_mobile/src/components/admin/notifications/AdminTemplateEditorModal.tsx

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
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import {
  NotificationTemplate,
  RoleOption,
  adminNotificationControlService,
} from './adminNotificationControlService';

export interface TemplateAttachment {
  name: string;
  url: string;
  type: string;
  size?: number;
}

export interface AdminTemplateEditorModalProps {
  visible: boolean;
  template: NotificationTemplate | null;
  roles: RoleOption[];
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
}

const CHANNELS = [
  { key: 'IN_APP', label: 'In-App' },
  { key: 'EMAIL', label: 'Email' },
  { key: 'WHATSAPP', label: 'WhatsApp' },
];

const CHECKLIST_QUICK_VARS = [
  { key: 'taskCount', label: 'Total Task Count' },
  { key: 'taskList', label: 'All Task Names' },
  { key: 'totalTaskCount', label: 'All Tasks Count' },
  { key: 'date', label: 'Assignment Date' },
  { key: 'dueDate', label: 'Task Due Date' },
  { key: 'taskName', label: 'Task Title' },
  { key: 'groupName', label: 'Group Name' },
  { key: 'link', label: 'Action Link' },
];

const SYSTEM_QUICK_VARS = ['recipientName', 'currentDate', 'companyName'];

export const AdminTemplateEditorModal: React.FC<
  AdminTemplateEditorModalProps
> = ({ visible, template, roles, apiUrl, token, onClose, onSuccess }) => {
  const { isDark } = useTheme();
  const isEditing = Boolean(template?.id);

  const [panelTab, setPanelTab] = useState<'editor' | 'tools'>('editor');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [channel, setChannel] = useState('IN_APP');
  const [targetRole, setTargetRole] = useState('');
  const [rolePickerOpen, setRolePickerOpen] = useState(false);

  const [waTemplateName, setWaTemplateName] = useState('');
  const [waTemplateLanguage, setWaTemplateLanguage] = useState('en');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attachments, setAttachments] = useState<TemplateAttachment[]>([]);
  const [customVar, setCustomVar] = useState('');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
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
      setPanelTab('editor');
      setRolePickerOpen(false);
      setError(null);
      setCustomVar('');
      if (template) {
        setName(template.name || '');
        setCode(template.code || '');
        setChannel(
          template.channel ||
            (Array.isArray(template.channels) && template.channels[0]) ||
            'IN_APP'
        );
        setTargetRole(template.targetRole || '');
        setWaTemplateName(template.waTemplateName || '');
        setWaTemplateLanguage(template.waTemplateLanguage || 'en');
        setSubject(template.subject || '');
        setBody(template.body || '');
        setAttachments(
          Array.isArray(template.attachments) ? template.attachments : []
        );
      } else {
        setName('');
        setCode('');
        setChannel('IN_APP');
        setTargetRole('');
        setWaTemplateName('');
        setWaTemplateLanguage('en');
        setSubject('');
        setBody('');
        setAttachments([]);
      }
    }
  }, [visible, template]);

  const detectedVariables = useMemo(
    () =>
      adminNotificationControlService.extractTemplateVariables([subject, body]),
    [subject, body]
  );

  const insertVariable = (varName: string) => {
    const cleaned = varName.trim().replace(/\s+/g, '_');
    if (!cleaned) return;
    hapticFeedback.selection();
    setBody((prev) => `${prev}{{${cleaned}}}`);
    setCustomVar('');
  };

  const handleAttachFile = async () => {
    if (!apiUrl || !token || uploading) return;
    try {
      const res = await DocumentPicker.getDocumentAsync({
        multiple: false,
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      setUploading(true);
      setError(null);
      const uploaded = await adminNotificationControlService.uploadFile(
        apiUrl,
        token,
        {
          uri: asset.uri,
          name: asset.name,
          type: asset.mimeType || 'application/octet-stream',
        }
      );
      setAttachments((prev) => [
        ...prev,
        {
          name: uploaded.name || asset.name,
          url: uploaded.url,
          type: uploaded.type || asset.mimeType || 'application/octet-stream',
          size: uploaded.size ?? asset.size,
        },
      ]);
      hapticFeedback.success();
    } catch (err: any) {
      hapticFeedback.error();
      setError(err?.message || 'Failed to upload attachment.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!apiUrl || !token || saving) return;
    setError(null);

    if (!name.trim() || !code.trim() || !subject.trim() || !body.trim()) {
      setError(
        'Please fill all required fields (Name, Code, Subject, and Body).'
      );
      return;
    }

    if (channel === 'WHATSAPP' && !waTemplateName.trim()) {
      setError(
        'Please enter the Approved Meta WhatsApp Template Name.'
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        code: code.trim(),
        channel,
        targetRole: targetRole || null,
        waTemplateName: channel === 'WHATSAPP' ? waTemplateName.trim() : null,
        waTemplateLanguage:
          channel === 'WHATSAPP' ? waTemplateLanguage.trim() || 'en' : 'en',
        subject: subject.trim(),
        body,
        attachments,
      };

      if (isEditing && template?.id) {
        await adminNotificationControlService.updateTemplate(
          apiUrl,
          token,
          template.id,
          payload
        );
      } else {
        await adminNotificationControlService.createTemplate(
          apiUrl,
          token,
          payload
        );
      }
      hapticFeedback.success();
      await onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      setError(
        err?.message || 'Failed to save template. Check for duplicate code.'
      );
    } finally {
      setSaving(false);
    }
  };

  const selectedRoleLabel =
    roles.find((r) => r.id === targetRole)?.name || 'Generic (All Roles)';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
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
                        ? primaryAlpha(0.14)
                        : Brand.orangeBg,
                    },
                  ]}
                >
                  <Feather
                    name={isEditing ? 'edit-3' : 'file-plus'}
                    size={18}
                    color={Brand.orange}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {isEditing ? 'Edit Template' : 'Create Notification Template'}
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    IN-APP, EMAIL & META WHATSAPP MESSAGES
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

            {/* Inner Sub-tabs: Editor | Variables & Preview */}
            <View
              style={[
                styles.subTabsRow,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.subTabBtn,
                  panelTab === 'editor' && {
                    backgroundColor: isDark ? '#262626' : '#ffffff',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setPanelTab('editor');
                }}
              >
                <Feather
                  name="edit-2"
                  size={12}
                  color={
                    panelTab === 'editor'
                      ? Brand.orange
                      : isDark
                      ? '#a3a3a3'
                      : '#64748b'
                  }
                />
                <Text
                  style={[
                    styles.subTabText,
                    {
                      color:
                        panelTab === 'editor'
                          ? Brand.orange
                          : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                    },
                  ]}
                >
                  Editor
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.subTabBtn,
                  panelTab === 'tools' && {
                    backgroundColor: isDark ? '#262626' : '#ffffff',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setPanelTab('tools');
                }}
              >
                <Feather
                  name="code"
                  size={12}
                  color={
                    panelTab === 'tools'
                      ? Brand.orange
                      : isDark
                      ? '#a3a3a3'
                      : '#64748b'
                  }
                />
                <Text
                  style={[
                    styles.subTabText,
                    {
                      color:
                        panelTab === 'tools'
                          ? Brand.orange
                          : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                    },
                  ]}
                >
                  Variables ({detectedVariables.length}) & Preview
                </Text>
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

            {panelTab === 'editor' ? (
              <>
                <View
                  onLayout={(e) =>
                    registerFieldY('name', e.nativeEvent.layout.y)
                  }
                >
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    TEMPLATE NAME *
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
                      placeholder="e.g. Leave Approval"
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={name}
                      onChangeText={(txt) => {
                        setName(txt);
                        if (!isEditing) {
                          setCode(
                            txt
                              .toUpperCase()
                              .replace(/\s+/g, '_')
                              .replace(/[^A-Z0-9_]/g, '')
                          );
                        }
                      }}
                      onFocus={() => handleFieldFocus('name')}
                    />
                  </View>
                </View>

                <View
                  onLayout={(e) =>
                    registerFieldY('code', e.nativeEvent.layout.y)
                  }
                >
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 14 },
                    ]}
                  >
                    TEMPLATE CODE *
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
                        {
                          color: isDark ? '#ffffff' : '#0f172a',
                          fontFamily:
                            Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                          fontWeight: '700',
                        },
                      ]}
                      placeholder="LEAVE_APPROVAL"
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={code}
                      onChangeText={(txt) =>
                        setCode(txt.toUpperCase().replace(/\s+/g, '_'))
                      }
                      onFocus={() => handleFieldFocus('code')}
                    />
                  </View>
                </View>

                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 14 },
                  ]}
                >
                  DELIVERY CHANNEL *
                </Text>
                <View style={styles.channelPillsRow}>
                  {CHANNELS.map((ch) => {
                    const active = channel === ch.key;
                    return (
                      <TouchableOpacity
                        key={ch.key}
                        style={[
                          styles.channelPillBtn,
                          {
                            backgroundColor: active
                              ? Brand.orange
                              : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                            borderColor: active
                              ? Brand.orange
                              : isDark
                              ? '#262626'
                              : '#e2e8f0',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setChannel(ch.key);
                        }}
                      >
                        <Text
                          style={[
                            styles.channelPillText,
                            {
                              color: active
                                ? '#ffffff'
                                : isDark
                                ? '#a3a3a3'
                                : '#64748b',
                            },
                          ]}
                        >
                          {ch.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Intended Role */}
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 14 },
                  ]}
                >
                  INTENDED ROLE (OPTIONAL)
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
                    setRolePickerOpen((o) => !o);
                  }}
                >
                  <Text
                    style={[
                      styles.selectText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {selectedRoleLabel}
                  </Text>
                  <Feather
                    name={rolePickerOpen ? 'chevron-up' : 'chevron-down'}
                    size={15}
                    color={isDark ? '#737373' : '#64748b'}
                  />
                </TouchableOpacity>
                {rolePickerOpen ? (
                  <View
                    style={[
                      styles.dropdownBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      },
                    ]}
                  >
                    <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
                      <TouchableOpacity
                        style={styles.dropdownItem}
                        onPress={() => {
                          setTargetRole('');
                          setRolePickerOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            {
                              color:
                                targetRole === ''
                                  ? Brand.orange
                                  : isDark
                                  ? '#e5e5e5'
                                  : '#1e293b',
                            },
                          ]}
                        >
                          Generic (All Roles)
                        </Text>
                      </TouchableOpacity>
                      {roles.map((r) => (
                        <TouchableOpacity
                          key={r.id}
                          style={styles.dropdownItem}
                          onPress={() => {
                            setTargetRole(r.id);
                            setRolePickerOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownItemText,
                              {
                                color:
                                  targetRole === r.id
                                    ? Brand.orange
                                    : isDark
                                    ? '#e5e5e5'
                                    : '#1e293b',
                              },
                            ]}
                          >
                            {r.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                ) : null}

                {/* WhatsApp Meta Fields */}
                {channel === 'WHATSAPP' ? (
                  <View
                    style={[
                      styles.waMetaCard,
                      {
                        backgroundColor: isDark
                          ? 'rgba(16, 185, 129, 0.08)'
                          : '#ecfdf5',
                        borderColor: isDark
                          ? 'rgba(16, 185, 129, 0.25)'
                          : '#a7f3d0',
                      },
                    ]}
                    onLayout={(e) =>
                      registerFieldY('wa', e.nativeEvent.layout.y)
                    }
                  >
                    <Text style={styles.waMetaTitle}>
                      WHATSAPP META API CONFIG
                    </Text>

                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#6ee7b7' : '#047857' },
                      ]}
                    >
                      APPROVED TEMPLATE NAME *
                    </Text>
                    <View
                      style={[
                        styles.inputBox,
                        {
                          backgroundColor: isDark ? '#121212' : '#ffffff',
                          borderColor: isDark
                            ? 'rgba(16, 185, 129, 0.3)'
                            : '#a7f3d0',
                          marginBottom: 10,
                        },
                      ]}
                    >
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            color: isDark ? '#ffffff' : '#0f172a',
                            fontFamily:
                              Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                          },
                        ]}
                        placeholder="e.g. leave_approval_alert"
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={waTemplateName}
                        onChangeText={setWaTemplateName}
                        onFocus={() => handleFieldFocus('wa')}
                      />
                    </View>

                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#6ee7b7' : '#047857' },
                      ]}
                    >
                      LANGUAGE CODE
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
                        placeholder="en"
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={waTemplateLanguage}
                        onChangeText={setWaTemplateLanguage}
                        onFocus={() => handleFieldFocus('wa')}
                      />
                    </View>
                  </View>
                ) : null}

                <View
                  onLayout={(e) =>
                    registerFieldY('subject', e.nativeEvent.layout.y)
                  }
                >
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 14 },
                    ]}
                  >
                    SUBJECT LINE *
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
                      placeholder="Notification Subject"
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={subject}
                      onChangeText={setSubject}
                      onFocus={() => handleFieldFocus('subject')}
                    />
                  </View>
                </View>

                <View
                  onLayout={(e) =>
                    registerFieldY('body', e.nativeEvent.layout.y)
                  }
                >
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 14 },
                    ]}
                  >
                    MESSAGE BODY (TEXT / HTML) *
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
                      placeholder="Hello {{recipientName}}, your request is updated."
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={body}
                      onChangeText={setBody}
                      multiline
                      textAlignVertical="top"
                      onFocus={() => handleFieldFocus('body')}
                    />
                  </View>
                </View>

                {/* Attachments */}
                <View style={styles.attachSection}>
                  <View style={styles.attachHeader}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      ATTACHMENTS ({attachments.length})
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.attachBtn,
                        {
                          backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                          borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                        },
                      ]}
                      onPress={handleAttachFile}
                      disabled={uploading}
                    >
                      {uploading ? (
                        <ActivityIndicator size="small" color={Brand.orange} />
                      ) : (
                        <>
                          <Feather
                            name="paperclip"
                            size={12}
                            color={Brand.orange}
                          />
                          <Text style={styles.attachBtnText}>Attach File</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>

                  {attachments.map((att, idx) => (
                    <View
                      key={`${att.name}-${idx}`}
                      style={[
                        styles.attItemRow,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather
                        name="file"
                        size={13}
                        color={isDark ? '#a3a3a3' : '#64748b'}
                      />
                      <Text
                        style={[
                          styles.attItemName,
                          { color: isDark ? '#e5e5e5' : '#1e293b' },
                        ]}
                        numberOfLines={1}
                      >
                        {att.name}
                      </Text>
                      <TouchableOpacity
                        onPress={() =>
                          setAttachments((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                      >
                        <Feather name="trash-2" size={13} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <>
                {/* Custom Variable Inserter */}
                <View
                  style={[
                    styles.toolBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    ADD CUSTOM VARIABLE
                  </Text>
                  <View style={styles.customVarRow}>
                    <View
                      style={[
                        styles.inputBox,
                        {
                          flex: 1,
                          backgroundColor: isDark ? '#121212' : '#ffffff',
                          borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                        },
                      ]}
                    >
                      <TextInput
                        style={[
                          styles.textInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        placeholder="e.g. order_id"
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={customVar}
                        onChangeText={(txt) =>
                          setCustomVar(txt.replace(/[^a-zA-Z0-9_]/g, ''))
                        }
                      />
                    </View>
                    <TouchableOpacity
                      style={[
                        styles.insertVarBtn,
                        !customVar.trim() && { opacity: 0.45 },
                      ]}
                      disabled={!customVar.trim()}
                      onPress={() => insertVariable(customVar)}
                    >
                      <Text style={styles.insertVarText}>Insert</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Detected Variables */}
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 14 },
                  ]}
                >
                  DETECTED IN CONTENT ({detectedVariables.length})
                </Text>
                <View style={styles.chipWrap}>
                  {detectedVariables.length === 0 ? (
                    <Text
                      style={[
                        styles.emptyVarsText,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      Wrap text in {`{{variableName}}`} in Subject or Body.
                    </Text>
                  ) : (
                    detectedVariables.map((v) => (
                      <View key={v} style={styles.detectedChip}>
                        <Feather
                          name="check-circle"
                          size={11}
                          color="#10b981"
                        />
                        <Text style={styles.detectedChipText}>{v}</Text>
                      </View>
                    ))
                  )}
                </View>

                {/* Quick Checklist + System Variable Chips */}
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 14 },
                  ]}
                >
                  TAP TO INSERT INTO BODY
                </Text>
                <View style={styles.chipWrap}>
                  {[
                    ...CHECKLIST_QUICK_VARS,
                    ...SYSTEM_QUICK_VARS.map((k) => ({ key: k, label: k })),
                  ].map((item) => (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.insertChip,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : Brand.orangeBg,
                          borderColor: isDark
                            ? primaryAlpha(0.35)
                            : '#fed7aa',
                        },
                      ]}
                      onPress={() => insertVariable(item.key)}
                    >
                      <Text style={styles.insertChipText}>
                        {`{{${item.key}}}`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Live Content Preview */}
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 16 },
                  ]}
                >
                  LIVE PREVIEW
                </Text>
                <View
                  style={[
                    styles.previewCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.previewSubject,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {subject || 'No subject'}
                  </Text>
                  <Text
                    style={[
                      styles.previewBody,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    {adminNotificationControlService.stripHtmlForPreview(
                      body
                    ) || 'Template message body preview...'}
                  </Text>
                </View>
              </>
            )}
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
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving || uploading}
              style={[
                styles.primaryBtn,
                { opacity: saving || uploading ? 0.65 : 1 },
              ]}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="save" size={14} color="#ffffff" />
              )}
              <Text style={styles.primaryBtnText}>
                {isEditing ? 'Update Template' : 'Save Template'}
              </Text>
            </TouchableOpacity>
          </View>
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
    paddingBottom: 12,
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
  subTabsRow: {
    flexDirection: 'row',
    marginHorizontal: 18,
    marginTop: 10,
    padding: 3,
    borderRadius: 11,
    borderWidth: 1,
    gap: 4,
  },
  subTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    borderRadius: 8,
  },
  subTabText: {
    fontSize: 11.5,
    fontWeight: '800',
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
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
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
  channelPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  channelPillBtn: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelPillText: {
    fontSize: 12,
    fontWeight: '800',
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
  waMetaCard: {
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  waMetaTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  bodyInputBox: {
    minHeight: 120,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  bodyTextInput: {
    fontSize: 13,
    fontWeight: '500',
    minHeight: 96,
  },
  attachSection: {
    marginTop: 14,
  },
  attachHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  attachBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Brand.orange,
  },
  attItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
  },
  attItemName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  toolBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  customVarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  insertVarBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insertVarText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  emptyVarsText: {
    fontSize: 12,
    fontWeight: '500',
  },
  detectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  detectedChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#10b981',
  },
  insertChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  insertChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  previewCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  previewSubject: {
    fontSize: 13.5,
    fontWeight: '800',
    marginBottom: 6,
  },
  previewBody: {
    fontSize: 12.5,
    lineHeight: 18,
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
});

