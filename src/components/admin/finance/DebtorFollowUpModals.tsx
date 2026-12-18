// Breadcrumb: bas_mobile/src/components/admin/finance/DebtorFollowUpModals.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { Calendar } from '../../common/Calendar';
import { debtorsRecoveryService } from './debtorsRecoveryService';
import {
  DebtorFollowUpLog,
  DebtorPriority,
  DebtorRecord,
  FollowUpMode,
  FollowUpOutcome,
  WhatsAppMetaTemplate,
} from './debtorsRecoveryTypes';
import {
  formatDateTimeShort,
  formatInrCurrency,
  formatShortDate,
  toIsoDateInput,
} from './debtorsRecoveryFormatters';

const MODES: { key: FollowUpMode; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { key: 'CALL', label: 'Call', icon: 'phone' },
  { key: 'WHATSAPP', label: 'WhatsApp', icon: 'message-circle' },
  { key: 'EMAIL', label: 'Email', icon: 'mail' },
  { key: 'VISIT', label: 'Visit', icon: 'map-pin' },
  { key: 'LETTER', label: 'Letter', icon: 'file-text' },
];

const OUTCOMES: { key: FollowUpOutcome; label: string }[] = [
  { key: 'SPOKE', label: 'Spoke' },
  { key: 'PROMISED_TO_PAY', label: 'Promised to Pay' },
  { key: 'PARTIAL_PAID', label: 'Partial Paid' },
  { key: 'SENT_REMINDER', label: 'Sent Reminder' },
  { key: 'NO_ANSWER', label: 'No Answer' },
  { key: 'BUSY', label: 'Line Busy' },
  { key: 'DISPUTED', label: 'Disputed' },
];

const PRIORITIES: DebtorPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const extractVars = (body?: string | null): string[] => {
  if (!body) return [];
  const matches = body.match(/\{\{([a-zA-Z0-9_]+)\}\}/g) || [];
  const unique = Array.from(new Set(matches.map((m) => m.replace(/[\{\}]/g, ''))));
  return unique.sort((a, b) => {
    const na = parseInt(a, 10);
    const nb = parseInt(b, 10);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    return a.localeCompare(b);
  });
};

const autofillVars = (
  vars: string[],
  debtor: DebtorRecord,
  dueDateStr: string
): Record<string, string> => {
  const formattedAmt = formatInrCurrency(debtor.debitAmount);
  const company = debtor.companyName || 'Accounts Department';
  const nextVars: Record<string, string> = {};

  vars.forEach((v, idx) => {
    const lower = v.toLowerCase();
    if (
      lower === '1' ||
      lower.includes('name') ||
      lower.includes('party') ||
      lower.includes('debtor') ||
      lower.includes('client') ||
      lower.includes('recipient')
    ) {
      nextVars[v] = debtor.partyName;
    } else if (
      lower === '2' ||
      lower.includes('amount') ||
      lower.includes('balance') ||
      lower.includes('due_amt') ||
      lower.includes('debit') ||
      lower.includes('fee')
    ) {
      nextVars[v] = formattedAmt;
    } else if (
      lower === '3' ||
      lower.includes('company') ||
      lower.includes('firm') ||
      lower.includes('from') ||
      lower.includes('sender')
    ) {
      nextVars[v] = company;
    } else if (
      lower === '4' ||
      lower.includes('date') ||
      lower.includes('deadline') ||
      lower.includes('promised')
    ) {
      nextVars[v] = dueDateStr;
    } else if (lower.includes('purpose') || lower.includes('desc')) {
      nextVars[v] = 'Debtor Account Settlement / Payment Clearance';
    } else if (lower.includes('mode')) {
      nextVars[v] = 'Bank Transfer (NEFT/RTGS/UPI)';
    } else {
      if (idx === 0) nextVars[v] = debtor.partyName;
      else if (idx === 1) nextVars[v] = formattedAmt;
      else if (idx === 2) nextVars[v] = company;
      else if (idx === 3) nextVars[v] = dueDateStr;
      else nextVars[v] = '';
    }
  });
  return nextVars;
};

/* ========================================================================== */
/* 1. RECORD FOLLOW-UP MODAL                                                  */
/* ========================================================================== */

interface FollowUpModalProps {
  visible: boolean;
  debtor: DebtorRecord | null;
  apiUrl: string;
  token?: string | null;
  userName: string;
  metaTemplates: WhatsAppMetaTemplate[];
  onClose: () => void;
  onSaved: () => void;
}

export const DebtorFollowUpModal: React.FC<FollowUpModalProps> = ({
  visible,
  debtor,
  apiUrl,
  token,
  userName,
  metaTemplates,
  onClose,
  onSaved,
}) => {
  const { theme } = useTheme();
  const [mode, setMode] = useState<FollowUpMode>('CALL');
  const [outcome, setOutcome] = useState<FollowUpOutcome>('SPOKE');
  const [priority, setPriority] = useState<DebtorPriority>('MEDIUM');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [promisedDate, setPromisedDate] = useState('');
  const [promisedAmount, setPromisedAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [calendarTarget, setCalendarTarget] = useState<'NEXT' | 'PROMISED' | null>(null);

  // Quick Meta WhatsApp accordion inside Follow-Up modal
  const [waExpanded, setWaExpanded] = useState(false);
  const [selectedWaName, setSelectedWaName] = useState('');
  const [waVars, setWaVars] = useState<Record<string, string>>({});
  const [waMediaUrl, setWaMediaUrl] = useState('');
  const [waSending, setWaSending] = useState(false);

  const { translateY, panResponder, handleBackdropPress, backdropOpacity } =
    useBottomSheetDismiss({ visible, onClose });

  useEffect(() => {
    if (!visible || !debtor) return;
    setMode('CALL');
    setOutcome('SPOKE');
    setPriority(debtor.priority || 'MEDIUM');
    setNextFollowUpDate(toIsoDateInput(debtor.nextFollowUpDate));
    setPromisedDate(toIsoDateInput(debtor.promisedDate));
    setPromisedAmount(debtor.promisedAmount ? String(debtor.promisedAmount) : '');
    setRemarks(debtor.remarks || '');
    setWaExpanded(false);
    setWaMediaUrl('');
    if (metaTemplates.length > 0 && !selectedWaName) {
      setSelectedWaName(metaTemplates[0].waTemplateName);
    }
  }, [visible, debtor, metaTemplates]);

  const currentMetaTemplate = useMemo(() => {
    return (
      metaTemplates.find((t) => t.waTemplateName === selectedWaName) ||
      metaTemplates[0] ||
      null
    );
  }, [metaTemplates, selectedWaName]);

  const extractedWaVars = useMemo(
    () => extractVars(currentMetaTemplate?.body),
    [currentMetaTemplate]
  );

  useEffect(() => {
    if (!debtor || !currentMetaTemplate) return;
    const dateStr = nextFollowUpDate
      ? formatShortDate(nextFollowUpDate)
      : formatShortDate(new Date().toISOString());
    setWaVars(autofillVars(extractedWaVars, debtor, dateStr));
  }, [debtor, currentMetaTemplate, extractedWaVars, nextFollowUpDate]);

  const resolvedWaPreview = useMemo(() => {
    if (!currentMetaTemplate?.body) return '';
    let txt = currentMetaTemplate.body;
    extractedWaVars.forEach((v) => {
      txt = txt.replace(new RegExp(`\\{\\{${v}\\}\\}`, 'g'), waVars[v] || `{{${v}}}`);
    });
    return txt;
  }, [currentMetaTemplate, extractedWaVars, waVars]);

  const handleSave = async () => {
    if (!debtor) return;
    setSubmitting(true);
    try {
      await debtorsRecoveryService.recordFollowUp(apiUrl, token, {
        debtorId: debtor.id,
        mode,
        followedBy: userName || 'Admin',
        outcome,
        priority,
        nextFollowUpDate: nextFollowUpDate || null,
        promisedDate: promisedDate || null,
        promisedAmount: promisedAmount ? Number(promisedAmount) : null,
        remarks: remarks.trim() || undefined,
      });
      onSaved();
      onClose();
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Could not save follow-up.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickSendWhatsApp = async (viaApi: boolean) => {
    if (!debtor?.mobileNo) {
      Alert.alert('Missing Mobile Number', 'Debtor does not have a registered phone number.');
      return;
    }
    setWaSending(true);
    try {
      const res = await debtorsRecoveryService.sendWhatsAppMetaTemplate(apiUrl, token, {
        debtorId: debtor.id,
        templateName: currentMetaTemplate?.waTemplateName,
        languageCode: currentMetaTemplate?.waTemplateLanguage || 'en_US',
        parameters: waVars,
        phone: debtor.mobileNo,
        sendViaApi: viaApi,
        resolvedMessage: resolvedWaPreview,
        headerMediaUrl: waMediaUrl.trim() || undefined,
      });
      if (viaApi) {
        if (res.apiSent) {
          Alert.alert('Sent', 'WhatsApp template dispatched via Meta Cloud API.');
          onSaved();
        } else {
          Alert.alert('Meta API Notice', res.apiError || 'Could not send via Meta API.');
        }
      } else if (res.url) {
        await Linking.openURL(res.url);
        onSaved();
      }
    } catch (err: any) {
      Alert.alert('WhatsApp Error', err?.message || 'Failed to send reminder.');
    } finally {
      setWaSending(false);
    }
  };

  if (!debtor) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <TouchableWithoutFeedback onPress={handleBackdropPress}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: backdropOpacity }]} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.handleBox}>
            <View style={[styles.handle, { backgroundColor: theme.border }]} />
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                  Record Follow-Up
                </Text>
                <Text style={[styles.subTitle, { color: theme.textMuted }]} numberOfLines={1}>
                  {debtor.partyName} · {formatInrCurrency(debtor.debitAmount)}
                </Text>
              </View>
              <TouchableOpacity onPress={onClose}>
                <Feather name="x" size={20} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={{ maxHeight: 520 }} showsVerticalScrollIndicator={false}>
            {/* Communication Mode */}
            <Text style={[styles.label, { color: theme.textMuted }]}>Channel Mode</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hChips}
            >
              {MODES.map((m) => {
                const active = mode === m.key;
                return (
                  <TouchableOpacity
                    key={m.key}
                    onPress={() => setMode(m.key)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? Brand.orange : theme.card,
                        borderColor: active ? Brand.orange : theme.border,
                      },
                    ]}
                  >
                    <Feather
                      name={m.icon}
                      size={13}
                      color={active ? '#ffffff' : theme.textSecondary}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: active ? '#ffffff' : theme.textSecondary,
                      }}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Outcome */}
            <Text style={[styles.label, { color: theme.textMuted, marginTop: 12 }]}>Outcome</Text>
            <View style={styles.wrapChips}>
              {OUTCOMES.map((o) => {
                const active = outcome === o.key;
                return (
                  <TouchableOpacity
                    key={o.key}
                    onPress={() => setOutcome(o.key)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? primaryAlpha(0.18) : theme.card,
                        borderColor: active ? Brand.orange : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: active ? Brand.orange : theme.textSecondary,
                      }}
                    >
                      {o.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Dates & Promised Amount */}
            <View style={styles.twoColRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Next Follow-Up Date</Text>
                <TouchableOpacity
                  onPress={() => setCalendarTarget('NEXT')}
                  style={[
                    styles.dateBtn,
                    { backgroundColor: theme.inputBg, borderColor: theme.border },
                  ]}
                >
                  <Feather name="calendar" size={14} color={Brand.orange} />
                  <Text
                    style={{
                      fontSize: 12.5,
                      color: nextFollowUpDate ? theme.text : theme.textMuted,
                      flex: 1,
                    }}
                  >
                    {nextFollowUpDate ? formatShortDate(nextFollowUpDate) : 'Select Date'}
                  </Text>
                  {!!nextFollowUpDate && (
                    <TouchableOpacity onPress={() => setNextFollowUpDate('')}>
                      <Feather name="x" size={13} color={theme.textMuted} />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Promised Date</Text>
                <TouchableOpacity
                  onPress={() => setCalendarTarget('PROMISED')}
                  style={[
                    styles.dateBtn,
                    { backgroundColor: theme.inputBg, borderColor: theme.border },
                  ]}
                >
                  <Feather name="calendar" size={14} color="#C084FC" />
                  <Text
                    style={{
                      fontSize: 12.5,
                      color: promisedDate ? theme.text : theme.textMuted,
                      flex: 1,
                    }}
                  >
                    {promisedDate ? formatShortDate(promisedDate) : 'Optional'}
                  </Text>
                  {!!promisedDate && (
                    <TouchableOpacity onPress={() => setPromisedDate('')}>
                      <Feather name="x" size={13} color={theme.textMuted} />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {outcome === 'PROMISED_TO_PAY' && (
              <View style={{ marginTop: 10 }}>
                <Text style={[styles.label, { color: theme.textMuted }]}>
                  Promised Payment Amount (₹)
                </Text>
                <TextInput
                  value={promisedAmount}
                  onChangeText={setPromisedAmount}
                  placeholder="Enter committed amount..."
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                />
              </View>
            )}

            {/* Priority */}
            <Text style={[styles.label, { color: theme.textMuted, marginTop: 12 }]}>Priority</Text>
            <View style={styles.hChips}>
              {PRIORITIES.map((p) => {
                const active = priority === p;
                return (
                  <TouchableOpacity
                    key={p}
                    onPress={() => setPriority(p)}
                    style={[
                      styles.chip,
                      {
                        flex: 1,
                        justifyContent: 'center',
                        backgroundColor: active ? Brand.orange : theme.card,
                        borderColor: active ? Brand.orange : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: '800',
                        color: active ? '#ffffff' : theme.textSecondary,
                      }}
                    >
                      {p}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Remarks */}
            <Text style={[styles.label, { color: theme.textMuted, marginTop: 12 }]}>Remarks</Text>
            <TextInput
              value={remarks}
              onChangeText={setRemarks}
              placeholder="Write call summary, commitment notes, dispute details..."
              placeholderTextColor={theme.textMuted}
              multiline
              style={[
                styles.textArea,
                {
                  backgroundColor: theme.inputBg,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />

            {/* Quick WhatsApp Meta Template Drawer */}
            {metaTemplates.length > 0 && (
              <View
                style={[
                  styles.waDrawer,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setWaExpanded((p) => !p)}
                  style={styles.waDrawerHeader}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                    <Feather name="message-circle" size={15} color="#25D366" />
                    <Text style={[styles.waDrawerTitle, { color: theme.text }]}>
                      Quick WhatsApp Reminder
                    </Text>
                  </View>
                  <Feather
                    name={waExpanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={theme.textMuted}
                  />
                </TouchableOpacity>

                {waExpanded && (
                  <View style={{ gap: 9, marginTop: 10 }}>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.hChips}
                    >
                      {metaTemplates.map((t) => {
                        const sel = t.waTemplateName === currentMetaTemplate?.waTemplateName;
                        return (
                          <TouchableOpacity
                            key={t.waTemplateName}
                            onPress={() => setSelectedWaName(t.waTemplateName)}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: sel ? 'rgba(37,211,102,0.16)' : theme.surface,
                                borderColor: sel ? '#25D366' : theme.border,
                              },
                            ]}
                          >
                            <Text
                              style={{
                                fontSize: 11.5,
                                fontWeight: '700',
                                color: sel ? '#25D366' : theme.textSecondary,
                              }}
                            >
                              {t.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>

                    {!!resolvedWaPreview && (
                      <View
                        style={[
                          styles.previewBubble,
                          { backgroundColor: theme.surface, borderColor: theme.border },
                        ]}
                      >
                        <Text style={{ fontSize: 12, color: theme.textSecondary }}>
                          {resolvedWaPreview}
                        </Text>
                      </View>
                    )}

                    {['DOCUMENT', 'IMAGE', 'VIDEO'].includes(
                      (currentMetaTemplate?.headerFormat || '').toUpperCase()
                    ) && (
                      <TextInput
                        value={waMediaUrl}
                        onChangeText={setWaMediaUrl}
                        placeholder={`Optional ${currentMetaTemplate?.headerFormat} Header URL...`}
                        placeholderTextColor={theme.textMuted}
                        style={[
                          styles.input,
                          {
                            backgroundColor: theme.inputBg,
                            borderColor: theme.border,
                            color: theme.text,
                          },
                        ]}
                      />
                    )}

                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TouchableOpacity
                        onPress={() => handleQuickSendWhatsApp(true)}
                        disabled={waSending}
                        style={[styles.waSendBtn, { flex: 1, backgroundColor: '#25D366' }]}
                      >
                        {waSending ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
                            Send Meta API
                          </Text>
                        )}
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleQuickSendWhatsApp(false)}
                        disabled={waSending}
                        style={[
                          styles.waSendBtn,
                          {
                            flex: 1,
                            backgroundColor: 'rgba(37,211,102,0.14)',
                            borderWidth: 1,
                            borderColor: '#25D366',
                          },
                        ]}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '800', color: '#25D366' }}>
                          Open WhatsApp
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            )}
          </ScrollView>

          <TouchableOpacity
            onPress={handleSave}
            disabled={submitting}
            style={[
              styles.submitBtn,
              { backgroundColor: Brand.orange, opacity: submitting ? 0.7 : 1 },
            ]}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.submitText}>Save Follow-Up Log</Text>
            )}
          </TouchableOpacity>
        </Animated.View>
      </KeyboardAvoidingView>

      {/* Date Picker Modal */}
      <Modal
        visible={calendarTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setCalendarTarget(null)}
      >
        <View style={styles.calOverlay}>
          <Calendar
            selectedDate={
              calendarTarget === 'NEXT'
                ? nextFollowUpDate || toIsoDateInput(new Date().toISOString())
                : promisedDate || toIsoDateInput(new Date().toISOString())
            }
            title={calendarTarget === 'NEXT' ? 'Next Follow-Up Date' : 'Promised Payment Date'}
            onSelectDate={(d) => {
              if (calendarTarget === 'NEXT') setNextFollowUpDate(d);
              else setPromisedDate(d);
              setCalendarTarget(null);
            }}
            onClose={() => setCalendarTarget(null)}
          />
        </View>
      </Modal>
    </Modal>
  );
};

/* ========================================================================== */
/* 2. FOLLOW-UP HISTORY MODAL                                                 */
/* ========================================================================== */

interface HistoryModalProps {
  visible: boolean;
  debtor: DebtorRecord | null;
  apiUrl: string;
  token?: string | null;
  onClose: () => void;
}

export const DebtorFollowUpHistoryModal: React.FC<HistoryModalProps> = ({
  visible,
  debtor,
  apiUrl,
  token,
  onClose,
}) => {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<DebtorFollowUpLog[]>([]);

  const { translateY, panResponder, handleBackdropPress, backdropOpacity } =
    useBottomSheetDismiss({ visible, onClose });

  useEffect(() => {
    if (!visible || !debtor) return;
    let active = true;
    setLoading(true);
    debtorsRecoveryService
      .getDebtorHistory(apiUrl, token, debtor.id)
      .then((res) => {
        if (active) setHistory(res.history || []);
      })
      .catch(() => {
        if (active) setHistory([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, debtor, apiUrl, token]);

  if (!debtor) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={handleBackdropPress}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: backdropOpacity }]} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.handleBox}>
            <View style={[styles.handle, { backgroundColor: theme.border }]} />
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                  Follow-Up Audit History
                </Text>
                <Text style={[styles.subTitle, { color: theme.textMuted }]} numberOfLines={1}>
                  {debtor.partyName} · {debtor.companyName}
                </Text>
              </View>
              <TouchableOpacity onPress={onClose}>
                <Feather name="x" size={20} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={{ maxHeight: 480 }} showsVerticalScrollIndicator={false}>
            {loading ? (
              <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={Brand.orange} />
              </View>
            ) : history.length === 0 ? (
              <View style={{ paddingVertical: 40, alignItems: 'center', gap: 8 }}>
                <Feather name="clock" size={30} color={theme.textMuted} />
                <Text style={{ fontSize: 13, color: theme.textMuted }}>
                  No follow-up interactions logged yet.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 10, paddingBottom: 16 }}>
                {history.map((log) => (
                  <View
                    key={log.id}
                    style={[
                      styles.historyCard,
                      { backgroundColor: theme.card, borderColor: theme.border },
                    ]}
                  >
                    <View style={styles.historyTop}>
                      <View style={styles.historyModePill}>
                        <Text style={styles.historyModeText}>{log.mode}</Text>
                      </View>
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: Brand.orange }}>
                        {log.outcome.replace(/_/g, ' ')}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted, marginLeft: 'auto' }}>
                        {formatDateTimeShort(log.followUpDate || log.createdAt)}
                      </Text>
                    </View>

                    <Text style={{ fontSize: 11.5, color: theme.textSecondary, fontWeight: '600' }}>
                      By {log.followedByName || log.followedBy || 'Admin'}
                    </Text>

                    {!!log.remarks && (
                      <Text style={{ fontSize: 12.5, color: theme.text, marginTop: 2 }}>
                        {log.remarks}
                      </Text>
                    )}

                    {(log.nextFollowUpDate || log.promisedDate || log.promisedAmount) && (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                        {!!log.nextFollowUpDate && (
                          <Text style={{ fontSize: 11, color: theme.textMuted }}>
                            Next: {formatShortDate(log.nextFollowUpDate)}
                          </Text>
                        )}
                        {!!log.promisedAmount && (
                          <Text style={{ fontSize: 11, color: '#C084FC', fontWeight: '700' }}>
                            Promised: {formatInrCurrency(log.promisedAmount)}
                          </Text>
                        )}
                        {!!log.promisedDate && (
                          <Text style={{ fontSize: 11, color: '#C084FC' }}>
                            Due: {formatShortDate(log.promisedDate)}
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

/* ========================================================================== */
/* 3. DEDICATED WHATSAPP REMINDER MODAL                                       */
/* ========================================================================== */

interface WhatsAppModalProps {
  visible: boolean;
  debtor: DebtorRecord | null;
  apiUrl: string;
  token?: string | null;
  metaTemplates: WhatsAppMetaTemplate[];
  onRefreshTemplates: () => Promise<void>;
  onClose: () => void;
  onSent: () => void;
}

export const DebtorWhatsAppReminderModal: React.FC<WhatsAppModalProps> = ({
  visible,
  debtor,
  apiUrl,
  token,
  metaTemplates,
  onRefreshTemplates,
  onClose,
  onSent,
}) => {
  const { theme } = useTheme();
  const [phone, setPhone] = useState('');
  const [selectedName, setSelectedName] = useState('');
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [headerMediaUrl, setHeaderMediaUrl] = useState('');
  const [syncingMeta, setSyncingMeta] = useState(false);
  const [sendingApi, setSendingApi] = useState(false);
  const [openingApp, setOpeningApp] = useState(false);

  const { translateY, panResponder, handleBackdropPress, backdropOpacity } =
    useBottomSheetDismiss({ visible, onClose });

  const currentTemplate = useMemo(() => {
    return (
      metaTemplates.find((t) => t.waTemplateName === selectedName) ||
      metaTemplates[0] ||
      null
    );
  }, [metaTemplates, selectedName]);

  const extractedVars = useMemo(() => extractVars(currentTemplate?.body), [currentTemplate]);

  useEffect(() => {
    if (!visible || !debtor) return;
    setPhone(debtor.mobileNo || '');
    setHeaderMediaUrl('');
    if (metaTemplates.length > 0 && !selectedName) {
      setSelectedName(metaTemplates[0].waTemplateName);
    }
  }, [visible, debtor, metaTemplates]);

  useEffect(() => {
    if (!debtor || !currentTemplate) return;
    const dueStr = debtor.nextFollowUpDate
      ? formatShortDate(debtor.nextFollowUpDate)
      : formatShortDate(new Date().toISOString());
    setVariables(autofillVars(extractedVars, debtor, dueStr));
  }, [debtor, currentTemplate, extractedVars]);

  const resolvedPreview = useMemo(() => {
    if (!currentTemplate?.body) return '';
    let result = currentTemplate.body;
    extractedVars.forEach((v) => {
      result = result.replace(new RegExp(`\\{\\{${v}\\}\\}`, 'g'), variables[v] || `{{${v}}}`);
    });
    return result;
  }, [currentTemplate, extractedVars, variables]);

  const handleSyncMeta = async () => {
    setSyncingMeta(true);
    try {
      const res = await debtorsRecoveryService.syncWhatsAppTemplates(apiUrl, token);
      await onRefreshTemplates();
      Alert.alert('Templates Synced', res.message || 'Meta WhatsApp templates updated.');
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Failed to sync Meta templates.');
    } finally {
      setSyncingMeta(false);
    }
  };

  const handleSend = async (viaApi: boolean) => {
    if (!debtor) return;
    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      Alert.alert('Invalid Number', 'Please enter a valid 10-digit WhatsApp number.');
      return;
    }

    if (viaApi) setSendingApi(true);
    else setOpeningApp(true);

    try {
      const res = await debtorsRecoveryService.sendWhatsAppMetaTemplate(apiUrl, token, {
        debtorId: debtor.id,
        templateName: currentTemplate?.waTemplateName,
        languageCode: currentTemplate?.waTemplateLanguage || 'en_US',
        parameters: variables,
        phone: cleanPhone,
        sendViaApi: viaApi,
        resolvedMessage: resolvedPreview,
        headerMediaUrl: headerMediaUrl.trim() || undefined,
      });

      if (viaApi) {
        if (res.apiSent) {
          Alert.alert('Delivered', 'WhatsApp template dispatched via Meta Cloud API!');
          onSent();
          onClose();
        } else {
          Alert.alert(
            'Meta API Notice',
            res.apiError || 'Meta API declined outbound message. Use Open WhatsApp instead.'
          );
          onSent();
        }
      } else {
        if (res.url) {
          await Linking.openURL(res.url);
          onSent();
        }
      }
    } catch (err: any) {
      Alert.alert('Send Failed', err?.message || 'Could not dispatch WhatsApp reminder.');
    } finally {
      setSendingApi(false);
      setOpeningApp(false);
    }
  };

  if (!debtor) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <TouchableWithoutFeedback onPress={handleBackdropPress}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: backdropOpacity }]} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.handleBox}>
            <View style={[styles.handle, { backgroundColor: theme.border }]} />
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                  WhatsApp Payment Reminder
                </Text>
                <Text style={[styles.subTitle, { color: theme.textMuted }]} numberOfLines={1}>
                  {debtor.partyName} · {formatInrCurrency(debtor.debitAmount)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleSyncMeta}
                disabled={syncingMeta}
                style={[styles.syncMetaBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                {syncingMeta ? (
                  <ActivityIndicator size="small" color={Brand.orange} />
                ) : (
                  <Feather name="refresh-cw" size={14} color={Brand.orange} />
                )}
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose} style={{ marginLeft: 8 }}>
                <Feather name="x" size={20} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={{ maxHeight: 500 }} showsVerticalScrollIndicator={false}>
            {/* Phone Number */}
            <Text style={[styles.label, { color: theme.textMuted }]}>Recipient Phone</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="10-digit WhatsApp number..."
              placeholderTextColor={theme.textMuted}
              keyboardType="phone-pad"
              style={[
                styles.input,
                {
                  backgroundColor: theme.inputBg,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />

            {/* Meta Templates */}
            <Text style={[styles.label, { color: theme.textMuted, marginTop: 12 }]}>
              Meta Approved Template
            </Text>
            {metaTemplates.length === 0 ? (
              <Text style={{ fontSize: 12, color: theme.textMuted }}>
                No Meta templates found. Tap the refresh icon above to sync from Meta.
              </Text>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hChips}
              >
                {metaTemplates.map((t) => {
                  const sel = t.waTemplateName === currentTemplate?.waTemplateName;
                  return (
                    <TouchableOpacity
                      key={t.waTemplateName}
                      onPress={() => setSelectedName(t.waTemplateName)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: sel ? 'rgba(37, 211, 102, 0.16)' : theme.card,
                          borderColor: sel ? '#25D366' : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: sel ? '#25D366' : theme.textSecondary,
                        }}
                      >
                        {t.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            {/* Dynamic Template Parameters */}
            {extractedVars.length > 0 && (
              <View style={{ marginTop: 12, gap: 8 }}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Template Variables</Text>
                {extractedVars.map((v) => (
                  <View key={v} style={{ gap: 4 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: Brand.orange }}>
                      {`{{${v}}}`}
                    </Text>
                    <TextInput
                      value={variables[v] || ''}
                      onChangeText={(txt) =>
                        setVariables((prev) => ({
                          ...prev,
                          [v]: txt,
                        }))
                      }
                      style={[
                        styles.input,
                        {
                          backgroundColor: theme.inputBg,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                    />
                  </View>
                ))}
              </View>
            )}

            {['DOCUMENT', 'IMAGE', 'VIDEO'].includes(
              (currentTemplate?.headerFormat || '').toUpperCase()
            ) && (
              <View style={{ marginTop: 10 }}>
                <Text style={[styles.label, { color: theme.textMuted }]}>
                  Header Media URL ({currentTemplate?.headerFormat})
                </Text>
                <TextInput
                  value={headerMediaUrl}
                  onChangeText={setHeaderMediaUrl}
                  placeholder="https://..."
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                />
              </View>
            )}

            {/* Live Preview */}
            {!!resolvedPreview && (
              <View style={{ marginTop: 12, gap: 5, marginBottom: 14 }}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Message Preview</Text>
                <View
                  style={[
                    styles.previewBubble,
                    { backgroundColor: theme.card, borderColor: 'rgba(37, 211, 102, 0.35)' },
                  ]}
                >
                  <Text style={{ fontSize: 13, lineHeight: 19, color: theme.text }}>
                    {resolvedPreview}
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>

          <View style={styles.waFooterBtns}>
            <TouchableOpacity
              onPress={() => handleSend(false)}
              disabled={openingApp || sendingApi}
              style={[
                styles.waFooterBtn,
                {
                  backgroundColor: 'rgba(37, 211, 102, 0.14)',
                  borderWidth: 1,
                  borderColor: '#25D366',
                },
              ]}
            >
              {openingApp ? (
                <ActivityIndicator size="small" color="#25D366" />
              ) : (
                <>
                  <Feather name="external-link" size={14} color="#25D366" />
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#25D366' }}>
                    WhatsApp App
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleSend(true)}
              disabled={sendingApi || openingApp}
              style={[styles.waFooterBtn, { backgroundColor: '#25D366' }]}
            >
              {sendingApi ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Feather name="send" size={14} color="#FFFFFF" />
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>
                    Send Meta API
                  </Text>
                </>
              )}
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
    justifyContent: 'flex-end',
  },
  backdrop: {
    backgroundColor: 'rgba(0,0,0,0.58)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  handleBox: {
    paddingTop: 10,
    paddingBottom: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  subTitle: {
    fontSize: 12,
    marginTop: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  hChips: {
    flexDirection: 'row',
    gap: 7,
    paddingBottom: 2,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
  },
  input: {
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  textArea: {
    minHeight: 74,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  waDrawer: {
    marginTop: 12,
    marginBottom: 14,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  waDrawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  waDrawerTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  previewBubble: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
  },
  waSendBtn: {
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtn: {
    marginTop: 12,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  calOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  historyCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 5,
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  historyModePill: {
    backgroundColor: primaryAlpha(0.16),
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  historyModeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Brand.orange,
  },
  syncMetaBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waFooterBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  waFooterBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
});
