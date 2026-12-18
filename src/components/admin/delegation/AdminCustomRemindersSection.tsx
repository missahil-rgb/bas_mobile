// Breadcrumb: bas_mobile/src/components/admin/delegation/AdminCustomRemindersSection.tsx

import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Switch,
  ScrollView,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { Calendar } from '../../common/Calendar';
import {
  CustomReminderRule,
  DELEGATION_TEMPLATE_VARIABLES,
  DelegationEmployeeRef,
  GLOBAL_TEMPLATE_VARIABLES,
  NotificationTemplateRef,
  getEmployeeDisplayName,
  toYmdDate,
} from './adminDelegationService';
import { hapticFeedback } from '../../../utils/haptics';

interface AdminCustomRemindersSectionProps {
  enabled: boolean;
  onToggleEnabled: (val: boolean) => void;
  reminders: CustomReminderRule[];
  onChangeReminders: (next: CustomReminderRule[]) => void;
  employees: DelegationEmployeeRef[];
  templates: NotificationTemplateRef[];
}

const TIMING_OPTIONS = [
  { key: 'BEFORE_DUE', label: 'Before Due' },
  { key: 'AFTER_DUE', label: 'After Due' },
  { key: 'AFTER_ASSIGN', label: 'After Assign' },
  { key: 'SPECIFIC_TIME', label: 'Specific Time' },
];

const UNIT_OPTIONS = [
  { key: 'MINUTES', label: 'Mins' },
  { key: 'HOURS', label: 'Hours' },
  { key: 'DAYS', label: 'Days' },
];

const TARGET_OPTIONS = [
  { key: 'DYNAMIC_ASSIGNEE', label: 'Assignee (Doer)' },
  { key: 'DYNAMIC_ASSIGNOR', label: 'Assignor (Creator)' },
  { key: 'SPECIFIC_EMPLOYEE', label: 'Specific Employee' },
  { key: 'SPECIFIC_CLIENT', label: 'Specific Client' },
  { key: 'CUSTOM_NUMBER', label: 'WhatsApp No.' },
  { key: 'CUSTOM_EMAIL', label: 'Custom Email' },
];

const CHANNEL_OPTIONS = [
  { key: 'IN_APP', label: 'In-App', color: Brand.orange },
  { key: 'EMAIL', label: 'Email', color: '#2563eb' },
  { key: 'WHATSAPP', label: 'WhatsApp', color: '#059669' },
];

export const createEmptyReminderRule = (): CustomReminderRule => ({
  id: `rem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  value: 1,
  unit: 'HOURS',
  timing: 'BEFORE_DUE',
  isRecurring: false,
  recurringValue: 1,
  recurringUnit: 'DAYS',
  targetTypes: ['DYNAMIC_ASSIGNEE'],
  activeChannels: ['IN_APP'],
  inAppTemplateId: '',
  emailTemplateId: '',
  whatsappTemplateId: '',
  variableMapping: {},
  specificDateTime: null,
});

export const AdminCustomRemindersSection: React.FC<
  AdminCustomRemindersSectionProps
> = ({
  enabled,
  onToggleEnabled,
  reminders,
  onChangeReminders,
  employees,
  templates,
}) => {
  const { theme, isDark } = useTheme();
  const [specificPickerRemId, setSpecificPickerRemId] = useState<string | null>(
    null
  );

  const activeEmps = useMemo(
    () =>
      employees.filter(
        (e) =>
          e.isActive !== false &&
          String(e.status || 'ACTIVE').toUpperCase() !== 'INACTIVE'
      ),
    [employees]
  );

  const inAppTemplates = useMemo(
    () => templates.filter((t) => !t.channel || t.channel === 'IN_APP'),
    [templates]
  );
  const emailTemplates = useMemo(
    () => templates.filter((t) => !t.channel || t.channel === 'EMAIL'),
    [templates]
  );
  const waTemplates = useMemo(
    () => templates.filter((t) => !t.channel || t.channel === 'WHATSAPP'),
    [templates]
  );

  const allVarChoices = useMemo(
    () => [...DELEGATION_TEMPLATE_VARIABLES, ...GLOBAL_TEMPLATE_VARIABLES],
    []
  );

  const updateRule = (
    id: string,
    patch: Partial<CustomReminderRule>
  ) => {
    onChangeReminders(
      reminders.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  };

  const toggleTarget = (rule: CustomReminderRule, key: string) => {
    hapticFeedback.selection();
    const cur = rule.targetTypes || [];
    const next = cur.includes(key)
      ? cur.filter((x) => x !== key)
      : [...cur, key];
    updateRule(rule.id, { targetTypes: next });
  };

  const toggleSpecificEmp = (rule: CustomReminderRule, empId: string) => {
    hapticFeedback.selection();
    const cur = rule.specificEmployeeIds || [];
    const next = cur.includes(empId)
      ? cur.filter((x) => x !== empId)
      : [...cur, empId];
    updateRule(rule.id, { specificEmployeeIds: next });
  };

  const toggleChannel = (rule: CustomReminderRule, ch: string) => {
    hapticFeedback.selection();
    const cur = rule.activeChannels || [];
    const removing = cur.includes(ch);
    const next = removing ? cur.filter((x) => x !== ch) : [...cur, ch];
    updateRule(rule.id, {
      activeChannels: next,
      ...(ch === 'IN_APP' && removing ? { inAppTemplateId: '' } : {}),
      ...(ch === 'EMAIL' && removing ? { emailTemplateId: '' } : {}),
      ...(ch === 'WHATSAPP' && removing ? { whatsappTemplateId: '' } : {}),
    });
  };

  const getVarsForRule = (rule: CustomReminderRule): string[] => {
    const ids = [
      rule.inAppTemplateId,
      rule.emailTemplateId,
      rule.whatsappTemplateId,
    ].filter(Boolean);
    if (ids.length === 0) return [];
    const matched = templates.filter((t) => ids.includes(t.id));
    const combined = matched
      .map((t) => `${t.body || ''} ${t.subject || ''}`)
      .join(' ');
    const found = combined.match(/\{\{(.*?)\}\}/g);
    if (!found) return [];
    return Array.from(
      new Set(found.map((m) => m.replace(/\{\{|\}\}/g, '').trim()))
    );
  };

  const activeSpecificReminder = reminders.find(
    (r) => r.id === specificPickerRemId
  );

  const splitSpecificDate = (val?: string | null) => {
    if (!val) return { date: toYmdDate(new Date()), time: '09:00' };
    const [d, t] = val.split(/[ T]/);
    return {
      date: /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : toYmdDate(new Date()),
      time: /^\d{2}:\d{2}/.test(t || '') ? t.slice(0, 5) : '09:00',
    };
  };

  return (
    <View style={styles.container}>
      {/* Master Toggle Card matching bas_frontend DelegationModal */}
      <View
        style={[
          styles.toggleBox,
          { backgroundColor: theme.cardAlt, borderColor: theme.border },
        ]}
      >
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <Feather name="bell" size={14} color={Brand.orange} />
            <Text style={[styles.toggleTitle, { color: theme.text }]}>
              Custom Task Reminders
            </Text>
          </View>
          <Text style={[styles.toggleSub, { color: theme.textSecondary }]}>
            Override standard rules & attach automated task reminders
          </Text>
        </View>
        <Switch
          value={enabled}
          onValueChange={(val) => {
            hapticFeedback.selection();
            onToggleEnabled(val);
            if (val && reminders.length === 0) {
              onChangeReminders([createEmptyReminderRule()]);
            }
          }}
          trackColor={{ false: theme.border, true: Brand.orange }}
        />
      </View>

      {enabled ? (
        <View
          style={[
            styles.rulesWrap,
            {
              backgroundColor: isDark
                ? primaryAlpha(0.08)
                : 'rgba(255,247,237,0.85)',
              borderColor: isDark
                ? primaryAlpha(0.25)
                : '#fed7aa',
            },
          ]}
        >
          {reminders.map((rem, idx) => {
            const templateVars = getVarsForRule(rem);
            const specificParts = splitSpecificDate(rem.specificDateTime);

            return (
              <View
                key={rem.id}
                style={[
                  styles.ruleCard,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <View style={styles.ruleHeader}>
                  <View style={styles.titleRow}>
                    <Feather name="clock" size={13} color={Brand.orange} />
                    <Text style={[styles.ruleTitle, { color: theme.text }]}>
                      Reminder #{idx + 1}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      hapticFeedback.selection();
                      onChangeReminders(reminders.filter((r) => r.id !== rem.id));
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="trash-2" size={14} color="#ef4444" />
                  </TouchableOpacity>
                </View>

                {/* Timing Type Chips */}
                <Text style={[styles.miniLabel, { color: theme.textSecondary }]}>
                  WHEN TO SEND
                </Text>
                <View style={styles.wrapRow}>
                  {TIMING_OPTIONS.map((opt) => {
                    const active = rem.timing === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        style={[
                          styles.pill,
                          {
                            backgroundColor: active
                              ? '#0f172a'
                              : theme.cardAlt,
                            borderColor: active ? '#0f172a' : theme.border,
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          updateRule(rem.id, { timing: opt.key });
                        }}
                      >
                        <Text
                          style={[
                            styles.pillText,
                            { color: active ? '#ffffff' : theme.text },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Offset Value + Unit OR Specific Date/Time */}
                {rem.timing !== 'SPECIFIC_TIME' ? (
                  <View style={styles.offsetRow}>
                    <TextInput
                      style={[
                        styles.numInput,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      keyboardType="number-pad"
                      value={String(rem.value ?? 1)}
                      onChangeText={(txt) =>
                        updateRule(rem.id, {
                          value: Math.max(0, Number(txt) || 0),
                        })
                      }
                    />
                    {UNIT_OPTIONS.map((u) => {
                      const active = rem.unit === u.key;
                      return (
                        <TouchableOpacity
                          key={u.key}
                          style={[
                            styles.unitChip,
                            {
                              backgroundColor: active
                                ? Brand.orange
                                : theme.cardAlt,
                              borderColor: active ? Brand.orange : theme.border,
                            },
                          ]}
                          onPress={() => updateRule(rem.id, { unit: u.key })}
                        >
                          <Text
                            style={[
                              styles.pillText,
                              { color: active ? '#ffffff' : theme.text },
                            ]}
                          >
                            {u.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : (
                  <View style={styles.offsetRow}>
                    <TouchableOpacity
                      style={[
                        styles.dateTrigger,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                        },
                      ]}
                      onPress={() => setSpecificPickerRemId(rem.id)}
                    >
                      <Feather name="calendar" size={13} color={Brand.orange} />
                      <Text style={[styles.dateText, { color: theme.text }]}>
                        {specificParts.date}
                      </Text>
                    </TouchableOpacity>
                    <TextInput
                      style={[
                        styles.timeInput,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      placeholder="09:00"
                      placeholderTextColor={theme.textMuted}
                      value={specificParts.time}
                      onChangeText={(tm) =>
                        updateRule(rem.id, {
                          specificDateTime: `${specificParts.date} ${tm}`,
                        })
                      }
                    />
                  </View>
                )}

                {/* Repeat Until Completed */}
                <View
                  style={[
                    styles.recurBox,
                    { backgroundColor: theme.cardAlt, borderColor: theme.border },
                  ]}
                >
                  <View style={styles.recurTop}>
                    <Text style={[styles.recurTitle, { color: theme.text }]}>
                      Repeat Until Completed
                    </Text>
                    <Switch
                      value={rem.isRecurring}
                      onValueChange={(val) =>
                        updateRule(rem.id, { isRecurring: val })
                      }
                      trackColor={{ false: theme.border, true: Brand.orange }}
                    />
                  </View>

                  {rem.isRecurring ? (
                    <View style={styles.offsetRow}>
                      <Text style={[styles.everyText, { color: theme.textSecondary }]}>
                        Every
                      </Text>
                      <TextInput
                        style={[
                          styles.numInput,
                          {
                            backgroundColor: theme.card,
                            borderColor: theme.border,
                            color: theme.text,
                          },
                        ]}
                        keyboardType="number-pad"
                        value={String(rem.recurringValue ?? 1)}
                        onChangeText={(txt) =>
                          updateRule(rem.id, {
                            recurringValue: Math.max(1, Number(txt) || 1),
                          })
                        }
                      />
                      {UNIT_OPTIONS.map((u) => {
                        const active = rem.recurringUnit === u.key;
                        return (
                          <TouchableOpacity
                            key={`rec-${u.key}`}
                            style={[
                              styles.unitChip,
                              {
                                backgroundColor: active
                                  ? Brand.orange
                                  : theme.card,
                                borderColor: active
                                  ? Brand.orange
                                  : theme.border,
                              },
                            ]}
                            onPress={() =>
                              updateRule(rem.id, { recurringUnit: u.key })
                            }
                          >
                            <Text
                              style={[
                                styles.pillText,
                                { color: active ? '#ffffff' : theme.text },
                              ]}
                            >
                              {u.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : null}
                </View>

                {/* Recipients */}
                <Text style={[styles.miniLabel, { color: theme.textSecondary }]}>
                  RECIPIENTS
                </Text>
                <View style={styles.wrapRow}>
                  {TARGET_OPTIONS.map((t) => {
                    const active = (rem.targetTypes || []).includes(t.key);
                    return (
                      <TouchableOpacity
                        key={t.key}
                        style={[
                          styles.pill,
                          {
                            backgroundColor: active
                              ? Brand.orange
                              : theme.cardAlt,
                            borderColor: active ? Brand.orange : theme.border,
                          },
                        ]}
                        onPress={() => toggleTarget(rem, t.key)}
                      >
                        <Text
                          style={[
                            styles.pillText,
                            { color: active ? '#ffffff' : theme.text },
                          ]}
                        >
                          {t.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {(rem.targetTypes || []).includes('SPECIFIC_EMPLOYEE') ? (
                  <View
                    style={[
                      styles.subEmpBox,
                      {
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <ScrollView nestedScrollEnabled style={{ maxHeight: 110 }}>
                      {activeEmps.map((emp) => {
                        const sel = (rem.specificEmployeeIds || []).includes(
                          String(emp.id)
                        );
                        return (
                          <TouchableOpacity
                            key={emp.id}
                            style={styles.subEmpRow}
                            onPress={() =>
                              toggleSpecificEmp(rem, String(emp.id))
                            }
                          >
                            <Text style={[styles.subEmpName, { color: theme.text }]}>
                              {getEmployeeDisplayName(emp)}
                            </Text>
                            {sel ? (
                              <Feather name="check" size={14} color={Brand.orange} />
                            ) : null}
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : null}

                {(rem.targetTypes || []).includes('SPECIFIC_CLIENT') ? (
                  <TextInput
                    style={[
                      styles.extraInput,
                      {
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                    placeholder="Client ID(s), comma separated"
                    placeholderTextColor={theme.textMuted}
                    value={rem.specificClientIds || ''}
                    onChangeText={(txt) =>
                      updateRule(rem.id, { specificClientIds: txt })
                    }
                  />
                ) : null}

                {(rem.targetTypes || []).includes('CUSTOM_NUMBER') ? (
                  <TextInput
                    style={[
                      styles.extraInput,
                      {
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                    placeholder="WhatsApp Numbers (e.g. 919876543210)"
                    placeholderTextColor={theme.textMuted}
                    value={rem.customNumbers || ''}
                    onChangeText={(txt) =>
                      updateRule(rem.id, { customNumbers: txt })
                    }
                  />
                ) : null}

                {(rem.targetTypes || []).includes('CUSTOM_EMAIL') ? (
                  <TextInput
                    style={[
                      styles.extraInput,
                      {
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                    placeholder="Custom Emails (comma separated)"
                    placeholderTextColor={theme.textMuted}
                    value={rem.customEmails || ''}
                    onChangeText={(txt) =>
                      updateRule(rem.id, { customEmails: txt })
                    }
                  />
                ) : null}

                {/* Channels */}
                <Text style={[styles.miniLabel, { color: theme.textSecondary }]}>
                  CHANNELS
                </Text>
                <View style={styles.wrapRow}>
                  {CHANNEL_OPTIONS.map((ch) => {
                    const active = (rem.activeChannels || []).includes(ch.key);
                    return (
                      <TouchableOpacity
                        key={ch.key}
                        style={[
                          styles.pill,
                          {
                            backgroundColor: active ? ch.color : theme.cardAlt,
                            borderColor: active ? ch.color : theme.border,
                          },
                        ]}
                        onPress={() => toggleChannel(rem, ch.key)}
                      >
                        <Text
                          style={[
                            styles.pillText,
                            { color: active ? '#ffffff' : theme.text },
                          ]}
                        >
                          {ch.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Channel Templates */}
                {(rem.activeChannels || []).includes('IN_APP') ? (
                  <View style={styles.tplGroup}>
                    <Text style={[styles.tplLabel, { color: Brand.orange }]}>
                      In-App Template
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 6 }}
                    >
                      <TouchableOpacity
                        style={[
                          styles.pill,
                          {
                            backgroundColor: !rem.inAppTemplateId
                              ? '#0f172a'
                              : theme.cardAlt,
                            borderColor: !rem.inAppTemplateId
                              ? '#0f172a'
                              : theme.border,
                          },
                        ]}
                        onPress={() =>
                          updateRule(rem.id, { inAppTemplateId: '' })
                        }
                      >
                        <Text
                          style={[
                            styles.pillText,
                            {
                              color: !rem.inAppTemplateId
                                ? '#ffffff'
                                : theme.text,
                            },
                          ]}
                        >
                          System Default
                        </Text>
                      </TouchableOpacity>
                      {inAppTemplates.map((tpl) => {
                        const sel = rem.inAppTemplateId === tpl.id;
                        return (
                          <TouchableOpacity
                            key={tpl.id}
                            style={[
                              styles.pill,
                              {
                                backgroundColor: sel
                                  ? Brand.orange
                                  : theme.cardAlt,
                                borderColor: sel ? Brand.orange : theme.border,
                              },
                            ]}
                            onPress={() =>
                              updateRule(rem.id, { inAppTemplateId: tpl.id })
                            }
                          >
                            <Text
                              style={[
                                styles.pillText,
                                { color: sel ? '#ffffff' : theme.text },
                              ]}
                            >
                              {tpl.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : null}

                {(rem.activeChannels || []).includes('EMAIL') ? (
                  <View style={styles.tplGroup}>
                    <Text style={[styles.tplLabel, { color: '#2563eb' }]}>
                      Email Template
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 6 }}
                    >
                      <TouchableOpacity
                        style={[
                          styles.pill,
                          {
                            backgroundColor: !rem.emailTemplateId
                              ? '#0f172a'
                              : theme.cardAlt,
                            borderColor: !rem.emailTemplateId
                              ? '#0f172a'
                              : theme.border,
                          },
                        ]}
                        onPress={() =>
                          updateRule(rem.id, { emailTemplateId: '' })
                        }
                      >
                        <Text
                          style={[
                            styles.pillText,
                            {
                              color: !rem.emailTemplateId
                                ? '#ffffff'
                                : theme.text,
                            },
                          ]}
                        >
                          System Default
                        </Text>
                      </TouchableOpacity>
                      {emailTemplates.map((tpl) => {
                        const sel = rem.emailTemplateId === tpl.id;
                        return (
                          <TouchableOpacity
                            key={tpl.id}
                            style={[
                              styles.pill,
                              {
                                backgroundColor: sel
                                  ? '#2563eb'
                                  : theme.cardAlt,
                                borderColor: sel ? '#2563eb' : theme.border,
                              },
                            ]}
                            onPress={() =>
                              updateRule(rem.id, { emailTemplateId: tpl.id })
                            }
                          >
                            <Text
                              style={[
                                styles.pillText,
                                { color: sel ? '#ffffff' : theme.text },
                              ]}
                            >
                              {tpl.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : null}

                {(rem.activeChannels || []).includes('WHATSAPP') ? (
                  <View style={styles.tplGroup}>
                    <Text style={[styles.tplLabel, { color: '#059669' }]}>
                      WhatsApp Template
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 6 }}
                    >
                      <TouchableOpacity
                        style={[
                          styles.pill,
                          {
                            backgroundColor: !rem.whatsappTemplateId
                              ? '#0f172a'
                              : theme.cardAlt,
                            borderColor: !rem.whatsappTemplateId
                              ? '#0f172a'
                              : theme.border,
                          },
                        ]}
                        onPress={() =>
                          updateRule(rem.id, { whatsappTemplateId: '' })
                        }
                      >
                        <Text
                          style={[
                            styles.pillText,
                            {
                              color: !rem.whatsappTemplateId
                                ? '#ffffff'
                                : theme.text,
                            },
                          ]}
                        >
                          System Default
                        </Text>
                      </TouchableOpacity>
                      {waTemplates.map((tpl) => {
                        const sel = rem.whatsappTemplateId === tpl.id;
                        return (
                          <TouchableOpacity
                            key={tpl.id}
                            style={[
                              styles.pill,
                              {
                                backgroundColor: sel
                                  ? '#059669'
                                  : theme.cardAlt,
                                borderColor: sel ? '#059669' : theme.border,
                              },
                            ]}
                            onPress={() =>
                              updateRule(rem.id, { whatsappTemplateId: tpl.id })
                            }
                          >
                            <Text
                              style={[
                                styles.pillText,
                                { color: sel ? '#ffffff' : theme.text },
                              ]}
                            >
                              {tpl.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : null}

                {/* Dynamic Variable Mapping */}
                {templateVars.length > 0 ? (
                  <View
                    style={[styles.varBox, { borderTopColor: theme.border }]}
                  >
                    <Text
                      style={[styles.miniLabel, { color: theme.textSecondary }]}
                    >
                      MAP TEMPLATE VARIABLES
                    </Text>
                    {templateVars.map((varName) => {
                      const curMapped = rem.variableMapping?.[varName] || '';
                      return (
                        <View key={varName} style={styles.varRow}>
                          <Text
                            style={[styles.varKey, { color: theme.text }]}
                          >{`{{${varName}}}`}</Text>
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={{ gap: 5 }}
                          >
                            {allVarChoices.map((vc) => {
                              const active = curMapped === vc.key;
                              return (
                                <TouchableOpacity
                                  key={vc.key}
                                  style={[
                                    styles.varChip,
                                    {
                                      backgroundColor: active
                                        ? Brand.orange
                                        : theme.cardAlt,
                                      borderColor: active
                                        ? Brand.orange
                                        : theme.border,
                                    },
                                  ]}
                                  onPress={() =>
                                    updateRule(rem.id, {
                                      variableMapping: {
                                        ...(rem.variableMapping || {}),
                                        [varName]: active ? '' : vc.key,
                                      },
                                    })
                                  }
                                >
                                  <Text
                                    style={[
                                      styles.varChipText,
                                      {
                                        color: active
                                          ? '#ffffff'
                                          : theme.textSecondary,
                                      },
                                    ]}
                                  >
                                    {vc.label}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </ScrollView>
                        </View>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            );
          })}

          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => {
              hapticFeedback.selection();
              onChangeReminders([...reminders, createEmptyReminderRule()]);
            }}
          >
            <Feather name="plus" size={14} color={Brand.orange} />
            <Text style={styles.addBtnText}>Add Another Reminder</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Specific Reminder Date Picker */}
      <Modal
        visible={Boolean(activeSpecificReminder)}
        transparent
        animationType="fade"
        onRequestClose={() => setSpecificPickerRemId(null)}
      >
        <View style={styles.calBackdrop}>
          <View style={[styles.calBox, { backgroundColor: theme.card }]}>
            <Calendar
              title="Select Reminder Date"
              selectedDate={
                splitSpecificDate(activeSpecificReminder?.specificDateTime).date
              }
              onSelectDate={(ds) => {
                if (activeSpecificReminder) {
                  const tm = splitSpecificDate(
                    activeSpecificReminder.specificDateTime
                  ).time;
                  updateRule(activeSpecificReminder.id, {
                    specificDateTime: `${ds} ${tm}`,
                  });
                }
                setSpecificPickerRemId(null);
              }}
              onClose={() => setSpecificPickerRemId(null)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
  },
  toggleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  toggleSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  rulesWrap: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  ruleCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  ruleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  ruleTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  miniLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 6,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  offsetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  numInput: {
    width: 52,
    height: 36,
    borderWidth: 1,
    borderRadius: 9,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '800',
  },
  unitChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
  dateTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 9,
    height: 38,
    paddingHorizontal: 10,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '700',
  },
  timeInput: {
    width: 72,
    height: 38,
    borderWidth: 1,
    borderRadius: 9,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
  },
  recurBox: {
    borderWidth: 1,
    borderRadius: 11,
    padding: 9,
    marginTop: 4,
  },
  recurTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recurTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  everyText: {
    fontSize: 11,
    fontWeight: '700',
  },
  subEmpBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 6,
    marginTop: 4,
  },
  subEmpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  subEmpName: {
    fontSize: 12,
    fontWeight: '600',
  },
  extraInput: {
    borderWidth: 1,
    borderRadius: 9,
    height: 38,
    paddingHorizontal: 10,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  tplGroup: {
    marginTop: 6,
    gap: 4,
  },
  tplLabel: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  varBox: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 6,
  },
  varRow: {
    gap: 4,
  },
  varKey: {
    fontSize: 11,
    fontWeight: '700',
  },
  varChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    borderWidth: 1,
  },
  varChipText: {
    fontSize: 10,
    fontWeight: '700',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Brand.orange,
    borderRadius: 11,
    paddingVertical: 10,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  calBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    padding: 18,
  },
  calBox: {
    borderRadius: 20,
    overflow: 'hidden',
    padding: 8,
  },
});

