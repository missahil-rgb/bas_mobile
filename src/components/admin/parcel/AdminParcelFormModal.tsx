// Breadcrumb: bas_mobile/src/components/admin/parcel/AdminParcelFormModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { AdminEmployee } from '../../../services/adminEmployeeService';
import {
  COURIER_OPTIONS,
  Parcel,
  ParcelFlow,
  ParcelPayload,
  adminParcelService,
} from './adminParcelService';

export interface AdminParcelFormModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  initialData?: Parcel | null;
  employees: AdminEmployee[];
  onSaved: (parcel: Parcel, isEdit: boolean) => void;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

const toDateInput = (iso?: string): string => {
  const d = iso ? new Date(iso) : new Date();
  if (isNaN(d.getTime())) return toDateInput();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

const toTimeInput = (iso?: string): string => {
  const d = iso ? new Date(iso) : new Date();
  if (isNaN(d.getTime())) return toTimeInput();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

export const AdminParcelFormModal: React.FC<AdminParcelFormModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  initialData,
  employees,
  onSaved,
}) => {
  const { isDark } = useTheme();
  const isEdit = Boolean(initialData);

  const [flow, setFlow] = useState<ParcelFlow>('INWARD');
  const [typeOfPost, setTypeOfPost] = useState<string>('COURIER');
  const [customTypeOfPost, setCustomTypeOfPost] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [senderName, setSenderName] = useState('');
  const [senderId, setSenderId] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [receiverId, setReceiverId] = useState('');
  const [dispatchAddress, setDispatchAddress] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [cost, setCost] = useState('');
  const [purpose, setPurpose] = useState('');
  const [dateStr, setDateStr] = useState(toDateInput());
  const [timeStr, setTimeStr] = useState(toTimeInput());

  // Picker UI States
  const [showCourierPicker, setShowCourierPicker] = useState(false);
  const [courierSearch, setCourierSearch] = useState('');
  const [showStaffPicker, setShowStaffPicker] = useState(false);
  const [staffSearch, setStaffSearch] = useState('');
  const [saving, setSaving] = useState(false);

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

  useEffect(() => {
    if (!visible) return;
    setShowCourierPicker(false);
    setShowStaffPicker(false);
    setCourierSearch('');
    setStaffSearch('');

    if (initialData) {
      const normalizedFlow: ParcelFlow =
        (initialData.flow || '').toUpperCase() === 'OUTWARD'
          ? 'OUTWARD'
          : 'INWARD';
      const isStandard = (COURIER_OPTIONS as readonly string[]).includes(
        initialData.typeOfPost
      );
      setFlow(normalizedFlow);
      setTypeOfPost(isStandard ? initialData.typeOfPost : 'OTHERS');
      setCustomTypeOfPost(isStandard ? '' : initialData.typeOfPost || '');
      setTrackingNumber(initialData.trackingNumber || '');
      setSenderName(initialData.senderName || '');
      setSenderId(initialData.senderId || '');
      setReceiverName(initialData.receiverName || '');
      setReceiverId(initialData.receiverId || '');
      setDispatchAddress(initialData.dispatchAddress || '');
      setDeliveryAddress(initialData.deliveryAddress || '');
      setCost(
        initialData.cost !== undefined && initialData.cost !== null && Number(initialData.cost) !== 0
          ? String(initialData.cost)
          : ''
      );
      setPurpose(initialData.purpose || '');
      setDateStr(toDateInput(initialData.date || initialData.createdAt));
      setTimeStr(toTimeInput(initialData.date || initialData.createdAt));
    } else {
      const now = new Date();
      setFlow('INWARD');
      setTypeOfPost('COURIER');
      setCustomTypeOfPost('');
      setTrackingNumber('');
      setSenderName('');
      setSenderId('');
      setReceiverName('');
      setReceiverId('');
      setDispatchAddress('');
      setDeliveryAddress('');
      setCost('');
      setPurpose('');
      setDateStr(toDateInput(now.toISOString()));
      setTimeStr(toTimeInput(now.toISOString()));
    }
  }, [visible, initialData]);

  // Filter active staff matching ParcelModal.tsx
  const eligibleStaff = useMemo(() => {
    const safeSenderId = initialData?.senderId || '';
    const safeReceiverId = initialData?.receiverId || '';
    return employees.filter(
      (emp) =>
        emp.status === 'ACTIVE' ||
        emp.id === safeSenderId ||
        emp.id === safeReceiverId
    );
  }, [employees, initialData]);

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return eligibleStaff;
    return eligibleStaff.filter((emp) => {
      const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (emp.designation || '').toLowerCase().includes(q)
      );
    });
  }, [eligibleStaff, staffSearch]);

  const filteredCouriers = useMemo(() => {
    const q = courierSearch.trim().toLowerCase();
    return COURIER_OPTIONS.filter((opt) => !q || opt.toLowerCase().includes(q));
  }, [courierSearch]);

  const handleToggleFlow = (nextFlow: ParcelFlow) => {
    if (isEdit || nextFlow === flow) return;
    hapticFeedback.selection();
    setFlow(nextFlow);
    setSenderName('');
    setSenderId('');
    setReceiverName('');
    setReceiverId('');
    setShowStaffPicker(false);
    setStaffSearch('');
  };

  const handleSetNow = () => {
    hapticFeedback.selection();
    const now = new Date();
    setDateStr(toDateInput(now.toISOString()));
    setTimeStr(toTimeInput(now.toISOString()));
  };

  const handleSave = async () => {
    // Validation matching ParcelModal.tsx & parcelController.ts
    const finalTypeOfPost =
      typeOfPost === 'OTHERS' ? customTypeOfPost.trim() : typeOfPost.trim();
    if (!finalTypeOfPost) {
      Alert.alert(
        'Courier Type Required',
        typeOfPost === 'OTHERS'
          ? 'Please specify the custom courier type.'
          : 'Please select a courier type.'
      );
      return;
    }

    if (flow === 'INWARD') {
      if (!senderName.trim()) {
        Alert.alert('Sender Required', 'Please enter external sender name.');
        return;
      }
      if (!receiverId && !receiverName.trim()) {
        Alert.alert('Receiver Required', 'Please select internal receiving staff.');
        return;
      }
    } else {
      if (!senderId && !senderName.trim()) {
        Alert.alert('Sender Required', 'Please select internal sending staff.');
        return;
      }
      if (!receiverName.trim()) {
        Alert.alert('Receiver Required', 'Please enter external receiver name.');
        return;
      }
    }

    // Build ISO date from YYYY-MM-DD + HH:MM
    const dateParts = dateStr.trim().split('-').map(Number);
    const timeParts = timeStr.trim().split(':').map(Number);
    if (
      dateParts.length !== 3 ||
      dateParts.some((n) => isNaN(n)) ||
      dateParts[1] < 1 ||
      dateParts[1] > 12 ||
      dateParts[2] < 1 ||
      dateParts[2] > 31
    ) {
      Alert.alert('Invalid Date', 'Please enter date in YYYY-MM-DD format.');
      return;
    }
    const hh = timeParts.length >= 1 && !isNaN(timeParts[0]) ? Math.min(23, Math.max(0, timeParts[0])) : 0;
    const mm = timeParts.length >= 2 && !isNaN(timeParts[1]) ? Math.min(59, Math.max(0, timeParts[1])) : 0;
    const parsedDate = new Date(
      dateParts[0],
      dateParts[1] - 1,
      dateParts[2],
      hh,
      mm,
      0
    );
    if (isNaN(parsedDate.getTime())) {
      Alert.alert('Invalid Date', 'Unable to parse date & time.');
      return;
    }

    const payload: ParcelPayload = {
      flow,
      typeOfPost: finalTypeOfPost,
      trackingNumber: trackingNumber.trim() || undefined,
      senderName: senderName.trim(),
      senderId: senderId || null,
      receiverName: receiverName.trim(),
      receiverId: receiverId || null,
      dispatchAddress: dispatchAddress.trim() || undefined,
      deliveryAddress: deliveryAddress.trim() || undefined,
      cost: Number(cost) || 0,
      date: parsedDate.toISOString(),
      purpose: purpose.trim() || undefined,
    };

    setSaving(true);
    try {
      const saved = isEdit && initialData
        ? await adminParcelService.update(apiUrl, token, initialData.id, payload)
        : await adminParcelService.create(apiUrl, token, payload);
      hapticFeedback.success();
      onSaved(saved, isEdit);
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Save Failed', err?.message || 'Unable to save parcel entry.');
    } finally {
      setSaving(false);
    }
  };

  const selectedStaffId = flow === 'OUTWARD' ? senderId : receiverId;
  const selectedStaffName = flow === 'OUTWARD' ? senderName : receiverName;

  const inputBg = isDark ? '#1a1a1a' : '#f8fafc';
  const inputBorder = isDark ? '#262626' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const labelColor = isDark ? '#a3a3a3' : '#64748b';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
      >
        <TouchableOpacity
          style={styles.backdropDismiss}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.grabberWrapper} {...panResponder.panHandlers}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, { color: textColor }]}>
                {isEdit ? 'Edit Parcel Entry' : 'New Parcel Entry'}
              </Text>
              <Text style={[styles.headerSub, { color: labelColor }]}>
                Log courier or dispatch details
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
                color={isDark ? '#d4d4d4' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            contentContainerStyle={[
              styles.body,
              { paddingBottom: 240 + androidPaddingBottom },
            ]}
          >
            {/* Flow Toggle / Locked Indicator */}
            {isEdit ? (
              <View
                style={[
                  styles.lockedFlowBanner,
                  {
                    backgroundColor:
                      flow === 'INWARD'
                        ? isDark
                          ? 'rgba(16, 185, 129, 0.14)'
                          : '#ecfdf5'
                        : isDark
                          ? 'rgba(249, 115, 22, 0.14)'
                          : '#fff7ed',
                    borderColor:
                      flow === 'INWARD'
                        ? 'rgba(16, 185, 129, 0.3)'
                        : 'rgba(249, 115, 22, 0.3)',
                  },
                ]}
              >
                <Feather
                  name={flow === 'INWARD' ? 'arrow-down-left' : 'arrow-up-right'}
                  size={14}
                  color={flow === 'INWARD' ? '#10b981' : Brand.orange}
                />
                <Text
                  style={[
                    styles.lockedFlowText,
                    { color: flow === 'INWARD' ? '#10b981' : Brand.orange },
                  ]}
                >
                  {flow === 'INWARD'
                    ? 'Inward Parcel (Editing)'
                    : 'Outward Dispatch (Editing)'}
                </Text>
              </View>
            ) : (
              <View style={styles.flowSwitchRow}>
                {(['INWARD', 'OUTWARD'] as ParcelFlow[]).map((opt) => {
                  const active = flow === opt;
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[
                        styles.flowSwitchBtn,
                        {
                          backgroundColor: active
                            ? Brand.orange
                            : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                          borderColor: active ? Brand.orange : inputBorder,
                        },
                      ]}
                      onPress={() => handleToggleFlow(opt)}
                      activeOpacity={0.8}
                    >
                      <Feather
                        name={opt === 'INWARD' ? 'arrow-down-left' : 'arrow-up-right'}
                        size={14}
                        color={active ? '#ffffff' : labelColor}
                      />
                      <Text
                        style={[
                          styles.flowSwitchText,
                          { color: active ? '#ffffff' : textColor },
                        ]}
                      >
                        {opt === 'INWARD'
                          ? 'Inward (Received)'
                          : 'Outward (Dispatched)'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* 1. Courier Service / Type */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('courier', e.nativeEvent.layout.y)}
            >
              <Text style={[styles.label, { color: labelColor }]}>
                COURIER SERVICE / TYPE <Text style={styles.req}>*</Text>
              </Text>
              <TouchableOpacity
                style={[
                  styles.selectTrigger,
                  {
                    backgroundColor: inputBg,
                    borderColor: showCourierPicker ? Brand.orange : inputBorder,
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setShowCourierPicker((v) => !v);
                  setShowStaffPicker(false);
                }}
                activeOpacity={0.8}
              >
                <View style={styles.triggerLeft}>
                  <Feather name="truck" size={14} color={Brand.orange} />
                  <Text style={[styles.triggerText, { color: textColor }]}>
                    {typeOfPost || 'Select courier type...'}
                  </Text>
                </View>
                <Feather
                  name={showCourierPicker ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={labelColor}
                />
              </TouchableOpacity>

              {showCourierPicker && (
                <View
                  style={[
                    styles.dropdownBox,
                    { backgroundColor: inputBg, borderColor: inputBorder },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.dropdownSearch,
                      {
                        color: textColor,
                        borderBottomColor: inputBorder,
                      },
                    ]}
                    placeholder="Search courier type..."
                    placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                    value={courierSearch}
                    onChangeText={setCourierSearch}
                  />
                  <ScrollView
                    nestedScrollEnabled={true}
                    style={styles.dropdownScroll}
                    keyboardShouldPersistTaps="handled"
                  >
                    {filteredCouriers.map((opt) => {
                      const active = typeOfPost === opt;
                      return (
                        <TouchableOpacity
                          key={opt}
                          style={[
                            styles.dropdownItem,
                            { borderBottomColor: inputBorder },
                            active && {
                              backgroundColor: isDark
                                ? 'rgba(249, 115, 22, 0.14)'
                                : '#fff7ed',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setTypeOfPost(opt);
                            setShowCourierPicker(false);
                            setCourierSearch('');
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownItemText,
                              { color: active ? Brand.orange : textColor },
                            ]}
                          >
                            {opt}
                          </Text>
                          {active && (
                            <Feather name="check" size={14} color={Brand.orange} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {typeOfPost === 'OTHERS' && (
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: inputBg,
                      borderColor: Brand.orange,
                      color: textColor,
                      marginTop: 8,
                    },
                  ]}
                  placeholder="Specify custom courier type..."
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={customTypeOfPost}
                  onChangeText={setCustomTypeOfPost}
                  onFocus={() => handleFieldFocus('courier')}
                />
              )}
            </View>

            {/* 2. Tracking Number */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('tracking', e.nativeEvent.layout.y)}
            >
              <Text style={[styles.label, { color: labelColor }]}>
                TRACKING NUMBER
              </Text>
              <View
                style={[
                  styles.iconInputWrap,
                  { backgroundColor: inputBg, borderColor: inputBorder },
                ]}
              >
                <Feather name="hash" size={14} color={labelColor} />
                <TextInput
                  style={[styles.innerInput, { color: textColor }]}
                  placeholder="Tracking ID (Optional)"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={trackingNumber}
                  onChangeText={setTrackingNumber}
                  onFocus={() => handleFieldFocus('tracking')}
                />
              </View>
            </View>

            {/* 3 & 4. Sender & Receiver (Conditional on flow matching ParcelModal.tsx) */}
            {flow === 'INWARD' ? (
              <>
                <View
                  style={styles.fieldGroup}
                  onLayout={(e) => registerFieldY('externalParty', e.nativeEvent.layout.y)}
                >
                  <Text style={[styles.label, { color: labelColor }]}>
                    SENDER (FROM EXTERNAL) <Text style={styles.req}>*</Text>
                  </Text>
                  <View
                    style={[
                      styles.iconInputWrap,
                      { backgroundColor: inputBg, borderColor: inputBorder },
                    ]}
                  >
                    <Feather name="user" size={14} color={labelColor} />
                    <TextInput
                      style={[styles.innerInput, { color: textColor }]}
                      placeholder="Sender Name / Company"
                      placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                      value={senderName}
                      onChangeText={setSenderName}
                      onFocus={() => handleFieldFocus('externalParty')}
                    />
                  </View>
                </View>

                <View
                  style={styles.fieldGroup}
                  onLayout={(e) => registerFieldY('staffPicker', e.nativeEvent.layout.y)}
                >
                  <Text style={[styles.label, { color: labelColor }]}>
                    RECEIVER (INTERNAL STAFF) <Text style={styles.req}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.selectTrigger,
                      {
                        backgroundColor: inputBg,
                        borderColor: showStaffPicker ? Brand.orange : inputBorder,
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setShowStaffPicker((v) => !v);
                      setShowCourierPicker(false);
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={styles.triggerLeft}>
                      <Feather name="user-check" size={14} color={Brand.orange} />
                      <Text
                        style={[
                          styles.triggerText,
                          {
                            color: selectedStaffName
                              ? textColor
                              : isDark
                                ? '#666666'
                                : '#94a3b8',
                          },
                        ]}
                      >
                        {selectedStaffName || 'Select Receiver...'}
                      </Text>
                    </View>
                    <Feather
                      name={showStaffPicker ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={labelColor}
                    />
                  </TouchableOpacity>

                  {showStaffPicker && (
                    <View
                      style={[
                        styles.dropdownBox,
                        { backgroundColor: inputBg, borderColor: inputBorder },
                      ]}
                    >
                      <TextInput
                        style={[
                          styles.dropdownSearch,
                          {
                            color: textColor,
                            borderBottomColor: inputBorder,
                          },
                        ]}
                        placeholder="Search staff..."
                        placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                        value={staffSearch}
                        onChangeText={setStaffSearch}
                        onFocus={() => handleFieldFocus('staffPicker')}
                      />
                      <ScrollView
                        nestedScrollEnabled={true}
                        style={styles.dropdownScroll}
                        keyboardShouldPersistTaps="handled"
                      >
                        {filteredStaff.length === 0 ? (
                          <Text
                            style={[styles.emptyDropText, { color: labelColor }]}
                          >
                            No staff found.
                          </Text>
                        ) : (
                          filteredStaff.map((emp) => {
                            const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
                            const active = selectedStaffId === emp.id;
                            return (
                              <TouchableOpacity
                                key={emp.id}
                                style={[
                                  styles.dropdownItem,
                                  { borderBottomColor: inputBorder },
                                  active && {
                                    backgroundColor: isDark
                                      ? 'rgba(249, 115, 22, 0.14)'
                                      : '#fff7ed',
                                  },
                                ]}
                                onPress={() => {
                                  hapticFeedback.selection();
                                  setReceiverId(emp.id);
                                  setReceiverName(fullName);
                                  setShowStaffPicker(false);
                                  setStaffSearch('');
                                }}
                              >
                                <View style={{ flex: 1 }}>
                                  <Text
                                    style={[
                                      styles.dropdownItemText,
                                      { color: active ? Brand.orange : textColor },
                                    ]}
                                  >
                                    {fullName}
                                  </Text>
                                  {emp.designation ? (
                                    <Text
                                      style={[
                                        styles.dropdownSubText,
                                        { color: labelColor },
                                      ]}
                                    >
                                      {emp.designation}
                                    </Text>
                                  ) : null}
                                </View>
                                {active && (
                                  <Feather name="check" size={14} color={Brand.orange} />
                                )}
                              </TouchableOpacity>
                            );
                          })
                        )}
                      </ScrollView>
                    </View>
                  )}
                </View>
              </>
            ) : (
              <>
                <View
                  style={styles.fieldGroup}
                  onLayout={(e) => registerFieldY('staffPicker', e.nativeEvent.layout.y)}
                >
                  <Text style={[styles.label, { color: labelColor }]}>
                    SENDER (INTERNAL STAFF) <Text style={styles.req}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.selectTrigger,
                      {
                        backgroundColor: inputBg,
                        borderColor: showStaffPicker ? Brand.orange : inputBorder,
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setShowStaffPicker((v) => !v);
                      setShowCourierPicker(false);
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={styles.triggerLeft}>
                      <Feather name="user-check" size={14} color={Brand.orange} />
                      <Text
                        style={[
                          styles.triggerText,
                          {
                            color: selectedStaffName
                              ? textColor
                              : isDark
                                ? '#666666'
                                : '#94a3b8',
                          },
                        ]}
                      >
                        {selectedStaffName || 'Select Sender...'}
                      </Text>
                    </View>
                    <Feather
                      name={showStaffPicker ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={labelColor}
                    />
                  </TouchableOpacity>

                  {showStaffPicker && (
                    <View
                      style={[
                        styles.dropdownBox,
                        { backgroundColor: inputBg, borderColor: inputBorder },
                      ]}
                    >
                      <TextInput
                        style={[
                          styles.dropdownSearch,
                          {
                            color: textColor,
                            borderBottomColor: inputBorder,
                          },
                        ]}
                        placeholder="Search staff..."
                        placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                        value={staffSearch}
                        onChangeText={setStaffSearch}
                        onFocus={() => handleFieldFocus('staffPicker')}
                      />
                      <ScrollView
                        nestedScrollEnabled={true}
                        style={styles.dropdownScroll}
                        keyboardShouldPersistTaps="handled"
                      >
                        {filteredStaff.length === 0 ? (
                          <Text
                            style={[styles.emptyDropText, { color: labelColor }]}
                          >
                            No staff found.
                          </Text>
                        ) : (
                          filteredStaff.map((emp) => {
                            const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
                            const active = selectedStaffId === emp.id;
                            return (
                              <TouchableOpacity
                                key={emp.id}
                                style={[
                                  styles.dropdownItem,
                                  { borderBottomColor: inputBorder },
                                  active && {
                                    backgroundColor: isDark
                                      ? 'rgba(249, 115, 22, 0.14)'
                                      : '#fff7ed',
                                  },
                                ]}
                                onPress={() => {
                                  hapticFeedback.selection();
                                  setSenderId(emp.id);
                                  setSenderName(fullName);
                                  setShowStaffPicker(false);
                                  setStaffSearch('');
                                }}
                              >
                                <View style={{ flex: 1 }}>
                                  <Text
                                    style={[
                                      styles.dropdownItemText,
                                      { color: active ? Brand.orange : textColor },
                                    ]}
                                  >
                                    {fullName}
                                  </Text>
                                  {emp.designation ? (
                                    <Text
                                      style={[
                                        styles.dropdownSubText,
                                        { color: labelColor },
                                      ]}
                                    >
                                      {emp.designation}
                                    </Text>
                                  ) : null}
                                </View>
                                {active && (
                                  <Feather name="check" size={14} color={Brand.orange} />
                                )}
                              </TouchableOpacity>
                            );
                          })
                        )}
                      </ScrollView>
                    </View>
                  )}
                </View>

                <View
                  style={styles.fieldGroup}
                  onLayout={(e) => registerFieldY('externalParty', e.nativeEvent.layout.y)}
                >
                  <Text style={[styles.label, { color: labelColor }]}>
                    RECEIVER (TO EXTERNAL) <Text style={styles.req}>*</Text>
                  </Text>
                  <View
                    style={[
                      styles.iconInputWrap,
                      { backgroundColor: inputBg, borderColor: inputBorder },
                    ]}
                  >
                    <Feather name="user" size={14} color={labelColor} />
                    <TextInput
                      style={[styles.innerInput, { color: textColor }]}
                      placeholder="Receiver Name / Company"
                      placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                      value={receiverName}
                      onChangeText={setReceiverName}
                      onFocus={() => handleFieldFocus('externalParty')}
                    />
                  </View>
                </View>
              </>
            )}

            {/* 5. Reason / Purpose */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('purpose', e.nativeEvent.layout.y)}
            >
              <Text style={[styles.label, { color: labelColor }]}>
                REASON / PURPOSE
              </Text>
              <View
                style={[
                  styles.iconInputWrap,
                  { backgroundColor: inputBg, borderColor: inputBorder },
                ]}
              >
                <Feather name="file-text" size={14} color={labelColor} />
                <TextInput
                  style={[styles.innerInput, { color: textColor }]}
                  placeholder="e.g. Official documents, Client contract, Hardware"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={purpose}
                  onChangeText={setPurpose}
                  onFocus={() => {
                    handleFieldFocus('purpose');
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 120);
                  }}
                />
              </View>
            </View>

            {/* 6. Address Details */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('address', e.nativeEvent.layout.y)}
            >
              <Text style={[styles.label, { color: labelColor }]}>
                ADDRESS DETAILS
              </Text>
              <View
                style={[
                  styles.multilineWrap,
                  { backgroundColor: inputBg, borderColor: inputBorder },
                ]}
              >
                <Feather
                  name="map-pin"
                  size={14}
                  color={labelColor}
                  style={{ marginTop: 2 }}
                />
                <TextInput
                  style={[styles.multilineInput, { color: textColor }]}
                  placeholder={
                    flow === 'INWARD'
                      ? "Sender's Address (Optional)"
                      : 'Delivery Address (Optional)'
                  }
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  multiline
                  numberOfLines={2}
                  textAlignVertical="top"
                  value={flow === 'INWARD' ? dispatchAddress : deliveryAddress}
                  onChangeText={(txt) =>
                    flow === 'INWARD'
                      ? setDispatchAddress(txt)
                      : setDeliveryAddress(txt)
                  }
                  onFocus={() => {
                    handleFieldFocus('address');
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 120);
                  }}
                />
              </View>
            </View>

            {/* 7. Cost */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('cost', e.nativeEvent.layout.y)}
            >
              <Text style={[styles.label, { color: labelColor }]}>
                COST (INR)
              </Text>
              <View
                style={[
                  styles.iconInputWrap,
                  { backgroundColor: inputBg, borderColor: inputBorder },
                ]}
              >
                <Text style={[styles.rupeePrefix, { color: Brand.orange }]}>
                  ₹
                </Text>
                <TextInput
                  style={[styles.innerInput, { color: textColor }]}
                  placeholder="0.00"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  keyboardType="numeric"
                  value={cost}
                  onChangeText={setCost}
                  onFocus={() => {
                    handleFieldFocus('cost');
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 120);
                  }}
                />
              </View>
            </View>

            {/* 8. Date & Time */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('datetime', e.nativeEvent.layout.y)}
            >
              <View style={styles.labelRowBetween}>
                <Text style={[styles.label, { color: labelColor }]}>
                  DATE & TIME <Text style={styles.req}>*</Text>
                </Text>
                <TouchableOpacity onPress={handleSetNow}>
                  <Text style={styles.nowPillText}>Use Current Time</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.twoColRow}>
                <View
                  style={[
                    styles.iconInputWrap,
                    styles.halfCol,
                    { backgroundColor: inputBg, borderColor: inputBorder },
                  ]}
                >
                  <Feather name="calendar" size={13} color={labelColor} />
                  <TextInput
                    style={[styles.innerInput, { color: textColor }]}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                    value={dateStr}
                    onChangeText={setDateStr}
                    onFocus={() => {
                      handleFieldFocus('datetime');
                      setTimeout(() => {
                        scrollViewRef.current?.scrollToEnd({ animated: true });
                      }, 120);
                    }}
                  />
                </View>

                <View
                  style={[
                    styles.iconInputWrap,
                    styles.halfCol,
                    { backgroundColor: inputBg, borderColor: inputBorder },
                  ]}
                >
                  <Feather name="clock" size={13} color={labelColor} />
                  <TextInput
                    style={[styles.innerInput, { color: textColor }]}
                    placeholder="HH:MM"
                    placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                    value={timeStr}
                    onChangeText={setTimeStr}
                    onFocus={() => {
                      handleFieldFocus('datetime');
                      setTimeout(() => {
                        scrollViewRef.current?.scrollToEnd({ animated: true });
                      }, 120);
                    }}
                  />
                </View>
              </View>
            </View>

            {/* Submit Actions */}
            <View style={styles.footerRow}>
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: inputBorder,
                  },
                ]}
                onPress={closeWithAnimation}
                disabled={saving}
              >
                <Text style={[styles.cancelText, { color: labelColor }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
                activeOpacity={0.85}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather name="check" size={15} color="#ffffff" />
                    <Text style={styles.saveText}>
                      {isEdit ? 'Update Entry' : 'Save Entry'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
  grabberWrapper: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 18,
    gap: 14,
  },
  lockedFlowBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  lockedFlowText: {
    fontSize: 12,
    fontWeight: '800',
  },
  flowSwitchRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flowSwitchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  flowSwitchText: {
    fontSize: 12,
    fontWeight: '800',
  },
  fieldGroup: {
    gap: 6,
  },
  labelRowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  req: {
    color: '#ef4444',
  },
  nowPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  iconInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  innerInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  multilineWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 64,
  },
  multilineInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
    minHeight: 42,
  },
  rupeePrefix: {
    fontSize: 15,
    fontWeight: '800',
  },
  selectTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  triggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  triggerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  dropdownBox: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 4,
  },
  dropdownSearch: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: '600',
    borderBottomWidth: 1,
  },
  dropdownScroll: {
    maxHeight: 160,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  dropdownItemText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  dropdownSubText: {
    fontSize: 10.5,
    marginTop: 1,
  },
  emptyDropText: {
    padding: 14,
    textAlign: 'center',
    fontSize: 12,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  halfCol: {
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 2,
    height: 46,
    borderRadius: 14,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
});

