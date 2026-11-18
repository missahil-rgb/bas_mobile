// Breadcrumb: bas_mobile/src/components/staff/opportunities/OpportunityClosedDealsView.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import {
  CrmOpportunity,
  crmOpportunityService,
} from '../../../services/crmOpportunityService';

interface OpportunityClosedDealsViewProps {
  opportunities: CrmOpportunity[];
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
  onViewDetails: (opp: CrmOpportunity) => void;
  onViewHistory: (opp: CrmOpportunity) => void;
}

export const OpportunityClosedDealsView: React.FC<OpportunityClosedDealsViewProps> = ({
  opportunities,
  page,
  limit,
  onPageChange,
  onViewDetails,
  onViewHistory,
}) => {
  const { isDark } = useTheme();

  const totalClosed = opportunities.length;
  const totalPages = Math.max(1, Math.ceil(totalClosed / limit));
  const paginatedDeals = opportunities.slice((page - 1) * limit, page * limit);

  if (totalClosed === 0) {
    return (
      <View style={styles.emptyContainer}>
        <View
          style={[
            styles.emptyIconCircle,
            { backgroundColor: isDark ? '#141419' : '#f1f5f9' },
          ]}
        >
          <Feather
            name="list"
            size={24}
            color={isDark ? '#737373' : '#94a3b8'}
          />
        </View>
        <Text
          style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}
        >
          No closed deals found
        </Text>
        <Text
          style={[styles.emptySubtitle, { color: isDark ? '#737373' : '#94a3b8' }]}
        >
          There are no won or lost opportunities assigned to you.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {paginatedDeals.map((opp, index) => {
        const serialNo = (page - 1) * limit + index + 1;
        const dealIdStr =
          opp.displayId || `#${opp.id.substring(0, 8).toUpperCase()}`;

        const clientName =
          opp.client?.companyName ||
          (opp.client
            ? `${opp.client.firstName || ''} ${opp.client.lastName || ''}`.trim()
            : '') ||
          opp.account?.name ||
          opp.lead?.companyName ||
          opp.lead?.name ||
          (opp as any).clientName ||
          '-';

        const closedDateStr = opp.updatedAt || opp.createdAt;
        const formattedClosedDate = closedDateStr
          ? new Date(closedDateStr).toLocaleDateString('en-GB')
          : '-';

        const isWon = opp.status === 'WON';

        return (
          <TouchableOpacity
            key={opp.id}
            style={[
              styles.card,
              {
                backgroundColor: isDark ? '#141419' : '#ffffff',
                borderColor: isDark ? '#262633' : '#e2e8f0',
              },
            ]}
            onPress={() => onViewDetails(opp)}
            activeOpacity={0.8}
          >
            {/* Top Meta Row */}
            <View style={styles.topMetaRow}>
              <View style={styles.metaLeft}>
                <View
                  style={[
                    styles.serialBadge,
                    { backgroundColor: isDark ? '#262633' : '#f1f5f9' },
                  ]}
                >
                  <Text
                    style={[
                      styles.serialText,
                      { color: isDark ? '#a1a1aa' : '#64748b' },
                    ]}
                  >
                    #{serialNo}
                  </Text>
                </View>

                <View
                  style={[
                    styles.dealIdBadge,
                    { backgroundColor: isDark ? '#1c1c24' : '#f8fafc' },
                  ]}
                >
                  <Text
                    style={[
                      styles.dealIdText,
                      { color: isDark ? '#a5b4fc' : '#6366f1' },
                    ]}
                  >
                    {dealIdStr}
                  </Text>
                </View>
              </View>

              {/* Status Badge: WON (emerald) or LOST (red) */}
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: isWon
                      ? 'rgba(16, 185, 129, 0.12)'
                      : 'rgba(239, 68, 68, 0.12)',
                    borderColor: isWon
                      ? 'rgba(16, 185, 129, 0.3)'
                      : 'rgba(239, 68, 68, 0.3)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    { color: isWon ? '#10b981' : '#ef4444' },
                  ]}
                >
                  {opp.status}
                </Text>
              </View>
            </View>

            {/* Title & Closed Date */}
            <Text
              style={[styles.dealTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}
              numberOfLines={2}
            >
              {opp.title}
            </Text>

            <View style={styles.clientRow}>
              <Feather
                name="briefcase"
                size={12}
                color={isDark ? '#a1a1aa' : '#64748b'}
              />
              <Text
                style={[
                  styles.clientText,
                  { color: isDark ? '#a1a1aa' : '#64748b' },
                ]}
                numberOfLines={1}
              >
                {clientName}
              </Text>
            </View>

            {/* Bottom Row: Amount + Closed Date + History Button */}
            <View
              style={[
                styles.bottomRow,
                { borderTopColor: isDark ? '#262633' : '#f1f5f9' },
              ]}
            >
              <View style={styles.amountWrap}>
                <Text
                  style={[
                    styles.amountText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {crmOpportunityService.formatCurrency(opp.amount)}
                </Text>
                <View style={styles.dateWrap}>
                  <Feather
                    name="calendar"
                    size={11}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                  <Text
                    style={[
                      styles.dateText,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Closed: {formattedClosedDate}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.historyBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(99, 102, 241, 0.15)'
                      : '#eef2ff',
                    borderColor: isDark
                      ? 'rgba(99, 102, 241, 0.3)'
                      : '#c7d2fe',
                  },
                ]}
                onPress={() => onViewHistory(opp)}
                activeOpacity={0.7}
              >
                <Feather name="clock" size={13} color="#6366f1" />
                <Text style={styles.historyBtnText}>History</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        );
      })}

      {/* Pagination Controls */}
      <View
        style={[
          styles.paginationBar,
          {
            backgroundColor: isDark ? '#141419' : '#ffffff',
            borderColor: isDark ? '#262633' : '#e2e8f0',
          },
        ]}
      >
        <Text
          style={[styles.paginationInfo, { color: isDark ? '#737373' : '#64748b' }]}
        >
          Showing {(page - 1) * limit + 1} to{' '}
          {Math.min(page * limit, totalClosed)} of {totalClosed}
        </Text>

        <View style={styles.pageButtonsRow}>
          <TouchableOpacity
            style={[
              styles.navPageBtn,
              {
                backgroundColor: isDark ? '#1c1c24' : '#f1f5f9',
                borderColor: isDark ? '#262633' : '#e2e8f0',
                opacity: page === 1 ? 0.4 : 1,
              },
            ]}
            disabled={page === 1}
            onPress={() => onPageChange(page - 1)}
          >
            <Feather
              name="chevron-left"
              size={14}
              color={isDark ? '#ffffff' : '#0f172a'}
            />
          </TouchableOpacity>

          <View
            style={[
              styles.pageIndicator,
              {
                backgroundColor: isDark ? '#262633' : '#f1f5f9',
                borderColor: isDark ? '#3b3b4f' : '#e2e8f0',
              },
            ]}
          >
            <Text
              style={[
                styles.pageIndicatorText,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Page {page} of {totalPages}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.navPageBtn,
              {
                backgroundColor: isDark ? '#1c1c24' : '#f1f5f9',
                borderColor: isDark ? '#262633' : '#e2e8f0',
                opacity: page >= totalPages ? 0.4 : 1,
              },
            ]}
            disabled={page >= totalPages}
            onPress={() => onPageChange(page + 1)}
          >
            <Feather
              name="chevron-right"
              size={14}
              color={isDark ? '#ffffff' : '#0f172a'}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 50,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  serialBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 5,
  },
  serialText: {
    fontSize: 10,
    fontWeight: '700',
  },
  dealIdBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 5,
  },
  dealIdText: {
    fontSize: 10,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  dealTitle: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 18,
    marginBottom: 4,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  clientText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  amountWrap: {
    gap: 3,
  },
  amountText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  dateWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 7,
    borderWidth: 1,
  },
  historyBtnText: {
    color: '#6366f1',
    fontSize: 11.5,
    fontWeight: '700',
  },
  paginationBar: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 6,
  },
  paginationInfo: {
    fontSize: 11,
    fontWeight: '500',
  },
  pageButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navPageBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageIndicator: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  pageIndicatorText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
