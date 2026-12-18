// Breadcrumb: bas_mobile/src/components/staff/opportunities/OpportunityKanbanBoard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import {
  CrmOpportunity,
  CrmPipeline,
  CrmStage,
  crmOpportunityService,
} from '../../../services/crmOpportunityService';
import { Brand } from '@/constants/theme';

interface OpportunityKanbanBoardProps {
  pipelines: CrmPipeline[];
  stages: CrmStage[];
  opportunities: CrmOpportunity[];
  activePipelineId: string;
  onViewDetails: (opp: CrmOpportunity) => void;
  onViewHistory: (opp: CrmOpportunity) => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COLUMN_WIDTH = Math.min(SCREEN_WIDTH * 0.82, 320);

export const OpportunityKanbanBoard: React.FC<OpportunityKanbanBoardProps> = ({
  pipelines,
  stages,
  opportunities,
  activePipelineId,
  onViewDetails,
  onViewHistory,
}) => {
  const { isDark } = useTheme();

  const filteredPipelines =
    activePipelineId === 'ALL'
      ? pipelines
      : pipelines.filter((p) => p.id === activePipelineId);

  if (filteredPipelines.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Feather
          name="columns"
          size={36}
          color={isDark ? '#333333' : '#cbd5e1'}
          style={{ marginBottom: 8 }}
        />
        <Text
          style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}
        >
          No Pipelines Found
        </Text>
        <Text
          style={[styles.emptySubtitle, { color: isDark ? '#737373' : '#94a3b8' }]}
        >
          There are no active pipelines configured for your account.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.boardContainer}>
      {filteredPipelines.map((pipeline) => {
        const pipelineStages = stages
          .filter((s) => s.pipelineId === pipeline.id)
          .sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));

        const pipelineOpps = opportunities.filter(
          (o) => o.pipelineId === pipeline.id || (!o.pipelineId && activePipelineId === 'ALL')
        );

        if (pipelineStages.length === 0 && activePipelineId === 'ALL') return null;

        return (
          <View key={pipeline.id} style={styles.pipelineSection}>
            {/* Pipeline Header: e.g. [columns] D PIPELINE */}
            <View
              style={[
                styles.pipelineHeader,
                {
                  backgroundColor: isDark ? '#141419' : '#f8fafc',
                  borderColor: isDark ? '#262633' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.pipelineTitleWrap}>
                <Feather name="columns" size={14} color="#6366f1" />
                <Text
                  style={[
                    styles.pipelineTitleText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {pipeline.name.toUpperCase()} PIPELINE
                </Text>
              </View>
              <View
                style={[
                  styles.activeBadge,
                  {
                    backgroundColor: isDark ? '#262633' : '#eef2ff',
                  },
                ]}
              >
                <Text style={styles.activeBadgeText}>
                  {pipelineOpps.length} Active Deals
                </Text>
              </View>
            </View>

            {/* Stages Columns (Horizontal Scroll) */}
            {pipelineStages.length === 0 ? (
              <View
                style={[
                  styles.noStagesBox,
                  {
                    backgroundColor: isDark ? '#141419' : '#ffffff',
                    borderColor: isDark ? '#262633' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.noStagesText,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  NO STAGES DEFINED
                </Text>
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.stagesScroll}
              >
                {pipelineStages.map((stage, stageIdx) => {
                  const stageOpps = pipelineOpps.filter(
                    (o) => o.stageId === stage.id
                  );
                  const stageTotal = stageOpps.reduce(
                    (sum, opp) => sum + (Number(opp.amount) || 0),
                    0
                  );

                  return (
                    <View
                      key={stage.id}
                      style={[
                        styles.stageColumn,
                        {
                          width: COLUMN_WIDTH,
                          backgroundColor: isDark ? '#141419' : '#f8fafc',
                          borderColor: isDark ? '#262633' : '#e2e8f0',
                        },
                      ]}
                    >
                      {/* Stage Column Header */}
                      <View
                        style={[
                          styles.stageColHeader,
                          {
                            borderBottomColor: isDark ? '#262633' : '#e2e8f0',
                          },
                        ]}
                      >
                        <View style={styles.stageTitleRow}>
                          <Text
                            style={[
                              styles.stageNameText,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                            numberOfLines={1}
                          >
                            STAGE {stageIdx + 1}: {stage.name.toUpperCase()}
                          </Text>
                          <View
                            style={[
                              styles.stageCountBadge,
                              {
                                backgroundColor: isDark
                                  ? '#262633'
                                  : 'rgba(99, 102, 241, 0.15)',
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.stageCountText,
                                { color: isDark ? '#a5b4fc' : '#6366f1' },
                              ]}
                            >
                              {stageOpps.length}
                            </Text>
                          </View>
                        </View>

                        <Text style={styles.stageTotalVal}>
                          {crmOpportunityService.formatCurrency(stageTotal)}
                        </Text>
                      </View>

                      {/* Cards Container inside Stage Column */}
                      <View style={styles.stageCardsContainer}>
                        {stageOpps.length === 0 ? (
                          <View style={styles.emptyStageCards}>
                            <Text
                              style={[
                                styles.emptyStageText,
                                { color: isDark ? '#52525b' : '#94a3b8' },
                              ]}
                            >
                              No deals in this stage
                            </Text>
                          </View>
                        ) : (
                          stageOpps.map((opp) => {
                            const clientName =
                              opp.client?.companyName ||
                              (opp.client
                                ? `${opp.client.firstName || ''} ${opp.client.lastName || ''}`.trim()
                                : '') ||
                              opp.account?.name ||
                              opp.lead?.companyName ||
                              opp.lead?.name ||
                              (opp as any).clientName ||
                              '';

                            const ownerName =
                              (opp as any).ownerName ||
                              (opp.owner
                                ? `${opp.owner.firstName || ''} ${opp.owner.lastName || ''}`.trim()
                                : '') ||
                              'U';
                            const ownerInitial = ownerName
                              ? ownerName.charAt(0).toUpperCase()
                              : 'U';

                            return (
                              <TouchableOpacity
                                key={opp.id}
                                style={[
                                  styles.kanbanCard,
                                  {
                                    backgroundColor: isDark
                                      ? '#1c1c24'
                                      : '#ffffff',
                                    borderColor: isDark
                                      ? '#2c2c3d'
                                      : '#e2e8f0',
                                  },
                                ]}
                                onPress={() => onViewDetails(opp)}
                                activeOpacity={0.8}
                              >
                                {/* Top Row: Deal Title in Orange + Clock Icon */}
                                <View style={styles.cardTopRow}>
                                  <Text
                                    style={styles.cardTitleText}
                                    numberOfLines={2}
                                  >
                                    {opp.title}
                                  </Text>
                                  <TouchableOpacity
                                    style={styles.historyIconTouch}
                                    onPress={() => onViewHistory(opp)}
                                    hitSlop={{
                                      top: 8,
                                      bottom: 8,
                                      left: 8,
                                      right: 8,
                                    }}
                                  >
                                    <Feather
                                      name="clock"
                                      size={14}
                                      color={isDark ? '#a5b4fc' : '#6366f1'}
                                    />
                                  </TouchableOpacity>
                                </View>

                                {/* Client Name if present */}
                                {clientName ? (
                                  <Text
                                    style={[
                                      styles.cardClientText,
                                      { color: isDark ? '#94a3b8' : '#64748b' },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {clientName}
                                  </Text>
                                ) : null}

                                {/* Bottom Row: Amount + Owner Initial Circle */}
                                <View
                                  style={[
                                    styles.cardBottomRow,
                                    {
                                      borderTopColor: isDark
                                        ? '#262633'
                                        : '#f1f5f9',
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.cardAmountText,
                                      { color: isDark ? '#ffffff' : '#0f172a' },
                                    ]}
                                  >
                                    {crmOpportunityService.formatCurrency(
                                      opp.amount
                                    )}
                                  </Text>

                                  <View style={styles.ownerAvatarCircle}>
                                    <Text style={styles.ownerAvatarText}>
                                      {ownerInitial}
                                    </Text>
                                  </View>
                                </View>
                              </TouchableOpacity>
                            );
                          })
                        )}
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  boardContainer: {
    paddingBottom: 24,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 50,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  pipelineSection: {
    marginBottom: 16,
  },
  pipelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  pipelineTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  pipelineTitleText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  activeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  activeBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#6366f1',
  },
  noStagesBox: {
    marginHorizontal: 16,
    paddingVertical: 30,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noStagesText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  stagesScroll: {
    paddingHorizontal: 16,
    gap: 12,
  },
  stageColumn: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  stageColHeader: {
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  stageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  stageNameText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
    flex: 1,
    marginRight: 6,
  },
  stageCountBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageCountText: {
    fontSize: 11,
    fontWeight: '800',
  },
  stageTotalVal: {
    color: '#6366f1',
    fontSize: 13.5,
    fontWeight: '800',
  },
  stageCardsContainer: {
    padding: 10,
    gap: 10,
  },
  emptyStageCards: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStageText: {
    fontSize: 11.5,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  kanbanCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  cardTitleText: {
    color: Brand.orange,
    fontSize: 13.5,
    fontWeight: '800',
    flex: 1,
    paddingRight: 6,
  },
  historyIconTouch: {
    padding: 2,
  },
  cardClientText: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 8,
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    marginTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cardAmountText: {
    fontSize: 13,
    fontWeight: '800',
  },
  ownerAvatarCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(99, 102, 241, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerAvatarText: {
    color: '#818cf8',
    fontSize: 10.5,
    fontWeight: '800',
  },
});
