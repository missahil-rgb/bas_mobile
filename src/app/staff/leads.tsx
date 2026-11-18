// Breadcrumb: bas_mobile/src/app/staff/leads.tsx

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  CrmLead,
  LeadStatsSummary,
  crmLeadService,
} from '../../services/crmLeadService';
import {
  LeadHeaderCard,
  LeadFilterBar,
  LeadCard,
  LeadDetailModal,
  CreateLeadModal,
  LeadQualifyModal,
  LeadDisqualifyModal,
  LeadConvertModal,
} from '../../components/staff/leads';

export default function StaffLeadsScreen() {
  const router = useRouter();
  const { apiUrl, token, user } = useAuth();
  const { theme, isDark } = useTheme();

  // Data State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLeads, setTotalLeads] = useState(0);

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  // Modals State
  const [selectedLead, setSelectedLead] = useState<CrmLead | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showQualifyModal, setShowQualifyModal] = useState(false);
  const [showDisqualifyModal, setShowDisqualifyModal] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);

  const currentUserEmployeeId = user?.employeeId || (user as any)?.employee?.id || user?.id || '';
  const currentUserName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : user?.name || user?.username || 'Staff Member';
  const currentUserDesignation = (user as any)?.designation || (user as any)?.employee?.designation || 'Staff';

  // Fetch leads from backend
  const loadLeads = useCallback(
    async (isRefresh = false, pageNum = 1) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const filters: any = {
          page: pageNum,
          limit: 100, // Fetch ample leads for smooth in-app navigation
          ownerEmployeeId: currentUserEmployeeId,
        };

        if (searchTerm.trim()) {
          filters.search = searchTerm.trim();
        }

        if (selectedStatus && selectedStatus !== 'ALL') {
          filters.status = selectedStatus;
        }

        const res = await crmLeadService.fetchLeads(apiUrl, token, filters);
        setLeads(res.data || []);
        setTotalPages(res.meta?.totalPages || 1);
        setTotalLeads(res.meta?.total || (res.data || []).length);
        setPage(pageNum);

        // Keep detail modal updated if open
        if (selectedLead) {
          const updated = (res.data || []).find((l) => l.id === selectedLead.id);
          if (updated) setSelectedLead(updated);
        }
      } catch (err: any) {
        console.warn('Failed to load leads:', err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, currentUserEmployeeId, searchTerm, selectedStatus, selectedLead]
  );

  useEffect(() => {
    loadLeads();
  }, [apiUrl, token, currentUserEmployeeId, selectedStatus]);

  // Handle pull to refresh
  const onRefresh = useCallback(() => {
    loadLeads(true, 1);
  }, [loadLeads]);

  // Compute live stats summary
  const statsSummary: LeadStatsSummary = useMemo(() => {
    let newCount = 0;
    let contactedCount = 0;
    let qualifiedCount = 0;
    let disqualifiedCount = 0;
    let convertedCount = 0;

    leads.forEach((l) => {
      if (l.status === 'NEW') newCount++;
      else if (l.status === 'CONTACTED') contactedCount++;
      else if (l.status === 'QUALIFIED') qualifiedCount++;
      else if (l.status === 'DISQUALIFIED') disqualifiedCount++;
      else if (l.status === 'CONVERTED') convertedCount++;
    });

    return {
      total: leads.length,
      new: newCount,
      contacted: contactedCount,
      qualified: qualifiedCount,
      disqualified: disqualifiedCount,
      converted: convertedCount,
    };
  }, [leads]);

  // Compute status counts for filter pills
  const statusCounts = useMemo(() => {
    return {
      ALL: leads.length,
      NEW: statsSummary.new,
      CONTACTED: statsSummary.contacted,
      QUALIFIED: statsSummary.qualified,
      DISQUALIFIED: statsSummary.disqualified,
      CONVERTED: statsSummary.converted,
    };
  }, [leads, statsSummary]);

  // Filtered leads by search query (instant client-side filtering)
  const filteredLeads = useMemo(() => {
    let list = [...leads];
    if (selectedStatus !== 'ALL') {
      list = list.filter((l) => l.status === selectedStatus);
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      list = list.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          (l.companyName && l.companyName.toLowerCase().includes(q)) ||
          (l.emailId && l.emailId.toLowerCase().includes(q)) ||
          (l.phoneNumber && l.phoneNumber.includes(q)) ||
          (l.displayId && l.displayId.toLowerCase().includes(q)) ||
          (l.city && l.city.toLowerCase().includes(q))
      );
    }
    return list;
  }, [leads, selectedStatus, searchTerm]);

  // Handlers
  const handleOpenNew = () => {
    setSelectedLead(null);
    setShowCreateModal(true);
  };

  const handleOpenEdit = (lead: CrmLead) => {
    if (lead.status === 'CONVERTED' || lead.status === 'DISQUALIFIED') {
      Alert.alert('Notice', 'Converted or disqualified leads cannot be edited.');
      return;
    }
    setSelectedLead(lead);
    if (showDetailModal) {
      setShowDetailModal(false);
      setTimeout(() => setShowCreateModal(true), Platform.OS === 'ios' ? 250 : 100);
    } else {
      setShowCreateModal(true);
    }
  };

  const handleOpenQualify = (lead: CrmLead) => {
    setSelectedLead(lead);
    if (showDetailModal) {
      setShowDetailModal(false);
      setTimeout(() => setShowQualifyModal(true), Platform.OS === 'ios' ? 250 : 100);
    } else {
      setShowQualifyModal(true);
    }
  };

  const handleOpenDisqualify = (lead: CrmLead) => {
    setSelectedLead(lead);
    if (showDetailModal) {
      setShowDetailModal(false);
      setTimeout(() => setShowDisqualifyModal(true), Platform.OS === 'ios' ? 250 : 100);
    } else {
      setShowDisqualifyModal(true);
    }
  };

  const handleOpenConvert = (lead: CrmLead) => {
    setSelectedLead(lead);
    if (showDetailModal) {
      setShowDetailModal(false);
      setTimeout(() => setShowConvertModal(true), Platform.OS === 'ios' ? 250 : 100);
    } else {
      setShowConvertModal(true);
    }
  };

  const handleOpenDetail = (lead: CrmLead) => {
    setSelectedLead(lead);
    setShowDetailModal(true);
  };

  const handleDeleteLead = (lead: CrmLead) => {
    const performDelete = async () => {
      if (!apiUrl || !token) return;
      try {
        await crmLeadService.deleteLead(apiUrl, token, lead.id);
        Alert.alert('Success', 'Lead deleted successfully.');
        loadLeads(true, 1);
      } catch (err: any) {
        Alert.alert('Delete Failed', err.message || 'Unable to delete this lead.');
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Delete lead "${lead.name}"? This action cannot be undone.`)) {
        performDelete();
      }
    } else {
      Alert.alert(
        'Delete Lead',
        `Are you sure you want to permanently delete lead "${lead.name}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: performDelete },
        ]
      );
    }
  };

  const handleCreateOrUpdateSubmit = async (payload: Partial<CrmLead>) => {
    if (!apiUrl || !token) return;
    if (selectedLead && selectedLead.id) {
      await crmLeadService.updateLead(apiUrl, token, selectedLead.id, payload);
      Alert.alert('Success', 'Lead updated successfully.');
    } else {
      await crmLeadService.createLead(apiUrl, token, payload);
      Alert.alert('Success', 'Lead created successfully.');
    }
    loadLeads(true, 1);
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#000000' : '#f8fafc' },
      ]}
      edges={['top']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Navigation Bar - Matches Leave Page */}
      <View
        style={[
          styles.navBar,
          {
            backgroundColor: isDark ? '#000000' : '#f8fafc',
            borderBottomColor: isDark ? '#1f1f1f' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/staff/settings' as any);
            }
          }}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.7}
          accessibilityLabel="Go Back"
        >
          <Feather name="chevron-left" size={20} color={isDark ? '#ffffff' : '#0f172a'} />
          <Text style={[styles.backBtnText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>Back</Text>
        </TouchableOpacity>

        <View style={styles.navTitleBox}>
          <Text style={[styles.navTitle, { color: isDark ? '#ffffff' : '#0f172a' }]} numberOfLines={1}>
            Leads
          </Text>
        </View>

        <View style={styles.navRightWrap}>
          <TouchableOpacity
            style={[styles.refreshBtn, { backgroundColor: isDark ? '#141414' : '#ffffff' }]}
            onPress={() => loadLeads(true, 1)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Refresh Leads"
            disabled={refreshing}
            activeOpacity={0.7}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={Brand.orange} />
            ) : (
              <Feather name="refresh-cw" size={14} color={isDark ? '#ffffff' : '#0f172a'} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Main List */}
      <FlatList
        data={filteredLeads}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <LeadCard
            lead={item}
            index={index}
            onPress={() => handleOpenDetail(item)}
            onEdit={() => handleOpenEdit(item)}
            onQualify={() => handleOpenQualify(item)}
            onDisqualify={() => handleOpenDisqualify(item)}
            onConvert={() => handleOpenConvert(item)}
            onDelete={() => handleDeleteLead(item)}
          />
        )}
        ListHeaderComponent={
          <>
            {/* Header Stats Card */}
            <LeadHeaderCard stats={statsSummary} onNewLead={handleOpenNew} />

            {/* Filter Bar with Search and Status Chips */}
            <LeadFilterBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedStatus={selectedStatus}
              onSelectStatus={setSelectedStatus}
              statusCounts={statusCounts}
            />
          </>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={Brand.orange} />
              <Text style={[styles.loadingText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                Syncing prospective leads...
              </Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIconBox, { backgroundColor: isDark ? '#141414' : '#f1f5f9' }]}>
                <Feather name="target" size={32} color={Brand.orange} />
              </View>
              <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                No Leads Found
              </Text>
              <Text style={[styles.emptySubtitle, { color: isDark ? '#737373' : '#94a3b8' }]}>
                {searchTerm
                  ? `No leads match "${searchTerm}".`
                  : selectedStatus !== 'ALL'
                    ? `No leads under the ${selectedStatus.toLowerCase()} status.`
                    : 'Start capturing prospective leads to track your sales pipeline.'}
              </Text>
              <TouchableOpacity
                style={[styles.emptyAddBtn, { backgroundColor: Brand.orange }]}
                onPress={handleOpenNew}
              >
                <Feather name="plus" size={14} color="#ffffff" />
                <Text style={styles.emptyAddBtnText}>Create First Lead</Text>
              </TouchableOpacity>
            </View>
          )
        }
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      />

      {/* 1. Lead Detail Modal */}
      <LeadDetailModal
        visible={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        lead={selectedLead}
        onEdit={handleOpenEdit}
        onQualify={handleOpenQualify}
        onDisqualify={handleOpenDisqualify}
        onConvert={handleOpenConvert}
        onDelete={handleDeleteLead}
      />

      {/* 2. Create / Edit Lead Modal */}
      <CreateLeadModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateOrUpdateSubmit}
        initialLead={selectedLead}
        apiUrl={apiUrl || ''}
        token={token || ''}
        currentUserEmployeeId={currentUserEmployeeId}
        currentUserName={currentUserName}
        currentUserDesignation={currentUserDesignation}
      />

      {/* 3. Qualify Modal */}
      <LeadQualifyModal
        visible={showQualifyModal}
        onClose={() => setShowQualifyModal(false)}
        lead={selectedLead}
        apiUrl={apiUrl || ''}
        token={token || ''}
        currentUserEmployeeId={currentUserEmployeeId}
        currentUserName={currentUserName}
        onSuccess={() => loadLeads(true, 1)}
      />

      {/* 4. Disqualify Modal */}
      <LeadDisqualifyModal
        visible={showDisqualifyModal}
        onClose={() => setShowDisqualifyModal(false)}
        lead={selectedLead}
        apiUrl={apiUrl || ''}
        token={token || ''}
        currentUserEmployeeId={currentUserEmployeeId}
        currentUserName={currentUserName}
        currentUserDesignation={currentUserDesignation}
        onSuccess={() => loadLeads(true, 1)}
      />

      {/* 5. Convert Modal */}
      <LeadConvertModal
        visible={showConvertModal}
        onClose={() => setShowConvertModal(false)}
        lead={selectedLead}
        apiUrl={apiUrl || ''}
        token={token || ''}
        currentUserEmployeeId={currentUserEmployeeId}
        onSuccess={() => loadLeads(true, 1)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  navBar: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 60,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  navTitleBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  navRightWrap: {
    minWidth: 60,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  refreshBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingBottom: 40,
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 50,
  },
  emptyIconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  emptyAddBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
