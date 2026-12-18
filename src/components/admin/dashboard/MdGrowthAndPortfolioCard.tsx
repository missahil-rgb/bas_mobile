// Breadcrumb: bas_mobile/src/components/admin/dashboard/MdGrowthAndPortfolioCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { MdGrowthAndPortfolio, formatInrCompact } from './adminDashboardService';
import { hapticFeedback } from '../../../utils/haptics';
import { Brand, primaryAlpha } from '@/constants/theme';

interface MdGrowthAndPortfolioCardProps {
  growth: MdGrowthAndPortfolio;
  unreadChatCount: number;
  onNavigate: (route: string) => void;
}

const SHORT_STAGE_LABEL = (label: string, idx: number): string => {
  const lower = label.toLowerCase();
  if (lower.includes('total lead')) return 'Leads';
  if (lower.includes('qualified')) return 'Qualified';
  if (lower.includes('opportun')) return 'Opps';
  if (lower.includes('won') || lower.includes('converted')) return 'Won';
  return ['Leads', 'Qualified', 'Opps', 'Won'][idx] || label;
};

export const MdGrowthAndPortfolioCard: React.FC<MdGrowthAndPortfolioCardProps> = ({
  growth,
  unreadChatCount,
  onNavigate,
}) => {
  const { theme, isDark } = useTheme();
  const funnelMax = Math.max(1, ...growth.funnel.map((s) => s.value));

  return (
    <View style={styles.wrapper}>
      {/* CRM Growth & Pipeline Intelligence */}
      {growth.crmAvailable ? (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: isDark ? 'rgba(99,102,241,0.18)' : '#EEF2FF' },
                ]}
              >
                <Feather name="trending-up" size={16} color="#4F46E5" />
              </View>
              <View>
                <Text style={[styles.title, { color: theme.text }]}>
                  Commercial Pipeline & CRM
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  Lead conversion funnel & open revenue forecast
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onNavigate('/admin/crm');
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.linkText}>CRM Hub →</Text>
            </TouchableOpacity>
          </View>

          {/* 3 Financial Pipeline Tiles */}
          <View style={styles.crmKpiRow}>
            <View style={[styles.crmTile, { backgroundColor: theme.cardAlt }]}>
              <Text style={[styles.crmTileLabel, { color: theme.textSecondary }]}>
                Open Pipeline
              </Text>
              <Text style={[styles.crmTileValue, { color: '#4F46E5' }]}>
                {formatInrCompact(growth.openPipelineAmount)}
              </Text>
              <Text style={[styles.crmTileHint, { color: theme.textSecondary }]}>
                {growth.openOpportunities} deals
              </Text>
            </View>

            <View style={[styles.crmTile, { backgroundColor: theme.cardAlt }]}>
              <Text style={[styles.crmTileLabel, { color: theme.textSecondary }]}>
                Closed Won
              </Text>
              <Text style={[styles.crmTileValue, { color: '#10B981' }]}>
                {formatInrCompact(growth.wonRevenue)}
              </Text>
              <Text style={[styles.crmTileHint, { color: theme.textSecondary }]}>
                {growth.wonDealsCount} won / {growth.lostDealsCount} lost
              </Text>
            </View>

            <View style={[styles.crmTile, { backgroundColor: theme.cardAlt }]}>
              <Text style={[styles.crmTileLabel, { color: theme.textSecondary }]}>
                Follow-ups
              </Text>
              <Text
                style={[
                  styles.crmTileValue,
                  { color: growth.overdueFollowups > 0 ? '#EF4444' : theme.text },
                ]}
              >
                {growth.overdueFollowups} Late
              </Text>
              <Text style={[styles.crmTileHint, { color: theme.textSecondary }]}>
                {growth.pendingFollowups} due soon
              </Text>
            </View>
          </View>

          {/* Horizontal Conversion Funnel */}
          {growth.funnel.length > 0 ? (
            <View style={styles.funnelList}>
              {growth.funnel.map((step, i) => {
                const widthPct = Math.max(8, Math.round((step.value / funnelMax) * 100));
                const barColors = ['#64748B', '#4F46E5', Brand.orange, '#10B981'];
                return (
                  <View key={`${step.label}-${i}`} style={styles.funnelRow}>
                    <Text
                      style={[styles.funnelLabel, { color: theme.textSecondary }]}
                      numberOfLines={1}
                    >
                      {SHORT_STAGE_LABEL(step.label, i)}
                    </Text>
                    <View style={[styles.funnelTrack, { backgroundColor: theme.cardAlt }]}>
                      <View
                        style={[
                          styles.funnelBar,
                          {
                            width: `${widthPct}%`,
                            backgroundColor: barColors[i % barColors.length],
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.funnelValue, { color: theme.text }]}>
                      {step.value}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Client Portfolio, GST Compliance & Team Comms Strip */}
      <View style={styles.portfolioRow}>
        <TouchableOpacity
          style={[
            styles.portfolioCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onNavigate('/admin/clients');
          }}
          activeOpacity={0.78}
        >
          <View
            style={[
              styles.pIcon,
              { backgroundColor: isDark ? 'rgba(14,165,233,0.16)' : '#E0F2FE' },
            ]}
          >
            <Feather name="briefcase" size={15} color="#0284C7" />
          </View>
          <Text style={[styles.pNum, { color: theme.text }]}>
            {growth.clientsAvailable ? growth.activeClients : '—'}
          </Text>
          <Text style={[styles.pLabel, { color: theme.textSecondary }]} numberOfLines={1}>
            Active Clients
          </Text>
          {growth.clientsAvailable ? (
            <Text style={[styles.pSub, { color: theme.textMuted }]}>
              of {growth.totalClients} total
            </Text>
          ) : null}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.portfolioCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onNavigate('/admin/gst');
          }}
          activeOpacity={0.78}
        >
          <View
            style={[
              styles.pIcon,
              { backgroundColor: isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5' },
            ]}
          >
            <Feather name="file-text" size={15} color="#059669" />
          </View>
          <Text style={[styles.pNum, { color: theme.text }]}>
            {growth.gstAvailable ? growth.activeGstProfiles : '—'}
          </Text>
          <Text style={[styles.pLabel, { color: theme.textSecondary }]} numberOfLines={1}>
            Active GSTINs
          </Text>
          {growth.gstAvailable ? (
            <Text style={[styles.pSub, { color: theme.textMuted }]}>
              of {growth.totalGstProfiles} profiles
            </Text>
          ) : null}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.portfolioCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onNavigate('/admin/chat');
          }}
          activeOpacity={0.78}
        >
          <View
            style={[
              styles.pIcon,
              {
                backgroundColor:
                  unreadChatCount > 0
                    ? isDark
                      ? primaryAlpha(0.2)
                      : Brand.orangeBg
                    : theme.cardAlt,
              },
            ]}
          >
            <Feather
              name="message-circle"
              size={15}
              color={unreadChatCount > 0 ? Brand.orange : theme.textSecondary}
            />
          </View>
          <Text
            style={[
              styles.pNum,
              { color: unreadChatCount > 0 ? Brand.orange : theme.text },
            ]}
          >
            {unreadChatCount}
          </Text>
          <Text style={[styles.pLabel, { color: theme.textSecondary }]} numberOfLines={1}>
            Unread Chats
          </Text>
          <Text style={[styles.pSub, { color: theme.textMuted }]}>Team Comms →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
  },
  card: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  crmKpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  crmTile: {
    flex: 1,
    borderRadius: 13,
    padding: 10,
  },
  crmTileLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 3,
  },
  crmTileValue: {
    fontSize: 15,
    fontWeight: '900',
  },
  crmTileHint: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  funnelList: {
    gap: 7,
  },
  funnelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  funnelLabel: {
    width: 60,
    fontSize: 11,
    fontWeight: '700',
  },
  funnelTrack: {
    flex: 1,
    height: 8,
    borderRadius: 99,
    overflow: 'hidden',
  },
  funnelBar: {
    height: '100%',
    borderRadius: 99,
  },
  funnelValue: {
    width: 34,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
  },
  portfolioRow: {
    flexDirection: 'row',
    gap: 10,
  },
  portfolioCard: {
    flex: 1,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  pIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  pNum: {
    fontSize: 20,
    fontWeight: '900',
  },
  pLabel: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
  },
  pSub: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
});

