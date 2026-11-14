import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../context/AuthContext';
import { buildFileUrl } from '../../../utils/fileHelper';
import { LeaveRequest, leaveService, isLeaveDatePassed, isUserLeave } from './leaveService';

interface LeaveHistoryListProps {
  leaves: LeaveRequest[];
  loading: boolean;
  onRefresh: () => void;
  apiUrl: string;
  token: string | null;
}

export const LeaveHistoryList: React.FC<LeaveHistoryListProps> = ({
  leaves,
  loading,
  onRefresh,
  apiUrl,
  token,
}) => {
  const { theme, isDark } = useTheme();
  const { user } = useAuth();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const userLeaves = useMemo(() => {
    return leaves.filter((l) => !user || isUserLeave(l, user));
  }, [leaves, user]);

  const pendingCount = useMemo(
    () => userLeaves.filter((l) => l.status === 'PENDING').length,
    [userLeaves]
  );

  const STATUS_TABS = [
    { label: 'All', value: 'ALL', count: userLeaves.length },
    { label: 'Pending', value: 'PENDING', count: pendingCount },
    { label: 'Approved', value: 'APPROVED' },
    { label: 'Rejected', value: 'REJECTED' },
    { label: 'Cancelled', value: 'CANCELLED' },
  ];

  const filteredLeaves = useMemo(() => {
    return userLeaves.filter((item) => {
      const typeName = item.leaveType?.name || '';
      const matchesSearch =
        typeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.reason.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === 'ALL' || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [userLeaves, searchTerm, statusFilter]);

  const getStatusBadgeConfig = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return {
          label: 'Approved',
          color: '#10b981',
          bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#dcfce7',
          icon: 'check-circle' as const,
        };
      case 'REJECTED':
        return {
          label: 'Rejected',
          color: '#ef4444',
          bg: isDark ? 'rgba(239, 68, 68, 0.16)' : '#fee2e2',
          icon: 'x-circle' as const,
        };
      case 'CANCELLED':
        return {
          label: 'Cancelled',
          color: '#94a3b8',
          bg: isDark ? 'rgba(148, 163, 184, 0.16)' : '#f1f5f9',
          icon: 'slash' as const,
        };
      case 'PENDING':
      default:
        return {
          label: 'Pending',
          color: '#f59e0b',
          bg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#fef3c7',
          icon: 'clock' as const,
        };
    }
  };

  const handleCancel = (item: LeaveRequest) => {
    if (isLeaveDatePassed(item.startDate, item.endDate)) {
      const msg = 'This leave request date has already passed and cannot be cancelled.';
      if (Platform.OS === 'web') {
        window.alert(msg);
      } else {
        Alert.alert('Cannot Cancel', msg);
      }
      return;
    }

    const performCancel = async (reasonText?: string) => {
      setCancellingId(item.id);
      try {
        await leaveService.cancelLeaveRequest(
          apiUrl,
          token,
          item.id,
          reasonText || 'Cancelled by staff member'
        );
        if (Platform.OS === 'web') {
          window.alert('Leave request cancelled successfully.');
        } else {
          Alert.alert('Cancelled', 'Leave request cancelled successfully.');
        }
        onRefresh();
      } catch (err: any) {
        const rawMsg = err.message || '';
        const isPermErr =
          rawMsg.toLowerCase().includes('cancel_leave_request') ||
          rawMsg.toLowerCase().includes('forbidden') ||
          rawMsg.toLowerCase().includes('insufficient permissions') ||
          rawMsg.toLowerCase().includes('no capabilities found') ||
          rawMsg.toLowerCase().includes('permission') ||
          rawMsg.toLowerCase().includes('capability') ||
          rawMsg.toLowerCase().includes('capabilities') ||
          rawMsg.toLowerCase().includes('403');

        const title = isPermErr ? 'Permission Denied' : 'Cancel Failed';
        const msg = isPermErr
          ? `Missing Capability: You do not have the 'cancel_leave_request' permission required by the backend to cancel leave requests.\n\nPlease contact your administrator to grant this capability.`
          : rawMsg || 'Unable to cancel leave request.';

        if (Platform.OS === 'web') {
          window.alert(`${title}: ${msg}`);
        } else {
          Alert.alert(title, msg);
        }
      } finally {
        setCancellingId(null);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to cancel this leave application?')) {
        performCancel();
      }
    } else {
      Alert.alert(
        'Cancel Leave Request',
        'Are you sure you want to cancel this application? Your leave balance will be restored.',
        [
          { text: 'Keep Application', style: 'cancel' },
          {
            text: 'Cancel Leave',
            style: 'destructive',
            onPress: () => performCancel(),
          },
        ]
      );
    }
  };

  const handleOpenDoc = (url: string) => {
    const clean = buildFileUrl(url, apiUrl);
    if (clean) {
      Linking.openURL(clean).catch(() => {
        Alert.alert('Error', 'Unable to open attachment link.');
      });
    }
  };

  const parseDateParts = (dateStr: string) => {
    if (!dateStr) return { month: '—', day: '—' };
    const clean = dateStr.split('T')[0];
    const [y, m, d] = clean.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return {
      month: dt.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
      day: String(d).padStart(2, '0'),
    };
  };

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const clean = dateStr.split('T')[0];
    const [y, m, d] = clean.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <View style={styles.container}>
      {/* 1. Header with Count & Refresh */}
      <View style={styles.headerRow}>
        <View style={styles.titleWithCount}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Activity & Requests
          </Text>
          <View style={[styles.countBadge, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }]}>
            <Text style={[styles.countBadgeText, { color: theme.textSecondary }]}>
              {filteredLeaves.length}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={onRefresh}
          style={[styles.refreshBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }]}
          activeOpacity={0.7}
        >
          <Feather
            name="refresh-cw"
            size={13}
            color={loading ? Brand.orange : theme.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {/* 2. Modern Filter Pills (Segmented) */}
      <View style={styles.filterTabsRow}>
        {STATUS_TABS.map((tab) => {
          const isActive = statusFilter === tab.value;
          return (
            <TouchableOpacity
              key={tab.value}
              style={[
                styles.filterTab,
                {
                  backgroundColor: isActive
                    ? Brand.orange
                    : isDark
                    ? '#1a1a1a'
                    : '#f1f5f9',
                  borderColor: isActive
                    ? Brand.orange
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => setStatusFilter(tab.value)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.filterTabText,
                  {
                    color: isActive ? '#ffffff' : theme.textSecondary,
                    fontWeight: isActive ? '800' : '600',
                  },
                ]}
              >
                {tab.label}
                {tab.value === 'PENDING' && tab.count && tab.count > 0 ? (
                  <Text style={{ color: isActive ? '#ffffff' : '#f59e0b' }}> ({tab.count})</Text>
                ) : null}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 3. Sleek Search Input */}
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="search" size={14} color={theme.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="Filter by reason or leave type..."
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

      {/* 4. Requests Feed */}
      {loading && leaves.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={Brand.orange} />
        </View>
      ) : filteredLeaves.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Feather name="calendar" size={24} color={theme.textMuted} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            No requests in this category
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            {searchTerm || statusFilter !== 'ALL'
              ? 'Try changing the status tab or search phrase.'
              : 'Submit a new request using the button below.'}
          </Text>
        </View>
      ) : (
        <View style={styles.cardsStack}>
          {filteredLeaves.map((item) => {
            const statusCfg = getStatusBadgeConfig(item.status);
            const isCancelling = cancellingId === item.id;
            const startParts = parseDateParts(item.startDate);
            const lastNote =
              item.approvalHistory && item.approvalHistory.length > 0
                ? item.approvalHistory[item.approvalHistory.length - 1]?.note
                : null;

            return (
              <View
                key={item.id}
                style={[
                  styles.requestCard,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                {/* Left Side: Modern Date Block */}
                <View
                  style={[
                    styles.dateBadgeBlock,
                    {
                      backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text style={[styles.dateMonth, { color: Brand.orange }]}>
                    {startParts.month}
                  </Text>
                  <Text style={[styles.dateDay, { color: theme.text }]}>
                    {startParts.day}
                  </Text>
                </View>

                {/* Right Side: Details & Actions */}
                <View style={styles.cardContentCol}>
                  {/* Top Row: Title + Status Pill */}
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.titleWithHalfDay}>
                      <Text style={[styles.cardTypeName, { color: theme.text }]} numberOfLines={1}>
                        {item.leaveType?.name || 'Leave Application'}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusPill,
                        { backgroundColor: statusCfg.bg },
                      ]}
                    >
                      <Feather
                        name={statusCfg.icon}
                        size={10}
                        color={statusCfg.color}
                      />
                      <Text
                        style={[styles.statusPillText, { color: statusCfg.color }]}
                      >
                        {statusCfg.label}
                      </Text>
                    </View>
                  </View>

                  {/* Date range & duration */}
                  <View style={styles.durationRow}>
                    <Text style={[styles.durationText, { color: theme.textSecondary }]}>
                      {formatDateDisplay(item.startDate)}
                      {item.startDate !== item.endDate && (
                        <Text> — {formatDateDisplay(item.endDate)}</Text>
                      )}
                    </Text>
                    <View style={[styles.daysPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9' }]}>
                      <Text style={[styles.daysPillText, { color: theme.text }]}>
                        {item.totalDays} {item.totalDays === 1 ? 'day' : 'days'}
                        {item.isHalfDay ? ` (${item.halfDayType === 'SECOND_HALF' ? '2nd' : '1st'} Half)` : ''}
                      </Text>
                    </View>
                  </View>

                  {/* Reason quote */}
                  {item.reason ? (
                    <Text style={[styles.reasonQuote, { color: theme.textSecondary }]} numberOfLines={2}>
                      "{item.reason}"
                    </Text>
                  ) : null}

                  {/* Admin Note if review remark exists */}
                  {lastNote ? (
                    <View style={styles.noteBox}>
                      <Feather name="message-square" size={11} color="#3b82f6" />
                      <Text style={styles.noteText} numberOfLines={2}>
                        Reviewer: {lastNote}
                      </Text>
                    </View>
                  ) : null}

                  {/* Card Bottom Actions: Document attachment or Cancel */}
                  <View style={styles.cardBottomBar}>
                    {item.documentUrl ? (
                      <TouchableOpacity
                        style={styles.attachmentLink}
                        activeOpacity={0.7}
                        onPress={() => handleOpenDoc(item.documentUrl!)}
                      >
                        <Feather name="paperclip" size={11} color={Brand.orange} />
                        <Text style={styles.attachmentLinkText}>Attachment</Text>
                      </TouchableOpacity>
                    ) : (
                      <View />
                    )}

                    {item.status === 'PENDING' && !isLeaveDatePassed(item.startDate, item.endDate) && (
                      <TouchableOpacity
                        style={[styles.cancelBtn, isCancelling && { opacity: 0.6 }]}
                        disabled={isCancelling}
                        activeOpacity={0.7}
                        onPress={() => handleCancel(item)}
                      >
                        {isCancelling ? (
                          <ActivityIndicator size="small" color="#ef4444" />
                        ) : (
                          <>
                            <Feather name="trash-2" size={11} color="#ef4444" />
                            <Text style={styles.cancelBtnText}>Withdraw</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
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
  container: {
    paddingHorizontal: 16,
    marginTop: 22,
    marginBottom: 100, // space for floating bottom CTA
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleWithCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  refreshBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  filterTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterTabText: {
    fontSize: 11,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    padding: 0,
  },
  cardsStack: {
    gap: 10,
    marginTop: 4,
  },
  requestCard: {
    flexDirection: 'row',
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 5,
      },
      android: {
        elevation: 1.5,
      },
      web: {
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
      },
    }),
  },
  dateBadgeBlock: {
    width: 48,
    height: 56,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  dateMonth: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  dateDay: {
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 22,
  },
  cardContentCol: {
    flex: 1,
    gap: 4,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleWithHalfDay: {
    flex: 1,
  },
  cardTypeName: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  durationText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  daysPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  daysPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  reasonQuote: {
    fontSize: 11.5,
    fontStyle: 'italic',
    lineHeight: 16,
    marginTop: 2,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 2,
  },
  noteText: {
    fontSize: 10.5,
    color: '#2563eb',
    fontWeight: '600',
    flex: 1,
  },
  cardBottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 2,
  },
  attachmentLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  attachmentLinkText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  cancelBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#ef4444',
  },
  centerBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    padding: 28,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  emptyTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 11.5,
    textAlign: 'center',
  },
});
