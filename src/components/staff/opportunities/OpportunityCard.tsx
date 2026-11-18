// Breadcrumb: bas_mobile/src/components/staff/opportunities/OpportunityCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  CrmOpportunity,
  crmOpportunityService,
} from '../../../services/crmOpportunityService';

interface OpportunityCardProps {
  opportunity: CrmOpportunity;
  index: number;
  onPress: () => void;
  onViewHistory?: () => void;
}

export const OpportunityCard: React.FC<OpportunityCardProps> = ({
  opportunity,
  index,
  onPress,
  onViewHistory,
}) => {
  const { isDark } = useTheme();

  const statusTheme = crmOpportunityService.getStatusTheme(opportunity.status);
  const formattedAmount = crmOpportunityService.formatCurrency(opportunity.amount);

  const clientName =
    opportunity.client?.companyName ||
    (opportunity.client
      ? `${opportunity.client.firstName || ''} ${opportunity.client.lastName || ''}`.trim()
      : '') ||
    opportunity.account?.name ||
    opportunity.lead?.companyName ||
    opportunity.lead?.name ||
    '';

  const dateToDisplay =
    opportunity.status === 'OPEN'
      ? opportunity.expectedCloseDate
      : opportunity.updatedAt || opportunity.createdAt;

  const formattedDate = dateToDisplay
    ? new Date(dateToDisplay).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : null;

  const dealIdStr =
    opportunity.displayId ||
    `#${opportunity.id.substring(0, 8).toUpperCase()}`;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* Tappable Card Body */}
      <TouchableOpacity activeOpacity={0.75} onPress={onPress}>
        {/* Top Meta Row */}
        <View style={styles.topMetaRow}>
          <View style={styles.leftMeta}>
            {/* S.No Badge */}
            <View
              style={[
                styles.indexBadge,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <Text
                style={[
                  styles.indexText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                #{index + 1}
              </Text>
            </View>

            {/* Deal ID */}
            <View
              style={[
                styles.dealIdBadge,
                { backgroundColor: isDark ? '#1f1f23' : '#f8fafc' },
              ]}
            >
              <Text
                style={[
                  styles.dealIdText,
                  { color: isDark ? '#a1a1aa' : '#64748b' },
                ]}
              >
                {dealIdStr}
              </Text>
            </View>

            {/* Pipeline Stage Badge */}
            <View
              style={[
                styles.stageBadge,
                {
                  backgroundColor: isDark
                    ? 'rgba(99, 102, 241, 0.15)'
                    : '#eef2ff',
                  borderColor: isDark
                    ? 'rgba(99, 102, 241, 0.3)'
                    : '#c7d2fe',
                },
              ]}
            >
              <Feather
                name="layers"
                size={10}
                color="#6366f1"
                style={{ marginRight: 3 }}
              />
              <Text style={styles.stageBadgeText} numberOfLines={1}>
                {opportunity.stage?.name || 'In Pipeline'}
              </Text>
            </View>
          </View>

          {/* Status Badge */}
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: statusTheme.bg,
                borderColor: statusTheme.border,
              },
            ]}
          >
            <Text style={[styles.statusBadgeText, { color: statusTheme.color }]}>
              {statusTheme.label}
            </Text>
          </View>
        </View>

        {/* Deal Title */}
        <Text
          style={[styles.dealTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}
          numberOfLines={2}
        >
          {opportunity.title}
        </Text>

        {/* Client / Company Name */}
        {clientName ? (
          <View style={styles.clientRow}>
            <Feather name="briefcase" size={12} color={Brand.orange} />
            <Text
              style={[
                styles.clientText,
                { color: isDark ? '#a3a3a3' : '#475569' },
              ]}
              numberOfLines={1}
            >
              {clientName}
            </Text>
            {opportunity.clientType ? (
              <View
                style={[
                  styles.clientTypeChip,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              >
                <Text
                  style={[
                    styles.clientTypeText,
                    { color: isDark ? '#d4d4d4' : '#64748b' },
                  ]}
                >
                  {opportunity.clientType}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Financials & Date Row */}
        <View
          style={[
            styles.financialsRow,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
              borderColor: isDark ? '#262626' : '#f1f5f9',
            },
          ]}
        >
          <View style={styles.amountCol}>
            <Text
              style={[
                styles.amountLabel,
                { color: isDark ? '#737373' : '#64748b' },
              ]}
            >
              DEAL VALUE
            </Text>
            <Text
              style={[
                styles.amountVal,
                { color: isDark ? '#38bdf8' : '#0284c7' },
              ]}
            >
              {formattedAmount}
            </Text>
          </View>

          {formattedDate && (
            <View style={styles.dateCol}>
              <Text
                style={[
                  styles.amountLabel,
                  { color: isDark ? '#737373' : '#64748b' },
                ]}
              >
                {opportunity.status === 'OPEN' ? 'TARGET CLOSE' : 'CLOSED ON'}
              </Text>
              <View style={styles.dateValRow}>
                <Feather
                  name="calendar"
                  size={11}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
                <Text
                  style={[
                    styles.dateValText,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  {formattedDate}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Lost Reason if deal lost */}
        {opportunity.status === 'LOST' &&
          (opportunity.lostReason?.name || opportunity.remarks) && (
            <View
              style={[
                styles.lostReasonBanner,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.1)'
                    : '#fef2f2',
                },
              ]}
            >
              <Feather
                name="info"
                size={12}
                color="#ef4444"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.lostReasonText} numberOfLines={1}>
                Reason: {opportunity.lostReason?.name || opportunity.remarks}
              </Text>
            </View>
          )}
      </TouchableOpacity>

      {/* Staff Actions Bar: Transfer & Activity History */}
      <View
        style={[
          styles.actionRow,
          { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' },
        ]}
      >
        {/* History / Timeline Action */}
        <TouchableOpacity
          style={[
            styles.actionBtn,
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
          onPress={onViewHistory}
          activeOpacity={0.7}
        >
          <Feather name="clock" size={12} color="#6366f1" />
          <Text style={[styles.actionBtnText, { color: '#6366f1' }]}>
            History
          </Text>
        </TouchableOpacity>

        {/* View Details Chevron */}
        <TouchableOpacity
          onPress={onPress}
          style={styles.chevronTouch}
          activeOpacity={0.7}
        >
          <Feather
            name="chevron-right"
            size={16}
            color={isDark ? '#52525b' : '#94a3b8'}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  leftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: 6,
  },
  indexBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 5,
  },
  indexText: {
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
  stageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    maxWidth: 120,
  },
  stageBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6366f1',
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  dealTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    lineHeight: 19,
    marginBottom: 6,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  clientText: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  clientTypeChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  clientTypeText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  financialsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 6,
  },
  amountCol: {
    gap: 2,
  },
  amountLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  amountVal: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  dateCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  dateValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateValText: {
    fontSize: 11,
    fontWeight: '600',
  },
  lostReasonBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 6,
    marginTop: 4,
    marginBottom: 4,
  },
  lostReasonText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 7,
    borderWidth: 1,
  },
  historyBtn: {},
  actionBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  chevronTouch: {
    padding: 4,
  },
});
