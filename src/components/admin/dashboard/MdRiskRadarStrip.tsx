// Breadcrumb: bas_mobile/src/components/admin/dashboard/MdRiskRadarStrip.tsx

import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { MdRiskSignal } from './adminDashboardService';
import { hapticFeedback } from '../../../utils/haptics';

interface MdRiskRadarStripProps {
  signals: MdRiskSignal[];
  onNavigate: (route: string) => void;
}

export const MdRiskRadarStrip: React.FC<MdRiskRadarStripProps> = ({
  signals,
  onNavigate,
}) => {
  const { theme, isDark } = useTheme();
  const totalFlags = signals.reduce((s, item) => s + item.count, 0);

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <View style={[styles.iconBox, { backgroundColor: totalFlags > 0 ? '#FEF2F2' : '#ECFDF5' }]}>
            <Feather
              name={totalFlags > 0 ? 'activity' : 'check-circle'}
              size={14}
              color={totalFlags > 0 ? '#DC2626' : '#059669'}
            />
          </View>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            SLA & Risk Radar
          </Text>
        </View>
        <Text
          style={[
            styles.summaryLabel,
            { color: totalFlags > 0 ? '#DC2626' : '#059669' },
          ]}
        >
          {totalFlags > 0 ? `${totalFlags} Alerts Active` : 'Zero Escalations'}
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {signals.map((item) => {
          const isCritical = item.severity === 'critical' && item.count > 0;
          const isWarning = item.severity === 'warning' && item.count > 0;
          const accent = isCritical
            ? '#EF4444'
            : isWarning
              ? '#F59E0B'
              : '#10B981';
          const bgTint = isCritical
            ? isDark
              ? 'rgba(239, 68, 68, 0.14)'
              : '#FEF2F2'
            : isWarning
              ? isDark
                ? 'rgba(245, 158, 11, 0.14)'
                : '#FFFBEB'
              : isDark
                ? 'rgba(16, 185, 129, 0.12)'
                : '#ECFDF5';

          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.radarCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  borderLeftColor: accent,
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onNavigate(item.route);
              }}
              activeOpacity={0.78}
            >
              <View style={styles.radarTop}>
                <View style={[styles.radarBadge, { backgroundColor: bgTint }]}>
                  <Feather name={item.icon} size={13} color={accent} />
                </View>
                <Text style={[styles.radarCount, { color: item.count > 0 ? accent : theme.text }]}>
                  {item.count}
                </Text>
              </View>
              <Text style={[styles.radarLabel, { color: theme.text }]} numberOfLines={1}>
                {item.label}
              </Text>
              <Text style={[styles.radarSub, { color: theme.textSecondary }]} numberOfLines={1}>
                {item.sublabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  scrollContent: {
    gap: 10,
    paddingRight: 4,
  },
  radarCard: {
    width: 142,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  radarTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  radarBadge: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarCount: {
    fontSize: 22,
    fontWeight: '900',
  },
  radarLabel: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 2,
  },
  radarSub: {
    fontSize: 10,
    fontWeight: '600',
  },
});

