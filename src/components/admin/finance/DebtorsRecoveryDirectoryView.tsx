// Breadcrumb: bas_mobile/src/components/admin/finance/DebtorsRecoveryDirectoryView.tsx

import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Linking,
  Modal,
  Platform,
  RefreshControl,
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
import {
  DebtorFilterTab,
  DebtorKPIStats,
  DebtorPriority,
  DebtorRecord,
  DebtorSortField,
} from './debtorsRecoveryTypes';
import {
  formatCompactInr,
  formatInrCurrency,
  formatShortDate,
  isDateTodayOrPast,
} from './debtorsRecoveryFormatters';

interface DebtorsRecoveryDirectoryViewProps {
  headerNode: React.ReactNode;
  kpi: DebtorKPIStats | null;
  debtors: DebtorRecord[];
  totalCount: number;
  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  onRefresh: () => void;
  onLoadMore: () => void;
  activeTab: DebtorFilterTab;
  onSelectTab: (tab: DebtorFilterTab) => void;
  searchQuery: string;
  onChangeSearch: (text: string) => void;
  priorityFilter: string;
  onChangePriorityFilter: (val: string) => void;
  minAmount: string;
  onChangeMinAmount: (val: string) => void;
  maxAmount: string;
  onChangeMaxAmount: (val: string) => void;
  sortBy: DebtorSortField;
  sortOrder: 'asc' | 'desc';
  onChangeSort: (field: DebtorSortField, order: 'asc' | 'desc') => void;
  onResetFilters: () => void;
  highlightedDebtorIds: number[];
  liveUpdateBanner: string | null;
  onDismissLiveBanner: () => void;
  onUpdatePriority: (debtorId: number, priority: DebtorPriority) => Promise<void>;
  onUpdateRemark: (debtorId: number, remarks: string) => Promise<void>;
  onOpenFollowUp: (debtor: DebtorRecord) => void;
  onOpenHistory: (debtor: DebtorRecord) => void;
  onOpenWhatsApp: (debtor: DebtorRecord) => void;
  onScroll?: (event: any) => void;
}

const PRIORITY_META: Record<DebtorPriority, { label: string; bg: string; color: string }> = {
  URGENT: { label: 'Urgent', bg: 'rgba(239, 68, 68, 0.14)', color: '#EF4444' },
  HIGH: { label: 'High', bg: 'rgba(249, 115, 22, 0.14)', color: '#F97316' },
  MEDIUM: { label: 'Medium', bg: 'rgba(245, 158, 11, 0.14)', color: '#F59E0B' },
  LOW: { label: 'Low', bg: 'rgba(113, 113, 122, 0.14)', color: '#A1A1AA' },
};

const PRIORITY_ORDER: DebtorPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const SORT_OPTIONS: { field: DebtorSortField; label: string }[] = [
  { field: 'debitAmount', label: 'Balance Amount' },
  { field: 'agingDays', label: 'Aging Days' },
  { field: 'nextFollowUpDate', label: 'Follow-Up Date' },
  { field: 'priority', label: 'Priority' },
  { field: 'partyName', label: 'Party Name' },
  { field: 'lastSyncDate', label: 'Last Synced' },
];

const getStatusBadge = (debtor: DebtorRecord) => {
  if (debtor.status === 'ADVANCE' || Number(debtor.debitAmount) < 0) {
    return { label: 'Advance Credit', bg: 'rgba(14, 165, 233, 0.14)', color: '#38BDF8' };
  }
  if (debtor.status === 'RECOVERED' || Number(debtor.debitAmount) === 0) {
    return { label: 'Recovered', bg: 'rgba(16, 185, 129, 0.14)', color: '#10B981' };
  }
  switch (debtor.status) {
    case 'PROMISED':
      return { label: 'Promised', bg: 'rgba(168, 85, 247, 0.15)', color: '#C084FC' };
    case 'DISPUTED':
      return { label: 'Disputed', bg: 'rgba(236, 72, 153, 0.15)', color: '#F472B6' };
    case 'PARTIAL_PAID':
      return { label: 'Partial Paid', bg: 'rgba(59, 130, 246, 0.15)', color: '#60A5FA' };
    case 'FOLLOW_UP':
      return { label: 'Follow-Up', bg: 'rgba(245, 158, 11, 0.14)', color: '#FBBF24' };
    default:
      return { label: 'Pending', bg: 'rgba(161, 161, 170, 0.14)', color: '#A1A1AA' };
  }
};

const getAgingColor = (days?: number | null) => {
  const d = Number(days || 0);
  if (d > 90) return '#EF4444';
  if (d > 60) return '#F97316';
  if (d > 30) return '#F59E0B';
  return '#10B981';
};

export const DebtorsRecoveryDirectoryView: React.FC<DebtorsRecoveryDirectoryViewProps> = ({
  headerNode,
  kpi,
  debtors,
  totalCount,
  isLoading,
  isRefreshing,
  isLoadingMore,
  hasMore,
  onRefresh,
  onLoadMore,
  activeTab,
  onSelectTab,
  searchQuery,
  onChangeSearch,
  priorityFilter,
  onChangePriorityFilter,
  minAmount,
  onChangeMinAmount,
  maxAmount,
  onChangeMaxAmount,
  sortBy,
  sortOrder,
  onChangeSort,
  onResetFilters,
  highlightedDebtorIds,
  liveUpdateBanner,
  onDismissLiveBanner,
  onUpdatePriority,
  onUpdateRemark,
  onOpenFollowUp,
  onOpenHistory,
  onOpenWhatsApp,
  onScroll,
}) => {
  const { theme } = useTheme();
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [priorityMenuDebtor, setPriorityMenuDebtor] = useState<DebtorRecord | null>(null);
  const [editingRemarkId, setEditingRemarkId] = useState<number | null>(null);
  const [remarkDraft, setRemarkDraft] = useState('');
  const [savingId, setSavingId] = useState<number | null>(null);

  const { translateY, panResponder, handleBackdropPress, backdropOpacity } =
    useBottomSheetDismiss({
      visible: filterSheetOpen,
      onClose: () => setFilterSheetOpen(false),
    });

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (priorityFilter) count++;
    if (minAmount.trim()) count++;
    if (maxAmount.trim()) count++;
    if (sortBy !== 'debitAmount' || sortOrder !== 'desc') count++;
    return count;
  }, [priorityFilter, minAmount, maxAmount, sortBy, sortOrder]);

  const filterTabs: { key: DebtorFilterTab; label: string; count?: number }[] = [
    { key: 'ALL', label: 'All', count: kpi?.allDebtorsCount ?? kpi?.totalDebtors },
    { key: 'DUE_TODAY', label: 'Due Today', count: kpi?.todayFollowUps },
    { key: 'OVERDUE', label: 'Overdue', count: kpi?.overdueFollowUps },
    { key: 'NO_DATE', label: 'No Date', count: kpi?.noDateFollowUps },
    { key: 'DISPUTED', label: 'Disputed', count: kpi?.disputedCount },
    { key: 'ADVANCE', label: 'Advance', count: kpi?.advanceCount },
  ];

  const handleSaveRemark = async (debtorId: number) => {
    setSavingId(debtorId);
    try {
      await onUpdateRemark(debtorId, remarkDraft);
      setEditingRemarkId(null);
    } finally {
      setSavingId(null);
    }
  };

  const renderHeader = () => (
    <View>
      {headerNode}

      {/* Live Socket Banner */}
      {!!liveUpdateBanner && (
        <View style={styles.liveBanner}>
          <View style={styles.liveDot} />
          <Text style={styles.liveBannerText} numberOfLines={2}>
            {liveUpdateBanner}
          </Text>
          <TouchableOpacity onPress={onDismissLiveBanner}>
            <Feather name="x" size={16} color="#10B981" />
          </TouchableOpacity>
        </View>
      )}

      {/* Horizontal Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
      >
        {filterTabs.map((t) => {
          const active = activeTab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => onSelectTab(t.key)}
              style={[
                styles.filterTabChip,
                {
                  backgroundColor: active ? Brand.orange : theme.card,
                  borderColor: active ? Brand.orange : theme.border,
                },
              ]}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.filterTabText,
                  { color: active ? '#ffffff' : theme.textSecondary },
                ]}
              >
                {t.label}
              </Text>
              {t.count !== undefined && (
                <View
                  style={[
                    styles.tabBadge,
                    {
                      backgroundColor: active
                        ? 'rgba(0,0,0,0.14)'
                        : theme.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabBadgeText,
                      { color: active ? '#ffffff' : theme.textMuted },
                    ]}
                  >
                    {t.count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Search + Filter/Sort Trigger */}
      <View style={styles.searchBarRow}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.inputBg, borderColor: theme.border },
          ]}
        >
          <Feather name="search" size={15} color={theme.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={onChangeSearch}
            placeholder="Search party name, mobile, remark..."
            placeholderTextColor={theme.textMuted}
            style={[styles.searchInput, { color: theme.text }]}
            returnKeyType="search"
          />
          {!!searchQuery && (
            <TouchableOpacity onPress={() => onChangeSearch('')}>
              <Feather name="x-circle" size={15} color={theme.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          onPress={() => setFilterSheetOpen(true)}
          style={[
            styles.filterBtn,
            {
              backgroundColor: activeFilterCount > 0 ? primaryAlpha(0.16) : theme.card,
              borderColor: activeFilterCount > 0 ? Brand.orange : theme.border,
            },
          ]}
          activeOpacity={0.75}
        >
          <Feather
            name="sliders"
            size={15}
            color={activeFilterCount > 0 ? Brand.orange : theme.text}
          />
          <Text
            style={[
              styles.filterBtnText,
              { color: activeFilterCount > 0 ? Brand.orange : theme.text },
            ]}
          >
            Filter
          </Text>
          {activeFilterCount > 0 && (
            <View style={styles.filterCountBadge}>
              <Text style={styles.filterCountText}>{activeFilterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Result Count Subheader */}
      <View style={styles.listHeaderMeta}>
        <Text style={[styles.listCountText, { color: theme.textMuted }]}>
          Showing {debtors.length} of {totalCount} accounts
        </Text>
        <Text style={[styles.sortMetaText, { color: theme.textMuted }]}>
          Sorted by {SORT_OPTIONS.find((s) => s.field === sortBy)?.label || sortBy} (
          {sortOrder.toUpperCase()})
        </Text>
      </View>
    </View>
  );

  const renderDebtorCard = ({ item, index }: { item: DebtorRecord; index: number }) => {
    const isHighlighted = highlightedDebtorIds.includes(item.id);
    const statusBadge = getStatusBadge(item);
    const pMeta = PRIORITY_META[item.priority] || PRIORITY_META.MEDIUM;
    const isAdvance = item.status === 'ADVANCE' || Number(item.debitAmount) < 0;
    const isRecovered = item.status === 'RECOVERED' || Number(item.debitAmount) === 0;
    const opening = Number(item.openingAmount || 0);
    const recovered = Number(item.totalRecovered || 0);
    const recoveryPct = opening > 0 ? Math.min(100, Math.round((recovered / opening) * 100)) : 0;
    const dateState = isDateTodayOrPast(item.nextFollowUpDate);
    const agingColor = getAgingColor(item.agingDays);
    const isEditingThisRemark = editingRemarkId === item.id;

    return (
      <View
        style={[
          styles.debtorCard,
          {
            backgroundColor: theme.card,
            borderColor: isHighlighted ? '#10B981' : theme.border,
            borderWidth: isHighlighted ? 1.5 : 1,
          },
        ]}
      >
        {/* Top Row: # + Party + Status & Aging */}
        <View style={styles.cardTopRow}>
          <View style={styles.partyTitleWrap}>
            <View style={styles.partyIndexRow}>
              <Text style={[styles.indexBadge, { color: theme.textMuted }]}>#{index + 1}</Text>
              {isHighlighted && (
                <View style={styles.liveChip}>
                  <Text style={styles.liveChipText}>LIVE UPDATE</Text>
                </View>
              )}
              {!!item.agingDays && Number(item.debitAmount) > 0 && (
                <View style={[styles.agingChip, { backgroundColor: `${agingColor}18` }]}>
                  <Text style={[styles.agingChipText, { color: agingColor }]}>
                    {item.agingDays}d{item.agingBucket ? ` · ${item.agingBucket}` : ''}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.partyName, { color: theme.text }]} numberOfLines={2}>
              {item.partyName}
            </Text>
            <Text style={[styles.companySub, { color: theme.textMuted }]} numberOfLines={1}>
              {item.companyName}
              {item.parentGroup ? ` · ${item.parentGroup}` : ''}
            </Text>
          </View>

          <View style={styles.rightBadgesCol}>
            <View style={[styles.statusBadge, { backgroundColor: statusBadge.bg }]}>
              <Text style={[styles.statusBadgeText, { color: statusBadge.color }]}>
                {statusBadge.label}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => setPriorityMenuDebtor(item)}
              style={[styles.priorityPill, { backgroundColor: pMeta.bg }]}
              activeOpacity={0.7}
            >
              <Text style={[styles.priorityText, { color: pMeta.color }]}>{pMeta.label}</Text>
              <Feather name="chevron-down" size={11} color={pMeta.color} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Financial Breakdown */}
        <View
          style={[
            styles.financeBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.financeGrid}>
            <View style={styles.financeCol}>
              <Text style={[styles.financeLabel, { color: theme.textMuted }]}>
                {isAdvance ? 'Advance Credit' : 'Daily Debt'}
              </Text>
              <Text
                style={[
                  styles.financeMainVal,
                  {
                    color: isAdvance
                      ? '#38BDF8'
                      : isRecovered
                        ? '#10B981'
                        : theme.text,
                  },
                ]}
              >
                {isAdvance
                  ? `${formatInrCurrency(Math.abs(item.debitAmount))} Cr`
                  : formatInrCurrency(item.debitAmount)}
              </Text>
            </View>

            <View style={styles.financeCol}>
              <Text style={[styles.financeLabel, { color: theme.textMuted }]}>Opening</Text>
              <Text style={[styles.financeSecVal, { color: theme.textSecondary }]}>
                {formatCompactInr(opening)}
              </Text>
            </View>

            <View style={styles.financeCol}>
              <Text style={[styles.financeLabel, { color: theme.textMuted }]}>Recovered</Text>
              <Text style={[styles.financeSecVal, { color: '#10B981' }]}>
                {formatCompactInr(recovered)}
              </Text>
            </View>
          </View>

          {!isAdvance && opening > 0 && (
            <View style={styles.progressWrap}>
              <View style={[styles.progressTrack, { backgroundColor: theme.border }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${recoveryPct}%`,
                      backgroundColor: recoveryPct >= 100 ? '#10B981' : Brand.orange,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.progressPct, { color: theme.textMuted }]}>
                {recoveryPct}%
              </Text>
            </View>
          )}
        </View>

        {/* Contact & Follow-up Schedule Row */}
        <View style={styles.metaRow}>
          <View style={styles.schedulePill}>
            <Feather
              name="calendar"
              size={12}
              color={
                dateState.isPast
                  ? '#EF4444'
                  : dateState.isToday
                    ? '#F59E0B'
                    : theme.textMuted
              }
            />
            <Text
              style={[
                styles.metaText,
                {
                  color: dateState.isPast
                    ? '#EF4444'
                    : dateState.isToday
                      ? '#F59E0B'
                      : theme.textSecondary,
                  fontWeight: dateState.isPast || dateState.isToday ? '700' : '500',
                },
              ]}
            >
              Next: {formatShortDate(item.nextFollowUpDate)}
              {dateState.isPast ? ' (Overdue)' : dateState.isToday ? ' (Today)' : ''}
            </Text>
          </View>

          {!!item.mobileNo && (
            <TouchableOpacity
              onPress={() => Linking.openURL(`tel:${item.mobileNo}`)}
              style={[styles.phonePill, { backgroundColor: theme.surface }]}
              activeOpacity={0.7}
            >
              <Feather name="phone" size={11} color="#10B981" />
              <Text style={[styles.phoneText, { color: theme.text }]}>{item.mobileNo}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Promised info */}
        {(item.promisedDate || Number(item.promisedAmount || 0) > 0) && (
          <View style={styles.promisedStrip}>
            <Feather name="check-square" size={12} color="#C084FC" />
            <Text style={styles.promisedText}>
              Promised {item.promisedAmount ? formatInrCurrency(item.promisedAmount) : ''}
              {item.promisedDate ? ` on ${formatShortDate(item.promisedDate)}` : ''}
            </Text>
          </View>
        )}

        {/* Last Follow-Up Remark */}
        {!!(item.followUps?.[0]?.remarks?.trim() || item.lastFollowUpRemark) && (
          <View style={[styles.remarkBox, { backgroundColor: theme.surface }]}>
            <Text style={[styles.remarkLabel, { color: theme.textMuted }]}>
              Last Follow-Up{item.lastFollowUpBy ? ` (${item.lastFollowUpBy})` : ''}:
            </Text>
            <Text style={[styles.remarkBody, { color: theme.textSecondary }]} numberOfLines={2}>
              {item.followUps?.[0]?.remarks?.trim() || item.lastFollowUpRemark}
            </Text>
          </View>
        )}

        {/* Inline Remark Viewer / Editor */}
        {isEditingThisRemark ? (
          <View style={[styles.inlineEditBox, { borderColor: Brand.orange }]}>
            <TextInput
              value={remarkDraft}
              onChangeText={setRemarkDraft}
              placeholder="Enter ledger remark..."
              placeholderTextColor={theme.textMuted}
              multiline
              style={[styles.inlineEditInput, { color: theme.text }]}
            />
            <View style={styles.inlineEditActions}>
              <TouchableOpacity
                onPress={() => setEditingRemarkId(null)}
                style={[styles.smallBtn, { backgroundColor: theme.surface }]}
              >
                <Text style={{ fontSize: 12, color: theme.textSecondary, fontWeight: '600' }}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleSaveRemark(item.id)}
                disabled={savingId === item.id}
                style={[styles.smallBtn, { backgroundColor: Brand.orange }]}
              >
                {savingId === item.id ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={{ fontSize: 12, color: '#ffffff', fontWeight: '700' }}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          !!item.remarks && (
            <TouchableOpacity
              onPress={() => {
                setEditingRemarkId(item.id);
                setRemarkDraft(item.remarks || '');
              }}
              activeOpacity={0.75}
              style={styles.noteRow}
            >
              <Feather name="file-text" size={12} color={Brand.orange} />
              <Text style={[styles.noteText, { color: theme.textMuted }]} numberOfLines={2}>
                Note: {item.remarks}
              </Text>
            </TouchableOpacity>
          )
        )}

        {/* Actions Bar (NO drill-down) */}
        <View style={[styles.actionsRow, { borderTopColor: theme.border }]}>
          <TouchableOpacity
            onPress={() => onOpenFollowUp(item)}
            style={[styles.primaryActionBtn, { backgroundColor: Brand.orange }]}
            activeOpacity={0.8}
          >
            <Feather name="phone-call" size={13} color="#ffffff" />
            <Text style={styles.primaryActionText}>Follow-Up</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onOpenWhatsApp(item)}
            style={[styles.waActionBtn]}
            activeOpacity={0.8}
          >
            <Feather name="message-circle" size={13} color="#25D366" />
            <Text style={styles.waActionText}>WhatsApp</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onOpenHistory(item)}
            style={[styles.ghostActionBtn, { backgroundColor: theme.surface }]}
            activeOpacity={0.75}
          >
            <Feather name="clock" size={13} color={theme.textSecondary} />
            <Text style={[styles.ghostActionText, { color: theme.textSecondary }]}>History</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setEditingRemarkId(isEditingThisRemark ? null : item.id);
              setRemarkDraft(item.remarks || '');
            }}
            style={[styles.iconActionBtn, { backgroundColor: theme.surface }]}
            activeOpacity={0.75}
          >
            <Feather name="edit-2" size={13} color={theme.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderFooter = () => {
    if (isLoadingMore) {
      return (
        <View style={styles.footerLoader}>
          <ActivityIndicator size="small" color={Brand.orange} />
          <Text style={[styles.footerText, { color: theme.textMuted }]}>
            Loading more accounts...
          </Text>
        </View>
      );
    }
    if (hasMore && debtors.length > 0) {
      return (
        <TouchableOpacity
          onPress={onLoadMore}
          style={[styles.loadMoreBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Text style={[styles.loadMoreText, { color: Brand.orange }]}>Load Next Page</Text>
        </TouchableOpacity>
      );
    }
    return <View style={{ height: 110 }} />;
  };

  const renderEmpty = () => {
    if (isLoading) {
      return (
        <View style={styles.emptyBox}>
          <ActivityIndicator size="large" color={Brand.orange} />
          <Text style={[styles.emptyTitle, { color: theme.textMuted }]}>
            Loading Debtors Directory...
          </Text>
        </View>
      );
    }
    return (
      <View style={styles.emptyBox}>
        <Feather name="inbox" size={38} color={theme.textMuted} />
        <Text style={[styles.emptyTitle, { color: theme.text }]}>No Debtors Found</Text>
        <Text style={[styles.emptySub, { color: theme.textMuted }]}>
          Try adjusting search terms, amount filters, or sync Tally ledgers.
        </Text>
      </View>
    );
  };

  return (
    <>
      <FlatList
        data={debtors}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderDebtorCard}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.listContent}
        onEndReachedThreshold={0.35}
        onEndReached={() => {
          if (hasMore && !isLoadingMore && !isLoading) {
            onLoadMore();
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      />

      {/* Inline Priority Picker Modal */}
      <Modal
        visible={!!priorityMenuDebtor}
        transparent
        animationType="fade"
        onRequestClose={() => setPriorityMenuDebtor(null)}
      >
        <TouchableWithoutFeedback onPress={() => setPriorityMenuDebtor(null)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.priorityModalCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.priorityModalTitle, { color: theme.text }]}>
                  Set Priority — {priorityMenuDebtor?.partyName}
                </Text>
                {PRIORITY_ORDER.map((p) => {
                  const meta = PRIORITY_META[p];
                  const selected = priorityMenuDebtor?.priority === p;
                  return (
                    <TouchableOpacity
                      key={p}
                      onPress={async () => {
                        const target = priorityMenuDebtor;
                        setPriorityMenuDebtor(null);
                        if (target) await onUpdatePriority(target.id, p);
                      }}
                      style={[
                        styles.priorityChoiceRow,
                        {
                          backgroundColor: selected ? meta.bg : 'transparent',
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <View style={[styles.priorityDot, { backgroundColor: meta.color }]} />
                      <Text style={[styles.priorityChoiceText, { color: theme.text }]}>
                        {meta.label} Priority
                      </Text>
                      {selected && <Feather name="check" size={16} color={meta.color} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Filter & Sort Bottom Sheet */}
      <Modal
        visible={filterSheetOpen}
        transparent
        animationType="none"
        onRequestClose={() => setFilterSheetOpen(false)}
      >
        <View style={styles.sheetOverlay}>
          <TouchableWithoutFeedback onPress={handleBackdropPress}>
            <Animated.View style={[StyleSheet.absoluteFill, styles.sheetBackdrop, { opacity: backdropOpacity }]} />
          </TouchableWithoutFeedback>

          <Animated.View
            style={[
              styles.sheetCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                transform: [{ translateY }],
              },
            ]}
          >
            <View {...panResponder.panHandlers} style={styles.sheetHandleArea}>
              <View style={[styles.sheetHandle, { backgroundColor: theme.border }]} />
              <View style={styles.sheetHeaderRow}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>
                  Filter & Sort Debtors
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    onResetFilters();
                    setFilterSheetOpen(false);
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#EF4444' }}>
                    Reset All
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              {/* Priority */}
              <Text style={[styles.sheetSectionLabel, { color: theme.textMuted }]}>
                Priority Filter
              </Text>
              <View style={styles.chipWrap}>
                {['', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'].map((p) => {
                  const active = priorityFilter === p;
                  return (
                    <TouchableOpacity
                      key={p || 'ALL'}
                      onPress={() => onChangePriorityFilter(p)}
                      style={[
                        styles.sheetChip,
                        {
                          backgroundColor: active ? Brand.orange : theme.card,
                          borderColor: active ? Brand.orange : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: active ? '#ffffff' : theme.textSecondary,
                        }}
                      >
                        {p || 'All Priorities'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Amount Range */}
              <Text style={[styles.sheetSectionLabel, { color: theme.textMuted, marginTop: 16 }]}>
                Balance Amount Range (₹)
              </Text>
              <View style={styles.amountRow}>
                <TextInput
                  value={minAmount}
                  onChangeText={onChangeMinAmount}
                  placeholder="Min ₹"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
                  style={[
                    styles.amountInput,
                    { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
                  ]}
                />
                <Text style={{ color: theme.textMuted }}>—</Text>
                <TextInput
                  value={maxAmount}
                  onChangeText={onChangeMaxAmount}
                  placeholder="Max ₹"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
                  style={[
                    styles.amountInput,
                    { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
                  ]}
                />
              </View>

              {/* Sort Column & Order */}
              <Text style={[styles.sheetSectionLabel, { color: theme.textMuted, marginTop: 16 }]}>
                Sort By
              </Text>
              <View style={styles.chipWrap}>
                {SORT_OPTIONS.map((opt) => {
                  const active = sortBy === opt.field;
                  return (
                    <TouchableOpacity
                      key={opt.field}
                      onPress={() => onChangeSort(opt.field, sortOrder)}
                      style={[
                        styles.sheetChip,
                        {
                          backgroundColor: active ? Brand.orange : theme.card,
                          borderColor: active ? Brand.orange : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: active ? '#ffffff' : theme.textSecondary,
                        }}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={[styles.sortDirRow, { marginTop: 12 }]}>
                {(['desc', 'asc'] as const).map((dir) => {
                  const active = sortOrder === dir;
                  return (
                    <TouchableOpacity
                      key={dir}
                      onPress={() => onChangeSort(sortBy, dir)}
                      style={[
                        styles.dirBtn,
                        {
                          backgroundColor: active ? primaryAlpha(0.16) : theme.card,
                          borderColor: active ? Brand.orange : theme.border,
                        },
                      ]}
                    >
                      <Feather
                        name={dir === 'desc' ? 'arrow-down' : 'arrow-up'}
                        size={14}
                        color={active ? Brand.orange : theme.textSecondary}
                      />
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: active ? Brand.orange : theme.textSecondary,
                        }}
                      >
                        {dir === 'desc' ? 'Highest / Latest First' : 'Lowest / Oldest First'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <TouchableOpacity
              onPress={() => setFilterSheetOpen(false)}
              style={[styles.applySheetBtn, { backgroundColor: Brand.orange }]}
            >
              <Text style={styles.applySheetText}>Apply Filters</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: 24,
  },
  liveBanner: {
    marginHorizontal: 14,
    marginTop: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  liveBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
  },
  tabsRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 7,
  },
  filterTabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tabBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  filterCountBadge: {
    backgroundColor: Brand.orange,
    width: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
  },
  listHeaderMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 9,
    paddingBottom: 6,
  },
  listCountText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  sortMetaText: {
    fontSize: 11,
  },
  debtorCard: {
    marginHorizontal: 14,
    marginBottom: 10,
    borderRadius: 16,
    padding: 13,
    gap: 9,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.08,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
      },
      android: { elevation: 2 },
    }),
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  partyTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  partyIndexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
    flexWrap: 'wrap',
  },
  indexBadge: {
    fontSize: 11,
    fontWeight: '800',
  },
  liveChip: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  liveChipText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#10B981',
  },
  agingChip: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  agingChipText: {
    fontSize: 10,
    fontWeight: '700',
  },
  partyName: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  companySub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  rightBadgesCol: {
    alignItems: 'flex-end',
    gap: 5,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  priorityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  priorityText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  financeBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  financeGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  financeCol: {
    flex: 1,
  },
  financeLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  financeMainVal: {
    fontSize: 15,
    fontWeight: '900',
    marginTop: 2,
  },
  financeSecVal: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressPct: {
    fontSize: 10.5,
    fontWeight: '700',
    width: 34,
    textAlign: 'right',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  schedulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 11.5,
  },
  phonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  phoneText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  promisedStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(168, 85, 247, 0.1)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  promisedText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#C084FC',
  },
  remarkBox: {
    borderRadius: 10,
    padding: 8,
    gap: 2,
  },
  remarkLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  remarkBody: {
    fontSize: 12,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noteText: {
    fontSize: 11.5,
    flex: 1,
  },
  inlineEditBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 8,
    gap: 8,
  },
  inlineEditInput: {
    fontSize: 12.5,
    minHeight: 44,
    textAlignVertical: 'top',
  },
  inlineEditActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  smallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  primaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 34,
    borderRadius: 10,
  },
  primaryActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  waActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: 'rgba(37, 211, 102, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(37, 211, 102, 0.3)',
  },
  waActionText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#25D366',
  },
  ghostActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  ghostActionText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  iconActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 18,
    paddingBottom: 90,
  },
  footerText: {
    fontSize: 12,
  },
  loadMoreBtn: {
    marginHorizontal: 14,
    marginBottom: 90,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  loadMoreText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    paddingHorizontal: 28,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  priorityModalCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  priorityModalTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  priorityChoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  priorityDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  priorityChoiceText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheetCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  sheetHandleArea: {
    paddingTop: 10,
    paddingBottom: 12,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  sheetSectionLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sheetChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  amountInput: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  sortDirRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dirBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  applySheetBtn: {
    marginTop: 16,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applySheetText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
});
