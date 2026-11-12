// Breadcrumb: bas_mobile/src/components/staff/officedoc/OfficeDocHeader.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { OfficeDocStats } from './officeDocService';

interface OfficeDocHeaderProps {
  stats: OfficeDocStats;
  isLoading?: boolean;
}

export const OfficeDocHeader: React.FC<OfficeDocHeaderProps> = ({ stats, isLoading = false }) => {
  const { theme, isDark } = useTheme();

  const total = stats.total || 0;
  const inward = stats.inward || 0;
  const outward = stats.outward || 0;
  const confidential = stats.confidential || 0;

  const inwardPct = total > 0 ? Math.round((inward / total) * 100) : 50;
  const outwardPct = total > 0 ? 100 - inwardPct : 50;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Ambient Subtle Accent Glow */}
        <View style={styles.ambientGlow} pointerEvents="none" />

        {/* Top Row: Tag & Total Count */}
        <View style={styles.topRow}>
          <View>
            <View style={styles.tagRow}>
              <View
                style={[
                  styles.registryTag,
                  {
                    backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#eef2ff',
                    borderColor: isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe',
                  },
                ]}
              >
                <Feather name="folder" size={11} color={isDark ? '#818cf8' : '#4f46e5'} />
                <Text
                  style={[
                    styles.registryTagText,
                    { color: isDark ? '#818cf8' : '#4f46e5' },
                  ]}
                >
                  DISPATCH REGISTRY
                </Text>
              </View>
            </View>

            <View style={styles.countRow}>
              <Text style={[styles.countNumber, { color: theme.text }]}>
                {total}
              </Text>
              <Text style={[styles.countLabel, { color: theme.textSecondary }]}>
                {total === 1 ? 'document' : 'documents'} recorded
              </Text>
            </View>
          </View>

          {/* Confidential Pill Badge */}
          {confidential > 0 && (
            <View
              style={[
                styles.confidentialPill,
                {
                  backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2',
                  borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
                },
              ]}
            >
              <Feather name="lock" size={11} color="#ef4444" />
              <Text style={styles.confidentialPillText}>
                {confidential} {confidential === 1 ? 'Confidential' : 'Confidential'}
              </Text>
            </View>
          )}
        </View>

        {/* Multi-segment Visual Meter */}
        <View style={styles.meterSection}>
          <View
            style={[
              styles.meterTrack,
              { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            {total > 0 ? (
              <>
                {inward > 0 && (
                  <View
                    style={[
                      styles.meterSegment,
                      {
                        width: `${inwardPct}%`,
                        backgroundColor: '#10b981',
                      },
                    ]}
                  />
                )}
                {outward > 0 && (
                  <View
                    style={[
                      styles.meterSegment,
                      {
                        width: `${outwardPct}%`,
                        backgroundColor: '#3b82f6',
                      },
                    ]}
                  />
                )}
              </>
            ) : (
              <View
                style={[
                  styles.meterSegment,
                  { width: '100%', backgroundColor: isDark ? '#333' : '#e2e8f0' },
                ]}
              />
            )}
          </View>

          {/* Meter Legend */}
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
              <Text style={[styles.legendText, { color: theme.textSecondary }]}>
                Inward: <Text style={{ fontWeight: '800', color: theme.text }}>{inward}</Text>
              </Text>
            </View>

            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#3b82f6' }]} />
              <Text style={[styles.legendText, { color: theme.textSecondary }]}>
                Outward: <Text style={{ fontWeight: '800', color: theme.text }}>{outward}</Text>
              </Text>
            </View>
          </View>
        </View>

        {/* 3 Metric Mini Cards */}
        <View style={styles.statsGrid}>
          {/* Inward Box */}
          <View
            style={[
              styles.statBox,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#262626' : '#f1f5f9',
              },
            ]}
          >
            <View style={styles.statBoxHeader}>
              <View
                style={[
                  styles.statIconWrap,
                  { backgroundColor: 'rgba(16, 185, 129, 0.12)' },
                ]}
              >
                <Feather name="arrow-down-left" size={14} color="#10b981" />
              </View>
              <Text style={[styles.statBoxTitle, { color: theme.textMuted }]}>
                INWARD
              </Text>
            </View>
            <Text style={[styles.statBoxValue, { color: '#10b981' }]}>
              {inward}
            </Text>
            <Text style={[styles.statBoxSub, { color: theme.textMuted }]}>
              Received letters
            </Text>
          </View>

          {/* Outward Box */}
          <View
            style={[
              styles.statBox,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#262626' : '#f1f5f9',
              },
            ]}
          >
            <View style={styles.statBoxHeader}>
              <View
                style={[
                  styles.statIconWrap,
                  { backgroundColor: 'rgba(59, 130, 246, 0.12)' },
                ]}
              >
                <Feather name="arrow-up-right" size={14} color="#3b82f6" />
              </View>
              <Text style={[styles.statBoxTitle, { color: theme.textMuted }]}>
                OUTWARD
              </Text>
            </View>
            <Text style={[styles.statBoxValue, { color: '#3b82f6' }]}>
              {outward}
            </Text>
            <Text style={[styles.statBoxSub, { color: theme.textMuted }]}>
              Dispatched files
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  ambientGlow: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(99, 102, 241, 0.08)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  registryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  registryTagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  countNumber: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  countLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  confidentialPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  confidentialPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ef4444',
  },
  meterSection: {
    marginBottom: 14,
  },
  meterTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    flexDirection: 'row',
    marginBottom: 8,
  },
  meterSegment: {
    height: '100%',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  statBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  statIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statBoxTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  statBoxValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  statBoxSub: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 1,
  },
});

