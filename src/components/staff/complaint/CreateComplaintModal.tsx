// Breadcrumb: bas_mobile/src/components/staff/complaint/CreateComplaintModal.tsx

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
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  ClientItem,
  ComplaintOptionItem,
  CreateComplaintPayload,
  complaintService,
} from './complaintService';

export interface CreateComplaintModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  onCreated: () => void;
}

export const CreateComplaintModal: React.FC<CreateComplaintModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  onCreated,
}) => {
  const { isDark } = useTheme();

  // Reset form when opened or closed
  const resetForm = () => {
    setClientId('');
    setClientName('');
    setPhoneNumber('');
    setTargetType('DEPARTMENT');
    setTargetId(departments.length > 0 ? departments[0].id : '');
    setDescription('');
    setPickedFile(null);
    setClientSearchQuery('');
    setShowClientPicker(false);
    setShowTargetPicker(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({
    visible,
    onClose: handleClose,
  });

  // Form Field States
  const [clientId, setClientId] = useState('');
  const [clientName, setClientName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [targetType, setTargetType] = useState<'DEPARTMENT' | 'EMPLOYEE'>('DEPARTMENT');
  const [targetId, setTargetId] = useState('');
  const [description, setDescription] = useState('');

  // Dropdown / Option Data
  const [departments, setDepartments] = useState<ComplaintOptionItem[]>([]);
  const [employees, setEmployees] = useState<ComplaintOptionItem[]>([]);
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);

  // Client Search Picker State
  const [clientSearchQuery, setClientSearchQuery] = useState('');
  const [showClientPicker, setShowClientPicker] = useState(false);

  // Target Picker Modal State
  const [showTargetPicker, setShowTargetPicker] = useState(false);

  // Attachment state
  const [pickedFile, setPickedFile] = useState<{
    uri: string;
    name: string;
    type: string;
    size?: number;
  } | null>(null);

  // Submission State
  const [submitting, setSubmitting] = useState(false);

  // Load dropdown options & initial client list on open
  useEffect(() => {
    if (!visible || !apiUrl || !token) return;

    let isMounted = true;
    setLoadingOptions(true);

    const loadData = async () => {
      try {
        const [opts, clientList] = await Promise.all([
          complaintService.fetchOptions(apiUrl, token),
          complaintService.fetchClients(apiUrl, token),
        ]);

        if (isMounted) {
          setDepartments(opts.departments || []);
          setEmployees(opts.employees || []);
          setClients(clientList || []);

          // Pre-select first department if none selected
          if (opts.departments.length > 0 && !targetId) {
            setTargetId(opts.departments[0].id);
          }
        }
      } catch (err: any) {
        console.warn('Failed to load complaint form options:', err.message);
      } finally {
        if (isMounted) setLoadingOptions(false);
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [visible, apiUrl, token]);

  // Pick Document
  const handlePickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'image/*',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        setPickedFile({
          uri: asset.uri,
          name: asset.name,
          type: asset.mimeType || 'application/octet-stream',
          size: asset.size,
        });
      }
    } catch (err: any) {
      Alert.alert('File Picker', err.message || 'Could not pick document');
    }
  };

  // Filtered clients for quick picker
  const filteredClients = clients.filter((c) => {
    const q = clientSearchQuery.toLowerCase().trim();
    if (!q) return true;
    const name = `${c.firstName || ''} ${c.lastName || ''}`.toLowerCase();
    const firm = (c.companyName || '').toLowerCase();
    const phone = c.phoneNumber || '';
    return name.includes(q) || firm.includes(q) || phone.includes(q);
  });

  const handleSelectClient = (c: ClientItem) => {
    const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim();
    const name = fullName || c.companyName || 'Client';
    setClientId(c.id);
    setClientName(name);
    setPhoneNumber(c.phoneNumber || c.alternatePhoneNumber || '');
    setShowClientPicker(false);
    setClientSearchQuery('');
  };

  // Selected Target label
  const selectedTargetName =
    targetType === 'DEPARTMENT'
      ? departments.find((d) => d.id === targetId)?.name || 'Select Department'
      : employees.find((e) => e.id === targetId)?.name || 'Select Colleague';

  // Submission
  const handleSubmit = async () => {
    if (!clientName.trim()) {
      Alert.alert('Required Field', 'Please enter or select a client name.');
      return;
    }

    if (!phoneNumber.trim()) {
      Alert.alert('Required Field', 'Please provide a valid client phone number.');
      return;
    }

    if (!targetId) {
      Alert.alert(
        'Required Field',
        `Please select a target ${targetType === 'DEPARTMENT' ? 'department' : 'employee'}.`
      );
      return;
    }

    if (!description.trim()) {
      Alert.alert('Required Field', 'Please describe the client grievance / issue.');
      return;
    }

    setSubmitting(true);

    try {
      let uploadedFileUrl: string | undefined = undefined;

      // Upload file first if attached
      if (pickedFile) {
        uploadedFileUrl = await complaintService.uploadFile(apiUrl, token, pickedFile);
      }

      const payload: CreateComplaintPayload = {
        clientId: clientId || 'MANUAL',
        clientName: clientName.trim(),
        phoneNumber: phoneNumber.trim(),
        description: description.trim(),
        targetType,
        targetDeptId: targetType === 'DEPARTMENT' ? targetId : undefined,
        targetEmpId: targetType === 'EMPLOYEE' ? targetId : undefined,
        fileUrl: uploadedFileUrl,
      };

      await complaintService.createComplaint(apiUrl, token, payload);

      if (Platform.OS === 'web') {
        window.alert('Client complaint logged successfully.');
      } else {
        Alert.alert('Success', 'Client escalation has been logged and routed.');
      }

      closeWithAnimation();
      onCreated();
    } catch (err: any) {
      Alert.alert('Submission Error', err.message || 'Failed to submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        style={styles.keyboardWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.overlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={handleBackdropPress}
          />

          <Animated.View
            style={[
              styles.modalContent,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
                transform: [{ translateY }],
              },
            ]}
            {...panResponder.panHandlers}
          >
            {/* Top Handle Bar */}
            <View style={styles.handleBar} />

            {/* Modal Header */}
            <View style={styles.header}>
              <View>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Log Client Complaint
                </Text>
                <Text
                  style={[
                    styles.headerSub,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  Record an escalation and route to responsible team
                </Text>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#ffffff' : '#0f172a'}
                />
              </TouchableOpacity>
            </View>

            {/* Scrollable Form Body */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollBody}
              keyboardShouldPersistTaps="handled"
              scrollEventThrottle={16}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
            >
              {/* 1. Client Selection Card */}
              <View style={styles.formGroup}>
                <View style={styles.labelRow}>
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: isDark ? '#a3a3a3' : '#475569' },
                    ]}
                  >
                    CLIENT INFORMATION <Text style={styles.required}>*</Text>
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowClientPicker(!showClientPicker)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.pickerToggleText}>
                      {showClientPicker ? 'Hide Picker' : 'Pick from CRM'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Searchable Client Picker Accordion */}
                {showClientPicker ? (
                  <View
                    style={[
                      styles.pickerBox,
                      {
                        backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                        borderColor: isDark ? '#333333' : '#e2e8f0',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.pickerSearchRow,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#262626' : '#cbd5e1',
                        },
                      ]}
                    >
                      <Feather
                        name="search"
                        size={14}
                        color={isDark ? '#737373' : '#94a3b8'}
                      />
                      <TextInput
                        style={[
                          styles.pickerSearchInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        placeholder="Search CRM clients..."
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={clientSearchQuery}
                        onChangeText={setClientSearchQuery}
                        autoCapitalize="none"
                      />
                    </View>

                    <ScrollView
                      style={{ maxHeight: 150 }}
                      keyboardShouldPersistTaps="handled"
                    >
                      {filteredClients.slice(0, 15).map((c) => {
                        const name =
                          `${c.firstName || ''} ${c.lastName || ''}`.trim() ||
                          c.companyName ||
                          'Client';
                        return (
                          <TouchableOpacity
                            key={c.id}
                            style={[
                              styles.pickerItem,
                              {
                                borderBottomColor: isDark
                                  ? '#262626'
                                  : '#f1f5f9',
                              },
                            ]}
                            onPress={() => handleSelectClient(c)}
                            activeOpacity={0.7}
                          >
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.pickerItemName,
                                  { color: isDark ? '#ffffff' : '#0f172a' },
                                ]}
                              >
                                {name}
                              </Text>
                              {c.companyName ? (
                                <Text
                                  style={[
                                    styles.pickerItemSub,
                                    { color: isDark ? '#737373' : '#64748b' },
                                  ]}
                                >
                                  {c.companyName}
                                </Text>
                              ) : null}
                            </View>
                            <Text style={styles.pickerItemPhone}>
                              {c.phoneNumber}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                      {filteredClients.length === 0 && (
                        <Text
                          style={[
                            styles.noResults,
                            { color: isDark ? '#737373' : '#94a3b8' },
                          ]}
                        >
                          No matching clients found in CRM
                        </Text>
                      )}
                    </ScrollView>
                  </View>
                ) : null}

                {/* Client Name Input */}
                <View
                  style={[
                    styles.inputWrapper,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#cbd5e1',
                    },
                  ]}
                >
                  <Feather
                    name="user"
                    size={15}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                  <TextInput
                    style={[
                      styles.inputField,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="Client Name / Contact Person"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={clientName}
                    onChangeText={setClientName}
                  />
                </View>
              </View>

              {/* 2. Client Phone Number */}
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  PHONE NUMBER <Text style={styles.required}>*</Text>
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#cbd5e1',
                    },
                  ]}
                >
                  <Feather
                    name="phone"
                    size={15}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                  <TextInput
                    style={[
                      styles.inputField,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="Client contact number"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={phoneNumber}
                    onChangeText={setPhoneNumber}
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              {/* 3. Target Routing (Department vs Employee) */}
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  ASSIGN ESCALATION TO <Text style={styles.required}>*</Text>
                </Text>

                {/* Target Type Segmented Control */}
                <View
                  style={[
                    styles.segmentedControl,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <TouchableOpacity
                    style={[
                      styles.segmentedBtn,
                      targetType === 'DEPARTMENT' && [
                        styles.segmentedBtnActive,
                        { backgroundColor: Brand.orange },
                      ],
                    ]}
                    onPress={() => {
                      setTargetType('DEPARTMENT');
                      if (departments.length > 0) {
                        setTargetId(departments[0].id);
                      }
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather
                      name="grid"
                      size={13}
                      color={targetType === 'DEPARTMENT' ? '#ffffff' : '#737373'}
                    />
                    <Text
                      style={[
                        styles.segmentedBtnText,
                        {
                          color:
                            targetType === 'DEPARTMENT'
                              ? '#ffffff'
                              : isDark
                              ? '#a3a3a3'
                              : '#64748b',
                        },
                      ]}
                    >
                      Department
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.segmentedBtn,
                      targetType === 'EMPLOYEE' && [
                        styles.segmentedBtnActive,
                        { backgroundColor: Brand.orange },
                      ],
                    ]}
                    onPress={() => {
                      setTargetType('EMPLOYEE');
                      if (employees.length > 0) {
                        setTargetId(employees[0].id);
                      }
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather
                      name="user"
                      size={13}
                      color={targetType === 'EMPLOYEE' ? '#ffffff' : '#737373'}
                    />
                    <Text
                      style={[
                        styles.segmentedBtnText,
                        {
                          color:
                            targetType === 'EMPLOYEE'
                              ? '#ffffff'
                              : isDark
                              ? '#a3a3a3'
                              : '#64748b',
                        },
                      ]}
                    >
                      Colleague / Staff
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Target Dropdown / Selection Bar */}
                <TouchableOpacity
                  style={[
                    styles.targetSelectBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#cbd5e1',
                    },
                  ]}
                  onPress={() => setShowTargetPicker(true)}
                  activeOpacity={0.8}
                >
                  <View style={styles.targetSelectLeft}>
                    <Feather
                      name={targetType === 'DEPARTMENT' ? 'grid' : 'user-check'}
                      size={15}
                      color={Brand.orange}
                    />
                    <Text
                      style={[
                        styles.targetSelectText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {selectedTargetName}
                    </Text>
                  </View>

                  <Feather
                    name="chevron-down"
                    size={16}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>
              </View>

              {/* 4. Issue Description */}
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  COMPLAINT DETAILS <Text style={styles.required}>*</Text>
                </Text>
                <View
                  style={[
                    styles.textareaWrapper,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#cbd5e1',
                    },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.textarea,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="Clearly describe the client's concern, affected deliverables, timeline commitments, or any escalations..."
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={description}
                    onChangeText={setDescription}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                  />
                </View>
              </View>

              {/* 5. Document Attachment */}
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  ATTACHMENT (OPTIONAL)
                </Text>

                {pickedFile ? (
                  <View
                    style={[
                      styles.filePreviewBox,
                      {
                        backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                        borderColor: isDark ? '#333333' : '#e2e8f0',
                      },
                    ]}
                  >
                    <View style={styles.fileLeft}>
                      <Feather name="file" size={16} color={Brand.orange} />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.fileName,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                          numberOfLines={1}
                        >
                          {pickedFile.name}
                        </Text>
                        {pickedFile.size ? (
                          <Text
                            style={[
                              styles.fileSize,
                              { color: isDark ? '#737373' : '#94a3b8' },
                            ]}
                          >
                            {(pickedFile.size / 1024).toFixed(1)} KB
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={() => setPickedFile(null)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Feather name="trash-2" size={15} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[
                      styles.uploadTrigger,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#cbd5e1',
                      },
                    ]}
                    onPress={handlePickDocument}
                    activeOpacity={0.7}
                  >
                    <Feather
                      name="paperclip"
                      size={15}
                      color={Brand.orange}
                      style={{ marginRight: 8 }}
                    />
                    <Text
                      style={[
                        styles.uploadTriggerText,
                        { color: isDark ? '#d4d4d4' : '#475569' },
                      ]}
                    >
                      Attach Screenshot or Document (PDF, IMG, DOC)
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={{ height: 20 }} />
            </ScrollView>

            {/* Bottom Submit Action */}
            <View
              style={[
                styles.bottomBar,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderTopColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  submitting && { opacity: 0.7 },
                ]}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.88}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather name="check" size={16} color="#ffffff" />
                    <Text style={styles.submitBtnText}>Submit Complaint</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>

        {/* Modal Target Picker Selector */}
        <Modal
          visible={showTargetPicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowTargetPicker(false)}
        >
          <TouchableOpacity
            style={styles.pickerModalOverlay}
            activeOpacity={1}
            onPress={() => setShowTargetPicker(false)}
          >
            <View
              style={[
                styles.pickerModalContent,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#333333' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.pickerModalTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {targetType === 'DEPARTMENT'
                  ? 'Select Department'
                  : 'Select Colleague'}
              </Text>

              <ScrollView style={{ maxHeight: 300 }}>
                {(targetType === 'DEPARTMENT' ? departments : employees).map(
                  (item) => (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.pickerModalItem,
                        {
                          borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                          backgroundColor:
                            item.id === targetId
                              ? isDark
                                ? '#262626'
                                : '#f8fafc'
                              : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        setTargetId(item.id);
                        setShowTargetPicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerModalItemText,
                          {
                            color:
                              item.id === targetId
                                ? Brand.orange
                                : isDark
                                ? '#ffffff'
                                : '#0f172a',
                            fontWeight: item.id === targetId ? '800' : '500',
                          },
                        ]}
                      >
                        {item.name}
                      </Text>
                      {item.id === targetId && (
                        <Feather name="check" size={16} color={Brand.orange} />
                      )}
                    </TouchableOpacity>
                  )
                )}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  keyboardWrap: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#737373',
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  formGroup: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  required: {
    color: '#ef4444',
  },
  pickerToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  pickerBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    marginBottom: 10,
  },
  pickerSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    marginBottom: 8,
    gap: 6,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 0,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  pickerItemName: {
    fontSize: 13,
    fontWeight: '700',
  },
  pickerItemSub: {
    fontSize: 11,
  },
  pickerItemPhone: {
    fontSize: 11,
    color: Brand.orange,
    fontWeight: '600',
  },
  noResults: {
    textAlign: 'center',
    fontSize: 12,
    paddingVertical: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 8,
  },
  inputField: {
    flex: 1,
    fontSize: 13,
  },
  segmentedControl: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    marginBottom: 8,
  },
  segmentedBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  segmentedBtnActive: {
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  segmentedBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  targetSelectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  targetSelectLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  targetSelectText: {
    fontSize: 13,
    fontWeight: '700',
  },
  textareaWrapper: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    minHeight: 90,
  },
  textarea: {
    fontSize: 13,
    lineHeight: 18,
    textAlignVertical: 'top',
  },
  uploadTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  uploadTriggerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  filePreviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  fileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  fileName: {
    fontSize: 12,
    fontWeight: '700',
  },
  fileSize: {
    fontSize: 10,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    borderTopWidth: 1,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.orange,
    height: 48,
    borderRadius: 14,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
    gap: 8,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  pickerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  pickerModalContent: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  pickerModalTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 12,
  },
  pickerModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
  },
  pickerModalItemText: {
    fontSize: 13,
  },
});

