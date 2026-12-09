// Breadcrumb: bas_mobile/src/components/admin/asset/AdminAssetModal.tsx

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  Animated,
} from 'react-native';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  Asset,
  CreateAssetDTO,
  ASSET_CATEGORIES,
} from './adminAssetService';
import { hapticFeedback } from '../../../utils/haptics';
import { AdaptiveKeyboardAvoidingView } from '../../common';
import { Calendar } from '../../common/Calendar';

export interface AdminAssetModalProps {
  visible: boolean;
  asset: Asset | null;
  onClose: () => void;
  onSave: (payload: CreateAssetDTO) => Promise<void>;
}

export const AdminAssetModal: React.FC<AdminAssetModalProps> = ({
  visible,
  asset,
  onClose,
  onSave,
}) => {
  const { isDark } = useTheme();

  const isEdit = !!asset;

  // --- GENERAL FIELDS ---
  const [category, setCategory] = useState<string>('LAPTOP');
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategory, setCustomCategory] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [location, setLocation] = useState('Head Office');

  // --- FINANCIALS FIELDS ---
  const [vendorName, setVendorName] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');

  // --- WARRANTY FIELDS ---
  const [warrantyExpiry, setWarrantyExpiry] = useState('');
  const [supportContact, setSupportContact] = useState('');
  const [warrantyDuration, setWarrantyDuration] = useState('');

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [calendarTarget, setCalendarTarget] = useState<'purchase' | 'warranty' | null>(null);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  // Reset or populate fields
  useEffect(() => {
    if (asset) {
      const isKnown = ASSET_CATEGORIES.some((c) => c.value === asset.category);
      if (isKnown) {
        setCategory(asset.category);
        setIsCustomCategory(asset.category === 'OTHER');
        setCustomCategory('');
      } else {
        setCategory('OTHER');
        setIsCustomCategory(true);
        setCustomCategory(asset.category || '');
      }

      setName(asset.name || '');
      setBrand(asset.brand || '');
      setModel(asset.model || '');
      setSerialNumber(asset.serialNumber || '');
      setLocation(asset.location || 'Head Office');

      setVendorName(asset.vendorName || '');
      setPurchaseDate(asset.purchaseDate ? asset.purchaseDate.split('T')[0] : '');
      setPurchasePrice(
        asset.purchasePrice !== undefined && asset.purchasePrice !== null
          ? String(asset.purchasePrice)
          : ''
      );
      setInvoiceNumber(asset.invoiceNumber || '');

      setWarrantyExpiry(asset.warrantyExpiry ? asset.warrantyExpiry.split('T')[0] : '');
      setSupportContact(asset.supportContact || '');
      setWarrantyDuration(asset.warrantyDuration || '');
    } else {
      setCategory('LAPTOP');
      setIsCustomCategory(false);
      setCustomCategory('');
      setName('');
      setBrand('');
      setModel('');
      setSerialNumber('');
      setLocation('Head Office');

      setVendorName('');
      setPurchaseDate(new Date().toISOString().split('T')[0]);
      setPurchasePrice('');
      setInvoiceNumber('');

      setWarrantyExpiry('');
      setSupportContact('');
      setWarrantyDuration('');
    }
    setErrorMsg('');
  }, [asset, visible]);

  const handleCategorySelect = (val: string) => {
    hapticFeedback.selection();
    setCategory(val);
    if (val === 'OTHER') {
      setIsCustomCategory(true);
    } else {
      setIsCustomCategory(false);
      setCustomCategory('');
    }
  };

  const validateAll = (): string | null => {
    if (!name.trim()) return 'Asset Name is required (Min 3 chars).';
    if (name.trim().length < 3) return 'Asset Name must be at least 3 characters.';
    if (isCustomCategory && !customCategory.trim()) return 'Please specify the custom category.';

    if (!vendorName.trim()) return 'Vendor / Supplier Name is required.';
    if (!purchaseDate.trim()) return 'Purchase Date is required (YYYY-MM-DD).';
    if (purchasePrice.trim() === '') return 'Purchase Cost / Price is required.';
    if (Number(purchasePrice) < 0 || isNaN(Number(purchasePrice))) {
      return 'Please enter a valid purchase cost (cannot be negative).';
    }

    if (!supportContact.trim()) return 'Support Contact is required.';

    return null;
  };

  const handleSubmit = async () => {
    const error = validateAll();
    if (error) {
      setErrorMsg(error);
      hapticFeedback.error();
      return;
    }

    setSaving(true);
    setErrorMsg('');

    try {
      const finalCategory = isCustomCategory ? customCategory.trim() : category;
      const clean = (v?: string) => (v && v.trim() ? v.trim() : undefined);

      const payload: CreateAssetDTO = {
        name: name.trim(),
        category: finalCategory,
        brand: clean(brand),
        model: clean(model),
        serialNumber: clean(serialNumber),
        location: clean(location),
        condition: asset?.condition || 'NEW',

        vendorName: vendorName.trim(),
        purchaseDate: purchaseDate.trim() ? new Date(purchaseDate.trim()).toISOString() : undefined,
        purchasePrice: Number(purchasePrice),
        invoiceNumber: clean(invoiceNumber),

        warrantyExpiry: warrantyExpiry.trim() ? new Date(warrantyExpiry.trim()).toISOString() : undefined,
        supportContact: supportContact.trim(),
        warrantyDuration: clean(warrantyDuration),
      };

      await onSave(payload);
      hapticFeedback.success();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save asset. Please try again.');
      hapticFeedback.error();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <AdaptiveKeyboardAvoidingView
        style={styles.modalOverlay}
      >
        <TouchableOpacity
          style={styles.backdropDismiss}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.modalContainer,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.handleZone}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
          <View
            style={[
              styles.modalHeader,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {isEdit ? 'Edit Asset' : 'Register New Asset'}
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                {isEdit
                  ? `Editing ${asset.assetCode || asset.name}`
                  : 'Please fill in all required fields marked with *'}
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Form Scroll Content (Single continuous form without tabs) */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {errorMsg ? (
              <View style={styles.errorAlert}>
                <Feather name="alert-circle" size={14} color="#ef4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* SECTION 1: GENERAL INFORMATION */}
            <View style={styles.sectionHeader}>
              <Feather name="info" size={13} color={Brand.orange} />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                General Information
              </Text>
            </View>

            {/* Category Selection */}
            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Category <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <ScrollView
                horizontal
                nestedScrollEnabled={true}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.pillSelectorRow}
              >
                {ASSET_CATEGORIES.map((cat) => {
                  const isSelected = category === cat.value;
                  return (
                    <TouchableOpacity
                      key={cat.value}
                      style={[
                        styles.catOption,
                        {
                          backgroundColor: isSelected
                            ? Brand.orange
                            : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                          borderColor: isSelected
                            ? Brand.orange
                            : isDark
                            ? '#2e2e2e'
                            : '#cbd5e1',
                        },
                      ]}
                      onPress={() => handleCategorySelect(cat.value)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.catOptionText,
                          {
                            color: isSelected
                              ? '#ffffff'
                              : isDark
                              ? '#a3a3a3'
                              : '#64748b',
                            fontWeight: isSelected ? '700' : '500',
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

            {/* Custom Category Input (if OTHER) */}
            {isCustomCategory && (
              <View style={styles.inputGroup}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Specify Custom Category <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <TextInput
                  value={customCategory}
                  onChangeText={setCustomCategory}
                  placeholder="e.g. Projector, Drone, Audio Mixer"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                />
              </View>
            )}

            {/* Asset Name */}
            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Asset Name <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. MacBook Pro 16 M3 Max"
                placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
              />
            </View>

            {/* Brand & Model */}
            <View style={styles.twoColRow}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Brand
                </Text>
                <TextInput
                  value={brand}
                  onChangeText={setBrand}
                  placeholder="e.g. Apple, Dell"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Model
                </Text>
                <TextInput
                  value={model}
                  onChangeText={setModel}
                  placeholder="e.g. A2991"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                />
              </View>
            </View>

            {/* Serial Number & Location */}
            <View style={styles.twoColRow}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Serial Number
                </Text>
                <TextInput
                  value={serialNumber}
                  onChangeText={setSerialNumber}
                  placeholder="e.g. C02G99XYZ"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  autoCapitalize="characters"
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                      fontFamily: 'monospace',
                    },
                  ]}
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Location / Desk
                </Text>
                <TextInput
                  value={location}
                  onChangeText={setLocation}
                  placeholder="e.g. Head Office Floor 2"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                />
              </View>
            </View>

            {/* SECTION 2: FINANCIALS & PROCUREMENT */}
            <View style={[styles.sectionHeader, { marginTop: 14 }]}>
              <FontAwesome5 name="rupee-sign" size={12} color="#10b981" />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Financials & Procurement
              </Text>
            </View>

            {/* Vendor Name */}
            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Vendor / Supplier Name <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TextInput
                value={vendorName}
                onChangeText={setVendorName}
                placeholder="e.g. Amazon Business, Dell Direct"
                placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
              />
            </View>

            {/* Purchase Date & Price */}
            <View style={styles.twoColRow}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Purchase Date <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <View
                  style={[
                    styles.dateInputRow,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    },
                  ]}
                >
                  <TouchableOpacity
                    onPress={() => {
                      hapticFeedback.selection();
                      setCalendarTarget('purchase');
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="calendar" size={16} color={Brand.orange} />
                  </TouchableOpacity>
                  <TextInput
                    value={purchaseDate}
                    onChangeText={setPurchaseDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                    style={[
                      styles.dateInputInner,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  />
                </View>
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text
                  style={[
                    styles.inputLabel,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  Cost / Price (₹) <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <TextInput
                  value={purchasePrice}
                  onChangeText={setPurchasePrice}
                  placeholder="0.00"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  keyboardType="numeric"
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                />
              </View>
            </View>

            {/* Invoice Number */}
            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Invoice Number
              </Text>
              <TextInput
                value={invoiceNumber}
                onChangeText={setInvoiceNumber}
                placeholder="e.g. INV-2024-001"
                placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
              />
            </View>

            {/* SECTION 3: WARRANTY & SUPPORT */}
            <View style={[styles.sectionHeader, { marginTop: 14 }]}>
              <Feather name="shield" size={13} color="#6366f1" />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Warranty & Support
              </Text>
            </View>

            {/* Warranty Expiry */}
            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Warranty Expiry Date
              </Text>
              <View
                style={[
                  styles.dateInputRow,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                  },
                ]}
              >
                <TouchableOpacity
                  onPress={() => {
                    hapticFeedback.selection();
                    setCalendarTarget('warranty');
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather name="calendar" size={16} color={Brand.orange} />
                </TouchableOpacity>
                <TextInput
                  value={warrantyExpiry}
                  onChangeText={setWarrantyExpiry}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  style={[
                    styles.dateInputInner,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                />
              </View>
            </View>

            {/* Support Contact */}
            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Support Contact <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TextInput
                value={supportContact}
                onChangeText={setSupportContact}
                placeholder="help@support.com or +91 9876543210"
                placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
              />
            </View>

            {/* Warranty Duration Description */}
            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                Warranty Duration (Description)
              </Text>
              <TextInput
                value={warrantyDuration}
                onChangeText={setWarrantyDuration}
                placeholder="e.g. 1 Year / 6 Months / 3 Years Onsite"
                placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
              />
            </View>
          </ScrollView>

          {/* Modal Footer Controls */}
          <View
            style={[
              styles.modalFooter,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                  borderColor: isDark ? '#333333' : '#e2e8f0',
                },
              ]}
              onPress={closeWithAnimation}
              disabled={saving}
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
                styles.saveBtn,
                { opacity: saving ? 0.7 : 1 },
              ]}
              onPress={handleSubmit}
              disabled={saving}
              activeOpacity={0.8}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" style={{ marginRight: 8 }} />
              ) : (
                <Feather
                  name={isEdit ? 'check' : 'plus'}
                  size={15}
                  color="#ffffff"
                  style={{ marginRight: 6 }}
                />
              )}
              <Text style={styles.saveBtnText}>
                {saving
                  ? 'Saving...'
                  : isEdit
                  ? 'Update Asset'
                  : 'Register Asset'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </AdaptiveKeyboardAvoidingView>

      <Modal
        visible={calendarTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setCalendarTarget(null)}
        statusBarTranslucent
      >
        <View style={styles.calBackdrop}>
          <TouchableOpacity
            style={styles.calBackdropDismiss}
            activeOpacity={1}
            onPress={() => setCalendarTarget(null)}
          />
          <View style={styles.calCardWrap}>
            <Calendar
              selectedDate={
                calendarTarget === 'purchase' ? purchaseDate : warrantyExpiry
              }
              onSelectDate={(dateStr) => {
                if (calendarTarget === 'purchase') setPurchaseDate(dateStr);
                else if (calendarTarget === 'warranty') setWarrantyExpiry(dateStr);
                setCalendarTarget(null);
              }}
              onClose={() => setCalendarTarget(null)}
              title={
                calendarTarget === 'purchase'
                  ? 'Select Purchase Date'
                  : 'Select Warranty Expiry Date'
              }
            />
          </View>
        </View>
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
  modalContainer: {
    maxHeight: '92%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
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
  scrollContent: {
    padding: 16,
    paddingBottom: 240,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150, 150, 150, 0.2)',
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
    textTransform: 'uppercase',
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    padding: 10,
    borderRadius: 8,
    gap: 8,
    marginBottom: 6,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  inputGroup: {
    gap: 5,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  textInput: {
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  pillSelectorRow: {
    gap: 6,
    paddingVertical: 2,
  },
  catOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  catOptionText: {
    fontSize: 11.5,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderTopWidth: 1,
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 2,
    height: 42,
    borderRadius: 10,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  dateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
  },
  dateInputInner: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  calBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  calBackdropDismiss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  calCardWrap: {
    width: '100%',
    maxWidth: 360,
  },
});
