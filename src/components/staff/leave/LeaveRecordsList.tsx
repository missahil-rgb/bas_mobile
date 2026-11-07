import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { buildFileUrl } from '../../../utils/fileHelper';
import { LeaveRequest } from './leaveService';

interface LeaveRecordsListProps {
  leaves: LeaveRequest[];
  loading: boolean;
  onRefresh: () => void;
  apiUrl: string;
  token: string | null;
}

type RecordFilter = 'ALL' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

const formatReadableDate = (isoStr: string): string => {
  if (!isoStr) return '';
  const [y, m, d] = isoStr.split('-').map(Number);
  if (!y || !m || !d) {
    const dt = new Date(isoStr);
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatDateTime = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(dateStr);
  }
};

export const LeaveRecordsList: React.FC<LeaveRecordsListProps> = ({
  leaves,
  loading,
  apiUrl,
}) => {
  const { theme, isDark } = useTheme();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<RecordFilter>('ALL');

  // Filter only processed records (Approved, Rejected, Cancelled)
  const processedLeaves = useMemo(() => {
    return leaves.filter(
      (l) => l.status === 'APPROVED' || l.status === 'REJECTED' || l.status === 'CANCELLED'
    );
  }, [leaves]);

  const approvedCount = useMemo(
    () => processedLeaves.filter((l) => l.status === 'APPROVED').length,
    [processedLeaves]
  );
  const rejectedCount = useMemo(
    () => processedLeaves.filter((l) => l.status === 'REJECTED').length,
    [processedLeaves]
  );
  const cancelledCount = useMemo(
    () => processedLeaves.filter((l) => l.status === 'CANCELLED').length,
    [processedLeaves]
  );

  const FILTER_TABS: { key: RecordFilter; label: string; count: number }[] = [
    { key: 'ALL', label: 'All Records', count: processedLeaves.length },
    { key: 'APPROVED', label: 'Approved', count: approvedCount },
    { key: 'REJECTED', label: 'Rejected', count: rejectedCount },
    { key: 'CANCELLED', label: 'Cancelled', count: cancelledCount },
  ];

  const filteredRecords = useMemo(() => {
    return processedLeaves.filter((item) => {
      const q = searchTerm.trim().toLowerCase();
      const typeName = (item.leaveType?.name || '').toLowerCase();
      const reason = (item.reason || '').toLowerCase();

      const matchesSearch = !q || typeName.includes(q) || reason.includes(q);
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [processedLeaves, searchTerm, statusFilter]);

  // Extract decision date and metadata for when it was decided
  const getDecisionDetails = (item: LeaveRequest) => {
    const history = Array.isArray(item.approvalHistory) ? item.approvalHistory : [];

    if (item.status === 'APPROVED') {
      const approveEntry = [...history].reverse().find((h) => h.action === 'APPROVE');
      return {
        label: 'Approved',
        actionVerb: 'Approved on',
        timestamp: approveEntry?.timestamp || (item as any).updatedAt || item.createdAt,
        actor: approveEntry?.actorName || 'Supervisor / Admin',
        note: approveEntry?.note,
        color: '#10b981',
        bg: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
        border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#bbf7d0',
        icon: 'check-circle' as const,
      };
    }

    if (item.status === 'REJECTED') {
      const rejectEntry = [...history].reverse().find((h) => h.action === 'REJECT');
      return {
        label: 'Rejected',
        actionVerb: 'Rejected on',
        timestamp: rejectEntry?.timestamp || (item as any).updatedAt || item.createdAt,
        actor: rejectEntry?.actorName || 'Supervisor / Admin',
        note: rejectEntry?.note,
        color: '#ef4444',
        bg: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fee2e2',
        border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
        icon: 'x-circle' as const,
      };
    }

    // Cancelled
    const cancelEntry = [...history].reverse().find((h) => h.action === 'CANCEL');
    return {
      label: 'Cancelled',
      actionVerb: 'Cancelled on',
      timestamp: item.cancelledAt || cancelEntry?.timestamp || (item as any).updatedAt || item.createdAt,
      actor: cancelEntry?.actorName || 'Staff Member',
      note: item.cancellationReason || cancelEntry?.note,
      color: '#94a3b8',
      bg: isDark ? 'rgba(148, 163, 184, 0.14)' : '#f1f5f9',
      border: isDark ? 'rgba(148, 163, 184, 0.3)' : '#e2e8f0',
      icon: 'slash' as const,
    };
  };

  const handleOpenDoc = (url: string) => {
    const clean = buildFileUrl(url, apiUrl);
    if (!clean) return;
    if (Platform.OS === 'web') {
      window.open(clean, '_blank');
    } else {
      Linking.openURL(clean).catch(() => {});
    }
  };

  return (
    <View style={styles.sectionWrap}>
      {/* Search Bar */}
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="search" size={15} color={theme.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="Search records by leave type or reason..."
          placeholderTextColor={theme.textMuted}
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
        {searchTerm ? (
          <TouchableOpacity onPress={() => setSearchTerm('')}>
            <Feather name="x" size={14} color={theme.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filter Tabs Row */}
      <View style={styles.filterTabsRow}>
        {FILTER_TABS.map((tab) => {
          const isActive = statusFilter === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.filterTabBtn,
                isActive && styles.filterTabBtnActive,
                {
                  backgroundColor: isActive
                    ? Brand.orange
                    : isDark
                    ? '#1a1a1a'
                    : '#f1f5f9',
                  borderColor: isActive ? Brand.orange : theme.border,
                },
              ]}
              onPress={() => setStatusFilter(tab.key)}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.filterTabBtnText,
                  { color: isActive ? '#ffffff' : theme.textSecondary },
                ]}
              >
                {tab.label}
              </Text>
              <View
                style={[
                  styles.filterTabCount,
                  {
                    backgroundColor: isActive
                      ? 'rgba(255,255,255,0.25)'
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterTabCountText,
                    { color: isActive ? '#ffffff' : theme.textMuted },
                  ]}
                >
                  {tab.count}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Loading Indicator */}
      {loading && processedLeaves.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="small" color={Brand.orange} />
        </View>
      ) : filteredRecords.length === 0 ? (
        /* Empty State */
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View
            style={[
              styles.emptyIconCircle,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#f8fafc' },
            ]}
          >
            <Feather name="clock" size={20} color={theme.textMuted} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            No Records Found
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            {searchTerm || statusFilter !== 'ALL'
              ? 'Try adjusting your search query or switching status filters.'
              : 'Approved, rejected, or cancelled time off requests will be recorded here.'}
          </Text>
        </View>
      ) : (
        /* Records List */
        <View style={styles.cardsStack}>
          {filteredRecords.map((item) => {
            const decision = getDecisionDetails(item);
            const startStr = formatReadableDate(item.startDate);
            const endStr = formatReadableDate(item.endDate);
            const isSingleDay = item.startDate === item.endDate;
            const appliedDate = formatDateTime(item.createdAt || (item as any).appliedAt);
            const decisionDate = formatDateTime(decision.timestamp);

            return (
              <View
                key={item.id}
                style={[
                  styles.recordCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: decision.border,
                  },
                ]}
              >
                {/* 1. Decision Header Box: Highlights WHEN it was approved/cancelled/rejected */}
                <View
                  style={[
                    styles.decisionHeaderBox,
                    { backgroundColor: decision.bg },
                  ]}
                >
                  <View style={styles.decisionStatusBadge}>
                    <Feather name={decision.icon} size={13} color={decision.color} />
                    <Text style={[styles.decisionStatusText, { color: decision.color }]}>
                      {decision.label}
                    </Text>
                  </View>

                  <View style={styles.decisionDateWrap}>
                    <Feather name="calendar" size={11} color={decision.color} />
                    <Text style={[styles.decisionDateText, { color: decision.color }]}>
                      {decision.actionVerb} {decisionDate}
                    </Text>
                  </View>
                </View>

                {/* 2. Reviewer Remarks / Cancellation Reason Note */}
                {decision.note ? (
                  <View
                    style={[
                      styles.decisionRemarkBox,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                        borderLeftColor: decision.color,
                      },
                    ]}
                  >
                    <Text style={[styles.remarkActor, { color: theme.textMuted }]}>
                      {item.status === 'CANCELLED' ? 'Cancellation Note:' : `By ${decision.actor}:`}
                    </Text>
                    <Text style={[styles.remarkContent, { color: theme.text }]}>
                      "{decision.note}"
                    </Text>
                  </View>
                ) : null}

                {/* 3. Leave Application Information */}
                <View style={styles.cardBody}>
                  {/* Category & Duration */}
                  <View style={styles.categoryRow}>
                    <Text style={[styles.categoryTitle, { color: theme.text }]}>
                      {item.leaveType?.name || 'Leave Request'}
                    </Text>

                    <View
                      style={[
                        styles.daysPill,
                        { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                      ]}
                    >
                      <Text style={[styles.daysPillText, { color: theme.text }]}>
                        {item.isHalfDay ? '0.5 Day' : `${item.totalDays} Days`}
                      </Text>
                    </View>
                  </View>

                  {/* Dates Range */}
                  <View style={styles.datesRangeRow}>
                    <Feather name="calendar" size={12} color={Brand.orange} />
                    <Text style={[styles.datesRangeText, { color: theme.textSecondary }]}>
                      {isSingleDay ? startStr : `${startStr} – ${endStr}`}
                    </Text>
                    {item.isHalfDay && (
                      <Text style={[styles.halfDaySub, { color: Brand.orange }]}>
                        ({item.halfDayType === 'SECOND_HALF' ? 'Afternoon' : 'Morning'})
                      </Text>
                    )}
                  </View>

                  {/* Original Reason */}
                  {item.reason ? (
                    <Text style={[styles.reasonQuote, { color: theme.textSecondary }]} numberOfLines={2}>
                      Reason: "{item.reason}"
                    </Text>
                  ) : null}
                </View>

                {/* 4. Footer Metadata */}
                <View style={styles.cardFooter}>
                  <Text style={[styles.appliedDateText, { color: theme.textMuted }]}>
                    Applied: {appliedDate}
                  </Text>

                  {item.documentUrl ? (
                    <TouchableOpacity
                      style={styles.attachmentBtn}
                      activeOpacity={0.7}
                      onPress={() => handleOpenDoc(item.documentUrl!)}
                    >
                      <Feather name="paperclip" size={11} color={Brand.orange} />
                      <Text style={styles.attachmentText}>Attachment</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  sectionWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 0,
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  filterTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  filterTabBtnActive: {
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  filterTabBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  filterTabCount: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
  },
  filterTabCountText: {
    fontSize: 10,
    fontWeight: '800',
  },
  centerBox: {
    paddingVertical: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  cardsStack: {
    gap: 14,
  },
  recordCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  decisionHeaderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  decisionStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  decisionStatusText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  decisionDateWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  decisionDateText: {
    fontSize: 10,
    fontWeight: '700',
  },
  decisionRemarkBox: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderLeftWidth: 3,
    marginHorizontal: 10,
    marginTop: 8,
    borderRadius: 6,
  },
  remarkActor: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 2,
  },
  remarkContent: {
    fontSize: 11,
    fontStyle: 'italic',
    lineHeight: 15,
  },
  cardBody: {
    padding: 12,
    gap: 6,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  daysPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  daysPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  datesRangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  datesRangeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  halfDaySub: {
    fontSize: 11,
    fontWeight: '700',
  },
  reasonQuote: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 10,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  appliedDateText: {
    fontSize: 10,
    fontWeight: '600',
  },
  attachmentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  attachmentText: {
    fontSize: 10,
    fontWeight: '700',
    color: Brand.orange,
  },
});
