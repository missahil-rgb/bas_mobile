// Breadcrumb: bas_mobile/src/components/admin/notifications/AdminRuleConfigModal.tsx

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
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import {
  NotificationRule,
  NotificationTemplate,
  RoleOption,
  EmployeeOption,
  ClientOption,
  NOTIFICATION_VARIABLES,
  RECIPIENT_TYPE_OPTIONS,
  adminNotificationControlService,
} from './adminNotificationControlService';

interface TargetDraft {
  type: string;
  id: string;
  inAppTemplateId: string;
  emailTemplateId: string;
  whatsappTemplateId: string;
  activeChannels: string[];
}

export interface AdminRuleConfigModalProps {
  visible: boolean;
  rule: NotificationRule | null;
  eventCategory?: string;
  roles: RoleOption[];
  templates: NotificationTemplate[];
  employees: EmployeeOption[];
  clients: ClientOption[];
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
}

export const AdminRuleConfigModal: React.FC<AdminRuleConfigModalProps> = ({
  visible,
  rule,
  eventCategory,
  roles,
  templates,
  employees,
  clients,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const [targets, setTargets] = useState<TargetDraft[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [activeCategory, setActiveCategory] = useState('PAYMENT');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Inline picker state (e.g. "type-0", "entity-0", "tpl-IN_APP-0", "cat", "map-varName")
  const [openPickerKey, setOpenPickerKey] = useState<string | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  const variableCategories = useMemo(
    () => Object.keys(NOTIFICATION_VARIABLES).filter((k) => k !== 'GLOBAL'),
    []
  );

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
    if (visible && rule) {
      setError(null);
      setOpenPickerKey(null);
      setPickerSearch('');
      setMapping(rule.variableMapping || {});

      let initialTargets: TargetDraft[] = [];
      if (Array.isArray(rule.targets) && rule.targets.length > 0) {
        initialTargets = rule.targets.map((t) => ({
          type: t.type || 'ALL_USERS',
          id: t.id || '',
          inAppTemplateId: t.inAppTemplateId || '',
          emailTemplateId: t.emailTemplateId || '',
          whatsappTemplateId: t.whatsappTemplateId || '',
          activeChannels:
            Array.isArray(t.activeChannels) && t.activeChannels.length > 0
              ? [...t.activeChannels]
              : [
                  t.inAppTemplateId ? 'IN_APP' : '',
                  t.emailTemplateId ? 'EMAIL' : '',
                  t.whatsappTemplateId ? 'WHATSAPP' : '',
                ].filter(Boolean),
        }));
      } else {
        const derived = [
          rule.inAppTemplateId || rule.templateId ? 'IN_APP' : '',
          rule.emailTemplateId || rule.templateId ? 'EMAIL' : '',
          rule.whatsappTemplateId || rule.templateId ? 'WHATSAPP' : '',
        ].filter(Boolean);
        initialTargets = [
          {
            type: rule.recipientType || 'ALL_USERS',
            id: rule.targetId || '',
            inAppTemplateId: rule.inAppTemplateId || rule.templateId || '',
            emailTemplateId: rule.emailTemplateId || rule.templateId || '',
            whatsappTemplateId:
              rule.whatsappTemplateId || rule.templateId || '',
            activeChannels:
              derived.length > 0
                ? derived
                : rule.channels?.length
                ? [...rule.channels]
                : ['IN_APP', 'EMAIL', 'WHATSAPP'],
          },
        ];
      }
      setTargets(initialTargets);

      let inferredCategory: string | null = null;
      if (rule.variableMapping && Object.keys(rule.variableMapping).length > 0) {
        const firstVal = Object.values(rule.variableMapping)[0];
        for (const cat of variableCategories) {
          const list = NOTIFICATION_VARIABLES[cat] || [];
          if (
            list.some((v) => v.key.replace(/\{\{|\}\}/g, '') === firstVal)
          ) {
            inferredCategory = cat;
            break;
          }
        }
      }
      if (!inferredCategory) {
        const catUpper = (eventCategory || '').toUpperCase();
        const hint = `${catUpper} ${rule.name || ''} ${rule.code || ''} ${
          rule.eventId || ''
        }`.toUpperCase();
        if (hint.includes('CHECKLIST') || hint.includes('DAILY')) {
          inferredCategory = 'CHECKLIST';
        } else if (
          catUpper === 'OPERATIONS' &&
          variableCategories.includes('OPERATIONS')
        ) {
          inferredCategory = 'OPERATIONS';
        } else {
          inferredCategory =
            variableCategories.find((k) => catUpper.includes(k)) || null;
        }
      }
      setActiveCategory(inferredCategory || variableCategories[0] || 'PAYMENT');
    }
  }, [visible, rule, eventCategory, variableCategories]);

  const addTarget = () => {
    hapticFeedback.selection();
    setTargets((prev) => [
      ...prev,
      {
        type: 'DYNAMIC_EMPLOYEE',
        id: '',
        inAppTemplateId: '',
        emailTemplateId: '',
        whatsappTemplateId: '',
        activeChannels: ['IN_APP', 'EMAIL', 'WHATSAPP'],
      },
    ]);
  };

  const removeTarget = (index: number) => {
    if (targets.length <= 1) return;
    hapticFeedback.selection();
    setTargets((prev) => prev.filter((_, i) => i !== index));
  };

  const updateTargetField = (
    index: number,
    field: keyof TargetDraft,
    val: string
  ) => {
    setTargets((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const next = { ...item, [field]: val };
        if (field === 'type') next.id = '';
        return next;
      })
    );
  };

  const toggleTargetChannel = (index: number, ch: string) => {
    hapticFeedback.selection();
    setTargets((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const has = item.activeChannels.includes(ch);
        const nextChannels = has
          ? item.activeChannels.filter((c) => c !== ch)
          : [...item.activeChannels, ch];
        return {
          ...item,
          activeChannels: nextChannels,
          inAppTemplateId:
            has && ch === 'IN_APP' ? '' : item.inAppTemplateId,
          emailTemplateId: has && ch === 'EMAIL' ? '' : item.emailTemplateId,
          whatsappTemplateId:
            has && ch === 'WHATSAPP' ? '' : item.whatsappTemplateId,
        };
      })
    );
  };

  const templateVars = useMemo(() => {
    const ids = targets
      .flatMap((t) => [
        t.inAppTemplateId,
        t.emailTemplateId,
        t.whatsappTemplateId,
      ])
      .filter(Boolean);
    if (ids.length === 0) return [];
    const selected = templates.filter((t) => ids.includes(t.id));
    return adminNotificationControlService.extractTemplateVariables(
      selected.flatMap((t) => [t.body || '', t.subject || ''])
    );
  }, [targets, templates]);

  const currentModuleVars = useMemo(() => {
    if (rule?.fmsContext) {
      const hFields = (rule.fmsContext.headerFields || []).map((f) => ({
        key: `header.${f.key}`,
        label: `Header: ${f.label || f.key}`,
      }));
      const sFields = (rule.fmsContext.stepFields || []).map((f) => ({
        key: `step.${f.key}`,
        label: `Step: ${f.label || f.key}`,
      }));
      return [
        { key: 'step.assigneeName', label: 'Step: Assignee Name' },
        { key: 'step.taskName', label: 'Step: Task Name' },
        { key: 'step.status', label: 'Step: Current Status' },
        ...hFields,
        ...sFields,
      ];
    }
    return NOTIFICATION_VARIABLES[activeCategory] || [];
  }, [activeCategory, rule]);

  const currentTargetRole =
    targets[0]?.type === 'ROLE' ? targets[0]?.id : null;

  const getChannelTemplates = (channel: string) =>
    templates
      .filter((t) => !t.channel || t.channel === channel)
      .filter((t) =>
        currentTargetRole && t.targetRole
          ? t.targetRole === currentTargetRole
          : true
      );

  const togglePicker = (key: string) => {
    hapticFeedback.selection();
    setPickerSearch('');
    setOpenPickerKey((prev) => (prev === key ? null : key));
  };

  const handleSave = async () => {
    if (!apiUrl || !token || !rule || saving) return;
    setSaving(true);
    setError(null);
    try {
      const cleanMapping: Record<string, string> = {};
      Object.keys(mapping).forEach((k) => {
        if (mapping[k]) cleanMapping[k] = mapping[k];
      });
      const toNullable = (val?: string | null) =>
        val && val.trim() !== '' ? val : null;

      const cleanTargets = targets.map((t) => ({
        type: t.type,
        id: toNullable(t.id),
        inAppTemplateId: t.activeChannels.includes('IN_APP')
          ? toNullable(t.inAppTemplateId)
          : null,
        emailTemplateId: t.activeChannels.includes('EMAIL')
          ? toNullable(t.emailTemplateId)
          : null,
        whatsappTemplateId: t.activeChannels.includes('WHATSAPP')
          ? toNullable(t.whatsappTemplateId)
          : null,
        activeChannels: t.activeChannels,
      }));

      const globalChannels = Array.from(
        new Set(cleanTargets.flatMap((t) => t.activeChannels))
      );

      await adminNotificationControlService.updateRule(
        apiUrl,
        token,
        rule.id,
        {
          targets: cleanTargets,
          recipientType: adminNotificationControlService.getSafeRecipientType(
            cleanTargets[0]?.type || 'ALL_USERS'
          ),
          targetId: cleanTargets[0]?.id,
          inAppTemplateId: cleanTargets[0]?.inAppTemplateId,
          emailTemplateId: cleanTargets[0]?.emailTemplateId,
          whatsappTemplateId: cleanTargets[0]?.whatsappTemplateId,
          templateId:
            cleanTargets[0]?.inAppTemplateId ||
            cleanTargets[0]?.emailTemplateId ||
            cleanTargets[0]?.whatsappTemplateId,
          variableMapping: cleanMapping,
          channels: globalChannels,
        }
      );

      hapticFeedback.success();
      await onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      setError(err?.message || 'Failed to update rule configuration.');
    } finally {
      setSaving(false);
    }
  };

  const renderSelectDropdown = (
    key: string,
    options: { value: string; label: string; group?: string }[],
    selectedValue: string,
    onSelect: (val: string) => void
  ) => {
    if (openPickerKey !== key) return null;
    const q = pickerSearch.trim().toLowerCase();
    const filtered = !q
      ? options
      : options.filter((o) => o.label.toLowerCase().includes(q));

    return (
      <View
        style={[
          styles.dropdownBox,
          {
            backgroundColor: isDark ? '#121212' : '#ffffff',
            borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
          },
        ]}
      >
        {options.length > 6 ? (
          <View
            style={[
              styles.dropdownSearchRow,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <Feather
              name="search"
              size={13}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <TextInput
              style={[
                styles.dropdownSearchInput,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              placeholder="Search options..."
              placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
              value={pickerSearch}
              onChangeText={setPickerSearch}
            />
          </View>
        ) : null}

        <ScrollView style={{ maxHeight: 165 }} nestedScrollEnabled>
          {filtered.length === 0 ? (
            <Text
              style={[
                styles.emptyDropdown,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              No matches found.
            </Text>
          ) : (
            filtered.map((opt, idx) => {
              const active = opt.value === selectedValue;
              return (
                <TouchableOpacity
                  key={`${opt.value}-${idx}`}
                  style={[
                    styles.dropdownItem,
                    {
                      backgroundColor: active
                        ? isDark
                          ? 'rgba(249, 115, 22, 0.14)'
                          : '#fff7ed'
                        : 'transparent',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    onSelect(opt.value);
                    setOpenPickerKey(null);
                  }}
                >
                  <Text
                    style={[
                      styles.dropdownItemText,
                      {
                        color: active
                          ? Brand.orange
                          : isDark
                          ? '#e5e5e5'
                          : '#1e293b',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {opt.group ? `${opt.group} • ${opt.label}` : opt.label}
                  </Text>
                  {active ? (
                    <Feather name="check" size={14} color={Brand.orange} />
                  ) : null}
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </View>
    );
  };

  if (!rule) return null;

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
                        ? 'rgba(249, 115, 22, 0.14)'
                        : '#fff7ed',
                    },
                  ]}
                >
                  <Feather name="settings" size={18} color={Brand.orange} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Configure Routing Rule
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    RECIPIENTS, CHANNELS & TEMPLATE MAPPING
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

            {/* Recipient Targets Header */}
            <View style={styles.sectionHeaderRow}>
              <Text
                style={[
                  styles.sectionLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                RECIPIENT TARGETS
              </Text>
              <TouchableOpacity
                style={[
                  styles.addTargetBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(249, 115, 22, 0.14)'
                      : '#fff7ed',
                    borderColor: isDark
                      ? 'rgba(249, 115, 22, 0.3)'
                      : '#fed7aa',
                  },
                ]}
                onPress={addTarget}
              >
                <Feather name="plus" size={12} color={Brand.orange} />
                <Text style={styles.addTargetText}>Add Target</Text>
              </TouchableOpacity>
            </View>

            {/* Target Blocks */}
            <View style={{ gap: 12 }}>
              {targets.map((target, idx) => {
                const isAuto = [
                  'DYNAMIC_EMPLOYEE',
                  'DYNAMIC_CLIENT',
                  'REPORTING_MANAGER',
                  'ALL_USERS',
                  'ALL_EMPLOYEES',
                  'ALL_CLIENTS',
                ].includes(target.type);

                const entityOptions =
                  target.type === 'ROLE'
                    ? roles.map((r) => ({ value: r.id, label: r.name }))
                    : target.type === 'INDIVIDUAL'
                    ? employees.map((e) => ({
                        value: e.id || e.userId || '',
                        label: e.name,
                      }))
                    : target.type === 'CLIENT'
                    ? clients.map((c) => ({
                        value: c.id || c.userId || '',
                        label: c.name || c.companyName || 'Client',
                      }))
                    : [];

                const selectedTypeLabel =
                  RECIPIENT_TYPE_OPTIONS.find((o) => o.value === target.type)
                    ?.label || target.type;
                const selectedEntityLabel =
                  entityOptions.find((e) => e.value === target.id)?.label || '';

                const inAppOpts = [
                  { value: '', label: 'None (Do not send)' },
                  ...getChannelTemplates('IN_APP').map((t) => ({
                    value: t.id,
                    label: t.name,
                  })),
                ];
                const emailOpts = [
                  { value: '', label: 'None (Do not send)' },
                  ...getChannelTemplates('EMAIL').map((t) => ({
                    value: t.id,
                    label: t.name,
                  })),
                ];
                const waOpts = [
                  { value: '', label: 'None (Do not send)' },
                  ...getChannelTemplates('WHATSAPP').map((t) => ({
                    value: t.id,
                    label: t.name,
                  })),
                ];

                return (
                  <View
                    key={`target-${idx}`}
                    onLayout={(e) =>
                      registerFieldY(`target-${idx}`, e.nativeEvent.layout.y)
                    }
                    style={[
                      styles.targetCard,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                      },
                    ]}
                  >
                    <View style={styles.targetCardTop}>
                      <Text
                        style={[
                          styles.targetIdxText,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        TARGET #{idx + 1}
                      </Text>
                      {targets.length > 1 ? (
                        <TouchableOpacity onPress={() => removeTarget(idx)}>
                          <Feather name="trash-2" size={14} color="#ef4444" />
                        </TouchableOpacity>
                      ) : null}
                    </View>

                    {/* Recipient Type Picker */}
                    <TouchableOpacity
                      style={[
                        styles.selectTrigger,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => togglePicker(`type-${idx}`)}
                    >
                      <Text
                        style={[
                          styles.selectText,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {selectedTypeLabel}
                      </Text>
                      <Feather
                        name={
                          openPickerKey === `type-${idx}`
                            ? 'chevron-up'
                            : 'chevron-down'
                        }
                        size={15}
                        color={isDark ? '#737373' : '#64748b'}
                      />
                    </TouchableOpacity>
                    {renderSelectDropdown(
                      `type-${idx}`,
                      RECIPIENT_TYPE_OPTIONS,
                      target.type,
                      (val) => updateTargetField(idx, 'type', val)
                    )}

                    {/* Target Value */}
                    <View style={{ marginTop: 8 }}>
                      {isAuto ? (
                        <View
                          style={[
                            styles.autoResolvedBox,
                            {
                              backgroundColor: isDark ? '#121212' : '#f1f5f9',
                              borderColor: isDark ? '#262626' : '#e2e8f0',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.autoResolvedText,
                              { color: isDark ? '#737373' : '#94a3b8' },
                            ]}
                          >
                            Auto-Resolved at Runtime
                          </Text>
                        </View>
                      ) : entityOptions.length > 0 ||
                        ['ROLE', 'INDIVIDUAL', 'CLIENT'].includes(
                          target.type
                        ) ? (
                        <>
                          <TouchableOpacity
                            style={[
                              styles.selectTrigger,
                              {
                                backgroundColor: isDark
                                  ? '#141414'
                                  : '#ffffff',
                                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                              },
                            ]}
                            onPress={() => togglePicker(`entity-${idx}`)}
                          >
                            <Text
                              style={[
                                styles.selectText,
                                {
                                  color: selectedEntityLabel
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
                              {selectedEntityLabel ||
                                `Select ${
                                  target.type === 'ROLE'
                                    ? 'Role'
                                    : target.type === 'CLIENT'
                                    ? 'Client'
                                    : 'Employee'
                                }...`}
                            </Text>
                            <Feather
                              name="chevron-down"
                              size={15}
                              color={isDark ? '#737373' : '#64748b'}
                            />
                          </TouchableOpacity>
                          {renderSelectDropdown(
                            `entity-${idx}`,
                            entityOptions,
                            target.id,
                            (val) => updateTargetField(idx, 'id', val)
                          )}
                        </>
                      ) : (
                        <View
                          style={[
                            styles.inputBox,
                            {
                              backgroundColor: isDark ? '#141414' : '#ffffff',
                              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                            },
                          ]}
                        >
                          <TextInput
                            style={[
                              styles.textInput,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                            placeholder="Enter Group ID / Phone Number"
                            placeholderTextColor={
                              isDark ? '#525252' : '#94a3b8'
                            }
                            keyboardType={
                              target.type === 'CUSTOM_NUMBER'
                                ? 'phone-pad'
                                : 'default'
                            }
                            value={target.id}
                            onChangeText={(txt) =>
                              updateTargetField(idx, 'id', txt)
                            }
                            onFocus={() => handleFieldFocus(`target-${idx}`)}
                          />
                        </View>
                      )}
                    </View>

                    {/* Channels Toggles */}
                    <View style={styles.channelsRow}>
                      {[
                        {
                          key: 'IN_APP',
                          label: 'In-App',
                          icon: 'bell' as const,
                          activeColor: Brand.orange,
                        },
                        {
                          key: 'EMAIL',
                          label: 'Email',
                          icon: 'mail' as const,
                          activeColor: '#3b82f6',
                        },
                        {
                          key: 'WHATSAPP',
                          label: 'WhatsApp',
                          icon: 'message-circle' as const,
                          activeColor: '#10b981',
                        },
                      ].map((ch) => {
                        const active = target.activeChannels.includes(ch.key);
                        return (
                          <TouchableOpacity
                            key={ch.key}
                            style={[
                              styles.channelChip,
                              {
                                backgroundColor: active
                                  ? `${ch.activeColor}1A`
                                  : isDark
                                  ? '#141414'
                                  : '#ffffff',
                                borderColor: active
                                  ? ch.activeColor
                                  : isDark
                                  ? '#2e2e2e'
                                  : '#e2e8f0',
                              },
                            ]}
                            onPress={() => toggleTargetChannel(idx, ch.key)}
                          >
                            <Feather
                              name={ch.icon}
                              size={12}
                              color={
                                active
                                  ? ch.activeColor
                                  : isDark
                                  ? '#737373'
                                  : '#94a3b8'
                              }
                            />
                            <Text
                              style={[
                                styles.channelChipText,
                                {
                                  color: active
                                    ? ch.activeColor
                                    : isDark
                                    ? '#737373'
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

                    {/* Channel Template Pickers */}
                    {target.activeChannels.includes('IN_APP') ? (
                      <View style={styles.tplRow}>
                        <Text
                          style={[styles.tplLabel, { color: Brand.orange }]}
                        >
                          IN-APP
                        </Text>
                        <View style={{ flex: 1 }}>
                          <TouchableOpacity
                            style={[
                              styles.selectTrigger,
                              {
                                backgroundColor: isDark
                                  ? '#141414'
                                  : '#ffffff',
                                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                              },
                            ]}
                            onPress={() => togglePicker(`tpl-inapp-${idx}`)}
                          >
                            <Text
                              style={[
                                styles.selectText,
                                {
                                  color: target.inAppTemplateId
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
                              {inAppOpts.find(
                                (o) => o.value === target.inAppTemplateId
                              )?.label || 'Select In-App Template...'}
                            </Text>
                            <Feather
                              name="chevron-down"
                              size={14}
                              color={isDark ? '#737373' : '#64748b'}
                            />
                          </TouchableOpacity>
                          {renderSelectDropdown(
                            `tpl-inapp-${idx}`,
                            inAppOpts,
                            target.inAppTemplateId,
                            (val) =>
                              updateTargetField(idx, 'inAppTemplateId', val)
                          )}
                        </View>
                      </View>
                    ) : null}

                    {target.activeChannels.includes('EMAIL') ? (
                      <View style={styles.tplRow}>
                        <Text style={[styles.tplLabel, { color: '#3b82f6' }]}>
                          EMAIL
                        </Text>
                        <View style={{ flex: 1 }}>
                          <TouchableOpacity
                            style={[
                              styles.selectTrigger,
                              {
                                backgroundColor: isDark
                                  ? '#141414'
                                  : '#ffffff',
                                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                              },
                            ]}
                            onPress={() => togglePicker(`tpl-email-${idx}`)}
                          >
                            <Text
                              style={[
                                styles.selectText,
                                {
                                  color: target.emailTemplateId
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
                              {emailOpts.find(
                                (o) => o.value === target.emailTemplateId
                              )?.label || 'Select Email Template...'}
                            </Text>
                            <Feather
                              name="chevron-down"
                              size={14}
                              color={isDark ? '#737373' : '#64748b'}
                            />
                          </TouchableOpacity>
                          {renderSelectDropdown(
                            `tpl-email-${idx}`,
                            emailOpts,
                            target.emailTemplateId,
                            (val) =>
                              updateTargetField(idx, 'emailTemplateId', val)
                          )}
                        </View>
                      </View>
                    ) : null}

                    {target.activeChannels.includes('WHATSAPP') ? (
                      <View style={styles.tplRow}>
                        <Text style={[styles.tplLabel, { color: '#10b981' }]}>
                          WHATSAPP
                        </Text>
                        <View style={{ flex: 1 }}>
                          <TouchableOpacity
                            style={[
                              styles.selectTrigger,
                              {
                                backgroundColor: isDark
                                  ? '#141414'
                                  : '#ffffff',
                                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                              },
                            ]}
                            onPress={() => togglePicker(`tpl-wa-${idx}`)}
                          >
                            <Text
                              style={[
                                styles.selectText,
                                {
                                  color: target.whatsappTemplateId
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
                              {waOpts.find(
                                (o) => o.value === target.whatsappTemplateId
                              )?.label || 'Select WhatsApp Template...'}
                            </Text>
                            <Feather
                              name="chevron-down"
                              size={14}
                              color={isDark ? '#737373' : '#64748b'}
                            />
                          </TouchableOpacity>
                          {renderSelectDropdown(
                            `tpl-wa-${idx}`,
                            waOpts,
                            target.whatsappTemplateId,
                            (val) =>
                              updateTargetField(idx, 'whatsappTemplateId', val)
                          )}
                        </View>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>

            {/* Dynamic Variable Mapping */}
            {templateVars.length > 0 ? (
              <View
                style={[
                  styles.mappingBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b', marginBottom: 8 },
                  ]}
                >
                  MAP TEMPLATE VARIABLES
                </Text>

                {!rule.fmsContext ? (
                  <View style={{ marginBottom: 10 }}>
                    <Text
                      style={[
                        styles.subSmallLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      DATA SOURCE
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.selectTrigger,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => togglePicker('cat')}
                    >
                      <Text
                        style={[
                          styles.selectText,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {activeCategory}
                      </Text>
                      <Feather
                        name="chevron-down"
                        size={14}
                        color={isDark ? '#737373' : '#64748b'}
                      />
                    </TouchableOpacity>
                    {renderSelectDropdown(
                      'cat',
                      variableCategories.map((c) => ({ value: c, label: c })),
                      activeCategory,
                      (val) => setActiveCategory(val)
                    )}
                  </View>
                ) : null}

                <View style={{ gap: 8 }}>
                  {templateVars.map((tplVar) => {
                    const combinedOptions = [
                      ...currentModuleVars.map((v) => ({
                        value: v.key.replace(/\{\{|\}\}/g, ''),
                        label: v.label,
                        group: activeCategory,
                      })),
                      ...(NOTIFICATION_VARIABLES.GLOBAL || []).map((v) => ({
                        value: v.key.replace(/\{\{|\}\}/g, ''),
                        label: v.label,
                        group: 'Global',
                      })),
                    ];
                    const chosen = combinedOptions.find(
                      (o) => o.value === (mapping[tplVar] || '')
                    );

                    return (
                      <View key={tplVar} style={styles.mapRow}>
                        <Text
                          style={[
                            styles.mapVarCode,
                            { color: isDark ? '#e5e5e5' : '#334155' },
                          ]}
                          numberOfLines={1}
                        >
                          {`{{${tplVar}}}`}
                        </Text>
                        <View style={{ flex: 1 }}>
                          <TouchableOpacity
                            style={[
                              styles.selectTrigger,
                              {
                                backgroundColor: isDark
                                  ? '#141414'
                                  : '#ffffff',
                                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                              },
                            ]}
                            onPress={() => togglePicker(`map-${tplVar}`)}
                          >
                            <Text
                              style={[
                                styles.selectText,
                                {
                                  color: chosen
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
                              {chosen?.label || 'Auto-Match / Select Value'}
                            </Text>
                            <Feather
                              name="chevron-down"
                              size={14}
                              color={isDark ? '#737373' : '#64748b'}
                            />
                          </TouchableOpacity>
                          {renderSelectDropdown(
                            `map-${tplVar}`,
                            combinedOptions,
                            mapping[tplVar] || '',
                            (val) =>
                              setMapping((prev) => ({
                                ...prev,
                                [tplVar]: val,
                              }))
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : null}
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
              disabled={saving}
              style={[styles.primaryBtn, { opacity: saving ? 0.65 : 1 }]}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="check" size={14} color="#ffffff" />
              )}
              <Text style={styles.primaryBtnText}>Save Rule</Text>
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
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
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
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  addTargetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  addTargetText: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.orange,
  },
  targetCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  targetCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  targetIdxText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  selectTrigger: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    fontSize: 12.5,
    fontWeight: '700',
    flex: 1,
  },
  autoResolvedBox: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    justifyContent: 'center',
  },
  autoResolvedText: {
    fontSize: 12,
    fontWeight: '600',
  },
  inputBox: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    justifyContent: 'center',
  },
  textInput: {
    fontSize: 12.5,
    fontWeight: '600',
    paddingVertical: 0,
  },
  dropdownBox: {
    marginTop: 6,
    borderRadius: 11,
    borderWidth: 1,
    padding: 6,
  },
  dropdownSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 9,
    marginBottom: 4,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    paddingVertical: 0,
  },
  emptyDropdown: {
    fontSize: 11.5,
    textAlign: 'center',
    paddingVertical: 10,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 7,
  },
  dropdownItemText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  channelsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
    marginBottom: 8,
  },
  channelChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6.5,
    borderRadius: 9,
    borderWidth: 1,
  },
  channelChipText: {
    fontSize: 11,
    fontWeight: '800',
  },
  tplRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  tplLabel: {
    width: 64,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  mappingBox: {
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  subSmallLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    marginBottom: 4,
  },
  mapRow: {
    gap: 4,
    marginBottom: 4,
  },
  mapVarCode: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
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

