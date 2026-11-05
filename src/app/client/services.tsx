import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Platform,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { StatusBadge } from '../../components/client';
import { ClientServiceItem } from '../../client/types';

const INITIAL_SERVICES: ClientServiceItem[] = [
  {
    id: '1',
    name: 'GSTR-3B Monthly Return Filing',
    category: 'GST Compliance',
    currentStage: 'ITC Reconciliation & Ledger Validation',
    progressPercent: 75,
    assignedManager: 'Manish Rawat',
    targetDate: 'Nov 20, 2026',
    status: 'in_progress',
  },
  {
    id: '2',
    name: 'GSTR-1 Outward Supplies Upload',
    category: 'GST Compliance',
    currentStage: 'B2B Invoices Matched with E-Way Bills',
    progressPercent: 100,
    assignedManager: 'Manish Rawat',
    targetDate: 'Nov 11, 2026',
    status: 'completed',
  },
  {
    id: '3',
    name: 'TDS Deposit & Quarter 2 Proofs',
    category: 'Direct Taxation',
    currentStage: 'Challan Generated & Verified',
    progressPercent: 100,
    assignedManager: 'Priya Sharma',
    targetDate: 'Nov 07, 2026',
    status: 'completed',
  },
  {
    id: '4',
    name: 'Quarterly Financial Health Audit Report',
    category: 'Audit & Advisory',
    currentStage: 'Draft Working Papers Review',
    progressPercent: 40,
    assignedManager: 'Rahul Verma',
    targetDate: 'Nov 28, 2026',
    status: 'in_progress',
  },
];

export default function ClientServicesScreen() {
  const { theme, isDark } = useTheme();
  const [services] = useState<ClientServiceItem[]>(INITIAL_SERVICES);
  const [filter, setFilter] = useState<'ALL' | 'in_progress' | 'completed'>('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  const filtered = services.filter((s) => filter === 'ALL' || s.status === filter);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.headerBg }]}>
      <View style={[styles.header, { backgroundColor: theme.headerBg }]}>
        <View>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Active Services</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Real-time delivery progress & workflow tracking
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.requestBtn, { backgroundColor: Brand.orange }]}
          onPress={() => Alert.alert('New Request', 'Contact your Relationship Manager to add new advisory services.')}
        >
          <Feather name="plus" size={16} color="#ffffff" />
          <Text style={styles.requestBtnText}>Request</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={[styles.filterBar, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder }]}>
        {(['ALL', 'in_progress', 'completed'] as const).map((t) => {
          const isActive = filter === t;
          const label = t === 'ALL' ? 'All Deliverables' : t === 'in_progress' ? 'In Progress' : 'Completed';
          return (
            <TouchableOpacity
              key={t}
              onPress={() => setFilter(t)}
              style={[
                styles.filterChip,
                { backgroundColor: theme.card, borderColor: theme.border },
                isActive && { backgroundColor: Brand.orange, borderColor: Brand.orange },
              ]}
            >
              <Text style={[styles.filterChipText, { color: theme.textSecondary }, isActive && { color: '#ffffff' }]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.list}>
          {filtered.map((item) => (
            <View
              key={item.id}
              style={[
                styles.serviceCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <View style={styles.cardHeader}>
                <View style={styles.titleWrapper}>
                  <Text style={[styles.serviceTitle, { color: theme.text }]}>{item.name}</Text>
                  <Text style={[styles.categoryText, { color: theme.textMuted }]}>
                    {item.category} • Target: {item.targetDate}
                  </Text>
                </View>
                <StatusBadge
                  label={item.status === 'completed' ? 'Completed' : `${item.progressPercent}%`}
                  variant={item.status === 'completed' ? 'success' : 'purple'}
                  size="sm"
                />
              </View>

              <View style={[styles.progressTrack, { backgroundColor: theme.cardAlt }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${item.progressPercent}%`,
                      backgroundColor: item.status === 'completed' ? '#10b981' : '#6366f1',
                    },
                  ]}
                />
              </View>

              <View style={[styles.footer, { borderTopColor: theme.border }]}>
                <View style={styles.stageRow}>
                  <Feather name="check" size={12} color="#6366f1" />
                  <Text style={[styles.stageText, { color: theme.textSecondary }]}>
                    {item.currentStage}
                  </Text>
                </View>
                <Text style={[styles.managerText, { color: theme.textMuted }]}>
                  RM: {item.assignedManager}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingTop: Platform.OS === 'android' ? 25 : 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  requestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  requestBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  list: {
    gap: 14,
  },
  serviceCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  titleWrapper: {
    flex: 1,
    paddingRight: 10,
  },
  serviceTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  categoryText: {
    fontSize: 11,
    marginTop: 2,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  stageText: {
    fontSize: 11,
    fontWeight: '600',
  },
  managerText: {
    fontSize: 10,
  },
});
