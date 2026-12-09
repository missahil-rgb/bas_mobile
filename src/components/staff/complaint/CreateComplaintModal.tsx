// Breadcrumb: bas_mobile/src/components/staff/complaint/CreateComplaintModal.tsx

import React, { useState, useEffect, useMemo, useCallback, useRef, ComponentRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  FlatList,
  Animated,
  Image,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import {
  ClientItem,
  ComplaintOptionItem,
  CreateComplaintPayload,
  complaintService,
} from './complaintService';

export interface PickedComplaintFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

const MAX_ATTACHMENTS = 5;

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
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 28 : 20);

  // Form Field States
  const [clientId, setClientId] = useState('');
  const [clientName, setClientName] = useState('');
  const [firmName, setFirmName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [targetType, setTargetType] = useState<'DEPARTMENT' | 'EMPLOYEE'>('DEPARTMENT');
  const [targetId, setTargetId] = useState('');
  const [description, setDescription] = useState('');

  // Dropdown / Directory Data
  const [departments, setDepartments] = useState<ComplaintOptionItem[]>([]);
  const [employees, setEmployees] = useState<ComplaintOptionItem[]>([]);
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);

  // In-modal Fast View Switchers (NO nested modals for maximum speed & zero lag)
  const [showClientPicker, setShowClientPicker] = useState(false);
  const [clientSearchQuery, setClientSearchQuery] = useState('');

  const [showTargetPicker, setShowTargetPicker] = useState(false);
  const [targetSearchQuery, setTargetSearchQuery] = useState('');

  // Attachment state (up to 5 files)
  const [pickedFiles, setPickedFiles] = useState<PickedComplaintFile[]>([]);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const descInputRef = useRef<ComponentRef<typeof TextInput> | null>(null);

  // Reset form
  const resetForm = useCallback(() => {
    setClientId('');
    setClientName('');
    setFirmName('');
    setPhoneNumber('');
    setTargetType('DEPARTMENT');
    setTargetId('');
    setDescription('');
    setPickedFiles([]);
    setClientSearchQuery('');
    setTargetSearchQuery('');
    setShowClientPicker(false);
    setShowTargetPicker(false);
  }, []);

  const handleClose = useCallback(() => {
    resetForm();
    onClose();
  }, [resetForm, onClose]);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({
    visible,
    onClose: handleClose,
  });

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  // Fast pre-load of options & client list on open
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
          const resolvedClients =
            clientList && clientList.length > 0
              ? clientList
              : opts.clients && opts.clients.length > 0
              ? opts.clients
              : [];

          setDepartments(opts.departments || []);
          setEmployees(opts.employees || []);
          setClients(resolvedClients);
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

  const appendAttachments = (incoming: PickedComplaintFile[]) => {
    if (!incoming.length) return;
    const remaining = MAX_ATTACHMENTS - pickedFiles.length;
    if (remaining <= 0) {
      Alert.alert(
        'Maximum Limit Reached',
        `You can attach up to ${MAX_ATTACHMENTS} files per complaint.`
      );
      return;
    }

    const existingKeys = new Set(
      pickedFiles.map((f) => `${f.name}:${f.size ?? ''}:${f.uri}`)
    );
    const deduped = incoming.filter(
      (f) => !existingKeys.has(`${f.name}:${f.size ?? ''}:${f.uri}`)
    );

    if (deduped.length === 0) return;

    const toAdd = deduped.slice(0, remaining);
    if (deduped.length > remaining) {
      Alert.alert(
        'Attachment Limit',
        `Only ${MAX_ATTACHMENTS} files can be uploaded. Added ${toAdd.length} of ${deduped.length} selected file(s).`
      );
    }
    setPickedFiles((prev) => [...prev, ...toAdd].slice(0, MAX_ATTACHMENTS));
  };

  // Photo Library Multi-Picker (iOS & Android gallery / screenshots, up to 5)
  const handlePickPhoto = async () => {
    const remaining = MAX_ATTACHMENTS - pickedFiles.length;
    if (remaining <= 0) {
      Alert.alert(
        'Maximum Limit Reached',
        `You can attach up to ${MAX_ATTACHMENTS} files per complaint.`
      );
      return;
    }

    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow Photo Library access to attach pictures or screenshots.'
        );
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        orderedSelection: true,
        allowsEditing: false,
        quality: 0.9,
        preferredAssetRepresentationMode:
          ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
        shouldDownloadFromNetwork: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const mapped: PickedComplaintFile[] = res.assets.map((asset, i) => {
          const uriSeg = asset.uri.split('?')[0].split('/').pop() || '';
          const safeName = normalizeImageName(
            asset.fileName || uriSeg || `photo_${Date.now()}_${i + 1}.jpg`,
            asset.uri
          );
          const safeMime =
            asset.mimeType && !/image\/(heic|heif)/i.test(asset.mimeType)
              ? asset.mimeType
              : 'image/jpeg';
          return {
            uri: asset.uri,
            name: safeName,
            type: safeMime,
            size: asset.fileSize,
          };
        });
        appendAttachments(mapped);
      }
    } catch (err: any) {
      Alert.alert('Photo Picker', err?.message || 'Could not open photo library.');
    }
  };

  // Document Multi-Picker (PDF, DOC, Files, up to 5)
  const handlePickDocument = async () => {
    const remaining = MAX_ATTACHMENTS - pickedFiles.length;
    if (remaining <= 0) {
      Alert.alert(
        'Maximum Limit Reached',
        `You can attach up to ${MAX_ATTACHMENTS} files per complaint.`
      );
      return;
    }

    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const mapped: PickedComplaintFile[] = res.assets.map((asset, i) => ({
          uri: asset.uri,
          name: asset.name || `document_${Date.now()}_${i + 1}`,
          type: asset.mimeType || 'application/octet-stream',
          size: asset.size,
        }));
        appendAttachments(mapped);
      }
    } catch (err: any) {
      Alert.alert('File Picker', err?.message || 'Could not pick documents.');
    }
  };

  // Instant Memoized Client Filter (matches RecordPaymentModal for zero search lag)
  const filteredClients = useMemo(() => {
    const q = clientSearchQuery.trim().toLowerCase();
    if (!q) return clients;

    return clients.filter((c) => {
      const display = (c.displayName || '').toLowerCase();
      const person = (c.personName || c.clientName || '').toLowerCase();
      const firm = (c.companyName || '').toLowerCase();
      const cid = (c.displayId || '').toLowerCase();
      const phone = (c.phoneNumber || c.alternatePhoneNumber || '').toLowerCase();

      return (
        display.includes(q) ||
        person.includes(q) ||
        firm.includes(q) ||
        cid.includes(q) ||
        phone.includes(q)
      );
    });
  }, [clients, clientSearchQuery]);

  // Selected Target label
  const selectedTargetName =
    targetType === 'DEPARTMENT'
      ? departments.find((d) => d.id === targetId)?.name || 'Select Department...'
      : employees.find((e) => e.id === targetId)?.name || 'Select Employee...';

  // Memoized Target Filter
  const filteredTargets = useMemo(() => {
    const list = targetType === 'DEPARTMENT' ? departments : employees;
    const q = targetSearchQuery.trim().toLowerCase();
    if (!q) return list;

    return list.filter((item) => {
      const name = item.name.toLowerCase();
      const desig = (item.designation || '').toLowerCase();
      return name.includes(q) || desig.includes(q);
    });
  }, [departments, employees, targetType, targetSearchQuery]);

  // Submission
  const handleSubmit = async () => {
    if (!clientId || !clientName.trim()) {
      Alert.alert('Required Field', 'Please select a client from the client list.');
      return;
    }

    if (!phoneNumber.trim()) {
      Alert.alert('Required Field', 'Phone number is required for this client.');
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
      Alert.alert('Required Field', 'Issue description is required.');
      return;
    }

    setSubmitting(true);

    try {
      const uploadedUrls: string[] = [];

      if (pickedFiles.length > 0) {
        for (const file of pickedFiles) {
          const url = await complaintService.uploadFile(apiUrl, token, file);
          uploadedUrls.push(url);
        }
      }

      const uploadedFileUrl =
        uploadedUrls.length === 0
          ? undefined
          : uploadedUrls.length === 1
            ? uploadedUrls[0]
            : JSON.stringify(uploadedUrls);

      const payload: CreateComplaintPayload = {
        clientId,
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

  // Render Client Item for Virtualized FlatList (Instant Zero-Lag Rendering)
  const renderClientItem = useCallback(
    ({ item }: { item: ClientItem }) => {
      const isSelected = clientId === item.id;
      const title = item.personName || item.displayName || item.clientName || 'Client';
      const firm = item.companyName || '';
      const cid = item.displayId || '';
      const initial = (title || 'C').trim().charAt(0).toUpperCase();

      return (
        <TouchableOpacity
          style={[
            styles.pickerItem,
            {
              backgroundColor: isSelected
                ? isDark
                  ? '#262626'
                  : '#f1f5f9'
                : 'transparent',
              borderBottomColor: isDark ? '#262626' : '#f1f5f9',
            },
          ]}
          onPress={() => {
            setClientId(item.id);
            setClientName(title);
            setFirmName(firm);
            setPhoneNumber(item.phoneNumber || item.alternatePhoneNumber || '');
            setShowClientPicker(false);
            setClientSearchQuery('');
          }}
          activeOpacity={0.7}
        >
          {/* Alphabet Initial Circle */}
          <View
            style={[
              styles.avatarBadge,
              {
                backgroundColor: isSelected
                  ? Brand.orange
                  : isDark
                  ? '#262626'
                  : '#f1f5f9',
              },
            ]}
          >
            <Text
              style={[
                styles.avatarText,
                {
                  color: isSelected
                    ? '#ffffff'
                    : isDark
                    ? '#e5e5e5'
                    : '#475569',
                },
              ]}
            >
              {initial}
            </Text>
          </View>

          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text
              style={[
                styles.pickerItemTitle,
                {
                  color: isSelected
                    ? Brand.orange
                    : isDark
                    ? '#ffffff'
                    : '#0f172a',
                  fontWeight: isSelected ? '800' : '700',
                },
              ]}
              numberOfLines={1}
            >
              {title}
            </Text>

            <View style={styles.clientMetaRow}>
              {firm ? (
                <View style={styles.clientFirmTag}>
                  <Feather
                    name="briefcase"
                    size={10.5}
                    color={isDark ? '#a3a3a3' : '#64748b'}
                  />
                  <Text
                    style={[
                      styles.clientFirmText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                    numberOfLines={1}
                  >
                    {firm}
                  </Text>
                </View>
              ) : null}

              {cid ? (
                <Text
                  style={[
                    styles.clientIdTag,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  • {cid}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.pickerItemRight}>
            {item.phoneNumber ? (
              <Text
                style={[
                  styles.pickerItemPhone,
                  { color: isDark ? '#737373' : '#64748b' },
                ]}
              >
                {item.phoneNumber}
              </Text>
            ) : null}
            {isSelected && (
              <Feather name="check" size={16} color={Brand.orange} />
            )}
          </View>
        </TouchableOpacity>
      );
    },
    [clientId, isDark, phoneNumber]
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (showClientPicker) {
          setShowClientPicker(false);
        } else if (showTargetPicker) {
          setShowTargetPicker(false);
        } else {
          closeWithAnimation();
        }
      }}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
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
        >
          <KeyboardAvoidingView
            style={styles.flexSheet}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {/* Top Handle Bar (drag target only so FlatList/ScrollView scroll cleanly) */}
            <View style={styles.grabberWrapper} {...panResponder.panHandlers}>
              <View style={styles.handleBar} />
            </View>

            {/* VIEW 1: FAST IN-MODAL CLIENT PICKER (Zero lag, virtualized FlatList, matching RecordPaymentModal) */}
            {showClientPicker ? (
              <View style={styles.pickerView}>
                {/* Picker Header */}
                <View
                  style={[
                    styles.navRow,
                    { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                >
                  <TouchableOpacity
                    onPress={() => setShowClientPicker(false)}
                    style={styles.backBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Feather
                      name="arrow-left"
                      size={18}
                      color={isDark ? '#ffffff' : '#0f172a'}
                    />
                    <Text
                      style={[
                        styles.backBtnText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      Back
                    </Text>
                  </TouchableOpacity>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text
                      style={[
                        styles.navTitle,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      Select Client
                    </Text>
                    <View style={styles.alphaTag}>
                      <Text style={styles.alphaTagText}>A–Z</Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => setShowClientPicker(false)}
                    style={[
                      styles.closeBtn,
                      { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                    ]}
                  >
                    <Feather
                      name="x"
                      size={16}
                      color={isDark ? '#d4d4d4' : '#475569'}
                    />
                  </TouchableOpacity>
                </View>

                {/* Instant Search Bar */}
                <View
                  style={[
                    styles.clientSearchBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="search"
                    size={16}
                    color={isDark ? '#737373' : '#94a3b8'}
                    style={{ marginRight: 8 }}
                  />
                  <TextInput
                    style={[
                      styles.clientSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="Search name, firm, CID or phone..."
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={clientSearchQuery}
                    onChangeText={setClientSearchQuery}
                    autoFocus
                    returnKeyType="search"
                  />
                  {clientSearchQuery.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setClientSearchQuery('')}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Feather
                        name="x-circle"
                        size={16}
                        color={isDark ? '#737373' : '#94a3b8'}
                      />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Fast Virtualized FlatList */}
                <FlatList
                  data={filteredClients}
                  keyExtractor={(item) => item.id}
                  renderItem={renderClientItem}
                  style={styles.pickerList}
                  contentContainerStyle={{ paddingBottom: bottomInset + 16 }}
                  initialNumToRender={15}
                  maxToRenderPerBatch={10}
                  windowSize={5}
                  removeClippedSubviews={Platform.OS === 'android'}
                  keyboardShouldPersistTaps="handled"
                  ListEmptyComponent={
                    <View style={styles.pickerEmpty}>
                      <Text
                        style={[
                          styles.pickerEmptyText,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        {loadingOptions
                          ? 'Loading client directory...'
                          : 'No matching clients found.'}
                      </Text>
                    </View>
                  }
                />
              </View>
            ) : showTargetPicker ? (
              /* VIEW 2: FAST IN-MODAL TARGET PICKER (Department vs Employee) */
              <View style={styles.pickerView}>
                <View
                  style={[
                    styles.navRow,
                    { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                >
                  <TouchableOpacity
                    onPress={() => setShowTargetPicker(false)}
                    style={styles.backBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Feather
                      name="arrow-left"
                      size={18}
                      color={isDark ? '#ffffff' : '#0f172a'}
                    />
                    <Text
                      style={[
                        styles.backBtnText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      Back
                    </Text>
                  </TouchableOpacity>

                  <Text
                    style={[
                      styles.navTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {targetType === 'DEPARTMENT'
                      ? 'Select Department'
                      : 'Select Employee'}
                  </Text>

                  <TouchableOpacity
                    onPress={() => setShowTargetPicker(false)}
                    style={[
                      styles.closeBtn,
                      { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                    ]}
                  >
                    <Feather
                      name="x"
                      size={16}
                      color={isDark ? '#d4d4d4' : '#475569'}
                    />
                  </TouchableOpacity>
                </View>

                {/* Target Search Box */}
                <View
                  style={[
                    styles.clientSearchBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="search"
                    size={16}
                    color={isDark ? '#737373' : '#94a3b8'}
                    style={{ marginRight: 8 }}
                  />
                  <TextInput
                    style={[
                      styles.clientSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder={
                      targetType === 'DEPARTMENT'
                        ? 'Search departments...'
                        : 'Search employees...'
                    }
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={targetSearchQuery}
                    onChangeText={setTargetSearchQuery}
                    autoFocus
                    returnKeyType="search"
                  />
                  {targetSearchQuery.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setTargetSearchQuery('')}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Feather
                        name="x-circle"
                        size={16}
                        color={isDark ? '#737373' : '#94a3b8'}
                      />
                    </TouchableOpacity>
                  )}
                </View>

                <FlatList
                  data={filteredTargets}
                  keyExtractor={(item) => item.id}
                  style={styles.pickerList}
                  contentContainerStyle={{ paddingBottom: bottomInset + 16 }}
                  initialNumToRender={15}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => {
                    const isSelected = item.id === targetId;
                    return (
                      <TouchableOpacity
                        style={[
                          styles.pickerItem,
                          {
                            backgroundColor: isSelected
                              ? isDark
                                ? '#262626'
                                : '#f1f5f9'
                              : 'transparent',
                            borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                          },
                        ]}
                        onPress={() => {
                          setTargetId(item.id);
                          setShowTargetPicker(false);
                          setTargetSearchQuery('');
                        }}
                      >
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text
                            style={[
                              styles.pickerItemTitle,
                              {
                                color: isSelected
                                  ? Brand.orange
                                  : isDark
                                  ? '#ffffff'
                                  : '#0f172a',
                                fontWeight: isSelected ? '800' : '600',
                              },
                            ]}
                          >
                            {item.name}
                          </Text>
                          {item.designation ? (
                            <Text
                              style={[
                                styles.pickerItemSub,
                                { color: isDark ? '#737373' : '#64748b' },
                              ]}
                            >
                              {item.designation}
                            </Text>
                          ) : null}
                        </View>
                        {isSelected && (
                          <Feather name="check" size={16} color={Brand.orange} />
                        )}
                      </TouchableOpacity>
                    );
                  }}
                  ListEmptyComponent={
                    <View style={styles.pickerEmpty}>
                      <Text
                        style={[
                          styles.pickerEmptyText,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        {targetType === 'DEPARTMENT'
                          ? 'No departments found.'
                          : 'No employees found.'}
                      </Text>
                    </View>
                  }
                />
              </View>
            ) : (
              /* VIEW 3: MAIN LOG COMPLAINT FORM */
              <>
                {/* Modal Header */}
                <View style={styles.header}>
                  <View>
                    <Text
                      style={[
                        styles.headerTitle,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      Log New Complaint
                    </Text>
                    <Text
                      style={[
                        styles.headerSub,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      {loadingOptions
                        ? 'Loading directory...'
                        : 'Record a client issue or grievance'}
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
                  ref={scrollViewRef}
                  onLayout={handleContainerLayout}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={[
                    styles.scrollBody,
                    { paddingBottom: 140 + androidPaddingBottom },
                  ]}
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="interactive"
                  scrollEventThrottle={16}
                >
                  {/* 1. Client Name (Person) Dropdown */}
                  <View style={styles.formGroup}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#a3a3a3' : '#475569' },
                      ]}
                    >
                      CLIENT NAME (PERSON) <Text style={styles.required}>*</Text>
                    </Text>

                    <TouchableOpacity
                      style={[
                        styles.selectBox,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#cbd5e1',
                        },
                      ]}
                      onPress={() => {
                        setClientSearchQuery('');
                        setShowClientPicker(true);
                      }}
                      activeOpacity={0.8}
                    >
                      <View style={styles.selectLeft}>
                        <Feather
                          name="user"
                          size={15}
                          color={clientName ? Brand.orange : isDark ? '#737373' : '#94a3b8'}
                        />
                        <Text
                          style={[
                            styles.selectText,
                            {
                              color: clientName
                                ? isDark
                                  ? '#ffffff'
                                  : '#0f172a'
                                : isDark
                                ? '#525252'
                                : '#94a3b8',
                              fontWeight: clientName ? '700' : '500',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {clientName || 'Select Client...'}
                        </Text>
                      </View>

                      <Feather
                        name="chevron-down"
                        size={16}
                        color={isDark ? '#737373' : '#94a3b8'}
                      />
                    </TouchableOpacity>
                  </View>

                  {/* 2. Firm Name (Auto-filled, Read-only) */}
                  <View style={styles.formGroup}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#a3a3a3' : '#475569' },
                      ]}
                    >
                      FIRM NAME
                    </Text>
                    <View
                      style={[
                        styles.inputWrapper,
                        styles.readOnlyWrapper,
                        {
                          backgroundColor: isDark ? '#181818' : '#f1f5f9',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather
                        name="briefcase"
                        size={15}
                        color={isDark ? '#525252' : '#94a3b8'}
                      />
                      <TextInput
                        style={[
                          styles.inputField,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                        placeholder="Auto-filled..."
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={firmName}
                        editable={false}
                      />
                    </View>
                  </View>

                  {/* 3. Client Phone Number */}
                  <View
                    style={styles.formGroup}
                    onLayout={(e) =>
                      registerFieldY('phone', e.nativeEvent.layout.y)
                    }
                  >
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
                        placeholder="+91..."
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={phoneNumber}
                        onChangeText={setPhoneNumber}
                        onFocus={() => handleFieldFocus('phone')}
                        keyboardType="phone-pad"
                      />
                    </View>
                  </View>

                  {/* 4. Target Routing (Department vs Employee) */}
                  <View style={styles.formGroup}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#a3a3a3' : '#475569' },
                      ]}
                    >
                      COMPLAINT AGAINST <Text style={styles.required}>*</Text>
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
                          setTargetId('');
                          setTargetSearchQuery('');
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
                          setTargetId('');
                          setTargetSearchQuery('');
                        }}
                        activeOpacity={0.8}
                      >
                        <Feather
                          name="users"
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
                          Employee
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Target Dropdown / Selection Bar */}
                    <TouchableOpacity
                      style={[
                        styles.selectBox,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#cbd5e1',
                        },
                      ]}
                      onPress={() => {
                        setTargetSearchQuery('');
                        setShowTargetPicker(true);
                      }}
                      activeOpacity={0.8}
                    >
                      <View style={styles.selectLeft}>
                        <Feather
                          name={targetType === 'DEPARTMENT' ? 'grid' : 'user'}
                          size={15}
                          color={Brand.orange}
                        />
                        <Text
                          style={[
                            styles.selectText,
                            {
                              color: targetId
                                ? isDark
                                  ? '#ffffff'
                                  : '#0f172a'
                                : isDark
                                ? '#525252'
                                : '#94a3b8',
                              fontWeight: targetId ? '700' : '500',
                            },
                          ]}
                          numberOfLines={1}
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

                  {/* 5. Issue Description */}
                  <View
                    style={styles.formGroup}
                    onLayout={(e) =>
                      registerFieldY('description', e.nativeEvent.layout.y)
                    }
                  >
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#a3a3a3' : '#475569' },
                      ]}
                    >
                      ISSUE DESCRIPTION <Text style={styles.required}>*</Text>
                    </Text>
                    <Pressable
                      onPress={() => descInputRef.current?.focus()}
                      style={[
                        styles.textareaWrapper,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                          borderColor: isDark ? '#262626' : '#cbd5e1',
                        },
                      ]}
                    >
                      <TextInput
                        ref={descInputRef}
                        style={[
                          styles.textarea,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        placeholder="Describe the issue in detail..."
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                        value={description}
                        onChangeText={setDescription}
                        onFocus={() => handleFieldFocus('description')}
                        multiline
                        scrollEnabled={false}
                        textAlignVertical="top"
                      />
                    </Pressable>
                  </View>

                  {/* 6. Attachment (Photos or Documents - Up to 5, Optional) */}
                  <View style={styles.formGroup}>
                    <View style={styles.attachHeaderRow}>
                      <Text
                        style={[
                          styles.fieldLabel,
                          { color: isDark ? '#a3a3a3' : '#475569', marginBottom: 0 },
                        ]}
                      >
                        ATTACHMENTS (OPTIONAL)
                      </Text>
                      <Text
                        style={[
                          styles.attachCountBadge,
                          {
                            color:
                              pickedFiles.length >= MAX_ATTACHMENTS
                                ? Brand.orange
                                : isDark
                                  ? '#8c8c8c'
                                  : '#64748b',
                          },
                        ]}
                      >
                        {pickedFiles.length}/{MAX_ATTACHMENTS}
                      </Text>
                    </View>

                    {pickedFiles.length > 0 ? (
                      <View style={styles.pickedList}>
                        {pickedFiles.map((file, idx) => (
                          <View
                            key={`${file.name}-${idx}`}
                            style={[
                              styles.filePreviewBox,
                              {
                                backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                                borderColor: isDark ? '#333333' : '#e2e8f0',
                              },
                            ]}
                          >
                            <View style={styles.fileLeft}>
                              {String(file.type || '').startsWith('image/') ||
                              /\.(jpg|jpeg|png|webp|gif|heic)$/i.test(file.name || '') ? (
                                <Image
                                  source={{ uri: file.uri }}
                                  style={styles.fileThumb}
                                  resizeMode="cover"
                                />
                              ) : (
                                <Feather name="file" size={16} color={Brand.orange} />
                              )}
                              <View style={{ flex: 1 }}>
                                <Text
                                  style={[
                                    styles.fileName,
                                    { color: isDark ? '#ffffff' : '#0f172a' },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {file.name}
                                </Text>
                                {file.size ? (
                                  <Text
                                    style={[
                                      styles.fileSize,
                                      { color: isDark ? '#737373' : '#94a3b8' },
                                    ]}
                                  >
                                    {(file.size / 1024).toFixed(1)} KB
                                  </Text>
                                ) : null}
                              </View>
                            </View>

                            <TouchableOpacity
                              onPress={() =>
                                setPickedFiles((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <Feather name="trash-2" size={15} color="#ef4444" />
                            </TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    {pickedFiles.length < MAX_ATTACHMENTS ? (
                      <View style={styles.attachRow}>
                        <TouchableOpacity
                          style={[
                            styles.uploadTrigger,
                            {
                              backgroundColor: isDark
                                ? 'rgba(249, 115, 22, 0.12)'
                                : '#fff7ed',
                              borderColor: isDark
                                ? 'rgba(249, 115, 22, 0.35)'
                                : '#fed7aa',
                            },
                          ]}
                          onPress={handlePickPhoto}
                          activeOpacity={0.75}
                        >
                          <Feather
                            name="image"
                            size={15}
                            color={Brand.orange}
                            style={{ marginRight: 6 }}
                          />
                          <Text
                            style={[
                              styles.uploadTriggerText,
                              { color: Brand.orange },
                            ]}
                          >
                            Photo / Image
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.uploadTrigger,
                            {
                              backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                              borderColor: isDark ? '#262626' : '#cbd5e1',
                            },
                          ]}
                          onPress={handlePickDocument}
                          activeOpacity={0.75}
                        >
                          <Feather
                            name="paperclip"
                            size={15}
                            color={Brand.orange}
                            style={{ marginRight: 6 }}
                          />
                          <Text
                            style={[
                              styles.uploadTriggerText,
                              { color: isDark ? '#d4d4d4' : '#475569' },
                            ]}
                          >
                            Browse File
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ) : null}
                  </View>

                  <View style={{ height: 24 }} />
                </ScrollView>

                {/* Bottom Actions Bar */}
                <View
                  style={[
                    styles.bottomBar,
                    {
                      backgroundColor: isDark ? '#141414' : '#ffffff',
                      borderTopColor: isDark ? '#262626' : '#e2e8f0',
                      paddingBottom: Math.max(insets.bottom, 16),
                    },
                  ]}
                >
                  <TouchableOpacity
                    style={[
                      styles.cancelBtn,
                      {
                        backgroundColor: isDark ? '#222222' : '#f1f5f9',
                        borderColor: isDark ? '#333333' : '#e2e8f0',
                      },
                    ]}
                    onPress={closeWithAnimation}
                    activeOpacity={0.7}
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
                        <Feather name="save" size={16} color="#ffffff" />
                        <Text style={styles.submitBtnText}>Log Complaint</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </KeyboardAvoidingView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContent: {
    height: '90%',
    maxHeight: '92%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  flexSheet: {
    flex: 1,
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#737373',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSub: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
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
    paddingTop: 12,
  },
  formGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  required: {
    color: '#ef4444',
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  selectLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    paddingRight: 8,
  },
  selectText: {
    fontSize: 13,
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
  readOnlyWrapper: {
    opacity: 0.9,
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
  textareaWrapper: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    minHeight: 104,
  },
  textarea: {
    fontSize: 13,
    lineHeight: 18,
    minHeight: 84,
    width: '100%',
    textAlignVertical: 'top',
  },
  attachHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  attachCountBadge: {
    fontSize: 11,
    fontWeight: '700',
  },
  pickedList: {
    gap: 8,
    marginBottom: 10,
  },
  attachRow: {
    flexDirection: 'row',
    gap: 10,
  },
  uploadTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  fileThumb: {
    width: 30,
    height: 30,
    borderRadius: 6,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    borderTopWidth: 1,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.orange,
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
    gap: 8,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },

  // In-modal Fast Virtualized Picker Styles (matched to RecordPaymentModal)
  pickerView: {
    flex: 1,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  alphaTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(249, 115, 22, 0.15)',
  },
  alphaTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: Brand.orange,
  },
  clientSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 10,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
  },
  clientSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  pickerList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
  },
  avatarBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  pickerItemTitle: {
    fontSize: 13.5,
  },
  pickerItemSub: {
    fontSize: 11,
    marginTop: 2,
  },
  clientMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  clientFirmTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '75%',
  },
  clientFirmText: {
    fontSize: 11,
  },
  clientIdTag: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  pickerItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pickerItemPhone: {
    fontSize: 11,
    fontWeight: '500',
  },
  pickerEmpty: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  pickerEmptyText: {
    fontSize: 12,
  },
});
