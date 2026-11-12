// Breadcrumb: bas_mobile/src/components/staff/challan/ChallanList.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { TaxChallan } from './challanService';
import { TYPE_CONFIG } from './challanConstants';

interface ChallanListProps {
  challans: TaxChallan[];
  isLoading: boolean;
  onView: (item: TaxChallan) => void;
  onEdit: (item: TaxChallan) => void;
  onDelete: (item: TaxChallan) => void;
  canEdit: boolean;
  canDelete: boolean;
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  totalCount: number;
}

export const ChallanList: React.FC<ChallanListProps> = ({
  challans,
  isLoading,
  onView,
  onEdit,
  onDelete,
  canEdit,
  canDelete,
  page,
  totalPages,
  onPageChange,
  totalCount,
}) => {
  const { theme, isDark } = useTheme();

  const safeList = Array.isArray(challans) ? challans : [];

  const getClientDisplayName = (item: TaxChallan) => {
    const c = item.client;
    if (c) {
      const person = `${c.firstName || ''} ${c.lastName || ''}`.trim();
      if (item.firmName) return item.firmName;
      if (c.companyName) return c.companyName;
      if (person) return person;
    }
    return item.firmName || 'Tax Challan';
  };

  const formatDateShort = (isoStr?: string) => {
    if (!isoStr) return 'N/A';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return isoStr;
    }
  };

  const formatAmount = (num?: number) => {
    if (num === undefined || num === null) return '₹0';
    return `₹${Math.round(num).toLocaleString('en-IN')}`;
  };

  return (
    <View style={styles.container}>
      {/* Loading State when list is empty */}
      {isLoading && safeList.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="small" color={Brand.orange} />
          <Text style={[styles.loadingText, { color: theme.textMuted }]}>
            Loading challans...
          </Text>
        </View>
      ) : safeList.length === 0 ? (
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
          <View style={styles.emptyIconCircle}>
            <Feather name="file-text" size={26} color={theme.textMuted} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            No Challans Found
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
            Try adjusting your search or filters, or create a new tax entry.
          </Text>
        </View>
      ) : (
        /* Challans List */
        <View style={styles.cardsList}>
          {safeList.map((item) => {
            const clientName = getClientDisplayName(item);
            const typeConfig = TYPE_CONFIG[item.challanType] || {
              label: item.challanType || 'General',
              color: '#0284c7',
              bgColor: 'rgba(2, 132, 199, 0.1)',
              borderColor: 'rgba(2, 132, 199, 0.25)',
            };

            const isPaid = item.balance === 0;
            const isDue = item.balance > 0;
            const balanceColor = isPaid
              ? '#10b981'
              : isDue
              ? '#ea580c'
              : '#ef4444';

            const stripeColor = isPaid
              ? '#10b981'
              : isDue
              ? '#ea580c'
              : '#ef4444';

            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                activeOpacity={0.85}
                onPress={() => onView(item)}
              >
                {/* Left accent indicator stripe */}
                <View
                  style={[styles.leftStripe, { backgroundColor: stripeColor }]}
                />

                <View style={styles.cardContent}>
                  {/* Card Header */}
                  <View style={styles.cardHeader}>
                    <View style={styles.titleCol}>
                      <Text
                        style={[styles.clientNameText, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {clientName}
                      </Text>
                      {item.fileNo ? (
                        <Text
                          style={[
                            styles.fileNoText,
                            { color: theme.textMuted },
                          ]}
                          numberOfLines={1}
                        >
                          File No: {item.fileNo}
                        </Text>
                      ) : null}
                    </View>

                    {/* Badges: Tax Period & Type */}
                    <View style={styles.headerBadges}>
                      <View
                        style={[
                          styles.typeBadge,
                          {
                            backgroundColor: typeConfig.bgColor,
                            borderColor: typeConfig.borderColor,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.typeBadgeText,
                            { color: typeConfig.color },
                          ]}
                        >
                          {typeConfig.label}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.periodBadge,
                          {
                            backgroundColor: isDark ? '#222222' : '#f1f5f9',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.periodBadgeText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {item.taxMonth?.substring(0, 3)}{' '}
                          {String(item.taxYear).slice(-2)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* 3-Column Micro Metrics: Received | Paid | Balance */}
                  <View
                    style={[
                      styles.metricsBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    {/* Received */}
                    <View style={styles.metricCell}>
                      <Text
                        style={[
                          styles.metricCellLabel,
                          { color: theme.textMuted },
                        ]}
                      >
                        RECEIVED
                      </Text>
                      <Text
                        style={[
                          styles.metricCellValue,
                          { color: theme.text },
                        ]}
                        numberOfLines={1}
                      >
                        {formatAmount(item.amountReceived)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.cellDivider,
                        { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                      ]}
                    />

                    {/* Paid */}
                    <View style={styles.metricCell}>
                      <Text
                        style={[
                          styles.metricCellLabel,
                          { color: theme.textMuted },
                        ]}
                      >
                        PAID (GOVT)
                      </Text>
                      <Text
                        style={[
                          styles.metricCellValue,
                          { color: '#0284c7' },
                        ]}
                        numberOfLines={1}
                      >
                        {formatAmount(item.challanAmount)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.cellDivider,
                        { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                      ]}
                    />

                    {/* Balance */}
                    <View style={styles.metricCell}>
                      <Text
                        style={[
                          styles.metricCellLabel,
                          { color: balanceColor },
                        ]}
                      >
                        {isPaid ? 'PAID' : 'BALANCE'}
                      </Text>
                      <Text
                        style={[
                          styles.metricCellValue,
                          { color: balanceColor },
                        ]}
                        numberOfLines={1}
                      >
                        {formatAmount(item.balance)}
                      </Text>
                    </View>
                  </View>

                  {/* Footer Meta Row: Date, Mode & Actions */}
                  <View
                    style={[
                      styles.footerRow,
                      {
                        borderTopColor: isDark ? '#222222' : '#f1f5f9',
                      },
                    ]}
                  >
                    <View style={styles.footerMetaWrap}>
                      <View style={styles.metaItem}>
                        <Feather
                          name="calendar"
                          size={11}
                          color={theme.textMuted}
                        />
                        <Text
                          style={[
                            styles.metaItemText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {formatDateShort(item.receivedDate)}
                        </Text>
                      </View>

                      {item.paymentMode ? (
                        <View style={styles.metaItem}>
                          <Feather
                            name="credit-card"
                            size={11}
                            color={theme.textMuted}
                          />
                          <Text
                            style={[
                              styles.metaItemText,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {item.paymentMode}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    {/* Actions */}
                    <View style={styles.actionsRow}>
                      <TouchableOpacity
                        style={[
                          styles.actionIconBtn,
                          { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                        ]}
                        activeOpacity={0.7}
                        onPress={() => onView(item)}
                      >
                        <Feather name="eye" size={12} color={theme.textSecondary} />
                      </TouchableOpacity>

                      {canEdit && (
                        <TouchableOpacity
                          style={[
                            styles.actionIconBtn,
                            { backgroundColor: 'rgba(2, 132, 199, 0.1)' },
                          ]}
                          activeOpacity={0.7}
                          onPress={() => onEdit(item)}
                        >
                          <Feather name="edit-2" size={12} color="#0284c7" />
                        </TouchableOpacity>
                      )}

                      {canDelete && (
                        <TouchableOpacity
                          style={[
                            styles.actionIconBtn,
                            { backgroundColor: 'rgba(239, 68, 68, 0.1)' },
                          ]}
                          activeOpacity={0.7}
                          onPress={() => onDelete(item)}
                        >
                          <Feather name="trash-2" size={12} color="#ef4444" />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <View
              style={[
                styles.paginationBar,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.pageBtn,
                  {
                    opacity: page <= 1 ? 0.4 : 1,
                    backgroundColor: isDark ? '#222222' : '#f1f5f9',
                  },
                ]}
                disabled={page <= 1}
                onPress={() => onPageChange(page - 1)}
              >
                <Feather
                  name="chevron-left"
                  size={14}
                  color={page <= 1 ? theme.textMuted : theme.text}
                />
                <Text
                  style={[
                    styles.pageBtnText,
                    { color: page <= 1 ? theme.textMuted : theme.text },
                  ]}
                >
                  Prev
                </Text>
              </TouchableOpacity>

              <Text style={[styles.pageInfoText, { color: theme.textSecondary }]}>
                Page <Text style={{ fontWeight: '800', color: theme.text }}>{page}</Text> of{' '}
                <Text style={{ fontWeight: '800', color: theme.text }}>{totalPages}</Text>
              </Text>

              <TouchableOpacity
                style={[
                  styles.pageBtn,
                  {
                    opacity: page >= totalPages ? 0.4 : 1,
                    backgroundColor: isDark ? '#222222' : '#f1f5f9',
                  },
                ]}
                disabled={page >= totalPages}
                onPress={() => onPageChange(page + 1)}
              >
                <Text
                  style={[
                    styles.pageBtnText,
                    {
                      color:
                        page >= totalPages ? theme.textMuted : theme.text,
                    },
                  ]}
                >
                  Next
                </Text>
                <Feather
                  name="chevron-right"
                  size={14}
                  color={
                    page >= totalPages ? theme.textMuted : theme.text
                  }
                />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 40,
  },
  centerBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(100, 116, 139, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
    maxWidth: 240,
  },
  cardsList: {
    gap: 10,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  leftStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  cardContent: {
    padding: 12,
    paddingLeft: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 10,
  },
  titleCol: {
    flex: 1,
  },
  clientNameText: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 18,
  },
  fileNoText: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 2,
  },
  headerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  typeBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  periodBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  periodBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metricsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    marginBottom: 10,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
  },
  metricCellLabel: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  metricCellValue: {
    fontSize: 12,
    fontWeight: '900',
  },
  cellDivider: {
    width: 1,
    height: 20,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
  },
  footerMetaWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
    flex: 1,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaItemText: {
    fontSize: 10,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paginationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 6,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pageBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  pageInfoText: {
    fontSize: 11,
  },
});

