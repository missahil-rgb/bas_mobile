import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { ClientFmsInstance } from '../../../client';

export interface ClientWorkflowCardProps {
  instance: ClientFmsInstance;
  onPress: () => void;
}

const formatDate = (dateStr?: string) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const getStatusBadge = (status: string) => {
  const s = (status || '').toUpperCase();
  if (s === 'COMPLETED') {
    return { label: 'COMPLETED', color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)' };
  }
  if (s === 'CANCELLED') {
    return { label: 'CANCELLED', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.14)' };
  }
  if (s === 'ON_HOLD') {
    return { label: 'ON HOLD', color: '#64748b', bg: 'rgba(100, 116, 139, 0.14)' };
  }
  return { label: 'ACTIVE', color: Brand.orange, bg: 'rgba(249, 115, 22, 0.14)' };
};

export function computeWorkflowProgress(inst: ClientFmsInstance): number {
  if ((inst.status || '').toUpperCase() === 'COMPLETED') return 100;
  const steps = inst.template?.steps || [];
  if (steps.length === 0) {
    return Math.min(100, Math.max(0, Math.round(Number(inst.progress ?? 0))));
  }
  const tasks = inst.tasks || [];
  const completedStepsCount = steps.filter((step) => {
    const stepTasks = tasks.filter((t) => t.stepTempId === step.tempId);
    if (stepTasks.length === 0) return false;
    const sorted = [...stepTasks].sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
    const rawStatus = (sorted[0].status || '').toUpperCase();
    const isActedUpon = rawStatus !== 'PENDING' && rawStatus !== 'IN_PROGRESS';
    return isActedUpon && !rawStatus.includes('REJECT') && !rawStatus.includes('CANCEL');
  }).length;
  return Math.min(100, Math.round((completedStepsCount / steps.length) * 100));
}

export const ClientWorkflowCard: React.FC<ClientWorkflowCardProps> = ({
  instance,
  onPress,
}) => {
  const { isDark } = useTheme();
  const badge = getStatusBadge(instance.status);
  const progress = computeWorkflowProgress(instance);
  const headerKeys = Object.values(instance.headerData || {}).filter(
    (v) => typeof v === 'string' || typeof v === 'number'
  );
  const contextLabel = headerKeys[0]
    ? String(headerKeys[0])
    : instance.id.slice(0, 6).toUpperCase();

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={() => {
        hapticFeedback.selection();
        onPress();
      }}
      activeOpacity={0.78}
    >
      <View style={styles.topRow}>
        <View style={styles.leftRow}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg },
            ]}
          >
            <Feather name="briefcase" size={16} color={Brand.orange} />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}
              numberOfLines={1}
            >
              {instance.template?.name || 'Workflow'}
            </Text>
            <Text style={[styles.subText, { color: isDark ? '#737373' : '#94a3b8' }]}>
              WORKFLOW MODULE
            </Text>
          </View>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.statusText, { color: badge.color }]}>{badge.label}</Text>
        </View>
      </View>

      <View
        style={[
          styles.metaGrid,
          {
            backgroundColor: isDark ? '#1c1c1e' : '#f8fafc',
            borderColor: isDark ? '#262629' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.metaCol}>
          <Text style={[styles.metaLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
            CONTEXT
          </Text>
          <Text
            style={[styles.metaValue, { color: isDark ? '#ffffff' : '#0f172a' }]}
            numberOfLines={1}
          >
            {contextLabel}
          </Text>
        </View>
        <View style={styles.metaCol}>
          <Text style={[styles.metaLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
            INITIATED
          </Text>
          <Text style={[styles.metaValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
            {formatDate(instance.createdAt)}
          </Text>
        </View>
      </View>

      <View style={styles.progressRow}>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={styles.progressHeader}>
            <Text style={[styles.progressLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              COMPLETION
            </Text>
            <Text style={[styles.progressPct, { color: Brand.orange }]}>{progress}%</Text>
          </View>
          <View
            style={[
              styles.progressTrack,
              { backgroundColor: isDark ? '#27272a' : '#e2e8f0' },
            ]}
          >
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
        </View>

        <View style={styles.trackerBtn}>
          <Text style={styles.trackerText}>Tracker</Text>
          <Feather name="arrow-right" size={12} color="#ffffff" />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '700' },
  subText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5, marginTop: 2 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: '800' },
  metaGrid: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  metaCol: { flex: 1, gap: 2 },
  metaLabel: { fontSize: 9.5, fontWeight: '700', letterSpacing: 0.5 },
  metaValue: { fontSize: 12.5, fontWeight: '700' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  progressPct: { fontSize: 11, fontWeight: '800' },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Brand.orange, borderRadius: 3 },
  trackerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Brand.orange,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
  },
  trackerText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
});
