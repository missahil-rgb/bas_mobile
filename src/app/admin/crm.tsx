import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { StatusBadge } from '../../components/admin';
import { AdminCrmLead } from '../../admin/types';

const INITIAL_LEADS: AdminCrmLead[] = [
  { id: '1', companyName: 'Apex Logistics Pvt Ltd', contactPerson: 'Sanjay Aggarwal', dealValue: '₹3,50,000', stage: 'Proposal', assignedTo: 'Anjali Saxena', updatedAt: 'Today' },
  { id: '2', companyName: 'Zenith Tech Solutions', contactPerson: 'Rohan Mehra', dealValue: '₹1,20,000', stage: 'Negotiation', assignedTo: 'Anjali Saxena', updatedAt: 'Yesterday' },
  { id: '3', companyName: 'BlueSky Exports', contactPerson: 'Neeraj Singhal', dealValue: '₹85,000', stage: 'Won', assignedTo: 'Sunita Sharma', updatedAt: 'Oct 28' },
  { id: '4', companyName: 'Om Shanti Healthcare', contactPerson: 'Dr. Alok Nath', dealValue: '₹2,00,000', stage: 'New', assignedTo: 'Anjali Saxena', updatedAt: 'Oct 27' },
  { id: '5', companyName: 'Vanguard Retail Chain', contactPerson: 'Harsh Vardhan', dealValue: '₹4,80,000', stage: 'Contacted', assignedTo: 'Sunita Sharma', updatedAt: 'Oct 25' },
];

export default function AdminCrmScreen() {
  const { theme, isDark } = useTheme();
  const { token, apiUrl } = useAuth();
  const { onScroll: onTabBarScroll } = useTabBarScroll();
  const [leads, setLeads] = useState<AdminCrmLead[]>(INITIAL_LEADS);
  const [search, setSearch] = useState('');
  const [activeStage, setActiveStage] = useState('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const fetchLeads = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const res = await fetch(`${apiUrl}/crm/leads?_t=${Date.now()}`, {
        headers: { Authorization: `Bearer ${token}`, 'Cache-Control': 'no-cache' },
      });
      if (res.ok) {
        const raw = await res.json();
        const list = Array.isArray(raw) ? raw : raw?.data || [];
        if (list.length > 0) {
          const mapped: AdminCrmLead[] = list.map((l: any) => ({
            id: String(l.id),
            companyName: l.companyName || l.company || l.title || 'Lead Company',
            contactPerson: l.contactPerson || l.name || l.clientName || 'Contact Person',
            dealValue: l.dealValue ? `₹${Number(l.dealValue).toLocaleString('en-IN')}` : '₹0',
            stage: (l.stage || l.status || 'New') as any,
            assignedTo: l.assignedTo?.name || l.assigneeName || 'Unassigned',
            updatedAt: l.updatedAt ? new Date(l.updatedAt).toLocaleDateString() : 'Recently',
          }));
          setLeads(mapped);
        }
      }
    } catch (e) {
      console.warn('CRM leads fetch error:', e);
    }
  }, [apiUrl, token]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchLeads();
    } finally {
      setRefreshing(false);
    }
  }, [fetchLeads]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const stages = ['ALL', 'New', 'Contacted', 'Proposal', 'Negotiation', 'Won'];

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const match =
        lead.companyName.toLowerCase().includes(search.toLowerCase()) ||
        lead.contactPerson.toLowerCase().includes(search.toLowerCase()) ||
        lead.assignedTo.toLowerCase().includes(search.toLowerCase());

      if (!match) return false;
      if (activeStage !== 'ALL' && lead.stage !== activeStage) return false;
      return true;
    });
  }, [leads, search, activeStage]);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.headerBg }]}
      edges={['top', 'left', 'right']}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.headerBg }]}>
        <View>
          <Text style={[styles.pageTitle, { color: theme.text }]}>CRM Pipeline</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {leads.length} Active Enterprise Opportunities
          </Text>
        </View>

        <TouchableOpacity style={styles.addBtn} activeOpacity={0.8}>
          <Feather name="plus" size={16} color="#ffffff" />
          <Text style={styles.addBtnText}>New Lead</Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchWrapper, { backgroundColor: theme.headerBg }]}>
        <View style={[styles.searchBar, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
          <Feather name="search" size={16} color={theme.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search company, contact, or assignee..."
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Feather name="x" size={16} color={theme.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Stage Chips */}
      <View style={[styles.stageStripWrapper, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stageStrip}>
          {stages.map((stg) => {
            const isActive = activeStage === stg;
            return (
              <TouchableOpacity
                key={stg}
                onPress={() => setActiveStage(stg)}
                style={[
                  styles.stageChip,
                  { backgroundColor: theme.card, borderColor: theme.border },
                  isActive && { backgroundColor: Brand.orange, borderColor: Brand.orange },
                ]}
              >
                <Text style={[styles.stageChipText, { color: theme.textSecondary }, isActive && { color: '#ffffff' }]}>
                  {stg}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Leads List */}
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        <View style={styles.list}>
          {filteredLeads.map((lead) => (
            <View
              key={lead.id}
              style={[
                styles.leadCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <View style={styles.leadHeader}>
                <View style={styles.leadTitleWrapper}>
                  <Text style={[styles.companyName, { color: theme.text }]}>{lead.companyName}</Text>
                  <Text style={[styles.contactPerson, { color: theme.textSecondary }]}>
                    Contact: {lead.contactPerson}
                  </Text>
                </View>

                <StatusBadge
                  label={lead.stage}
                  variant={lead.stage === 'Won' ? 'success' : lead.stage === 'Proposal' ? 'purple' : 'warning'}
                  size="sm"
                />
              </View>

              <View style={[styles.leadFooter, { borderTopColor: theme.border }]}>
                <View>
                  <Text style={[styles.valueLabel, { color: theme.textMuted }]}>Deal Value</Text>
                  <Text style={[styles.dealValue, { color: theme.text }]}>{lead.dealValue}</Text>
                </View>

                <View style={styles.assigneeRow}>
                  <Feather name="user-check" size={13} color="#a855f7" />
                  <Text style={[styles.assigneeText, { color: theme.textSecondary }]}>
                    {lead.assignedTo}
                  </Text>
                </View>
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
  },
  searchWrapper: {
    paddingHorizontal: 20,
    paddingVertical: 6,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f172a',
    height: '100%',
  },
  stageStripWrapper: {
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  stageStrip: {
    paddingHorizontal: 20,
    gap: 8,
  },
  stageChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  stageChipText: {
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
    gap: 12,
  },
  leadCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  leadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  leadTitleWrapper: {
    flex: 1,
    paddingRight: 10,
  },
  companyName: {
    fontSize: 15,
    fontWeight: '800',
  },
  contactPerson: {
    fontSize: 12,
    marginTop: 2,
  },
  leadFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 10,
  },
  valueLabel: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  dealValue: {
    fontSize: 14,
    fontWeight: '900',
    marginTop: 2,
  },
  assigneeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  assigneeText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
