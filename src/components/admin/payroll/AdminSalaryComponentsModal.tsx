// Breadcrumb: bas_mobile/src/components/admin/payroll/AdminSalaryComponentsModal.tsx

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
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  SalaryComponent,
  ComponentType,
  CalculationType,
  adminPayrollService,
} from './adminPayrollService';
import { AdaptiveKeyboardAvoidingView } from '../../common';

export interface AdminSalaryComponentsModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  apiUrl: string;
  token: string | null;
}

export const AdminSalaryComponentsModal: React.FC<AdminSalaryComponentsModalProps> = ({
  visible,
  onClose,
  onSuccess,
  apiUrl,
  token,
}) => {
  const { isDark } = useTheme();

  const [mode, setMode] = useState<'LIST' | 'FORM'>('LIST');
  const [loading, setLoading] = useState(false);
  const [components, setComponents] = useState<SalaryComponent[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [editingComponent, setEditingComponent] =
    useState<SalaryComponent | null>(null);

  const [name, setName] = useState('');
  const [type, setType] = useState<ComponentType>('EARNING');
  const [calculationType, setCalculationType] =
    useState<CalculationType>('FIXED');
  const [fixedAmount, setFixedAmount] = useState('');
  const [percentageValue, setPercentageValue] = useState('');
  const [percentageBaseComponentId, setPercentageBaseComponentId] =
    useState('');
  const [formula, setFormula] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showBasePicker, setShowBasePicker] = useState(false);

  const isEditMode = !!editingComponent;

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({
    visible,
    onClose: () => {
      setMode('LIST');
      resetForm();
      onClose();
    },
  });

  const resetForm = () => {
    setName('');
    setType('EARNING');
    setCalculationType('FIXED');
    setFixedAmount('');
    setPercentageValue('');
    setPercentageBaseComponentId('');
    setFormula('');
    setEditingComponent(null);
    setShowBasePicker(false);
  };

  const fetchComponents = async () => {
    if (!apiUrl || !token) return;
    setLoading(true);
    try {
      const data = await adminPayrollService.getComponents(apiUrl, token);
      setComponents(data);
    } catch (err) {
      console.warn('Failed to fetch components:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible) {
      setMode('LIST');
      resetForm();
      fetchComponents();
    }
  }, [visible, apiUrl, token]);

  const openForCreate = () => {
    resetForm();
    setMode('FORM');
  };

  const openForEdit = (comp: SalaryComponent) => {
    setEditingComponent(comp);
    setName(comp.name);
    setType((comp.type as ComponentType) || 'EARNING');
    const calcType = (comp.calculationType as CalculationType) || 'FIXED';
    setCalculationType(calcType);
    setFixedAmount(comp.fixedAmount != null ? String(comp.fixedAmount) : '');
    setPercentageValue(
      comp.percentageValue != null ? String(comp.percentageValue) : ''
    );
    setPercentageBaseComponentId(comp.percentageBaseComponentId || '');
    setFormula(comp.formula || '');
    setMode('FORM');
  };

  const handleDelete = (comp: SalaryComponent) => {
    if (!apiUrl || !token) return;

    const performDelete = async () => {
      setDeletingId(comp.id);
      try {
        await adminPayrollService.deleteComponent(apiUrl, token, comp.id);
        setComponents((prev) => prev.filter((c) => c.id !== comp.id));
        onSuccess();
      } catch (err: any) {
        Alert.alert(
          'Delete Failed',
          err?.message || 'Failed to delete. It might be in use.'
        );
      } finally {
        setDeletingId(null);
      }
    };

    if (Platform.OS === 'web') {
      if (
        window.confirm(
          `Delete "${comp.name}"? This will remove the component from future structures.`
        )
      ) {
        performDelete();
      }
    } else {
      Alert.alert(
        'Delete Component',
        `Are you sure? This will remove "${comp.name}" from future structures.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: performDelete },
        ]
      );
    }
  };

  const handleSave = async () => {
    if (!apiUrl || !token) return;
    if (!name.trim()) {
      Alert.alert('Validation', 'Please enter a component name.');
      return;
    }

    if (calculationType === 'PERCENTAGE') {
      if (!percentageValue.trim()) {
        Alert.alert('Validation', 'Please enter percentage value.');
        return;
      }
      if (!percentageBaseComponentId) {
        Alert.alert('Validation', 'Please select a base component.');
        return;
      }
    }

    if (calculationType === 'FORMULA' && !formula.trim()) {
      Alert.alert(
        'Validation',
        'Please enter a formula or switch calculation type.'
      );
      return;
    }

    const payload = {
      name: name.trim(),
      type,
      calculationType,
      fixedAmount:
        calculationType === 'FIXED' && fixedAmount.trim() !== ''
          ? Number(fixedAmount)
          : null,
      percentageValue:
        calculationType === 'PERCENTAGE' && percentageValue.trim() !== ''
          ? Number(percentageValue)
          : null,
      percentageBaseComponentId:
        calculationType === 'PERCENTAGE' && percentageBaseComponentId
          ? percentageBaseComponentId
          : null,
      formula: calculationType === 'FORMULA' ? formula.trim() : null,
    };

    setSubmitting(true);
    try {
      if (isEditMode && editingComponent) {
        await adminPayrollService.updateComponent(
          apiUrl,
          token,
          editingComponent.id,
          payload
        );
      } else {
        await adminPayrollService.createComponent(apiUrl, token, payload);
      }
      onSuccess();
      await fetchComponents();
      resetForm();
      setMode('LIST');
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Failed to save component.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInsertToken = (comp: SalaryComponent) => {
    const tokenStr = `{${comp.name.replace(/\s+/g, '_').toUpperCase()}}`;
    const prefix =
      formula && !formula.endsWith(' ') && !formula.endsWith('(') ? ' ' : '';
    setFormula((prev) => `${prev}${prefix}${tokenStr}`);
  };

  const selectedBaseComp = components.find(
    (c) => c.id === percentageBaseComponentId
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
    >
      <AdaptiveKeyboardAvoidingView
        style={styles.backdrop}
      >
        <TouchableOpacity
          style={styles.dismissOverlay}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          <View style={styles.grabberWrapper}>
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
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {mode === 'LIST'
                  ? 'Salary Components'
                  : isEditMode
                  ? 'Edit Salary Component'
                  : 'New Salary Component'}
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                {mode === 'LIST'
                  ? 'Manage earnings, deductions & formula components'
                  : 'Define how this component is calculated in payroll'}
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

          {mode === 'LIST' ? (
            <>
              <ScrollView
                style={styles.scrollBody}
                showsVerticalScrollIndicator={false}
                onScroll={handleScroll}
                onScrollEndDrag={handleScrollEndDrag}
                scrollEventThrottle={16}
              >
                {loading ? (
                  <ActivityIndicator
                    size="large"
                    color={Brand.orange}
                    style={{ paddingVertical: 40 }}
                  />
                ) : components.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Feather
                      name="alert-circle"
                      size={28}
                      color={isDark ? '#525252' : '#94a3b8'}
                    />
                    <Text
                      style={[
                        styles.emptyTitle,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      No Components Found
                    </Text>
                    <Text
                      style={[
                        styles.emptySub,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      Create your first earning or deduction salary component.
                    </Text>
                  </View>
                ) : (
                  components.map((comp) => {
                    const isEarning = comp.type === 'EARNING';
                    return (
                      <View
                        key={comp.id}
                        style={[
                          styles.compCard,
                          {
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.compIconBox,
                            {
                              backgroundColor: isEarning
                                ? isDark
                                  ? 'rgba(16,185,129,0.14)'
                                  : '#ecfdf5'
                                : isDark
                                ? 'rgba(239,68,68,0.14)'
                                : '#fef2f2',
                            },
                          ]}
                        >
                          <Feather
                            name={isEarning ? 'trending-up' : 'minus-circle'}
                            size={16}
                            color={isEarning ? '#10b981' : '#ef4444'}
                          />
                        </View>

                        <View style={{ flex: 1, marginRight: 8 }}>
                          <Text
                            style={[
                              styles.compTitle,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                          >
                            {comp.name}
                          </Text>
                          <View style={styles.compBadgesRow}>
                            <View
                              style={[
                                styles.miniBadge,
                                {
                                  backgroundColor: isEarning
                                    ? 'rgba(16,185,129,0.14)'
                                    : 'rgba(239,68,68,0.14)',
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.miniBadgeText,
                                  { color: isEarning ? '#10b981' : '#ef4444' },
                                ]}
                              >
                                {comp.type}
                              </Text>
                            </View>

                            {comp.calculationType ? (
                              <View
                                style={[
                                  styles.miniBadge,
                                  {
                                    backgroundColor: isDark
                                      ? '#262626'
                                      : '#e2e8f0',
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.miniBadgeText,
                                    { color: isDark ? '#d4d4d4' : '#475569' },
                                  ]}
                                >
                                  {comp.calculationType}
                                </Text>
                              </View>
                            ) : null}

                            {comp.isSystem ? (
                              <View
                                style={[
                                  styles.miniBadge,
                                  {
                                    backgroundColor: isDark
                                      ? 'rgba(245,158,11,0.14)'
                                      : '#fffbeb',
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.miniBadgeText,
                                    { color: '#d97706' },
                                  ]}
                                >
                                  SYSTEM
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        </View>

                        <View style={styles.compActions}>
                          <TouchableOpacity
                            style={[
                              styles.iconActionBtn,
                              {
                                backgroundColor: isDark ? '#262626' : '#ffffff',
                              },
                            ]}
                            onPress={() => openForEdit(comp)}
                          >
                            <Feather
                              name={comp.isSystem ? 'eye' : 'edit-2'}
                              size={14}
                              color="#3b82f6"
                            />
                          </TouchableOpacity>

                          {!comp.isSystem ? (
                            <TouchableOpacity
                              style={[
                                styles.iconActionBtn,
                                {
                                  backgroundColor: isDark
                                    ? 'rgba(239,68,68,0.12)'
                                    : '#fef2f2',
                                },
                              ]}
                              onPress={() => handleDelete(comp)}
                              disabled={deletingId === comp.id}
                            >
                              {deletingId === comp.id ? (
                                <ActivityIndicator size="small" color="#ef4444" />
                              ) : (
                                <Feather
                                  name="trash-2"
                                  size={14}
                                  color="#ef4444"
                                />
                              )}
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      </View>
                    );
                  })
                )}
                <View style={{ height: 16 }} />
              </ScrollView>

              <View
                style={[
                  styles.footerBar,
                  { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <TouchableOpacity
                  style={[styles.primaryCta, { backgroundColor: Brand.orange }]}
                  onPress={openForCreate}
                  activeOpacity={0.85}
                >
                  <Feather name="plus" size={16} color="#ffffff" />
                  <Text style={styles.primaryCtaText}>Add New Component</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <ScrollView
                style={styles.scrollBody}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                onScroll={handleScroll}
                onScrollEndDrag={handleScrollEndDrag}
                scrollEventThrottle={16}
              >
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  COMPONENT NAME *
                </Text>
                <TextInput
                  style={[
                    styles.inputField,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      color: isDark ? '#ffffff' : '#0f172a',
                      opacity: editingComponent?.isSystem && name === 'Basic' ? 0.6 : 1,
                    },
                  ]}
                  placeholder="e.g. Basic, HRA, Travel Allowance, Income Tax"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={name}
                  onChangeText={setName}
                  editable={!(editingComponent?.isSystem && name === 'Basic')}
                />

                {/* Component Type */}
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b', marginTop: 14 },
                  ]}
                >
                  COMPONENT TYPE
                </Text>
                <View style={styles.typeGrid}>
                  <TouchableOpacity
                    style={[
                      styles.typeCard,
                      {
                        backgroundColor:
                          type === 'EARNING'
                            ? isDark
                              ? 'rgba(16,185,129,0.14)'
                              : '#ecfdf5'
                            : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                        borderColor:
                          type === 'EARNING'
                            ? '#10b981'
                            : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={() => setType('EARNING')}
                  >
                    <Feather
                      name="trending-up"
                      size={18}
                      color={type === 'EARNING' ? '#10b981' : '#94a3b8'}
                    />
                    <Text
                      style={[
                        styles.typeCardLabel,
                        {
                          color:
                            type === 'EARNING'
                              ? '#10b981'
                              : isDark
                              ? '#d4d4d4'
                              : '#64748b',
                        },
                      ]}
                    >
                      Earning
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.typeCard,
                      {
                        backgroundColor:
                          type === 'DEDUCTION'
                            ? isDark
                              ? 'rgba(239,68,68,0.14)'
                              : '#fef2f2'
                            : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                        borderColor:
                          type === 'DEDUCTION'
                            ? '#ef4444'
                            : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={() => setType('DEDUCTION')}
                  >
                    <Feather
                      name="minus-circle"
                      size={18}
                      color={type === 'DEDUCTION' ? '#ef4444' : '#94a3b8'}
                    />
                    <Text
                      style={[
                        styles.typeCardLabel,
                        {
                          color:
                            type === 'DEDUCTION'
                              ? '#ef4444'
                              : isDark
                              ? '#d4d4d4'
                              : '#64748b',
                        },
                      ]}
                    >
                      Deduction
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Calculation Method */}
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b', marginTop: 14 },
                  ]}
                >
                  CALCULATION METHOD
                </Text>
                <View style={styles.calcGrid}>
                  {(
                    [
                      {
                        key: 'FIXED',
                        label: 'Fixed',
                        icon: 'dollar-sign',
                        desc: 'Constant amount',
                      },
                      {
                        key: 'PERCENTAGE',
                        label: 'Percent',
                        icon: 'percent',
                        desc: '% of base',
                      },
                      {
                        key: 'FORMULA',
                        label: 'Formula',
                        icon: 'hash',
                        desc: 'Expression',
                      },
                    ] as const
                  ).map((m) => {
                    const active = calculationType === m.key;
                    return (
                      <TouchableOpacity
                        key={m.key}
                        style={[
                          styles.calcCard,
                          {
                            backgroundColor: active
                              ? isDark
                                ? primaryAlpha(0.14)
                                : Brand.orangeBg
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
                        onPress={() => setCalculationType(m.key)}
                      >
                        <Feather
                          name={m.icon as any}
                          size={14}
                          color={active ? Brand.orange : '#94a3b8'}
                        />
                        <Text
                          style={[
                            styles.calcTitle,
                            {
                              color: active
                                ? Brand.orange
                                : isDark
                                ? '#ffffff'
                                : '#0f172a',
                            },
                          ]}
                        >
                          {m.label}
                        </Text>
                        <Text
                          style={[
                            styles.calcDesc,
                            { color: isDark ? '#737373' : '#94a3b8' },
                          ]}
                        >
                          {m.desc}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Method Specific Inputs */}
                {calculationType === 'FIXED' ? (
                  <View style={{ marginTop: 14 }}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      DEFAULT AMOUNT (OPTIONAL)
                    </Text>
                    <TextInput
                      style={[
                        styles.inputField,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                          color: isDark ? '#ffffff' : '#0f172a',
                        },
                      ]}
                      keyboardType="numeric"
                      placeholder="Leave blank to set amount in each salary structure"
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={fixedAmount}
                      onChangeText={setFixedAmount}
                    />
                  </View>
                ) : null}

                {calculationType === 'PERCENTAGE' ? (
                  <View style={{ marginTop: 14 }}>
                    <View style={styles.pctRow}>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.fieldLabel,
                            { color: isDark ? '#8c8c8c' : '#64748b' },
                          ]}
                        >
                          PERCENTAGE (%)
                        </Text>
                        <TextInput
                          style={[
                            styles.inputField,
                            {
                              backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                              borderColor: isDark ? '#262626' : '#e2e8f0',
                              color: isDark ? '#ffffff' : '#0f172a',
                            },
                          ]}
                          keyboardType="decimal-pad"
                          placeholder="e.g. 40"
                          placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                          value={percentageValue}
                          onChangeText={setPercentageValue}
                        />
                      </View>

                      <View style={{ flex: 1.4 }}>
                        <Text
                          style={[
                            styles.fieldLabel,
                            { color: isDark ? '#8c8c8c' : '#64748b' },
                          ]}
                        >
                          BASE COMPONENT
                        </Text>
                        <TouchableOpacity
                          style={[
                            styles.basePickerBtn,
                            {
                              backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                              borderColor: isDark ? '#262626' : '#e2e8f0',
                            },
                          ]}
                          onPress={() => setShowBasePicker((v) => !v)}
                        >
                          <Text
                            style={[
                              styles.basePickerText,
                              {
                                color: selectedBaseComp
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
                            {selectedBaseComp
                              ? selectedBaseComp.name
                              : 'Select base'}
                          </Text>
                          <Feather
                            name="chevron-down"
                            size={14}
                            color={isDark ? '#8c8c8c' : '#64748b'}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {showBasePicker ? (
                      <View
                        style={[
                          styles.baseDropdown,
                          {
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                      >
                        {components.map((c) => (
                          <TouchableOpacity
                            key={c.id}
                            style={[
                              styles.baseOption,
                              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                            ]}
                            onPress={() => {
                              setPercentageBaseComponentId(c.id);
                              setShowBasePicker(false);
                            }}
                          >
                            <Text
                              style={[
                                styles.baseOptionText,
                                {
                                  color:
                                    c.id === percentageBaseComponentId
                                      ? Brand.orange
                                      : isDark
                                      ? '#e5e5e5'
                                      : '#0f172a',
                                },
                              ]}
                            >
                              {c.name} ({c.type})
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : null}

                    <Text
                      style={[
                        styles.helperText,
                        { color: isDark ? '#737373' : '#64748b' },
                      ]}
                    >
                      Example: HRA = 40% of Basic. Choose Basic and enter 40.
                    </Text>
                  </View>
                ) : null}

                {calculationType === 'FORMULA' ? (
                  <View style={{ marginTop: 14 }}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      FORMULA EXPRESSION
                    </Text>
                    <TextInput
                      style={[
                        styles.formulaInput,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                          color: isDark ? '#ffffff' : '#0f172a',
                        },
                      ]}
                      multiline
                      numberOfLines={3}
                      placeholder="e.g. {BASIC} * 0.4 + {HRA} / 2"
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={formula}
                      onChangeText={setFormula}
                    />
                    <Text
                      style={[
                        styles.helperText,
                        { color: isDark ? '#737373' : '#64748b' },
                      ]}
                    >
                      Tap a component chip below to insert its formula token:
                    </Text>
                    <View style={styles.tokensWrap}>
                      {components.map((c) => (
                        <TouchableOpacity
                          key={c.id}
                          style={[
                            styles.tokenChip,
                            {
                              backgroundColor: isDark ? '#262626' : '#f1f5f9',
                            },
                          ]}
                          onPress={() => handleInsertToken(c)}
                        >
                          <Text
                            style={[
                              styles.tokenChipText,
                              { color: isDark ? '#e5e5e5' : '#334155' },
                            ]}
                          >
                            {c.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                ) : null}

                <View style={{ height: 24 }} />
              </ScrollView>

              <View
                style={[
                  styles.formFooterBar,
                  { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.backFormBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    setMode('LIST');
                    resetForm();
                  }}
                >
                  <Feather
                    name="arrow-left"
                    size={14}
                    color={isDark ? '#d4d4d4' : '#334155'}
                  />
                  <Text
                    style={[
                      styles.backFormBtnText,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Back
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.primaryCta,
                    { backgroundColor: Brand.orange, flex: 1 },
                  ]}
                  onPress={handleSave}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather name="check" size={16} color="#ffffff" />
                      <Text style={styles.primaryCtaText}>
                        {isEditMode ? 'Update Component' : 'Create Component'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
        </Animated.View>
      </AdaptiveKeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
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
  scrollBody: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  compCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 8,
  },
  compIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  compTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  compBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 4,
  },
  miniBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  miniBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  compActions: {
    flexDirection: 'row',
    gap: 6,
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  formFooterBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  backFormBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
  },
  backFormBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryCta: {
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryCtaText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  inputField: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 13.5,
    fontWeight: '600',
  },
  typeGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  typeCard: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 6,
  },
  typeCardLabel: {
    fontSize: 13,
    fontWeight: '800',
  },
  calcGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  calcCard: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  calcTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  calcDesc: {
    fontSize: 10,
    fontWeight: '500',
  },
  pctRow: {
    flexDirection: 'row',
    gap: 10,
  },
  basePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  basePickerText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  baseDropdown: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  baseOption: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  baseOptionText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  helperText: {
    fontSize: 11,
    marginTop: 6,
    lineHeight: 15,
  },
  formulaInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    minHeight: 74,
    textAlignVertical: 'top',
  },
  tokensWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  tokenChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  tokenChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});

