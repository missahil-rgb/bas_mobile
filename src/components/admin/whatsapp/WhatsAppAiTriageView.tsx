// Breadcrumb: bas_mobile/src/components/admin/whatsapp/WhatsAppAiTriageView.tsx

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { DateRangeCalendar, type DateRange } from '../../common';
import { adminMemoService } from '../memo/adminMemoService';
import { whatsappCompanionService } from './whatsappService';
import {
  BAS_DISPATCH_MODULES,
  BasDispatchModuleKey,
  DispatchLookups,
  WhatsAppTriageDispatchModal,
} from './WhatsAppTriageDispatchModal';
import {
  AiTriageFeedStats,
  AiTriageFunctionalGroup,
  DispatchedEntityType,
  FUNCTIONAL_GROUP_META,
  WA_COLORS,
  WhatsAppAiTriageEventItem,
  formatDisplayPhone,
} from './whatsappTypes';

export interface WhatsAppAiTriageViewProps {
  apiUrl: string;
  token: string | null;
  canViewTriage: boolean;
  canManageTriage: boolean;
  onStatsUpdated?: (needsReview: number) => void;
  onBackToLiveDesk?: () => void;
  onShowToast: (msg: string) => void;
  refreshTrigger?: number;
}

type StatusTabKey =
  | 'ALL'
  | 'NEEDS_REVIEW'
  | 'AUTO_DISPATCHED'
  | 'PROCESSED_MANUAL'
  | 'DISMISSED';

type SortByKey = 'timestamp' | 'urgency' | 'intent' | 'status';

const GROUP_KEYS: AiTriageFunctionalGroup[] = [
  'OPERATIONS',
  'FINANCE',
  'SALES',
  'MANAGEMENT',
  'SUPPORT',
];

const CATEGORY_OPTIONS = [
  { value: 'INBOUND_LEAD', label: 'Inbound Lead' },
  { value: 'DELEGATION_TASK', label: 'Delegated Task' },
  { value: 'WORK_MEMO', label: 'Work Memo' },
  { value: 'QUOTATION_INQUIRY', label: 'Quotation Inquiry' },
  { value: 'PAYMENT_FOLLOWUP', label: 'Payment Follow-up' },
  { value: 'APPOINTMENT_REQUEST', label: 'Appointment' },
  { value: 'MEETING_SCHEDULE', label: 'Video Meeting' },
  { value: 'CLIENT_COMPLAINT', label: 'Complaint' },
  { value: 'HELP_REQUEST', label: 'Help Slip' },
  { value: 'VISITOR_ENTRY', label: 'Visitor Log' },
  { value: 'PARCEL_DISPATCH', label: 'Parcel / Courier' },
  { value: 'OFFICE_DOC', label: 'Office Doc' },
  { value: 'INTERNAL_REFERRAL', label: 'Internal Referral' },
  { value: 'IMS_SALES_ORDER', label: 'IMS Sales Order' },
  { value: 'IMS_PROCUREMENT', label: 'IMS Procurement' },
  { value: 'STATUS_CHECK', label: 'Status Check' },
  { value: 'GENERAL_CHAT', label: 'General Chat' },
];

const URGENCY_RANK: Record<string, number> = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

function deriveFunctionalGroup(ev: WhatsAppAiTriageEventItem): AiTriageFunctionalGroup {
  if (ev.aiOutput?.functional_group && FUNCTIONAL_GROUP_META[ev.aiOutput.functional_group]) {
    return ev.aiOutput.functional_group;
  }
  switch (ev.aiOutput?.intent) {
    case 'PAYMENT_FOLLOWUP':
      return 'FINANCE';
    case 'INBOUND_LEAD':
    case 'QUOTATION_INQUIRY':
    case 'INTERNAL_REFERRAL':
    case 'IMS_SALES_ORDER':
      return 'SALES';
    case 'APPOINTMENT_REQUEST':
    case 'MEETING_SCHEDULE':
    case 'VISITOR_ENTRY':
    case 'PARCEL_DISPATCH':
    case 'OFFICE_DOC':
      return 'MANAGEMENT';
    case 'CLIENT_COMPLAINT':
    case 'HELP_REQUEST':
      return 'SUPPORT';
    default:
      return 'OPERATIONS';
  }
}

function getRecommendedBasModule(ev: WhatsAppAiTriageEventItem): BasDispatchModuleKey {
  switch (ev.aiOutput?.intent) {
    case 'INBOUND_LEAD':
    case 'QUOTATION_INQUIRY':
    case 'INTERNAL_REFERRAL':
      return 'CRM_LEAD';
    case 'DELEGATION_TASK':
      return 'DELEGATION_TASK';
    case 'WORK_MEMO':
    case 'PAYMENT_FOLLOWUP':
    case 'STATUS_CHECK':
      return 'WORK_MEMO';
    case 'APPOINTMENT_REQUEST':
      return 'APPOINTMENT';
    case 'MEETING_SCHEDULE':
      return 'VIDEO_MEETING';
    case 'CLIENT_COMPLAINT':
      return 'CLIENT_COMPLAINT';
    case 'HELP_REQUEST':
      return 'HELP_REQUEST';
    case 'VISITOR_ENTRY':
      return 'VISITOR_ENTRY';
    case 'PARCEL_DISPATCH':
      return 'PARCEL';
    case 'OFFICE_DOC':
      return 'OFFICE_DOC';
    default:
      return 'CRM_LEAD';
  }
}

function getEntityLabel(type?: DispatchedEntityType): string {
  switch (type) {
    case 'CRM_LEAD':
      return 'CRM Lead';
    case 'WORK_MEMO':
      return 'Work Memo';
    case 'DELEGATION_TASK':
      return 'Delegation Task';
    case 'APPOINTMENT':
      return 'Appointment';
    case 'VIDEO_MEETING':
      return 'Video Meeting';
    case 'CALENDAR_EVENT':
      return 'Calendar Event';
    case 'CLIENT_COMPLAINT':
      return 'Complaint';
    case 'HELP_REQUEST':
      return 'Help Slip';
    case 'VISITOR_ENTRY':
      return 'Visitor Log';
    case 'PARCEL':
      return 'Parcel';
    case 'OFFICE_DOC':
      return 'Office Doc';
    case 'IMS_SALES_ORDER':
      return 'IMS Sales Order';
    case 'IMS_RFP':
      return 'IMS RFP';
    case 'IMS_PURCHASE_ORDER':
      return 'IMS Purchase Order';
    default:
      return 'Linked Record';
  }
}

export const WhatsAppAiTriageView: React.FC<WhatsAppAiTriageViewProps> = ({
  apiUrl,
  token,
  canViewTriage,
  canManageTriage,
  onStatsUpdated,
  onBackToLiveDesk,
  onShowToast,
  refreshTrigger = 0,
}) => {
  const { theme, isDark } = useTheme();
  const [events, setEvents] = useState<WhatsAppAiTriageEventItem[]>([]);
  const [stats, setStats] = useState<AiTriageFeedStats>({
    total: 0,
    autoDispatched: 0,
    needsReview: 0,
    processedManual: 0,
    dismissed: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // View Mode & Filters
  const [viewMode, setViewMode] = useState<'QUEUE' | 'GROUPS'>('QUEUE');
  const [activeTab, setActiveTab] = useState<StatusTabKey>('ALL');
  const [focusedGroup, setFocusedGroup] = useState<AiTriageFunctionalGroup | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedUrgencies, setSelectedUrgencies] = useState<string[]>([]);
  const [selectedChatScope, setSelectedChatScope] = useState<'ALL' | 'GROUP' | 'DIRECT'>('ALL');
  const [sortBy, setSortBy] = useState<SortByKey>('timestamp');
  const [showFiltersModal, setShowFiltersModal] = useState(false);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState(20);

  // Dispatch Module Picker & Real Dispatch Modal
  const [lookups, setLookups] = useState<DispatchLookups>({
    employees: [],
    clients: [],
    departments: [],
    workTypes: [],
  });
  const [transferPickerItem, setTransferPickerItem] = useState<WhatsAppAiTriageEventItem | null>(
    null
  );
  const [dispatchState, setDispatchState] = useState<{
    item: WhatsAppAiTriageEventItem;
    moduleKey: BasDispatchModuleKey;
  } | null>(null);

  // Revert Modal
  const [revertItem, setRevertItem] = useState<WhatsAppAiTriageEventItem | null>(null);
  const [revertReason, setRevertReason] = useState('');
  const [reverting, setReverting] = useState(false);

  const fetchFeed = useCallback(async () => {
    if (!apiUrl || !token || !canViewTriage) return;
    try {
      setLoading(true);
      const res = await whatsappCompanionService.getAiTriageFeed(apiUrl, token);
      setEvents(res.events || []);
      setStats(
        res.stats || {
          total: 0,
          autoDispatched: 0,
          needsReview: 0,
          processedManual: 0,
          dismissed: 0,
        }
      );
      onStatsUpdated?.(res.stats?.needsReview || 0);
    } catch {
      onShowToast('Failed to load AI Triage feed');
    } finally {
      setLoading(false);
    }
  }, [apiUrl, token, canViewTriage]);

  const loadLookups = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const deps = await adminMemoService.getDependencies(apiUrl, token);
      setLookups({
        employees: deps.employees || [],
        clients: deps.clients || [],
        departments: deps.departments || [],
        workTypes: deps.workTypes || [],
      });
    } catch {
      // non-fatal
    }
  }, [apiUrl, token]);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed, refreshTrigger]);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchFeed();
    } finally {
      setRefreshing(false);
    }
  };

  // Group Summary Stats
  const groupSummaryCards = useMemo(() => {
    return GROUP_KEYS.map((gKey) => {
      const groupItems = events.filter((e) => deriveFunctionalGroup(e) === gKey);
      const pending = groupItems.filter((e) => e.status === 'NEEDS_REVIEW').length;
      const urgent = groupItems.filter(
        (e) =>
          e.status === 'NEEDS_REVIEW' &&
          (e.aiOutput?.urgency === 'URGENT' || e.aiOutput?.urgency === 'HIGH')
      ).length;
      const resolved = groupItems.filter(
        (e) => e.status === 'AUTO_DISPATCHED' || e.status === 'PROCESSED_MANUAL'
      ).length;
      const completionRate =
        groupItems.length > 0 ? Math.round((resolved / groupItems.length) * 100) : 100;
      return {
        key: gKey,
        meta: FUNCTIONAL_GROUP_META[gKey],
        total: groupItems.length,
        pending,
        urgent,
        resolved,
        completionRate,
      };
    });
  }, [events]);

  // Filtered + Sorted List
  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = events.filter((ev) => {
      if (activeTab !== 'ALL' && ev.status !== activeTab) return false;
      const evGroup = deriveFunctionalGroup(ev);
      if (viewMode === 'GROUPS' && focusedGroup !== 'ALL' && evGroup !== focusedGroup) {
        return false;
      }
      if (selectedGroups.length > 0 && !selectedGroups.includes(evGroup)) return false;
      if (
        selectedCategories.length > 0 &&
        !selectedCategories.includes(ev.aiOutput?.intent || '')
      ) {
        return false;
      }
      if (
        selectedUrgencies.length > 0 &&
        !selectedUrgencies.includes(ev.aiOutput?.urgency || '')
      ) {
        return false;
      }
      if (selectedChatScope === 'GROUP' && !ev.isGroup) return false;
      if (selectedChatScope === 'DIRECT' && ev.isGroup) return false;
      if (dateRange) {
        const startMs = new Date(`${dateRange.startDate}T00:00:00`).getTime();
        const endMs = new Date(`${dateRange.endDate}T23:59:59`).getTime();
        if (ev.timestamp < startMs || ev.timestamp > endMs) return false;
      }
      if (q) {
        const hay = [
          ev.senderName,
          ev.senderPhone,
          ev.groupSubject,
          ev.aiOutput?.client_name,
          ev.aiOutput?.client_phone,
          ev.aiOutput?.summary,
          ev.cleanText,
          ev.instanceLabel,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'urgency') {
        const diff =
          (URGENCY_RANK[b.aiOutput?.urgency || 'LOW'] || 0) -
          (URGENCY_RANK[a.aiOutput?.urgency || 'LOW'] || 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'intent') {
        const cmp = (a.aiOutput?.intent || '').localeCompare(b.aiOutput?.intent || '');
        if (cmp !== 0) return cmp;
      } else if (sortBy === 'status') {
        const cmp = (a.status || '').localeCompare(b.status || '');
        if (cmp !== 0) return cmp;
      }
      return (b.timestamp || 0) - (a.timestamp || 0);
    });
  }, [
    events,
    activeTab,
    viewMode,
    focusedGroup,
    selectedGroups,
    selectedCategories,
    selectedUrgencies,
    selectedChatScope,
    dateRange,
    searchQuery,
    sortBy,
  ]);

  const activeFilterCount =
    selectedGroups.length +
    selectedCategories.length +
    selectedUrgencies.length +
    (selectedChatScope !== 'ALL' ? 1 : 0) +
    (dateRange ? 1 : 0);

  const visibleEvents = useMemo(
    () => filteredEvents.slice(0, pageSize),
    [filteredEvents, pageSize]
  );

  const handleDismiss = (ev: WhatsAppAiTriageEventItem) => {
    const runDismiss = async () => {
      try {
        await whatsappCompanionService.dismissTriage(apiUrl, token, ev.id);
        onShowToast('Message dismissed from triage queue');
        fetchFeed();
      } catch (err: any) {
        onShowToast(err?.message || 'Failed to dismiss');
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Dismiss this message from the AI triage queue?')) runDismiss();
      return;
    }
    Alert.alert('Dismiss Item', 'Remove this message from the active review queue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Dismiss', style: 'destructive', onPress: runDismiss },
    ]);
  };

  const handleConfirmRevert = async (targetStatus: 'NEEDS_REVIEW' | 'DISMISSED') => {
    if (!revertItem) return;
    try {
      setReverting(true);
      const res = await whatsappCompanionService.revertTriageDispatch(
        apiUrl,
        token,
        revertItem.id,
        {
          targetStatus,
          reason: revertReason.trim() || undefined,
        }
      );
      onShowToast(res?.revertResult?.summary || 'Record reverted cleanly');
      setRevertItem(null);
      setRevertReason('');
      fetchFeed();
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to revert dispatched item');
    } finally {
      setReverting(false);
    }
  };

  if (!canViewTriage) {
    return (
      <View style={[styles.restrictedWrap, { backgroundColor: theme.background }]}>
        <View style={[styles.restrictedCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Feather name="shield" size={32} color="#ef4444" />
          <Text style={[styles.restrictedTitle, { color: theme.text }]}>Access Restricted</Text>
          <Text style={[styles.restrictedDesc, { color: theme.textSecondary }]}>
            You do not have the view_whatsapp_ai_triage capability required for AI Triage & Review.
          </Text>
          {onBackToLiveDesk && (
            <TouchableOpacity
              onPress={onBackToLiveDesk}
              style={[styles.backDeskBtn, { backgroundColor: WA_COLORS.emerald }]}
            >
              <Text style={styles.backDeskBtnText}>Back to Live Desk</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  const statusTabs: Array<{ key: StatusTabKey; label: string; count: number }> = [
    { key: 'ALL', label: 'All', count: stats.total },
    { key: 'NEEDS_REVIEW', label: 'Needs Review', count: stats.needsReview },
    { key: 'AUTO_DISPATCHED', label: 'Auto-Created', count: stats.autoDispatched },
    { key: 'PROCESSED_MANUAL', label: 'Approved', count: stats.processedManual },
    { key: 'DISMISSED', label: 'Dismissed', count: stats.dismissed },
  ];

  const renderTriageCard = ({ item: ev }: { item: WhatsAppAiTriageEventItem }) => {
    const isExpanded = expandedId === ev.id;
    const isNeedsReview = ev.status === 'NEEDS_REVIEW';
    const isAuto = ev.status === 'AUTO_DISPATCHED';
    const isManual = ev.status === 'PROCESSED_MANUAL';
    const evGroup = deriveFunctionalGroup(ev);
    const groupMeta = FUNCTIONAL_GROUP_META[evGroup];
    const displayPhone =
      formatDisplayPhone(ev.aiOutput?.client_phone) || formatDisplayPhone(ev.senderPhone);
    const contactDisplay =
      ev.aiOutput?.client_name &&
      !ev.aiOutput.client_name.toLowerCase().includes('finwell')
        ? ev.aiOutput.client_name
        : ev.senderName || displayPhone || 'Unknown Sender';

    const recommendedKey = getRecommendedBasModule(ev);
    const recommendedMeta = BAS_DISPATCH_MODULES.find((m) => m.key === recommendedKey)!;
    const isImsSuggested =
      ev.aiOutput?.intent === 'IMS_SALES_ORDER' || ev.aiOutput?.intent === 'IMS_PROCUREMENT';

    const urgencyColor =
      ev.aiOutput?.urgency === 'URGENT'
        ? '#dc2626'
        : ev.aiOutput?.urgency === 'HIGH'
          ? '#ea580c'
          : ev.aiOutput?.urgency === 'LOW'
            ? '#64748b'
            : '#d97706';

    return (
      <View
        style={[
          styles.triageCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setExpandedId((cur) => (cur === ev.id ? null : ev.id))}
        >
          {/* Row Top: Sender & Time */}
          <View style={styles.cardTopRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.senderName, { color: theme.text }]} numberOfLines={1}>
                {contactDisplay}
              </Text>
              <Text style={[styles.senderSub, { color: theme.textSecondary }]} numberOfLines={1}>
                {ev.isGroup
                  ? `👥 ${ev.groupSubject || 'Group'}`
                  : displayPhone || ev.instanceLabel || 'Direct'}
                {' · '}
                {new Date(ev.timestamp).toLocaleString([], {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: isNeedsReview
                    ? '#fffbeb'
                    : isAuto
                      ? '#ecfdf5'
                      : isManual
                        ? '#eff6ff'
                        : '#f1f5f9',
                  borderColor: isNeedsReview
                    ? '#fcd34d'
                    : isAuto
                      ? '#6ee7b7'
                      : isManual
                        ? '#93c5fd'
                        : '#cbd5e1',
                },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color: isNeedsReview
                      ? '#b45309'
                      : isAuto
                        ? '#047857'
                        : isManual
                          ? '#1d4ed8'
                          : '#475569',
                  },
                ]}
              >
                {isNeedsReview
                  ? 'Needs Review'
                  : isAuto
                    ? 'Auto-Created'
                    : isManual
                      ? 'Approved'
                      : 'Dismissed'}
              </Text>
            </View>
          </View>

          {/* Category + Department Group + Urgency + AI% */}
          <View style={styles.badgesRow}>
            <View
              style={[
                styles.intentPill,
                { backgroundColor: isDark ? '#1e293b' : '#f1f5f9', borderColor: theme.border },
              ]}
            >
              <Text style={[styles.intentText, { color: theme.text }]}>
                {(ev.aiOutput?.intent || 'UNKNOWN').replace(/_/g, ' ')}
              </Text>
            </View>
            <View
              style={[
                styles.groupPill,
                { backgroundColor: groupMeta.bgLight, borderColor: groupMeta.borderLight },
              ]}
            >
              <Text style={[styles.groupPillText, { color: groupMeta.color }]}>
                {groupMeta.shortLabel}
              </Text>
            </View>
            <Text style={[styles.urgencyText, { color: urgencyColor }]}>
              ● {ev.aiOutput?.urgency || 'MEDIUM'} ·{' '}
              {Math.round((ev.aiOutput?.confidence_score || 0) * 100)}% AI
            </Text>
          </View>

          {/* Summary */}
          <Text style={[styles.summaryTitle, { color: theme.text }]} numberOfLines={isExpanded ? 4 : 2}>
            {ev.aiOutput?.summary || 'WhatsApp Message'}
          </Text>
          <Text
            style={[styles.cleanMsgPreview, { color: theme.textSecondary }]}
            numberOfLines={isExpanded ? 6 : 2}
          >
            {ev.aiOutput?.work_or_inquiry_details || ev.cleanText}
          </Text>
        </TouchableOpacity>

        {/* Linked Entity Box */}
        {(isAuto || isManual) && ev.dispatchedEntity && (
          <View
            style={[
              styles.linkedBox,
              {
                backgroundColor: isDark ? 'rgba(16,185,129,0.12)' : '#ecfdf5',
                borderColor: isDark ? 'rgba(16,185,129,0.3)' : '#a7f3d0',
              },
            ]}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.linkedLabel}>
                {isAuto ? 'AUTO-CREATED RECORD' : 'LINKED RECORD'}
              </Text>
              <Text style={[styles.linkedTitle, { color: theme.text }]} numberOfLines={1}>
                {getEntityLabel(ev.dispatchedEntity.type)}: {ev.dispatchedEntity.label}
                {ev.dispatchedEntity.displayId ? ` (${ev.dispatchedEntity.displayId})` : ''}
              </Text>
            </View>
            {canManageTriage && (
              <TouchableOpacity
                onPress={() => {
                  setRevertReason('');
                  setRevertItem(ev);
                }}
                style={styles.revertBtn}
              >
                <Feather name="rotate-ccw" size={12} color="#e11d48" />
                <Text style={styles.revertBtnText}>Revert</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Expanded Audit Details */}
        {isExpanded && (
          <View
            style={[
              styles.expandedPanel,
              { backgroundColor: theme.inputBg, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.expandedHeading, { color: theme.textMuted }]}>
              RAW WHATSAPP MESSAGE
            </Text>
            <Text style={[styles.expandedQuote, { color: theme.text }]}>
              "{ev.cleanText || ev.rawText}"
            </Text>
            <View style={styles.metaFieldsWrap}>
              {ev.aiOutput?.deadline ? (
                <Text style={[styles.metaChip, { color: theme.textSecondary }]}>
                  Deadline: {ev.aiOutput.deadline}
                </Text>
              ) : null}
              {ev.aiOutput?.delegated_to_name ? (
                <Text style={[styles.metaChip, { color: theme.textSecondary }]}>
                  Suggested Staff: {ev.aiOutput.delegated_to_name}
                </Text>
              ) : null}
              {ev.aiOutput?.tracking_number ? (
                <Text style={[styles.metaChip, { color: theme.textSecondary }]}>
                  Docket: {ev.aiOutput.tracking_number}
                </Text>
              ) : null}
              {ev.aiOutput?.ims_item_name ? (
                <Text style={[styles.metaChip, { color: theme.textSecondary }]}>
                  IMS Item: {ev.aiOutput.ims_item_name} (IMS web only)
                </Text>
              ) : null}
            </View>
            {ev.reviewNotes ? (
              <Text style={styles.reviewNoteText}>Review Notes: {ev.reviewNotes}</Text>
            ) : null}
          </View>
        )}

        {/* Actions */}
        {isNeedsReview && canManageTriage && (
          <View style={[styles.cardActionRow, { borderTopColor: theme.border }]}>
            {!isImsSuggested ? (
              <TouchableOpacity
                onPress={() => setDispatchState({ item: ev, moduleKey: recommendedKey })}
                style={[styles.primaryDispatchBtn, { backgroundColor: WA_COLORS.emerald }]}
              >
                <Feather name={recommendedMeta.icon} size={13} color="#ffffff" />
                <Text style={styles.primaryDispatchText}>
                  Create {recommendedMeta.shortBtn}
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.imsDisabledPill}>
                <Text style={styles.imsDisabledText}>IMS on Web Portal</Text>
              </View>
            )}

            <TouchableOpacity
              onPress={() => setTransferPickerItem(ev)}
              style={[
                styles.secondaryBtn,
                { backgroundColor: theme.inputBg, borderColor: theme.border },
              ]}
            >
              <Feather name="send" size={12} color={theme.text} />
              <Text style={[styles.secondaryBtnText, { color: theme.text }]}>All Modules</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleDismiss(ev)}
              style={[
                styles.dismissBtn,
                { backgroundColor: theme.inputBg, borderColor: theme.border },
              ]}
            >
              <Feather name="x" size={14} color="#64748b" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Top Triage Header */}
      <View
        style={[
          styles.headerCard,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <View style={styles.headerTopRow}>
          <View style={styles.brandLeft}>
            <View style={[styles.aiIconBox, { backgroundColor: WA_COLORS.emerald }]}>
              <Feather name="zap" size={16} color="#ffffff" />
            </View>
            <View>
              <Text style={[styles.headerTitle, { color: theme.text }]}>AI Triage & Review</Text>
              <Text style={[styles.headerSub, { color: theme.textSecondary }]}>
                Route classified messages into BAS modules
              </Text>
            </View>
          </View>

          <View style={styles.modeToggleWrap}>
            {(['QUEUE', 'GROUPS'] as const).map((m) => {
              const active = viewMode === m;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => setViewMode(m)}
                  style={[
                    styles.modeBtn,
                    active && { backgroundColor: theme.surface },
                  ]}
                >
                  <Text
                    style={[
                      styles.modeBtnText,
                      { color: active ? WA_COLORS.emerald : theme.textSecondary },
                    ]}
                  >
                    {m === 'QUEUE' ? 'Queue' : 'Groups'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Status Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statusPillsRow}
        >
          {statusTabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: active ? WA_COLORS.emerald : theme.inputBg,
                    borderColor: active ? WA_COLORS.emerald : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusPillLabel,
                    { color: active ? '#ffffff' : theme.text },
                  ]}
                >
                  {tab.label}
                </Text>
                <View
                  style={[
                    styles.statusCountBubble,
                    {
                      backgroundColor: active
                        ? 'rgba(255,255,255,0.22)'
                        : theme.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusCountText,
                      { color: active ? '#ffffff' : theme.textSecondary },
                    ]}
                  >
                    {tab.count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Search + Filter Controls */}
        <View style={styles.searchFilterRow}>
          <View
            style={[
              styles.searchBox,
              { backgroundColor: theme.inputBg, borderColor: theme.border },
            ]}
          >
            <Feather name="search" size={14} color={theme.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search sender, summary, message..."
              placeholderTextColor={theme.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Feather name="x" size={14} color={theme.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            onPress={() => setShowDatePicker(true)}
            style={[
              styles.filterBtn,
              {
                backgroundColor: dateRange ? 'rgba(5,150,105,0.12)' : theme.inputBg,
                borderColor: dateRange ? WA_COLORS.emerald : theme.border,
              },
            ]}
          >
            <Feather
              name="calendar"
              size={15}
              color={dateRange ? WA_COLORS.emerald : theme.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowFiltersModal(true)}
            style={[
              styles.filterBtn,
              {
                backgroundColor: activeFilterCount > 0 ? 'rgba(5,150,105,0.12)' : theme.inputBg,
                borderColor: activeFilterCount > 0 ? WA_COLORS.emerald : theme.border,
              },
            ]}
          >
            <Feather
              name="sliders"
              size={15}
              color={activeFilterCount > 0 ? WA_COLORS.emerald : theme.textSecondary}
            />
            {activeFilterCount > 0 && (
              <View style={[styles.filterBadge, { backgroundColor: WA_COLORS.emerald }]}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Feed List */}
      <FlatList
        data={visibleEvents}
        keyExtractor={(item) => item.id}
        renderItem={renderTriageCard}
        contentContainerStyle={styles.feedContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={WA_COLORS.emerald}
            colors={[WA_COLORS.emerald]}
          />
        }
        ListHeaderComponent={
          viewMode === 'GROUPS' ? (
            <View style={styles.groupsGridWrap}>
              {groupSummaryCards.map((card) => {
                const isFocused = focusedGroup === card.key;
                return (
                  <TouchableOpacity
                    key={card.key}
                    onPress={() =>
                      setFocusedGroup((cur) => (cur === card.key ? 'ALL' : card.key))
                    }
                    style={[
                      styles.groupCard,
                      {
                        backgroundColor: theme.surface,
                        borderColor: isFocused ? WA_COLORS.emerald : theme.border,
                      },
                    ]}
                  >
                    <View style={styles.groupCardTop}>
                      <Text style={[styles.groupCardTitle, { color: theme.text }]} numberOfLines={1}>
                        {card.meta.shortLabel}
                      </Text>
                      <Text
                        style={[
                          styles.groupPendingText,
                          { color: card.pending > 0 ? '#d97706' : WA_COLORS.emerald },
                        ]}
                      >
                        {card.pending > 0 ? `${card.pending} pending` : 'Caught up'}
                      </Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${card.completionRate}%`, backgroundColor: card.meta.color },
                        ]}
                      />
                    </View>
                    <Text style={[styles.groupCardMeta, { color: theme.textSecondary }]}>
                      {card.resolved} handled · {card.completionRate}%
                      {card.urgent > 0 ? ` · ${card.urgent} urgent` : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={{ marginTop: 40 }} color={WA_COLORS.emerald} />
          ) : (
            <View style={styles.emptyWrap}>
              <Feather name="check-circle" size={32} color={WA_COLORS.emerald} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                No triage items match these filters
              </Text>
              {activeFilterCount > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedGroups([]);
                    setSelectedCategories([]);
                    setSelectedUrgencies([]);
                    setSelectedChatScope('ALL');
                    setDateRange(null);
                    setSearchQuery('');
                  }}
                >
                  <Text style={{ color: WA_COLORS.emerald, fontWeight: '700', marginTop: 6 }}>
                    Reset Filters
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )
        }
        ListFooterComponent={
          filteredEvents.length > visibleEvents.length ? (
            <TouchableOpacity
              onPress={() => setPageSize((p) => p + 20)}
              style={[
                styles.loadMoreBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.loadMoreText, { color: WA_COLORS.emerald }]}>
                Load more ({filteredEvents.length - visibleEvents.length} remaining)
              </Text>
            </TouchableOpacity>
          ) : undefined
        }
      />

      {/* Date Range Picker Modal */}
      <DateRangeCalendar
        visible={showDatePicker}
        startDate={dateRange?.startDate}
        endDate={dateRange?.endDate}
        onApply={(range) => {
          setDateRange(range);
          setShowDatePicker(false);
        }}
        onClose={() => setShowDatePicker(false)}
        title="Filter AI Triage by Date"
      />

      {/* Advanced Filters Sheet */}
      <Modal
        visible={showFiltersModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFiltersModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowFiltersModal(false)}
          />
          <View style={[styles.filterSheet, { backgroundColor: theme.surface }]}>
            <View style={[styles.filterSheetHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.filterSheetTitle, { color: theme.text }]}>
                Triage Filters & Sort
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setSelectedGroups([]);
                  setSelectedCategories([]);
                  setSelectedUrgencies([]);
                  setSelectedChatScope('ALL');
                  setDateRange(null);
                  setSortBy('timestamp');
                }}
              >
                <Text style={{ color: WA_COLORS.emerald, fontWeight: '700', fontSize: 12.5 }}>
                  Clear All
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
              <View style={{ gap: 6 }}>
                <Text style={[styles.filterGroupLabel, { color: theme.textSecondary }]}>
                  SORT BY
                </Text>
                <View style={styles.wrapChips}>
                  {(['timestamp', 'urgency', 'intent', 'status'] as const).map((k) => (
                    <TouchableOpacity
                      key={k}
                      onPress={() => setSortBy(k)}
                      style={[
                        styles.fChip,
                        {
                          borderColor: sortBy === k ? WA_COLORS.emerald : theme.border,
                          backgroundColor: sortBy === k ? 'rgba(5,150,105,0.12)' : theme.inputBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.fChipText,
                          { color: sortBy === k ? WA_COLORS.emerald : theme.text },
                        ]}
                      >
                        {k.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={[styles.filterGroupLabel, { color: theme.textSecondary }]}>
                  CHAT SCOPE
                </Text>
                <View style={styles.wrapChips}>
                  {(['ALL', 'DIRECT', 'GROUP'] as const).map((s) => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => setSelectedChatScope(s)}
                      style={[
                        styles.fChip,
                        {
                          borderColor: selectedChatScope === s ? WA_COLORS.emerald : theme.border,
                          backgroundColor:
                            selectedChatScope === s ? 'rgba(5,150,105,0.12)' : theme.inputBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.fChipText,
                          { color: selectedChatScope === s ? WA_COLORS.emerald : theme.text },
                        ]}
                      >
                        {s}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={[styles.filterGroupLabel, { color: theme.textSecondary }]}>
                  DEPARTMENT GROUPS
                </Text>
                <View style={styles.wrapChips}>
                  {GROUP_KEYS.map((g) => {
                    const active = selectedGroups.includes(g);
                    return (
                      <TouchableOpacity
                        key={g}
                        onPress={() =>
                          setSelectedGroups((prev) =>
                            active ? prev.filter((x) => x !== g) : [...prev, g]
                          )
                        }
                        style={[
                          styles.fChip,
                          {
                            borderColor: active ? WA_COLORS.emerald : theme.border,
                            backgroundColor: active ? 'rgba(5,150,105,0.12)' : theme.inputBg,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.fChipText,
                            { color: active ? WA_COLORS.emerald : theme.text },
                          ]}
                        >
                          {FUNCTIONAL_GROUP_META[g].shortLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={[styles.filterGroupLabel, { color: theme.textSecondary }]}>
                  URGENCY
                </Text>
                <View style={styles.wrapChips}>
                  {(['URGENT', 'HIGH', 'MEDIUM', 'LOW'] as const).map((u) => {
                    const active = selectedUrgencies.includes(u);
                    return (
                      <TouchableOpacity
                        key={u}
                        onPress={() =>
                          setSelectedUrgencies((prev) =>
                            active ? prev.filter((x) => x !== u) : [...prev, u]
                          )
                        }
                        style={[
                          styles.fChip,
                          {
                            borderColor: active ? WA_COLORS.emerald : theme.border,
                            backgroundColor: active ? 'rgba(5,150,105,0.12)' : theme.inputBg,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.fChipText,
                            { color: active ? WA_COLORS.emerald : theme.text },
                          ]}
                        >
                          {u}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={[styles.filterGroupLabel, { color: theme.textSecondary }]}>
                  AI CATEGORIES
                </Text>
                <View style={styles.wrapChips}>
                  {CATEGORY_OPTIONS.map((c) => {
                    const active = selectedCategories.includes(c.value);
                    return (
                      <TouchableOpacity
                        key={c.value}
                        onPress={() =>
                          setSelectedCategories((prev) =>
                            active ? prev.filter((x) => x !== c.value) : [...prev, c.value]
                          )
                        }
                        style={[
                          styles.fChip,
                          {
                            borderColor: active ? WA_COLORS.emerald : theme.border,
                            backgroundColor: active ? 'rgba(5,150,105,0.12)' : theme.inputBg,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.fChipText,
                            { color: active ? WA_COLORS.emerald : theme.text },
                          ]}
                        >
                          {c.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setShowFiltersModal(false)}
                style={[styles.applyBtn, { backgroundColor: WA_COLORS.emerald }]}
              >
                <Text style={styles.applyBtnText}>Apply Filters</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* All 11 BAS Modules Transfer Sheet */}
      <Modal
        visible={Boolean(transferPickerItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setTransferPickerItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setTransferPickerItem(null)}
          />
          <View style={[styles.transferSheet, { backgroundColor: theme.surface }]}>
            <View style={[styles.filterSheetHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.filterSheetTitle, { color: theme.text }]}>
                Dispatch to BAS Module
              </Text>
              <TouchableOpacity onPress={() => setTransferPickerItem(null)}>
                <Feather name="x" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: 14, gap: 6 }}>
              {transferPickerItem &&
                BAS_DISPATCH_MODULES.map((mod) => {
                  const isRec = getRecommendedBasModule(transferPickerItem) === mod.key;
                  return (
                    <TouchableOpacity
                      key={mod.key}
                      onPress={() => {
                        const target = transferPickerItem;
                        setTransferPickerItem(null);
                        setDispatchState({ item: target, moduleKey: mod.key });
                      }}
                      style={[
                        styles.transferRow,
                        {
                          backgroundColor: isRec
                            ? isDark
                              ? 'rgba(5,150,105,0.16)'
                              : '#ecfdf5'
                            : theme.inputBg,
                          borderColor: isRec ? WA_COLORS.emerald : theme.border,
                        },
                      ]}
                    >
                      <Feather
                        name={mod.icon}
                        size={16}
                        color={isRec ? WA_COLORS.emerald : theme.textSecondary}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.transferRowTitle, { color: theme.text }]}>
                          {mod.label}
                        </Text>
                        <Text style={[styles.transferRowSub, { color: theme.textSecondary }]}>
                          {mod.group}
                        </Text>
                      </View>
                      {isRec && (
                        <View style={styles.aiRecPill}>
                          <Text style={styles.aiRecText}>AI Recommended</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Revert / Undo Confirmation Modal */}
      <Modal
        visible={Boolean(revertItem)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!reverting) setRevertItem(null);
        }}
      >
        <View style={styles.centerBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => !reverting && setRevertItem(null)}
          />
          {revertItem && (
            <View
              style={[
                styles.revertModalCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={styles.revertHeader}>
                <Feather name="rotate-ccw" size={18} color="#e11d48" />
                <Text style={[styles.revertTitle, { color: theme.text }]}>
                  Revert {getEntityLabel(revertItem.dispatchedEntity?.type)}
                </Text>
              </View>
              <Text style={[styles.revertInfoText, { color: theme.textSecondary }]}>
                Sequential IDs and audit history are preserved (the linked record is marked
                CANCELLED / DISQUALIFIED or safely unlinked).
              </Text>
              <TextInput
                style={[
                  styles.revertInput,
                  {
                    backgroundColor: theme.inputBg,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                placeholder="Reason / Audit Note (optional)"
                placeholderTextColor={theme.textMuted}
                value={revertReason}
                onChangeText={setRevertReason}
                editable={!reverting}
              />
              <View style={styles.revertActions}>
                <TouchableOpacity
                  disabled={reverting}
                  onPress={() => handleConfirmRevert('NEEDS_REVIEW')}
                  style={[styles.revertBtnPrimary, { backgroundColor: '#e11d48' }]}
                >
                  <Text style={styles.revertActionText}>
                    {reverting ? 'Reverting...' : 'Revert → Needs Review'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={reverting}
                  onPress={() => handleConfirmRevert('DISMISSED')}
                  style={[styles.revertBtnSecondary, { backgroundColor: '#1e293b' }]}
                >
                  <Text style={styles.revertActionText}>Revert & Dismiss</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={reverting}
                  onPress={() => setRevertItem(null)}
                  style={styles.revertCancel}
                >
                  <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* Pre-filled 11-Module BAS Dispatch Form Modal */}
      <WhatsAppTriageDispatchModal
        visible={Boolean(dispatchState)}
        moduleKey={dispatchState?.moduleKey || null}
        triageItem={dispatchState?.item || null}
        apiUrl={apiUrl}
        token={token}
        lookups={lookups}
        onClose={() => setDispatchState(null)}
        onCompleted={(summary) => {
          onShowToast(summary);
          fetchFeed();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  headerCard: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  aiIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 11,
  },
  modeToggleWrap: {
    flexDirection: 'row',
    backgroundColor: 'rgba(100,116,139,0.12)',
    padding: 3,
    borderRadius: 10,
  },
  modeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  modeBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  statusPillsRow: {
    gap: 7,
    paddingVertical: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  statusPillLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusCountBubble: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 99,
  },
  statusCountText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  searchFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 38,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
  },
  filterBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  filterBadgeText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '800',
  },
  feedContent: {
    padding: 12,
    paddingBottom: 90,
    gap: 10,
  },
  groupsGridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  groupCard: {
    width: '48.8%',
    padding: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 6,
  },
  groupCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  groupCardTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    flex: 1,
  },
  groupPendingText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(100,116,139,0.16)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  groupCardMeta: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  triageCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  senderName: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  senderSub: {
    fontSize: 11,
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  intentPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  intentText: {
    fontSize: 10,
    fontWeight: '700',
  },
  groupPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  groupPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  urgencyText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  summaryTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: 6,
  },
  cleanMsgPreview: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  linkedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  linkedLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: WA_COLORS.emeraldDark,
  },
  linkedTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 1,
  },
  revertBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  revertBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#e11d48',
  },
  expandedPanel: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  expandedHeading: {
    fontSize: 10,
    fontWeight: '800',
  },
  expandedQuote: {
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 17,
  },
  metaFieldsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaChip: {
    fontSize: 11,
    fontWeight: '600',
  },
  reviewNoteText: {
    fontSize: 11,
    color: '#b45309',
  },
  cardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  primaryDispatchBtn: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryDispatchText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  imsDisabledPill: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    backgroundColor: 'rgba(100,116,139,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imsDisabledText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748b',
  },
  secondaryBtn: {
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  dismissBtn: {
    width: 36,
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 50,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  loadMoreBtn: {
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 4,
  },
  loadMoreText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  restrictedWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  restrictedCard: {
    padding: 24,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
    maxWidth: 320,
  },
  restrictedTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  restrictedDesc: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  backDeskBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 4,
  },
  backDeskBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  filterSheet: {
    maxHeight: '82%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: Platform.OS === 'ios' ? 30 : 14,
  },
  transferSheet: {
    maxHeight: '78%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: Platform.OS === 'ios' ? 30 : 14,
  },
  filterSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filterSheetTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  filterGroupLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  fChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  fChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  applyBtn: {
    height: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  transferRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  transferRowTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  transferRowSub: {
    fontSize: 11,
  },
  aiRecPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: WA_COLORS.emerald,
  },
  aiRecText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '800',
  },
  revertModalCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  revertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  revertTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  revertInfoText: {
    fontSize: 12,
    lineHeight: 18,
  },
  revertInput: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    fontSize: 12.5,
  },
  revertActions: {
    gap: 8,
    marginTop: 4,
  },
  revertBtnPrimary: {
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  revertBtnSecondary: {
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  revertActionText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  revertCancel: {
    paddingVertical: 8,
    alignItems: 'center',
  },
});
