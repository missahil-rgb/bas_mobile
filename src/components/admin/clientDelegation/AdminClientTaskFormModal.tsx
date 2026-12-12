// Breadcrumb: bas_mobile/src/components/admin/clientDelegation/AdminClientTaskFormModal.tsx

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
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { Calendar } from '../../common/Calendar';
import {
  ClientItem,
  ConsumerSheet,
  consumerDelegationService,
} from '../../../services/consumerDelegationService';
import { hapticFeedback } from '../../../utils/haptics';
import {
  formatDateShort,
  getClientDisplayName,
  getClientSubtitle,
  getPriorityColor,
  toYmdDate,
  ymdToDueIso,
} from './adminClientDelegationHelpers';

interface AdminClientTaskFormModalProps {
  visible: boolean;
  availableSheets: ConsumerSheet[];
  preselectedSheet?: ConsumerSheet | null;
  clients: ClientItem[];
  apiUrl: string;
  token: string;
  onClose: () => void;
  onSuccess: () => void;
}

// Strict 1:1 priorities from web portal CreateConsumerTaskModal.tsx
const PRIORITIES: ('LOW' | 'MEDIUM' | 'HIGH')[] = ['LOW', 'MEDIUM', 'HIGH'];

export const AdminClientTaskFormModal: React.FC<
  AdminClientTaskFormModalProps
> = ({
  visible,
  availableSheets,
  preselectedSheet,
  clients: initialClients,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
    const { isDark } = useTheme();
    const {
      translateY,
      panResponder,
      closeWithAnimation,
      handleBackdropPress,
      handleScroll,
      handleScrollEndDrag,
    } = useBottomSheetDismiss({ visible, onClose });

    const [clientList, setClientList] = useState<ClientItem[]>(initialClients || []);
    const [loadingClients, setLoadingClients] = useState(false);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [selectedClientId, setSelectedClientId] = useState('');
    const [selectedSheetId, setSelectedSheetId] = useState('');
    const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
    const [dueYmd, setDueYmd] = useState('');
    const [requireFileUpload, setRequireFileUpload] = useState(false);
    const [customData, setCustomData] = useState<Record<string, any>>({});
    const [submitting, setSubmitting] = useState(false);

    const [showDueCalendar, setShowDueCalendar] = useState(false);

    // Full-sheet searchable selector overlays
    const [overlayKind, setOverlayKind] = useState<
      'NONE' | 'CLIENT' | 'SHEET' | 'FIELD_DATE' | 'FIELD_DROPDOWN'
    >('NONE');
    const [overlaySearch, setOverlaySearch] = useState('');
    const [activeCustomFieldKey, setActiveCustomFieldKey] = useState<string | null>(
      null
    );

    useEffect(() => {
      if (!visible) return;
      setTitle('');
      setDescription('');
      setPriority('MEDIUM');
      setDueYmd('');
      setRequireFileUpload(false);
      setCustomData({});
      setShowDueCalendar(false);
      setOverlayKind('NONE');
      setOverlaySearch('');
      setActiveCustomFieldKey(null);

      if (preselectedSheet) {
        setSelectedSheetId(preselectedSheet.id);
        setSelectedClientId(preselectedSheet.allowedConsumers?.[0]?.id || '');
      } else {
        setSelectedSheetId('');
        setSelectedClientId('');
      }

      if (initialClients && initialClients.length > 0) {
        setClientList(initialClients);
      } else if (apiUrl && token) {
        setLoadingClients(true);
        consumerDelegationService
          .getAllClients(apiUrl, token)
          .then((res) => setClientList(res || []))
          .catch(() => { })
          .finally(() => setLoadingClients(false));
      }
    }, [visible, preselectedSheet, initialClients, apiUrl, token]);

    const activeSheet = useMemo(
      () => availableSheets.find((s) => s.id === selectedSheetId) || null,
      [availableSheets, selectedSheetId]
    );

    const selectedClient = useMemo(
      () => clientList.find((c) => c.id === selectedClientId) || null,
      [clientList, selectedClientId]
    );

    const filteredClients = useMemo(() => {
      const q = overlaySearch.trim().toLowerCase();
      if (!q) return clientList;
      return clientList.filter((c) => {
        const name = getClientDisplayName(c).toLowerCase();
        const sub = getClientSubtitle(c).toLowerCase();
        return name.includes(q) || sub.includes(q);
      });
    }, [clientList, overlaySearch]);

    const filteredSheets = useMemo(() => {
      const q = overlaySearch.trim().toLowerCase();
      if (!q) return availableSheets;
      return availableSheets.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.description || '').toLowerCase().includes(q)
      );
    }, [availableSheets, overlaySearch]);

    const activeDropdownField = useMemo(() => {
      if (!activeSheet || !activeCustomFieldKey) return null;
      return (
        (activeSheet.fields || []).find((f) => f.key === activeCustomFieldKey) ||
        null
      );
    }, [activeSheet, activeCustomFieldKey]);

    const handleSelectClient = (clientId: string) => {
      hapticFeedback.selection();
      setSelectedClientId(clientId);
      setOverlayKind('NONE');

      if (!preselectedSheet) {
        const matchingSheet = availableSheets.find((s) =>
          s.allowedConsumers?.some((c) => String(c.id) === String(clientId))
        );
        setSelectedSheetId(matchingSheet ? matchingSheet.id : '');
        setCustomData({});
      }
    };

    const handleSubmit = async () => {
      if (!title.trim()) {
        Alert.alert('Validation Error', 'Task title is required');
        return;
      }
      if (!selectedClientId) {
        Alert.alert('Validation Error', 'Please select a client');
        return;
      }
      if (!dueYmd.trim()) {
        Alert.alert('Validation Error', 'Please select a due date');
        return;
      }

      setSubmitting(true);
      hapticFeedback.medium();
      try {
        let finalDescription = description.trim();
        if (requireFileUpload) {
          finalDescription +=
            '\n\n**REQUIREMENT: Please upload the requested files.**';
        }

        await consumerDelegationService.createDelegation(apiUrl, token, {
          title: title.trim(),
          description: finalDescription.trim() || undefined,
          priority,
          assigneeId: selectedClientId,
          dueDate: ymdToDueIso(dueYmd),
          sheetId: selectedSheetId || undefined,
          customData: selectedSheetId ? customData : undefined,
        });

        hapticFeedback.success();
        Alert.alert('Success', 'Task allocated successfully');
        onSuccess();
        closeWithAnimation();
      } catch (err: any) {
        hapticFeedback.error();
        Alert.alert(
          'Allocation Failed',
          err?.message || 'Failed to create task'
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
        animationType="fade"
        onRequestClose={() => {
          if (!submitting) {
            if (overlayKind !== 'NONE') setOverlayKind('NONE');
            else closeWithAnimation();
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
                if (overlayKind !== 'NONE') setOverlayKind('NONE');
                else handleBackdropPress();
              }
            }}
          >
            <View style={styles.backdropBg} />
          </TouchableOpacity>

          <Animated.View
            style={[
              styles.sheetContainer,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
                transform: [{ translateY }],
              },
            ]}
          >
            <View {...panResponder.panHandlers} style={styles.handleWrapper}>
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
                  <Feather name="plus-circle" size={17} color={Brand.orange} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Allocate New Task
                  </Text>
                  <Text
                    style={[
                      styles.headerSub,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Assign a direct task or a data request to a client
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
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
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Assign To Client */}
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
                      opacity: preselectedSheet ? 0.78 : 1,
                    },
                  ]}
                  disabled={Boolean(preselectedSheet)}
                  onPress={() => {
                    hapticFeedback.selection();
                    setOverlaySearch('');
                    setOverlayKind('CLIENT');
                  }}
                >
                  <Feather name="user" size={15} color={Brand.orange} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.selectorMain,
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
                        : loadingClients
                          ? 'Loading...'
                          : 'Select client'}
                    </Text>
                    {selectedClient && getClientSubtitle(selectedClient) ? (
                      <Text
                        style={[
                          styles.selectorSub,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                        numberOfLines={1}
                      >
                        {getClientSubtitle(selectedClient)}
                      </Text>
                    ) : null}
                  </View>
                  {!preselectedSheet ? (
                    <Feather
                      name="chevron-right"
                      size={16}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                  ) : (
                    <Feather name="lock" size={14} color="#94a3b8" />
                  )}
                </TouchableOpacity>
              </View>

              {/* Data Template (Optional) */}
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  {preselectedSheet ? 'DATA TEMPLATE' : 'DATA TEMPLATE (OPTIONAL)'}
                </Text>
                <TouchableOpacity
                  style={[
                    styles.selectorBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      opacity: preselectedSheet ? 0.78 : 1,
                    },
                  ]}
                  disabled={Boolean(preselectedSheet)}
                  onPress={() => {
                    hapticFeedback.selection();
                    setOverlaySearch('');
                    setOverlayKind('SHEET');
                  }}
                >
                  <Feather name="file-text" size={15} color="#3b82f6" />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.selectorMain,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      numberOfLines={1}
                    >
                      {activeSheet
                        ? activeSheet.name
                        : 'No Template (Simple Task)'}
                    </Text>
                  </View>
                  {!preselectedSheet ? (
                    <Feather
                      name="chevron-right"
                      size={16}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                  ) : (
                    <Feather name="lock" size={14} color="#94a3b8" />
                  )}
                </TouchableOpacity>
              </View>

              {/* Task Title */}
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  TASK TITLE *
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
                  placeholder="e.g., Upload March GST Data"
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={title}
                  onChangeText={setTitle}
                />
              </View>

              {/* Priority */}
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  PRIORITY
                </Text>
                <View style={styles.priorityRow}>
                  {PRIORITIES.map((p) => {
                    const active = priority === p;
                    const pColor = getPriorityColor(p);
                    return (
                      <TouchableOpacity
                        key={p}
                        style={[
                          styles.priorityBtn,
                          {
                            backgroundColor: active
                              ? isDark
                                ? primaryAlpha(0.16)
                                : Brand.orangeBg
                              : isDark
                                ? '#1a1a1a'
                                : '#ffffff',
                            borderColor: active
                              ? pColor
                              : isDark
                                ? '#262626'
                                : '#e2e8f0',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setPriority(p);
                        }}
                      >
                        <Text
                          style={[
                            styles.priorityText,
                            {
                              color: active
                                ? pColor
                                : isDark
                                  ? '#a3a3a3'
                                  : '#64748b',
                            },
                          ]}
                        >
                          {p}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Due Date */}
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  DUE DATE *
                </Text>
                {showDueCalendar ? (
                  <View style={{ marginBottom: 10 }}>
                    <Calendar
                      selectedDate={dueYmd || toYmdDate()}
                      minDate={toYmdDate()}
                      onSelectDate={(ymd) => {
                        hapticFeedback.selection();
                        setDueYmd(ymd);
                        setShowDueCalendar(false);
                      }}
                    />
                  </View>
                ) : null}

                <TouchableOpacity
                  style={[
                    styles.selectorBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: showDueCalendar
                        ? Brand.orange
                        : isDark
                          ? '#262626'
                          : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setShowDueCalendar((prev) => !prev);
                  }}
                >
                  <Feather name="calendar" size={15} color={Brand.orange} />
                  <Text
                    style={[
                      styles.selectorMain,
                      {
                        color: dueYmd
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                            ? '#737373'
                            : '#94a3b8',
                        flex: 1,
                      },
                    ]}
                  >
                    {dueYmd ? formatDateShort(dueYmd) : 'Select due date...'}
                  </Text>
                  <Feather
                    name={showDueCalendar ? 'chevron-down' : 'chevron-up'}
                    size={16}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>
              </View>

              {/* Request File Uploads from Client */}
              <View
                style={[
                  styles.switchRow,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.switchLeft}>
                  <Feather name="paperclip" size={15} color={Brand.orange} />
                  <Text
                    style={[
                      styles.switchTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Request File Uploads from Client
                  </Text>
                </View>
                <Switch
                  value={requireFileUpload}
                  onValueChange={setRequireFileUpload}
                  trackColor={{
                    false: isDark ? '#333333' : '#e2e8f0',
                    true: Brand.orange,
                  }}
                  thumbColor="#ffffff"
                />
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
                  placeholder="Provide any additional context or instructions for the client..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  value={description}
                  onChangeText={setDescription}
                />
              </View>

              {/* Template Data Pre-fill */}
              {activeSheet &&
                Array.isArray(activeSheet.fields) &&
                activeSheet.fields.length > 0 && (
                  <View
                    style={[
                      styles.prefillBox,
                      { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.label,
                        { color: Brand.orange, marginBottom: 8 },
                      ]}
                    >
                      TEMPLATE DATA PRE-FILL
                    </Text>

                    {activeSheet.fields.map((field) => {
                      const val = customData[field.key];
                      return (
                        <View key={field.key} style={styles.dynamicFieldWrap}>
                          <Text
                            style={[
                              styles.dynamicLabel,
                              { color: isDark ? '#d4d4d4' : '#475569' },
                            ]}
                          >
                            {field.name}
                            {field.required ? ' *' : ''}
                          </Text>

                          {field.type === 'FILE' ? (
                            <View
                              style={[
                                styles.fileHintCard,
                                {
                                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                                  borderColor: isDark ? '#262626' : '#e2e8f0',
                                },
                              ]}
                            >
                              <Feather name="upload" size={13} color={Brand.orange} />
                              <Text
                                style={[
                                  styles.fileHintText,
                                  { color: isDark ? '#a3a3a3' : '#64748b' },
                                ]}
                              >
                                Client uploads this file on submission
                              </Text>
                            </View>
                          ) : field.type === 'BOOLEAN' ? (
                            <View
                              style={[
                                styles.boolRow,
                                {
                                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                                  borderColor: isDark ? '#262626' : '#e2e8f0',
                                },
                              ]}
                            >
                              <Text
                                style={{
                                  fontSize: 13,
                                  color: isDark ? '#e5e5e5' : '#334155',
                                  fontWeight: '600',
                                }}
                              >
                                {val ? 'Yes' : 'No'}
                              </Text>
                              <Switch
                                value={Boolean(val)}
                                onValueChange={(next) =>
                                  setCustomData((prev) => ({
                                    ...prev,
                                    [field.key]: next,
                                  }))
                                }
                                trackColor={{
                                  false: isDark ? '#333333' : '#e2e8f0',
                                  true: Brand.orange,
                                }}
                                thumbColor="#ffffff"
                              />
                            </View>
                          ) : field.type === 'DROPDOWN' ? (
                            <TouchableOpacity
                              style={[
                                styles.selectorBox,
                                {
                                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                                  borderColor: isDark ? '#262626' : '#e2e8f0',
                                },
                              ]}
                              onPress={() => {
                                setActiveCustomFieldKey(field.key);
                                setOverlayKind('FIELD_DROPDOWN');
                              }}
                            >
                              <Text
                                style={[
                                  styles.selectorMain,
                                  {
                                    color: val
                                      ? isDark
                                        ? '#ffffff'
                                        : '#0f172a'
                                      : isDark
                                        ? '#737373'
                                        : '#94a3b8',
                                    flex: 1,
                                  },
                                ]}
                              >
                                {val ? String(val) : 'Select an option...'}
                              </Text>
                              <Feather
                                name="chevron-right"
                                size={15}
                                color={isDark ? '#737373' : '#94a3b8'}
                              />
                            </TouchableOpacity>
                          ) : field.type === 'DATE' ? (
                            <TouchableOpacity
                              style={[
                                styles.selectorBox,
                                {
                                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                                  borderColor: isDark ? '#262626' : '#e2e8f0',
                                },
                              ]}
                              onPress={() => {
                                setActiveCustomFieldKey(field.key);
                                setOverlayKind('FIELD_DATE');
                              }}
                            >
                              <Feather
                                name="calendar"
                                size={14}
                                color={Brand.orange}
                              />
                              <Text
                                style={[
                                  styles.selectorMain,
                                  {
                                    color: val
                                      ? isDark
                                        ? '#ffffff'
                                        : '#0f172a'
                                      : isDark
                                        ? '#737373'
                                        : '#94a3b8',
                                    flex: 1,
                                  },
                                ]}
                              >
                                {val
                                  ? formatDateShort(String(val))
                                  : `Select ${field.name.toLowerCase()}`}
                              </Text>
                              <Feather
                                name="chevron-right"
                                size={15}
                                color={isDark ? '#737373' : '#94a3b8'}
                              />
                            </TouchableOpacity>
                          ) : (
                            <TextInput
                              style={[
                                styles.input,
                                {
                                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                                  borderColor: isDark ? '#262626' : '#e2e8f0',
                                  color: isDark ? '#ffffff' : '#0f172a',
                                },
                              ]}
                              placeholder={`Enter ${field.name.toLowerCase()}`}
                              placeholderTextColor={
                                isDark ? '#737373' : '#94a3b8'
                              }
                              keyboardType={
                                field.type === 'NUMBER' ? 'numeric' : 'default'
                              }
                              value={val !== undefined ? String(val) : ''}
                              onChangeText={(txt) =>
                                setCustomData((prev) => ({
                                  ...prev,
                                  [field.key]: txt,
                                }))
                              }
                            />
                          )}
                        </View>
                      );
                    })}
                  </View>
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
                onPress={closeWithAnimation}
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
                style={[styles.submitBtn, { opacity: submitting ? 0.7 : 1 }]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather name="send" size={14} color="#ffffff" />
                    <Text style={styles.submitBtnText}>Allocate Task</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* Full-sheet Overlays */}
            {overlayKind !== 'NONE' ? (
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
                    onPress={() => setOverlayKind('NONE')}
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
                    {overlayKind === 'CLIENT'
                      ? 'Select Client'
                      : overlayKind === 'SHEET'
                        ? 'Select Data Template'
                        : overlayKind === 'FIELD_DATE'
                          ? 'Select Date'
                          : activeDropdownField?.name || 'Select Option'}
                  </Text>
                  <View style={{ width: 34 }} />
                </View>

                {overlayKind === 'FIELD_DATE' ? (
                  <ScrollView contentContainerStyle={{ padding: 16 }}>
                    <Calendar
                      selectedDate={String(
                        (activeCustomFieldKey &&
                          customData[activeCustomFieldKey]) ||
                        toYmdDate()
                      )}
                      onSelectDate={(ymd) => {
                        hapticFeedback.selection();
                        if (activeCustomFieldKey) {
                          setCustomData((prev) => ({
                            ...prev,
                            [activeCustomFieldKey]: ymd,
                          }));
                        }
                        setOverlayKind('NONE');
                      }}
                    />
                  </ScrollView>
                ) : overlayKind === 'FIELD_DROPDOWN' ? (
                  <FlatList
                    data={activeDropdownField?.options || []}
                    keyExtractor={(opt, i) => `${opt}_${i}`}
                    contentContainerStyle={{ padding: 16 }}
                    renderItem={({ item: opt }) => {
                      const currentVal = activeCustomFieldKey
                        ? customData[activeCustomFieldKey]
                        : undefined;
                      const active = currentVal === opt;
                      return (
                        <TouchableOpacity
                          style={[
                            styles.pickerItem,
                            {
                              backgroundColor: active
                                ? isDark
                                  ? primaryAlpha(0.14)
                                  : Brand.orangeBg
                                : isDark
                                  ? '#1a1a1a'
                                  : '#ffffff',
                              borderColor: active
                                ? Brand.orange
                                : isDark
                                  ? '#262626'
                                  : '#e2e8f0',
                            },
                          ]}
                          onPress={() => {
                            if (activeCustomFieldKey) {
                              setCustomData((prev) => ({
                                ...prev,
                                [activeCustomFieldKey]: opt,
                              }));
                            }
                            setOverlayKind('NONE');
                          }}
                        >
                          <Text
                            style={[
                              styles.pickerItemTitle,
                              {
                                color: active
                                  ? Brand.orange
                                  : isDark
                                    ? '#ffffff'
                                    : '#0f172a',
                              },
                            ]}
                          >
                            {opt}
                          </Text>
                          {active ? (
                            <Feather name="check" size={16} color={Brand.orange} />
                          ) : null}
                        </TouchableOpacity>
                      );
                    }}
                  />
                ) : (
                  <>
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
                          placeholder={
                            overlayKind === 'CLIENT'
                              ? 'Search clients...'
                              : 'Search templates...'
                          }
                          placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                          value={overlaySearch}
                          onChangeText={setOverlaySearch}
                          autoCapitalize="none"
                        />
                        {overlaySearch ? (
                          <TouchableOpacity onPress={() => setOverlaySearch('')}>
                            <Feather
                              name="x"
                              size={15}
                              color={isDark ? '#737373' : '#64748b'}
                            />
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </View>

                    {overlayKind === 'CLIENT' ? (
                      loadingClients ? (
                        <View style={styles.centerEmpty}>
                          <ActivityIndicator size="small" color={Brand.orange} />
                        </View>
                      ) : (
                        <FlatList
                          data={filteredClients}
                          keyExtractor={(item) => item.id}
                          keyboardShouldPersistTaps="handled"
                          contentContainerStyle={{
                            paddingHorizontal: 16,
                            paddingBottom: 24,
                          }}
                          renderItem={({ item }) => {
                            const isSelected = selectedClientId === item.id;
                            const subtitle = getClientSubtitle(item);
                            return (
                              <TouchableOpacity
                                style={[
                                  styles.pickerItem,
                                  {
                                    backgroundColor: isSelected
                                      ? isDark
                                        ? primaryAlpha(0.14)
                                        : Brand.orangeBg
                                      : isDark
                                        ? '#1a1a1a'
                                        : '#ffffff',
                                    borderColor: isSelected
                                      ? Brand.orange
                                      : isDark
                                        ? '#262626'
                                        : '#e2e8f0',
                                  },
                                ]}
                                onPress={() => handleSelectClient(item.id)}
                              >
                                <View style={{ flex: 1 }}>
                                  <Text
                                    style={[
                                      styles.pickerItemTitle,
                                      {
                                        color: isSelected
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
                                        styles.pickerItemSub,
                                        { color: isDark ? '#737373' : '#94a3b8' },
                                      ]}
                                      numberOfLines={1}
                                    >
                                      {subtitle}
                                    </Text>
                                  ) : null}
                                </View>
                                {isSelected ? (
                                  <Feather
                                    name="check"
                                    size={16}
                                    color={Brand.orange}
                                  />
                                ) : null}
                              </TouchableOpacity>
                            );
                          }}
                          ListEmptyComponent={
                            <View style={styles.centerEmpty}>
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
                      )
                    ) : (
                      <FlatList
                        data={[
                          {
                            id: '',
                            name: 'No Template (Simple Task)',
                            description: 'Standard client task without form template',
                            fields: [],
                          } as any,
                          ...filteredSheets,
                        ]}
                        keyExtractor={(item) => item.id || 'FREE_TASK'}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{
                          paddingHorizontal: 16,
                          paddingBottom: 24,
                        }}
                        renderItem={({ item }) => {
                          const isSelected = selectedSheetId === item.id;
                          return (
                            <TouchableOpacity
                              style={[
                                styles.pickerItem,
                                {
                                  backgroundColor: isSelected
                                    ? isDark
                                      ? primaryAlpha(0.14)
                                      : Brand.orangeBg
                                    : isDark
                                      ? '#1a1a1a'
                                      : '#ffffff',
                                  borderColor: isSelected
                                    ? Brand.orange
                                    : isDark
                                      ? '#262626'
                                      : '#e2e8f0',
                                },
                              ]}
                              onPress={() => {
                                hapticFeedback.selection();
                                setSelectedSheetId(item.id);
                                setCustomData({});
                                setOverlayKind('NONE');
                              }}
                            >
                              <View style={{ flex: 1 }}>
                                <Text
                                  style={[
                                    styles.pickerItemTitle,
                                    {
                                      color: isSelected
                                        ? Brand.orange
                                        : isDark
                                          ? '#ffffff'
                                          : '#0f172a',
                                    },
                                  ]}
                                >
                                  {item.name}
                                </Text>
                              </View>
                              {isSelected ? (
                                <Feather
                                  name="check"
                                  size={16}
                                  color={Brand.orange}
                                />
                              ) : null}
                            </TouchableOpacity>
                          );
                        }}
                      />
                    )}
                  </>
                )}
              </View>
            ) : null}
          </Animated.View>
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
  headerSub: {
    fontSize: 11.5,
    marginTop: 1,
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
    marginBottom: 15,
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
    minHeight: 80,
  },
  selectorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  selectorMain: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  selectorSub: {
    fontSize: 11,
    marginTop: 2,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  priorityText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginBottom: 15,
  },
  switchLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  prefillBox: {
    marginTop: 6,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  dynamicFieldWrap: {
    marginBottom: 12,
  },
  dynamicLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 5,
  },
  fileHintCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  fileHintText: {
    fontSize: 12,
  },
  boolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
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
  submitBtn: {
    flex: 1.6,
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  submitBtnText: {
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
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    marginHorizontal: 8,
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
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    gap: 10,
  },
  pickerItemTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  pickerItemSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  centerEmpty: {
    alignItems: 'center',
    paddingVertical: 32,
  },
});
