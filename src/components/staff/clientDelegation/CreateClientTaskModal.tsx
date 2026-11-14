// Breadcrumb: bas_mobile/src/components/staff/clientDelegation/CreateClientTaskModal.tsx
import React, { useState, useEffect, useMemo } from 'react';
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
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  ConsumerSheet,
  ClientItem,
  consumerDelegationService,
} from '../../../services/consumerDelegationService';

interface CreateClientTaskModalProps {
  visible: boolean;
  availableSheets: ConsumerSheet[];
  preselectedSheet?: ConsumerSheet | null;
  clients: ClientItem[];
  apiUrl: string;
  token: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateClientTaskModal: React.FC<CreateClientTaskModalProps> = ({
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

  // Local clients in case initialClients was empty
  const [clientList, setClientList] = useState<ClientItem[]>(initialClients || []);
  const [loadingClients, setLoadingClients] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedSheetId, setSelectedSheetId] = useState('');
  const [priority, setPriority] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [dueDateStr, setDueDateStr] = useState('');
  const [customData, setCustomData] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState(false);

  // In-sheet Picker Views (avoids nested Modal crashes on Android/iOS)
  const [pickerMode, setPickerMode] = useState<'NONE' | 'CLIENT' | 'SHEET'>('NONE');
  const [clientSearch, setClientSearch] = useState('');

  // Sync / Reset on visible change
  useEffect(() => {
    if (visible) {
      setTitle('');
      setDescription('');
      setPriority('MEDIUM');
      setCustomData({});
      setClientSearch('');
      setPickerMode('NONE');

      // Default due date to 3 days from now (YYYY-MM-DD)
      const d = new Date();
      d.setDate(d.getDate() + 3);
      setDueDateStr(d.toISOString().split('T')[0]);

      if (preselectedSheet) {
        setSelectedSheetId(preselectedSheet.id);
        const mappedClient = preselectedSheet.allowedConsumers?.[0]?.id;
        if (mappedClient) {
          setSelectedClientId(mappedClient);
        } else if (initialClients && initialClients.length > 0) {
          setSelectedClientId(initialClients[0].id);
        }
      } else {
        setSelectedSheetId('');
        if (initialClients && initialClients.length > 0) {
          setSelectedClientId(initialClients[0].id);
        }
      }

      // If clients list is empty, fetch clients from API
      if (!initialClients || initialClients.length === 0) {
        if (apiUrl && token) {
          setLoadingClients(true);
          consumerDelegationService
            .getAllClients(apiUrl, token)
            .then((list) => {
              setClientList(list);
              if (list.length > 0 && !selectedClientId) {
                setSelectedClientId(list[0].id);
              }
            })
            .catch((e) => console.warn('Could not load clients:', e))
            .finally(() => setLoadingClients(false));
        }
      } else {
        setClientList(initialClients);
      }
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
    if (!clientSearch.trim()) return clientList;
    const q = clientSearch.toLowerCase();
    return clientList.filter(
      (c) =>
        c.companyName?.toLowerCase().includes(q) ||
        c.firstName?.toLowerCase().includes(q) ||
        c.lastName?.toLowerCase().includes(q) ||
        c.displayId?.toLowerCase().includes(q) ||
        c.emailId?.toLowerCase().includes(q)
    );
  }, [clientList, clientSearch]);

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    setPickerMode('NONE');

    // If no template is preselected, check if this client has a mapped template
    if (!preselectedSheet) {
      const matchingSheet = availableSheets.find((s) =>
        s.allowedConsumers?.some((c) => String(c.id) === String(clientId))
      );
      if (matchingSheet) {
        setSelectedSheetId(matchingSheet.id);
      }
    }
  };

  const handleQuickPresetDate = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setDueDateStr(d.toISOString().split('T')[0]);
  };

  const handleCustomFieldChange = (key: string, val: any) => {
    setCustomData((prev) => ({ ...prev, [key]: val }));
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Validation Error', 'Please enter a task title.');
      return;
    }
    if (!selectedClientId) {
      Alert.alert('Validation Error', 'Please select a client to assign this task.');
      return;
    }
    if (!dueDateStr.trim()) {
      Alert.alert('Validation Error', 'Please provide a valid due date (YYYY-MM-DD).');
      return;
    }

    // Validate required fields in the active sheet
    if (activeSheet && Array.isArray(activeSheet.fields)) {
      for (const f of activeSheet.fields) {
        if (f.required && (customData[f.key] === undefined || customData[f.key] === '')) {
          Alert.alert('Required Field Missing', `Please fill out "${f.name}".`);
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        assigneeId: selectedClientId,
        dueDate: new Date(dueDateStr).toISOString(),
        sheetId: selectedSheetId || undefined,
        customData: Object.keys(customData).length > 0 ? customData : undefined,
      };

      await consumerDelegationService.createDelegation(apiUrl, token, payload);
      Alert.alert('Task Allocated', 'Client delegation task has been created successfully!');
      onSuccess();
      onClose();
    } catch (e: any) {
      Alert.alert('Creation Failed', e.message || 'Unable to create client task.');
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
          if (pickerMode !== 'NONE') {
            setPickerMode('NONE');
          } else {
            onClose();
          }
        }
      }}
    >
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Backdrop Tap to Dismiss */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => {
            if (!submitting) {
              if (pickerMode !== 'NONE') {
                setPickerMode('NONE');
              } else {
                onClose();
              }
            }
          }}
        >
          <View style={styles.backdropBg} />
        </TouchableOpacity>

        {/* Bottom Sheet Container */}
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
                <Feather name="plus-circle" size={16} color={Brand.orange} />
              </View>
              <View>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {pickerMode === 'CLIENT'
                    ? 'Select Client'
                    : pickerMode === 'SHEET'
                    ? 'Select Form Template'
                    : 'Allocate Client Task'}
                </Text>
                <Text
                  style={[
                    styles.headerSub,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  {pickerMode === 'CLIENT'
                    ? 'Choose target consumer or company'
                    : pickerMode === 'SHEET'
                    ? 'Form requirements for this delegation'
                    : 'Direct client assignment & deliverables'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => {
                if (pickerMode !== 'NONE') {
                  setPickerMode('NONE');
                } else {
                  onClose();
                }
              }}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name={pickerMode !== 'NONE' ? 'arrow-left' : 'x'}
                size={16}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {/* 1. SUB-VIEW: CLIENT PICKER */}
          {pickerMode === 'CLIENT' ? (
            <View style={styles.pickerViewContainer}>
              <View
                style={[
                  styles.pickerSearchBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="search" size={15} color={isDark ? '#737373' : '#94a3b8'} />
                <TextInput
                  style={[
                    styles.pickerSearchInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Search by client name, company, ID..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={clientSearch}
                  onChangeText={setClientSearch}
                  autoFocus
                />
                {clientSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setClientSearch('')}>
                    <Feather name="x-circle" size={14} color={isDark ? '#737373' : '#94a3b8'} />
                  </TouchableOpacity>
                )}
              </View>

              {loadingClients ? (
                <View style={styles.pickerLoading}>
                  <ActivityIndicator size="small" color={Brand.orange} />
                  <Text style={{ marginTop: 8, color: isDark ? '#a3a3a3' : '#64748b', fontSize: 12 }}>
                    Loading client roster...
                  </Text>
                </View>
              ) : (
                <ScrollView
                  style={styles.pickerScroll}
                  contentContainerStyle={{ paddingBottom: 24 }}
                  keyboardShouldPersistTaps="handled"
                >
                  {filteredClients.map((c) => {
                    const isSelected = selectedClientId === c.id;
                    const clientName = `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.companyName || 'Unnamed Client';

                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={[
                          styles.clientRow,
                          {
                            backgroundColor: isSelected
                              ? isDark ? 'rgba(249, 115, 22, 0.15)' : '#fff7ed'
                              : isDark ? '#181818' : '#ffffff',
                            borderColor: isSelected ? Brand.orange : isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                        onPress={() => handleSelectClient(c.id)}
                        activeOpacity={0.7}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.clientRowName,
                              { color: isSelected ? Brand.orange : isDark ? '#ffffff' : '#0f172a' },
                            ]}
                          >
                            {clientName}
                          </Text>
                          <Text
                            style={[
                              styles.clientRowSub,
                              { color: isDark ? '#737373' : '#94a3b8' },
                            ]}
                          >
                            {c.companyName ? `${c.companyName} • ` : ''}
                            {c.displayId ? `ID: #${c.displayId} ` : ''}
                            {c.emailId ? `• ${c.emailId}` : ''}
                          </Text>
                        </View>
                        {isSelected && <Feather name="check" size={18} color={Brand.orange} />}
                      </TouchableOpacity>
                    );
                  })}

                  {filteredClients.length === 0 && (
                    <View style={styles.emptyPickerBox}>
                      <Text style={{ color: isDark ? '#737373' : '#94a3b8', fontSize: 13 }}>
                        No clients found matching "{clientSearch}"
                      </Text>
                    </View>
                  )}
                </ScrollView>
              )}
            </View>
          ) : pickerMode === 'SHEET' ? (
            /* 2. SUB-VIEW: SHEET PICKER */
            <View style={styles.pickerViewContainer}>
              <ScrollView
                style={styles.pickerScroll}
                contentContainerStyle={{ paddingBottom: 24 }}
              >
                {/* Free allocation option */}
                <TouchableOpacity
                  style={[
                    styles.clientRow,
                    {
                      backgroundColor: !selectedSheetId
                        ? isDark ? 'rgba(249, 115, 22, 0.15)' : '#fff7ed'
                        : isDark ? '#181818' : '#ffffff',
                      borderColor: !selectedSheetId ? Brand.orange : isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    setSelectedSheetId('');
                    setCustomData({});
                    setPickerMode('NONE');
                  }}
                  activeOpacity={0.7}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.clientRowName,
                        { color: !selectedSheetId ? Brand.orange : isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      No Template (Custom Free Task)
                    </Text>
                    <Text
                      style={[
                        styles.clientRowSub,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      Client can submit plain text, notes and custom attachments
                    </Text>
                  </View>
                  {!selectedSheetId && <Feather name="check" size={18} color={Brand.orange} />}
                </TouchableOpacity>

                {availableSheets.map((s) => {
                  const isSelected = selectedSheetId === s.id;
                  const fieldCount = Array.isArray(s.fields) ? s.fields.length : 0;

                  return (
                    <TouchableOpacity
                      key={s.id}
                      style={[
                        styles.clientRow,
                        {
                          backgroundColor: isSelected
                            ? isDark ? 'rgba(249, 115, 22, 0.15)' : '#fff7ed'
                            : isDark ? '#181818' : '#ffffff',
                          borderColor: isSelected ? Brand.orange : isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => {
                        setSelectedSheetId(s.id);
                        setCustomData({});
                        setPickerMode('NONE');
                      }}
                      activeOpacity={0.7}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.clientRowName,
                            { color: isSelected ? Brand.orange : isDark ? '#ffffff' : '#0f172a' },
                          ]}
                        >
                          {s.name}
                        </Text>
                        <Text
                          style={[
                            styles.clientRowSub,
                            { color: isDark ? '#737373' : '#94a3b8' },
                          ]}
                        >
                          {fieldCount} structured fields • {s.description || 'No description'}
                        </Text>
                      </View>
                      {isSelected && <Feather name="check" size={18} color={Brand.orange} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          ) : (
            /* 3. MAIN FORM VIEW */
            <View style={{ flex: 1 }}>
              <ScrollView
                style={styles.scrollArea}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {/* Task Title */}
                <View style={styles.formGroup}>
                  <Text style={[styles.fieldLabel, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                    TASK TITLE *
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
                    placeholder="e.g. Upload Bank Statement for Q3"
                    placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                    value={title}
                    onChangeText={setTitle}
                  />
                </View>

                {/* Target Client */}
                <View style={styles.formGroup}>
                  <Text style={[styles.fieldLabel, { color: isDark ? '#d4d4d4' : '#334155' }]}>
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
                    onPress={() => setPickerMode('CLIENT')}
                    activeOpacity={0.7}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.selectorMainText,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {selectedClient
                          ? `${selectedClient.firstName || ''} ${selectedClient.lastName || ''}`.trim() ||
                            selectedClient.companyName ||
                            'Selected Client'
                          : 'Tap to choose client...'}
                      </Text>
                      {selectedClient ? (
                        <Text
                          style={[
                            styles.selectorSubText,
                            { color: isDark ? '#737373' : '#94a3b8' },
                          ]}
                          numberOfLines={1}
                        >
                          {selectedClient.companyName ? `${selectedClient.companyName} • ` : ''}
                          ID: #{selectedClient.displayId || selectedClient.id.substring(0, 8)}
                        </Text>
                      ) : null}
                    </View>
                    <Feather name="chevron-down" size={16} color={isDark ? '#737373' : '#94a3b8'} />
                  </TouchableOpacity>
                </View>

                {/* Form Template */}
                <View style={styles.formGroup}>
                  <Text style={[styles.fieldLabel, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                    FORM TEMPLATE (OPTIONAL)
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.selectorBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => setPickerMode('SHEET')}
                    activeOpacity={0.7}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.selectorMainText,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {activeSheet ? activeSheet.name : 'No Template (Free Allocation)'}
                      </Text>
                      <Text
                        style={[
                          styles.selectorSubText,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        {activeSheet
                          ? `${activeSheet.fields.length} dynamic input fields`
                          : 'General document or note request'}
                      </Text>
                    </View>
                    <Feather name="chevron-down" size={16} color={isDark ? '#737373' : '#94a3b8'} />
                  </TouchableOpacity>
                </View>

                {/* Priority Selection */}
                <View style={styles.formGroup}>
                  <Text style={[styles.fieldLabel, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                    PRIORITY
                  </Text>
                  <View style={styles.priorityRow}>
                    {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const).map((p) => {
                      const isSelected = priority === p;
                      const getTheme = () => {
                        switch (p) {
                          case 'CRITICAL':
                            return { bg: '#fee2e2', text: '#ef4444' };
                          case 'HIGH':
                            return { bg: '#ffedd5', text: '#ea580c' };
                          case 'MEDIUM':
                            return { bg: '#eff6ff', text: '#3b82f6' };
                          default:
                            return { bg: '#f1f5f9', text: '#64748b' };
                        }
                      };
                      const pTheme = getTheme();

                      return (
                        <TouchableOpacity
                          key={p}
                          style={[
                            styles.priorityBtn,
                            {
                              backgroundColor: isSelected
                                ? isDark ? 'rgba(249, 115, 22, 0.15)' : pTheme.bg
                                : isDark ? '#1a1a1a' : '#ffffff',
                              borderColor: isSelected ? Brand.orange : isDark ? '#262626' : '#e2e8f0',
                            },
                          ]}
                          onPress={() => setPriority(p)}
                        >
                          <Text
                            style={[
                              styles.priorityBtnText,
                              {
                                color: isSelected ? Brand.orange : isDark ? '#a3a3a3' : '#64748b',
                                fontWeight: isSelected ? '800' : '600',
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

                {/* Due Date & Presets */}
                <View style={styles.formGroup}>
                  <Text style={[styles.fieldLabel, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                    DUE DATE (YYYY-MM-DD) *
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
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                    value={dueDateStr}
                    onChangeText={setDueDateStr}
                  />

                  {/* Date Quick Presets */}
                  <View style={styles.presetsRow}>
                    <TouchableOpacity
                      style={[styles.presetChip, { backgroundColor: isDark ? '#222222' : '#f1f5f9' }]}
                      onPress={() => handleQuickPresetDate(1)}
                    >
                      <Text style={[styles.presetText, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                        +1 Day
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.presetChip, { backgroundColor: isDark ? '#222222' : '#f1f5f9' }]}
                      onPress={() => handleQuickPresetDate(3)}
                    >
                      <Text style={[styles.presetText, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                        +3 Days
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.presetChip, { backgroundColor: isDark ? '#222222' : '#f1f5f9' }]}
                      onPress={() => handleQuickPresetDate(7)}
                    >
                      <Text style={[styles.presetText, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                        +1 Week
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.presetChip, { backgroundColor: isDark ? '#222222' : '#f1f5f9' }]}
                      onPress={() => handleQuickPresetDate(14)}
                    >
                      <Text style={[styles.presetText, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                        +2 Weeks
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Instructions / Description */}
                <View style={styles.formGroup}>
                  <Text style={[styles.fieldLabel, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                    INSTRUCTIONS / NOTES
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
                    placeholder="Enter specific instructions or requirements for the client..."
                    placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                    multiline
                    numberOfLines={3}
                    value={description}
                    onChangeText={setDescription}
                  />
                </View>

                {/* Dynamic Fields of the Selected Template */}
                {activeSheet && activeSheet.fields && activeSheet.fields.length > 0 && (
                  <View style={styles.dynamicFieldsSection}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: Brand.orange, marginBottom: 8 },
                      ]}
                    >
                      TEMPLATE FIELDS ({activeSheet.fields.length})
                    </Text>

                    {activeSheet.fields.map((field) => (
                      <View key={field.key} style={styles.dynamicFieldRow}>
                        <Text
                          style={[
                            styles.dynamicFieldLabel,
                            { color: isDark ? '#d4d4d4' : '#334155' },
                          ]}
                        >
                          {field.name} {field.required ? '*' : ''} ({field.type})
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
                          placeholder={field.required ? 'Required field value' : 'Optional prefill'}
                          placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                          value={customData[field.key] !== undefined ? String(customData[field.key]) : ''}
                          onChangeText={(val) => handleCustomFieldChange(field.key, val)}
                        />
                      </View>
                    ))}
                  </View>
                )}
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
                      <Feather name="send" size={16} color="#ffffff" />
                      <Text style={styles.submitBtnText}>Allocate Task to Client</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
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
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
  },
  textArea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  selectorBox: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectorMainText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  selectorSubText: {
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
    justifyContent: 'center',
  },
  priorityBtnText: {
    fontSize: 11.5,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  presetText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dynamicFieldsSection: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.15)',
    gap: 12,
  },
  dynamicFieldRow: {
    gap: 4,
  },
  dynamicFieldLabel: {
    fontSize: 11.5,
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
  pickerViewContainer: {
    flex: 1,
    padding: 16,
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
    marginBottom: 12,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  pickerScroll: {
    flex: 1,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  clientRowName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  clientRowSub: {
    fontSize: 11,
    marginTop: 2,
  },
  pickerLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  emptyPickerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
});

