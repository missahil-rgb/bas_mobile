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
  onEdit: () => void;
  onClose: (action: 'WON' | 'LOST') => void;
  onChangeStage: () => void;
  onConvertToClient: () => void;
}

export const OpportunityCard: React.FC<OpportunityCardProps> = ({
  opportunity,
  index,
  onPress,
  onEdit,
  onClose,
  onChangeStage,
  onConvertToClient,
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

  const expectedDate = opportunity.expectedCloseDate
    ? new Date(opportunity.expectedCloseDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {/* Top Meta Row */}
      <View style={styles.topMetaRow}>
        <View style={styles.leftMeta}>
          <View
            style={[
              styles.indexBadge,
              { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <Text style={[styles.indexText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              #{index + 1}
            </Text>
          </View>

          {/* Pipeline Stage Badge */}
          <View
            style={[
              styles.stageBadge,
              {
                backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#eef2ff',
                borderColor: isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe',
              },
            ]}
          >
            <Feather name="layers" size={10} color="#6366f1" style={{ marginRight: 4 }} />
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
            style={[styles.clientText, { color: isDark ? '#a3a3a3' : '#475569' }]}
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
                style={[styles.clientTypeText, { color: isDark ? '#d4d4d4' : '#64748b' }]}
              >
                {opportunity.clientType}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Financials & Expected Date Bar */}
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
          <Text style={[styles.amountLabel, { color: isDark ? '#737373' : '#64748b' }]}>
            DEAL VALUE
          </Text>
          <Text style={[styles.amountVal, { color: isDark ? '#38bdf8' : '#0284c7' }]}>
            {formattedAmount}
          </Text>
        </View>

        {expectedDate && (
          <View style={styles.dateCol}>
            <Text style={[styles.amountLabel, { color: isDark ? '#737373' : '#64748b' }]}>
              TARGET CLOSE
            </Text>
            <View style={styles.dateValRow}>
              <Feather name="calendar" size={11} color={isDark ? '#a3a3a3' : '#64748b'} />
              <Text
                style={[styles.dateValText, { color: isDark ? '#d4d4d4' : '#334155' }]}
              >
                {expectedDate}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Lost Reason if deal lost */}
      {opportunity.status === 'LOST' && (opportunity.lostReason?.name || opportunity.remarks) && (
        <View
          style={[
            styles.lostReasonBanner,
            { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.1)' : '#fef2f2' },
          ]}
        >
          <Feather name="info" size={12} color="#ef4444" style={{ marginRight: 6 }} />
          <Text style={styles.lostReasonText} numberOfLines={1}>
            Reason: {opportunity.lostReason?.name || opportunity.remarks}
          </Text>
        </View>
      )}

      {/* Contextual Action Buttons */}
      <View
        style={[
          styles.actionRow,
          { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' },
        ]}
      >
        {opportunity.status === 'OPEN' ? (
          <>
            <TouchableOpacity
              style={[
                styles.actionBtn,
                styles.stageActionBtn,
                { backgroundColor: isDark ? '#1e1b4b' : '#eef2ff' },
              ]}
              onPress={onChangeStage}
            >
              <Feather name="arrow-right-circle" size={13} color="#6366f1" />
              <Text style={[styles.actionBtnText, { color: '#6366f1' }]}>Stage</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionBtn,
                styles.wonActionBtn,
                { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ecfdf5' },
              ]}
              onPress={() => onClose('WON')}
            >
              <Feather name="check-circle" size={13} color="#10b981" />
              <Text style={[styles.actionBtnText, { color: '#10b981' }]}>Won</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionBtn,
                styles.lostActionBtn,
                { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2' },
              ]}
              onPress={() => onClose('LOST')}
            >
              <Feather name="x-circle" size={13} color="#ef4444" />
              <Text style={[styles.actionBtnText, { color: '#ef4444' }]}>Lost</Text>
            </TouchableOpacity>
          </>
        ) : opportunity.status === 'WON' ? (
          <TouchableOpacity
            style={[
              styles.actionBtn,
              styles.convertActionBtn,
              { backgroundColor: isDark ? 'rgba(168, 85, 247, 0.12)' : '#faf5ff' },
            ]}
            onPress={onConvertToClient}
          >
            <Feather name="user-check" size={13} color="#a855f7" />
            <Text style={[styles.actionBtnText, { color: '#a855f7' }]}>
              Convert to Client
            </Text>
          </TouchableOpacity>
        ) : null}

        {/* Edit Button */}
        <TouchableOpacity
          style={[
            styles.actionBtn,
            styles.editActionBtn,
            { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
          ]}
          onPress={onEdit}
        >
          <Feather name="edit-2" size={13} color={isDark ? '#d4d4d4' : '#64748b'} />
          <Text
            style={[styles.actionBtnText, { color: isDark ? '#d4d4d4' : '#475569' }]}
          >
            Edit
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 15,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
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
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  indexText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  stageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    maxWidth: '70%',
  },
  stageBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#6366f1',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  dealTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    lineHeight: 20,
    marginBottom: 5,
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
    flex: 1,
  },
  clientTypeChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  clientTypeText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  financialsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  amountCol: {},
  amountLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  amountVal: {
    fontSize: 15,
    fontWeight: '900',
  },
  dateCol: {
    alignItems: 'flex-end',
  },
  dateValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateValText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  lostReasonBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 7,
    marginBottom: 10,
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
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  stageActionBtn: {
    flex: 1,
  },
  wonActionBtn: {
    flex: 1,
  },
  lostActionBtn: {
    flex: 1,
  },
  convertActionBtn: {
    flex: 2,
  },
  editActionBtn: {
    paddingHorizontal: 12,
  },
  actionBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});

