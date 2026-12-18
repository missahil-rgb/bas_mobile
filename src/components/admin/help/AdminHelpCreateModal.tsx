// Breadcrumb: bas_mobile/src/components/admin/help/AdminHelpCreateModal.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  FlatList,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
  Animated,
  Image,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { Calendar } from '../../common/Calendar';
import { FileAttachment } from '../../../utils/uploadHelper';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminHelpTemplate,
  HELP_CATEGORIES,
  HELP_PRIORITIES,
  HelpEmployeeOption,
  adminHelpService,
} from './adminHelpService';

export interface AdminHelpCreateModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  currentUserId?: string;
  employees: HelpEmployeeOption[];
  templates: AdminHelpTemplate[];
  onCreated: () => void;
}

const toLocalDateStr = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;

const addDaysDateStr = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDateStr(d);
};

const partsToIsoString = (
  dateStr: string,
  hourStr: string,
  minStr: string,
  periodStr: 'AM' | 'PM'
): string | null => {
  if (!dateStr || !dateStr.trim()) return null;
  const [year, month, day] = dateStr.trim().split('-').map(Number);
  const parsedH = parseInt(hourStr, 10);
  const parsedM = parseInt(minStr, 10);
  let h = isNaN(parsedH) ? 12 : Math.min(12, Math.max(1, parsedH));
  const min = isNaN(parsedM) ? 0 : Math.min(59, Math.max(0, parsedM));
  if (isNaN(year) || isNaN(month) || isNaN(day)) {
    return null;
  }
  if (periodStr === 'PM' && h !== 12) h += 12;
  if (periodStr === 'AM' && h === 12) h = 0;
  const d = new Date(year, month - 1, day, h, min, 0, 0);
  return isNaN(d.getTime()) ? null : d.toISOString();
};

const normalizeHour = (val: string): string => {
  const n = parseInt(val, 10);
  if (isNaN(n)) return '07';
  const clamped = Math.min(12, Math.max(1, n));
  return String(clamped).padStart(2, '0');
};

const normalizeMinute = (val: string): string => {
  const n = parseInt(val, 10);
  if (isNaN(n)) return '00';
  const clamped = Math.min(59, Math.max(0, n));
  return String(clamped).padStart(2, '0');
};

export const AdminHelpCreateModal: React.FC<AdminHelpCreateModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  currentUserId,
  employees,
  templates,
  onCreated,
}) => {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 18);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('NONE');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [priority, setPriority] = useState('MEDIUM');
  const [resolverId, setResolverId] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [dueDateStr, setDueDateStr] = useState(() => addDaysDateStr(1));
  const [dueHour, setDueHour] = useState('07');
  const [dueMinute, setDueMinute] = useState('00');
  const [duePeriod, setDuePeriod] = useState<'AM' | 'PM'>('PM');
  const [attachment, setAttachment] = useState<FileAttachment | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Fast in-modal subviews (avoids nested ScrollView & nested Modal issues)
  const [showAssigneePicker, setShowAssigneePicker] = useState(false);
  const [showDateTimePicker, setShowDateTimePicker] = useState(false);
  const [draftDateStr, setDraftDateStr] = useState(() => addDaysDateStr(1));
  const [draftHour, setDraftHour] = useState('07');
  const [draftMinute, setDraftMinute] = useState('00');
  const [draftPeriod, setDraftPeriod] = useState<'AM' | 'PM'>('PM');

  const resetForm = useCallback(() => {
    setTitle('');
    setDescription('');
    setCategory('GENERAL');
    setPriority('MEDIUM');
    setResolverId('');
    setEmployeeSearch('');
    const tomorrow = addDaysDateStr(1);
    setDueDateStr(tomorrow);
    setDueHour('07');
    setDueMinute('00');
    setDuePeriod('PM');
    setDraftDateStr(tomorrow);
    setDraftHour('07');
    setDraftMinute('00');
    setDraftPeriod('PM');
    setAttachment(null);
    setShowAssigneePicker(false);
    setShowDateTimePicker(false);
    const def = templates.find((t) => t.isDefault);
    setSelectedTemplateId(def ? def.id : 'NONE');
  }, [templates]);

  const openDateTimePicker = () => {
    hapticFeedback.selection();
    setDraftDateStr(dueDateStr || addDaysDateStr(1));
    setDraftHour(dueHour);
    setDraftMinute(dueMinute);
    setDraftPeriod(duePeriod);
    setShowDateTimePicker(true);
  };

  const applyDateTimePicker = () => {
    hapticFeedback.selection();
    const h = normalizeHour(draftHour);
    const m = normalizeMinute(draftMinute);
    setDueDateStr(draftDateStr || addDaysDateStr(1));
    setDueHour(h);
    setDueMinute(m);
    setDuePeriod(draftPeriod);
    setShowDateTimePicker(false);
  };

  const handleClose = useCallback(() => {
    resetForm();
    onClose();
  }, [resetForm, onClose]);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose: handleClose });

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  useEffect(() => {
    if (visible) {
      resetForm();
    }
  }, [visible, resetForm]);

  const activeTemplateFields = useMemo(() => {
    if (selectedTemplateId === 'NONE') return [];
    const found = templates.find((t) => t.id === selectedTemplateId);
    return found?.fields || [];
  }, [selectedTemplateId, templates]);

  // Exclude self since backend rejects resolverId === requesterId
  const selectableEmployees = useMemo(() => {
    if (!currentUserId) return employees;
    return employees.filter((e) => String(e.userId) !== String(currentUserId));
  }, [employees, currentUserId]);

  const filteredEmployees = useMemo(() => {
    const q = employeeSearch.trim().toLowerCase();
    if (!q) return selectableEmployees;
    return selectableEmployees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.username.toLowerCase().includes(q) ||
        (e.department || '').toLowerCase().includes(q)
    );
  }, [selectableEmployees, employeeSearch]);

  const selectedEmployee = useMemo(
    () => selectableEmployees.find((e) => e.userId === resolverId) || null,
    [selectableEmployees, resolverId]
  );

  const pickImageFromLibrary = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Permission Needed',
          'Please allow photo library access to attach a screenshot or image.'
        );
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        const fallbackName =
          asset.fileName ||
          asset.uri.split('/').pop() ||
          `screenshot_${Date.now()}.jpg`;
        setAttachment({
          uri: asset.uri,
          name: fallbackName,
          type: asset.mimeType || 'image/jpeg',
          size: asset.fileSize,
        });
      }
    } catch (err: any) {
      Alert.alert(
        'Image Selection Failed',
        err?.message || 'Unable to select image.'
      );
    }
  };

  const pickFromCamera = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Permission Needed',
          'Please allow camera access to capture a photo.'
        );
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        setAttachment({
          uri: asset.uri,
          name: asset.fileName || `photo_${Date.now()}.jpg`,
          type: asset.mimeType || 'image/jpeg',
          size: asset.fileSize,
        });
      }
    } catch (err: any) {
      Alert.alert(
        'Camera Failed',
        err?.message || 'Unable to capture photo.'
      );
    }
  };

  const pickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['*/*'],
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        setAttachment({
          uri: asset.uri,
          name: asset.name || 'attachment',
          type: asset.mimeType || 'application/octet-stream',
          size: asset.size,
        });
      }
    } catch (err: any) {
      Alert.alert(
        'Attachment Failed',
        err?.message || 'Unable to pick document.'
      );
    }
  };

  const handleOpenAttachmentMenu = () => {
    hapticFeedback.selection();
    Alert.alert('Attach Proof / Document', 'Choose attachment source:', [
      { text: 'Photo Library', onPress: pickImageFromLibrary },
      { text: 'Take Photo', onPress: pickFromCamera },
      { text: 'Browse Files', onPress: pickDocument },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Subject', 'Please provide a brief issue title.');
      return;
    }
    if (!description.trim()) {
      Alert.alert(
        'Missing Description',
        'Please describe the issue or request details.'
      );
      return;
    }
    if (!resolverId) {
      Alert.alert(
        'Missing Assignee',
        'Please select a colleague to assign this slip to.'
      );
      return;
    }

    let dueIso: string | null = null;
    if (dueDateStr.trim()) {
      dueIso = partsToIsoString(dueDateStr, dueHour, dueMinute, duePeriod);
      if (!dueIso) {
        Alert.alert('Invalid Due Date', 'Please pick a valid due date & time.');
        return;
      }
    }

    setSubmitting(true);
    try {
      await adminHelpService.createRequest(apiUrl, token, {
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        resolverId,
        dueDate: dueIso,
        dynamicFields: activeTemplateFields,
        file: attachment,
      });
      hapticFeedback.success();
      Alert.alert('Success', 'Help Slip raised successfully!');
      onCreated();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create Help Slip.');
    } finally {
      setSubmitting(false);
    }
  };

  const todayStr = useMemo(() => toLocalDateStr(new Date()), []);
  const isImageAttachment =
    !!attachment?.type?.startsWith('image/') ||
    /\.(jpg|jpeg|png|webp|gif|heic)$/i.test(attachment?.name || '');

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={() => {
        if (showDateTimePicker) {
          setShowDateTimePicker(false);
          return;
        }
        if (showAssigneePicker) {
          setShowAssigneePicker(false);
          return;
        }
        closeWithAnimation();
      }}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            showAssigneePicker && {
              height: '82%',
            },
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.handleWrap} {...panResponder.panHandlers}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {showAssigneePicker ? (
            <View style={styles.pickerContainer}>
              <View
                style={[
                  styles.header,
                  { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <TouchableOpacity
                  style={styles.pickerBackBtn}
                  onPress={() => setShowAssigneePicker(false)}
                >
                  <Feather
                    name="arrow-left"
                    size={17}
                    color={isDark ? '#ffffff' : '#0f172a'}
                  />
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Assign Colleague
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.closeBtn,
                    { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                  onPress={() => setShowAssigneePicker(false)}
                >
                  <Feather
                    name="x"
                    size={17}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.pickerSearchWrap}>
                <View
                  style={[
                    styles.pickerSearchBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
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
                    placeholder="Search colleague by name, username, dept..."
                    placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                    value={employeeSearch}
                    onChangeText={setEmployeeSearch}
                    autoFocus
                    returnKeyType="search"
                  />
                  {employeeSearch.length > 0 && (
                    <TouchableOpacity onPress={() => setEmployeeSearch('')}>
                      <Feather
                        name="x-circle"
                        size={15}
                        color={isDark ? '#737373' : '#94a3b8'}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <FlatList
                data={filteredEmployees}
                keyExtractor={(item) => item.userId}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: bottomInset + 16 }}
                ListEmptyComponent={
                  <Text
                    style={[
                      styles.empEmpty,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    No matching colleagues found.
                  </Text>
                }
                renderItem={({ item }) => {
                  const selected = resolverId === item.userId;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.empItem,
                        {
                          borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                          backgroundColor: selected
                            ? isDark
                              ? primaryAlpha(0.14)
                              : Brand.orangeBg
                            : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setResolverId(item.userId);
                        setShowAssigneePicker(false);
                      }}
                    >
                      <View style={styles.empMeta}>
                        <Text
                          style={[
                            styles.empName,
                            {
                              color: selected
                                ? Brand.orange
                                : isDark
                                  ? '#f5f5f5'
                                  : '#0f172a',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        <Text
                          style={[
                            styles.empSub,
                            { color: isDark ? '#737373' : '#64748b' },
                          ]}
                          numberOfLines={1}
                        >
                          @{item.username}
                          {item.department ? ` · ${item.department}` : ''}
                        </Text>
                      </View>
                      {selected && (
                        <Feather name="check" size={16} color={Brand.orange} />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          ) : showDateTimePicker ? (
            <View>
              <View
                style={[
                  styles.header,
                  { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <TouchableOpacity
                  style={styles.pickerBackBtn}
                  onPress={() => setShowDateTimePicker(false)}
                >
                  <Feather
                    name="arrow-left"
                    size={17}
                    color={isDark ? '#ffffff' : '#0f172a'}
                  />
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Due Date (Incl. Time)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.closeBtn,
                    { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                  onPress={() => setShowDateTimePicker(false)}
                >
                  <Feather
                    name="x"
                    size={17}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  padding: 16,
                  paddingBottom: bottomInset + androidPaddingBottom + 16,
                  gap: 14,
                }}
              >
                <Calendar
                  selectedDate={draftDateStr || addDaysDateStr(1)}
                  minDate={todayStr}
                  title="Pick Target Date"
                  onSelectDate={(dateStr) => {
                    hapticFeedback.selection();
                    setDraftDateStr(dateStr);
                  }}
                />

                {/* Flatpickr-style Inline Time Selector (Hour : Minute + AM/PM) */}
                <View
                  style={[
                    styles.timeBarCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.timeBarTopRow}>
                    <View style={styles.timeBarLabelRow}>
                      <Feather name="clock" size={14} color={Brand.orange} />
                      <Text
                        style={[
                          styles.label,
                          {
                            color: isDark ? '#a3a3a3' : '#64748b',
                            marginBottom: 0,
                          },
                        ]}
                      >
                        SELECT TIME
                      </Text>
                    </View>
                    <Text style={styles.timeFormatPreview}>
                      {draftDateStr} {normalizeHour(draftHour)}:
                      {normalizeMinute(draftMinute)} {draftPeriod}
                    </Text>
                  </View>

                  <View style={styles.flatpickrTimeRow}>
                    {/* Hour Stepper + Input */}
                    <View
                      style={[
                        styles.spinnerBox,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#333333' : '#cbd5e1',
                        },
                      ]}
                    >
                      <TouchableOpacity
                        style={styles.spinnerBtn}
                        onPress={() => {
                          hapticFeedback.selection();
                          const cur = parseInt(normalizeHour(draftHour), 10);
                          const prev = cur <= 1 ? 12 : cur - 1;
                          setDraftHour(String(prev).padStart(2, '0'));
                        }}
                      >
                        <Feather
                          name="minus"
                          size={14}
                          color={isDark ? '#d4d4d4' : '#475569'}
                        />
                      </TouchableOpacity>

                      <TextInput
                        style={[
                          styles.spinnerInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        value={draftHour}
                        keyboardType="number-pad"
                        maxLength={2}
                        selectTextOnFocus
                        onChangeText={(txt) =>
                          setDraftHour(txt.replace(/[^0-9]/g, ''))
                        }
                        onBlur={() => setDraftHour(normalizeHour(draftHour))}
                      />

                      <TouchableOpacity
                        style={styles.spinnerBtn}
                        onPress={() => {
                          hapticFeedback.selection();
                          const cur = parseInt(normalizeHour(draftHour), 10);
                          const next = cur >= 12 ? 1 : cur + 1;
                          setDraftHour(String(next).padStart(2, '0'));
                        }}
                      >
                        <Feather
                          name="plus"
                          size={14}
                          color={isDark ? '#d4d4d4' : '#475569'}
                        />
                      </TouchableOpacity>
                    </View>

                    <Text
                      style={[
                        styles.timeColon,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      :
                    </Text>

                    {/* Minute Stepper + Input */}
                    <View
                      style={[
                        styles.spinnerBox,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#333333' : '#cbd5e1',
                        },
                      ]}
                    >
                      <TouchableOpacity
                        style={styles.spinnerBtn}
                        onPress={() => {
                          hapticFeedback.selection();
                          const cur = parseInt(
                            normalizeMinute(draftMinute),
                            10
                          );
                          const prev = (cur + 55) % 60;
                          setDraftMinute(String(prev).padStart(2, '0'));
                        }}
                      >
                        <Feather
                          name="minus"
                          size={14}
                          color={isDark ? '#d4d4d4' : '#475569'}
                        />
                      </TouchableOpacity>

                      <TextInput
                        style={[
                          styles.spinnerInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        value={draftMinute}
                        keyboardType="number-pad"
                        maxLength={2}
                        selectTextOnFocus
                        onChangeText={(txt) =>
                          setDraftMinute(txt.replace(/[^0-9]/g, ''))
                        }
                        onBlur={() =>
                          setDraftMinute(normalizeMinute(draftMinute))
                        }
                      />

                      <TouchableOpacity
                        style={styles.spinnerBtn}
                        onPress={() => {
                          hapticFeedback.selection();
                          const cur = parseInt(
                            normalizeMinute(draftMinute),
                            10
                          );
                          const next = (cur + 5) % 60;
                          setDraftMinute(String(next).padStart(2, '0'));
                        }}
                      >
                        <Feather
                          name="plus"
                          size={14}
                          color={isDark ? '#d4d4d4' : '#475569'}
                        />
                      </TouchableOpacity>
                    </View>

                    {/* AM / PM Toggle */}
                    <TouchableOpacity
                      style={[
                        styles.ampmToggleBtn,
                        { backgroundColor: Brand.orange },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setDraftPeriod((p) => (p === 'AM' ? 'PM' : 'AM'));
                      }}
                      activeOpacity={0.82}
                    >
                      <Text style={styles.ampmToggleText}>{draftPeriod}</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Quick Minute Snaps */}
                  <View style={styles.quickMinRow}>
                    {['00', '15', '30', '45'].map((m) => {
                      const active = normalizeMinute(draftMinute) === m;
                      return (
                        <TouchableOpacity
                          key={m}
                          style={[
                            styles.quickMinChip,
                            {
                              backgroundColor: active
                                ? isDark
                                  ? primaryAlpha(0.18)
                                  : Brand.orangeBg
                                : isDark
                                  ? '#141414'
                                  : '#ffffff',
                              borderColor: active
                                ? Brand.orange
                                : isDark
                                  ? '#2e2e2e'
                                  : '#cbd5e1',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setDraftMinute(m);
                          }}
                        >
                          <Text
                            style={[
                              styles.quickMinText,
                              {
                                color: active
                                  ? Brand.orange
                                  : isDark
                                    ? '#a3a3a3'
                                    : '#475569',
                              },
                            ]}
                          >
                            :{m}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.footerRow}>
                  <TouchableOpacity
                    style={[
                      styles.cancelBtn,
                      { borderColor: isDark ? '#333333' : '#cbd5e1' },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setDueDateStr('');
                      setShowDateTimePicker(false);
                    }}
                  >
                    <Text
                      style={[styles.cancelBtnText, { color: '#f43f5e' }]}
                    >
                      Clear Date
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.submitBtn}
                    onPress={applyDateTimePicker}
                  >
                    <Feather name="check" size={15} color="#ffffff" />
                    <Text style={styles.submitBtnText}>Apply Date & Time</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          ) : (
            <>
              <View
                style={[
                  styles.header,
                  { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <View style={styles.headerLeft}>
                  <Feather name="help-circle" size={17} color={Brand.orange} />
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Raise Help Slip
                  </Text>
                </View>
                <TouchableOpacity
                  style={[
                    styles.closeBtn,
                    { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                  onPress={closeWithAnimation}
                >
                  <Feather
                    name="x"
                    size={17}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                ref={scrollViewRef}
                onScroll={handleScroll}
                onScrollEndDrag={handleScrollEndDrag}
                scrollEventThrottle={16}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                  styles.body,
                  { paddingBottom: bottomInset + androidPaddingBottom + 24 },
                ]}
              >
                {/* Template Selector */}
                {templates.length > 0 && (
                  <View
                    style={[
                      styles.templateBox,
                      {
                        backgroundColor: isDark
                          ? 'rgba(99, 102, 241, 0.1)'
                          : '#eef2ff',
                        borderColor: isDark
                          ? 'rgba(99, 102, 241, 0.3)'
                          : '#c7d2fe',
                      },
                    ]}
                  >
                    <Text style={styles.templateLabel}>REQUEST TEMPLATE</Text>
                    <ScrollView
                      horizontal
                      nestedScrollEnabled
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.chipStrip}
                    >
                      {templates.map((t) => {
                        const active = selectedTemplateId === t.id;
                        return (
                          <TouchableOpacity
                            key={t.id}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: active
                                  ? '#6366f1'
                                  : isDark
                                    ? '#141414'
                                    : '#ffffff',
                                borderColor: active
                                  ? '#6366f1'
                                  : isDark
                                    ? '#333333'
                                    : '#cbd5e1',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              setSelectedTemplateId(t.id);
                            }}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                {
                                  color: active
                                    ? '#ffffff'
                                    : isDark
                                      ? '#e5e5e5'
                                      : '#334155',
                                },
                              ]}
                            >
                              {t.name}
                              {t.isDefault ? ' (Default)' : ''}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}

                      <TouchableOpacity
                        style={[
                          styles.chip,
                          {
                            backgroundColor:
                              selectedTemplateId === 'NONE'
                                ? '#6366f1'
                                : isDark
                                  ? '#141414'
                                  : '#ffffff',
                            borderColor:
                              selectedTemplateId === 'NONE'
                                ? '#6366f1'
                                : isDark
                                  ? '#333333'
                                  : '#cbd5e1',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setSelectedTemplateId('NONE');
                        }}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            {
                              color:
                                selectedTemplateId === 'NONE'
                                  ? '#ffffff'
                                  : isDark
                                    ? '#e5e5e5'
                                    : '#334155',
                            },
                          ]}
                        >
                          General Query (No Form)
                        </Text>
                      </TouchableOpacity>
                    </ScrollView>
                    {activeTemplateFields.length > 0 && (
                      <Text
                        style={[
                          styles.templateNote,
                          { color: isDark ? '#a5b4fc' : '#4f46e5' },
                        ]}
                      >
                        Resolver must answer:{' '}
                        <Text style={{ fontWeight: '800' }}>
                          {activeTemplateFields
                            .map((f) => f.label || 'Field')
                            .join(', ')}
                        </Text>
                      </Text>
                    )}
                  </View>
                )}

                {/* Subject */}
                <View
                  onLayout={(e) =>
                    registerFieldY('title', e.nativeEvent.layout.y)
                  }
                >
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    SUBJECT *
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                        color: isDark ? '#ffffff' : '#0f172a',
                      },
                    ]}
                    placeholder="Brief issue title..."
                    placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                    value={title}
                    onChangeText={setTitle}
                    onFocus={() => handleFieldFocus('title')}
                  />
                </View>

                {/* Category */}
                <View>
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    CATEGORY
                  </Text>
                  <ScrollView
                    horizontal
                    nestedScrollEnabled
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipStrip}
                  >
                    {HELP_CATEGORIES.map((cat) => {
                      const active = category === cat.key;
                      return (
                        <TouchableOpacity
                          key={cat.key}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: active
                                ? Brand.orange
                                : isDark
                                  ? '#1a1a1a'
                                  : '#f8fafc',
                              borderColor: active
                                ? Brand.orange
                                : isDark
                                  ? '#2e2e2e'
                                  : '#cbd5e1',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setCategory(cat.key);
                          }}
                        >
                          <Feather
                            name={cat.icon}
                            size={12}
                            color={
                              active
                                ? '#ffffff'
                                : isDark
                                  ? '#a3a3a3'
                                  : '#64748b'
                            }
                          />
                          <Text
                            style={[
                              styles.chipText,
                              {
                                color: active
                                  ? '#ffffff'
                                  : isDark
                                    ? '#d4d4d4'
                                    : '#334155',
                              },
                            ]}
                          >
                            {cat.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                {/* Priority */}
                <View>
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    PRIORITY
                  </Text>
                  <View style={styles.priorityRow}>
                    {HELP_PRIORITIES.map((p) => {
                      const active = priority === p.key;
                      return (
                        <TouchableOpacity
                          key={p.key}
                          style={[
                            styles.priorityBtn,
                            {
                              backgroundColor: active
                                ? p.color
                                : isDark
                                  ? '#1a1a1a'
                                  : '#f8fafc',
                              borderColor: active
                                ? p.color
                                : isDark
                                  ? '#2e2e2e'
                                  : '#cbd5e1',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setPriority(p.key);
                          }}
                        >
                          <Text
                            style={[
                              styles.priorityText,
                              {
                                color: active
                                  ? '#ffffff'
                                  : isDark
                                    ? '#d4d4d4'
                                    : '#475569',
                              },
                            ]}
                          >
                            {p.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Assignee Selector Button (Opens Clean FlatList View) */}
                <View>
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    ASSIGN TO *
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.selectTrigger,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: selectedEmployee
                          ? Brand.orange
                          : isDark
                            ? '#2e2e2e'
                            : '#cbd5e1',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setShowAssigneePicker(true);
                    }}
                    activeOpacity={0.78}
                  >
                    <Feather
                      name={selectedEmployee ? 'user-check' : 'user'}
                      size={15}
                      color={
                        selectedEmployee
                          ? Brand.orange
                          : isDark
                            ? '#737373'
                            : '#94a3b8'
                      }
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.selectTriggerTitle,
                          {
                            color: selectedEmployee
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
                        {selectedEmployee
                          ? selectedEmployee.name
                          : 'Select colleague to assign...'}
                      </Text>
                      {selectedEmployee && (
                        <Text
                          style={[
                            styles.selectTriggerSub,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                          numberOfLines={1}
                        >
                          @{selectedEmployee.username}
                          {selectedEmployee.department
                            ? ` · ${selectedEmployee.department}`
                            : ''}
                        </Text>
                      )}
                    </View>
                    {selectedEmployee ? (
                      <TouchableOpacity
                        onPress={() => setResolverId('')}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Feather
                          name="x-circle"
                          size={15}
                          color={isDark ? '#737373' : '#94a3b8'}
                        />
                      </TouchableOpacity>
                    ) : (
                      <Feather
                        name="chevron-right"
                        size={16}
                        color={isDark ? '#737373' : '#94a3b8'}
                      />
                    )}
                  </TouchableOpacity>
                </View>

                {/* Due Date (Incl. Time) matching Portal HelpRequestForm */}
                <View>
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    DUE DATE (INCL. TIME)
                  </Text>
                  <View style={styles.presetRow}>
                    {[
                      { label: 'Tomorrow', val: addDaysDateStr(1) },
                      { label: '+3 Days', val: addDaysDateStr(3) },
                      { label: '+7 Days', val: addDaysDateStr(7) },
                      { label: 'None', val: '' },
                    ].map((preset) => {
                      const active = dueDateStr === preset.val;
                      return (
                        <TouchableOpacity
                          key={preset.label}
                          style={[
                            styles.presetBtn,
                            {
                              backgroundColor: active
                                ? Brand.orange
                                : isDark
                                  ? '#1a1a1a'
                                  : '#f8fafc',
                              borderColor: active
                                ? Brand.orange
                                : isDark
                                  ? '#2e2e2e'
                                  : '#cbd5e1',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setDueDateStr(preset.val);
                          }}
                        >
                          <Text
                            style={[
                              styles.presetText,
                              {
                                color: active
                                  ? '#ffffff'
                                  : isDark
                                    ? '#d4d4d4'
                                    : '#475569',
                              },
                            ]}
                          >
                            {preset.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.selectTrigger,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: dueDateStr
                          ? Brand.orange
                          : isDark
                            ? '#2e2e2e'
                            : '#cbd5e1',
                      },
                    ]}
                    onPress={openDateTimePicker}
                    activeOpacity={0.78}
                  >
                    <Feather
                      name="calendar"
                      size={15}
                      color={
                        dueDateStr
                          ? Brand.orange
                          : isDark
                            ? '#737373'
                            : '#94a3b8'
                      }
                    />
                    <Text
                      style={[
                        styles.selectTriggerTitle,
                        {
                          flex: 1,
                          color: dueDateStr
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
                      {dueDateStr
                        ? `${dueDateStr} ${dueHour}:${dueMinute} ${duePeriod}`
                        : 'Select date & time...'}
                    </Text>
                    {dueDateStr ? (
                      <TouchableOpacity
                        onPress={() => {
                          hapticFeedback.selection();
                          setDueDateStr('');
                        }}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Feather
                          name="x-circle"
                          size={15}
                          color={isDark ? '#737373' : '#94a3b8'}
                        />
                      </TouchableOpacity>
                    ) : (
                      <Feather
                        name="chevron-right"
                        size={15}
                        color={isDark ? '#737373' : '#94a3b8'}
                      />
                    )}
                  </TouchableOpacity>
                </View>

                {/* Description */}
                <View
                  onLayout={(e) =>
                    registerFieldY('description', e.nativeEvent.layout.y)
                  }
                >
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    DESCRIPTION *
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      styles.textArea,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                        color: isDark ? '#ffffff' : '#0f172a',
                      },
                    ]}
                    placeholder="Explain exact support required..."
                    placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                    value={description}
                    onChangeText={setDescription}
                    onFocus={() => handleFieldFocus('description')}
                    multiline
                  />
                </View>

                {/* Attachment */}
                <View>
                  <Text
                    style={[
                      styles.label,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    ATTACH PROOF / FILE (OPTIONAL)
                  </Text>
                  {attachment ? (
                    <View
                      style={[
                        styles.fileCard,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                        },
                      ]}
                    >
                      {isImageAttachment ? (
                        <Image
                          source={{ uri: attachment.uri }}
                          style={styles.fileThumb}
                        />
                      ) : (
                        <Feather
                          name="paperclip"
                          size={15}
                          color={Brand.orange}
                        />
                      )}
                      <Text
                        style={[
                          styles.fileName,
                          { color: isDark ? '#e5e5e5' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {attachment.name}
                      </Text>
                      <TouchableOpacity
                        onPress={() => setAttachment(null)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Feather name="x" size={16} color="#f43f5e" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.uploadBtn,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                        },
                      ]}
                      onPress={handleOpenAttachmentMenu}
                    >
                      <Feather
                        name="upload"
                        size={15}
                        color={isDark ? '#a3a3a3' : '#64748b'}
                      />
                      <Text
                        style={[
                          styles.uploadText,
                          { color: isDark ? '#d4d4d4' : '#475569' },
                        ]}
                      >
                        Attach Photo, Screenshot, or Document
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Submit */}
                <View style={styles.footerRow}>
                  <TouchableOpacity
                    style={[
                      styles.cancelBtn,
                      { borderColor: isDark ? '#333333' : '#cbd5e1' },
                    ]}
                    onPress={closeWithAnimation}
                    disabled={submitting}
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
                    style={styles.submitBtn}
                    onPress={handleSubmit}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Feather name="send" size={14} color="#ffffff" />
                        <Text style={styles.submitBtnText}>Raise Slip</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    maxHeight: '90%',
    flexShrink: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handleBar: {
    width: 42,
    height: 4,
    borderRadius: 2,
  },
  header: {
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
    gap: 8,
  },
  pickerBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerContainer: {
    flex: 1,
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
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  body: {
    padding: 18,
    gap: 14,
  },
  templateBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  templateLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6366f1',
    letterSpacing: 0.6,
  },
  templateNote: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 16,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  textArea: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  selectTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  selectTriggerTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  selectTriggerSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  chipStrip: {
    gap: 7,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  timeBarCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  timeBarTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  timeBarLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeFormatPreview: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Brand.orange,
  },
  flatpickrTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  spinnerBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 11,
    borderWidth: 1,
    height: 44,
    paddingHorizontal: 4,
  },
  spinnerBtn: {
    width: 32,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  spinnerInput: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '800',
    paddingVertical: 0,
  },
  timeColon: {
    fontSize: 18,
    fontWeight: '800',
  },
  ampmToggleBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ampmToggleText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  quickMinRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickMinChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  quickMinText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '700',
  },
  empEmpty: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    padding: 24,
  },
  empItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  empMeta: {
    flex: 1,
    gap: 2,
    paddingRight: 8,
  },
  empName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  empSub: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 11,
    fontWeight: '700',
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  fileThumb: {
    width: 36,
    height: 36,
    borderRadius: 7,
  },
  fileName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 11,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  uploadText: {
    fontSize: 12,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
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
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 2,
    height: 46,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  submitBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});
