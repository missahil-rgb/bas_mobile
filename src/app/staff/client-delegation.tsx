// Breadcrumb: bas_mobile/src/app/staff/client-delegation.tsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Platform,
  Alert,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import {
  ConsumerDelegation,
  ConsumerSheet,
  ClientItem,
  consumerDelegationService,
} from '../../services/consumerDelegationService';
import {
  ClientDelegationCard,
  ClientTemplateCard,
  ClientDelegationHeaderCard,
  ClientDelegationFilterBar,
  VerifyClientTaskModal,
  CreateClientTaskModal,
  CreateClientSheetModal,
} from '../../components/staff/clientDelegation';

export default function ClientDelegationScreen() {
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();

  // Navigation / Tab state: 'TASKS' vs 'TEMPLATES'
  const [activeTab, setActiveTab] = useState<'TASKS' | 'TEMPLATES'>('TASKS');

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [delegations, setDelegations] = useState<ConsumerDelegation[]>([]);
  const [sheets, setSheets] = useState<ConsumerSheet[]>([]);
  const [clients, setClients] = useState<ClientItem[]>([]);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modal states
  const [selectedTask, setSelectedTask] = useState<ConsumerDelegation | null>(null);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [preselectedSheet, setPreselectedSheet] = useState<ConsumerSheet | null>(null);
  const [showCreateSheetModal, setShowCreateSheetModal] = useState(false);

  // Back handler
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/staff/settings' as any);
    }
  }, [router]);

  // Hardware Back Handler on Android
  useEffect(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [handleBack]);

  // Load All Data
  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [delegationList, sheetList, clientList] = await Promise.all([
          consumerDelegationService.getAllDelegations(apiUrl, token).catch((e) => {
            console.warn('Error loading delegations:', e);
            return [] as ConsumerDelegation[];
          }),
          consumerDelegationService.getAllSheets(apiUrl, token).catch((e) => {
            console.warn('Error loading sheets:', e);
            return [] as ConsumerSheet[];
          }),
          consumerDelegationService.getAllClients(apiUrl, token).catch((e) => {
            console.warn('Error loading clients:', e);
            return [] as ClientItem[];
          }),
        ]);

        setDelegations(delegationList);
        setSheets(sheetList);
        setClients(clientList);

        if (selectedTask) {
          const updated = delegationList.find((d) => d.id === selectedTask.id);
          if (updated) setSelectedTask(updated);
        }
      } catch (err: any) {
        console.warn('Failed to load client delegation data:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, selectedTask]
  );

  useEffect(() => {
    loadData();
  }, []);

  // Status Counts
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: delegations.length,
      SUBMITTED: 0,
      PENDING: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      RETURNED: 0,
    };

    for (const d of delegations) {
      const s = (d.status || '').toUpperCase();
      if (counts[s] !== undefined) {
        counts[s]++;
      }
    }
    return counts;
  }, [delegations]);

  // Stats for Header Card
  const stats = useMemo(() => {
    const pendingReview = delegations.filter((d) => d.status === 'SUBMITTED').length;
    const inProgress = delegations.filter(
      (d) => d.status === 'PENDING' || d.status === 'IN_PROGRESS'
    ).length;
    const completed = delegations.filter((d) => d.status === 'COMPLETED').length;

    return {
      total: delegations.length,
      pendingReview,
      inProgress,
      completed,
      totalTemplates: sheets.length,
    };
  }, [delegations, sheets]);

  // Filtered Tasks
  const filteredDelegations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    return delegations.filter((item) => {
      // Status filter
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }

      // Search query
      if (q) {
        const titleMatch = item.title?.toLowerCase().includes(q);
        const descMatch = item.description?.toLowerCase().includes(q);
        const clientName = `${item.assignee?.firstName || ''} ${item.assignee?.lastName || ''}`.toLowerCase();
        const clientCompany = (item.assignee?.companyName || '').toLowerCase();
        const clientMatch = clientName.includes(q) || clientCompany.includes(q);
        const sheetMatch = item.sheet?.name?.toLowerCase().includes(q);

        if (!titleMatch && !descMatch && !clientMatch && !sheetMatch) {
          return false;
        }
      }

      return true;
    });
  }, [delegations, searchTerm, statusFilter]);

  // Filtered Sheets
  const filteredSheets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return sheets;

    return sheets.filter((sheet) => {
      const nameMatch = sheet.name?.toLowerCase().includes(q);
      const descMatch = sheet.description?.toLowerCase().includes(q);
      return nameMatch || descMatch;
    });
  }, [sheets, searchTerm]);

  // Handlers
  const handleOpenTask = (task: ConsumerDelegation) => {
    setSelectedTask(task);
    setShowVerifyModal(true);
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!apiUrl || !token) return;
    try {
      await consumerDelegationService.deleteDelegation(apiUrl, token, taskId);
      setDelegations((prev) => prev.filter((d) => d.id !== taskId));
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to delete task');
    }
  };

  const handleDeleteSheet = async (sheetId: string) => {
    if (!apiUrl || !token) return;
    try {
      await consumerDelegationService.deleteSheet(apiUrl, token, sheetId);
      setSheets((prev) => prev.filter((s) => s.id !== sheetId));
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to delete template sheet');
    }
  };

  const handleUseTemplate = (sheet: ConsumerSheet) => {
    setPreselectedSheet(sheet);
    setShowCreateTaskModal(true);
  };

  // Render Empty State
  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Brand.orange} />
          <Text style={[styles.loadingText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
            Loading client delegations...
          </Text>
        </View>
      );
    }

    if (activeTab === 'TASKS') {
      return (
        <View
          style={[
            styles.emptyBox,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View
            style={[
              styles.emptyIconCircle,
              {
                backgroundColor: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed',
              },
            ]}
          >
            <Feather name="inbox" size={26} color={Brand.orange} />
          </View>

          <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
            {searchTerm || statusFilter !== 'ALL'
              ? 'No Matching Tasks'
              : 'No Client Delegations Yet'}
          </Text>

          <Text style={[styles.emptySubtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
            {searchTerm || statusFilter !== 'ALL'
              ? 'Try adjusting your search keywords or clearing filters.'
              : 'Allocate form sheets and task deliverables directly to external clients.'}
          </Text>

          {!searchTerm && statusFilter === 'ALL' && (
            <TouchableOpacity
              style={styles.emptyActionBtn}
              onPress={() => {
                setPreselectedSheet(null);
                setShowCreateTaskModal(true);
              }}
              activeOpacity={0.8}
            >
              <Feather name="plus" size={14} color="#ffffff" style={{ marginRight: 6 }} />
              <Text style={styles.emptyActionBtnText}>Allocate New Task</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    // Templates empty
    return (
      <View
        style={[
          styles.emptyBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View
          style={[
            styles.emptyIconCircle,
            {
              backgroundColor: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed',
            },
          ]}
        >
          <Feather name="layers" size={26} color={Brand.orange} />
        </View>

        <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
          {searchTerm ? 'No Matching Templates' : 'No Form Templates Found'}
        </Text>

        <Text style={[styles.emptySubtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
          {searchTerm
            ? 'Try searching with another template keyword.'
            : 'Create reusable custom form templates with text, files, numbers, and dates.'}
        </Text>

        {!searchTerm && (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => setShowCreateSheetModal(true)}
            activeOpacity={0.8}
          >
            <Feather name="plus" size={14} color="#ffffff" style={{ marginRight: 6 }} />
            <Text style={styles.emptyActionBtnText}>Create New Template</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Screen Top Navbar matching app standard */}
      <View
        style={[
          styles.topNavbar,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Feather name="chevron-left" size={20} color={theme.text} />
          <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>Back</Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text
            style={[
              styles.navTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Client Delegation
          </Text>
          <Text
            style={[
              styles.navSub,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            {delegations.length} {delegations.length === 1 ? 'task' : 'tasks'} • {sheets.length} {sheets.length === 1 ? 'template' : 'templates'}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => loadData(true)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather
            name="refresh-cw"
            size={16}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
        </TouchableOpacity>
      </View>

      {/* Content List */}
      <View style={styles.body}>
        <FlatList
          data={activeTab === 'TASKS' ? (filteredDelegations as any[]) : (filteredSheets as any[])}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) =>
            activeTab === 'TASKS' ? (
              <ClientDelegationCard
                task={item as ConsumerDelegation}
                onPress={handleOpenTask}
                onVerify={handleOpenTask}
                onDelete={handleDeleteTask}
              />
            ) : (
              <ClientTemplateCard
                sheet={item as ConsumerSheet}
                onUseTemplate={handleUseTemplate}
                onViewFields={(sheet) => {
                  Alert.alert(
                    sheet.name,
                    `Template contains ${sheet.fields?.length || 0} fields:\n\n` +
                      (sheet.fields
                        ?.map((f, i) => `${i + 1}. ${f.name} (${f.type})${f.required ? ' *' : ''}`)
                        .join('\n') || 'No fields defined.')
                  );
                }}
                onDeleteSheet={handleDeleteSheet}
              />
            )
          }
          ListHeaderComponent={
            <>
              {/* Stats Card */}
              <ClientDelegationHeaderCard stats={stats} />

              {/* Filter & Search Bar */}
              <ClientDelegationFilterBar
                activeTab={activeTab}
                onTabChange={setActiveTab}
                taskCount={delegations.length}
                templateCount={sheets.length}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedStatus={statusFilter}
                onSelectStatus={setStatusFilter}
                statusCounts={statusCounts}
              />
            </>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={<View style={{ height: 100 }} />}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {/* Floating Action Button (FAB) matching Referral & Grievance */}
        <View style={styles.floatingActionContainer} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.floatingActionBtn}
            activeOpacity={0.88}
            onPress={() => {
              if (activeTab === 'TASKS') {
                setPreselectedSheet(null);
                setShowCreateTaskModal(true);
              } else {
                setShowCreateSheetModal(true);
              }
            }}
          >
            <Feather name="plus" size={17} color="#ffffff" />
            <Text style={styles.floatingActionBtnText}>
              {activeTab === 'TASKS' ? 'Allocate Client Task' : 'Create Form Template'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Verify / Review Task Modal */}
      {selectedTask && (
        <VerifyClientTaskModal
          visible={showVerifyModal}
          task={selectedTask}
          apiUrl={apiUrl || ''}
          token={token || ''}
          onClose={() => {
            setShowVerifyModal(false);
            setSelectedTask(null);
          }}
          onVerifySuccess={() => {
            setShowVerifyModal(false);
            setSelectedTask(null);
            loadData(true);
          }}
        />
      )}

      {/* Allocate Task Modal (Form) */}
      <CreateClientTaskModal
        visible={showCreateTaskModal}
        availableSheets={sheets}
        preselectedSheet={preselectedSheet}
        clients={clients}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onClose={() => {
          setShowCreateTaskModal(false);
          setPreselectedSheet(null);
        }}
        onSuccess={() => {
          setShowCreateTaskModal(false);
          setPreselectedSheet(null);
          loadData(true);
        }}
      />

      {/* Create Template Sheet Modal (Form) */}
      <CreateClientSheetModal
        visible={showCreateSheetModal}
        clients={clients}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onClose={() => setShowCreateSheetModal(false)}
        onSuccess={() => {
          setShowCreateSheetModal(false);
          loadData(true);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 52,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingRight: 8,
    gap: 2,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '500',
  },
  navTitleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  navSub: {
    fontSize: 11,
    marginTop: 1,
  },
  navRightBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    position: 'relative',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 18,
    maxWidth: 280,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  emptyActionBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
  },
  floatingActionContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 18,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
    gap: 8,
  },
  floatingActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
