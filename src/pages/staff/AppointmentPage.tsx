import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  BackHandler,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  Appointment,
  ClientItem,
  DepartmentItem,
  appointmentService,
  AppointmentHeader,
  AppointmentList,
  AppointmentDetailsModal,
  AppointmentFormModal,
} from '../../components/staff/appointment';

export default function AppointmentPage() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { token, apiUrl, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  const currentEmployeeId = user?.employeeId || user?.employee?.id || user?.userId || user?.id || '';
  const canCreate = hasCapability('create_appointment');
  const canEdit = hasCapability('edit_appointment');

  // Hardware back handler
  useFocusEffect(
    useCallback(() => {
    const onBackPress = () => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/staff/settings' as any);
      }
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [router])
  );

  // State
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Appointment | null>(null);
  const [viewingItem, setViewingItem] = useState<Appointment | null>(null);

  // Stats calculation
  const stats = useMemo(() => {
    const list = Array.isArray(appointments) ? appointments : [];
    const now = new Date();
    return {
      total: list.length,
      upcoming: list.filter((a) => {
        try {
          return new Date(a.startTime) > now && a.status !== 'CANCELLED';
        } catch {
          return a.status === 'SCHEDULED' || a.status === 'CONFIRMED';
        }
      }).length,
      completed: list.filter((a) => a.status === 'COMPLETED').length,
      cancelled: list.filter((a) => a.status === 'CANCELLED').length,
    };
  }, [appointments]);

  // Fetch Appointments
  const fetchAppointmentsData = useCallback(
    async (force: boolean = false) => {
      if (!currentEmployeeId) return;
      try {
        setErrorMessage(null);
        const data = await appointmentService.getMyAppointments(
          apiUrl,
          token,
          currentEmployeeId,
          undefined,
          force
        );
        setAppointments(Array.isArray(data) ? data : []);
      } catch (err: any) {
        console.warn('Fetch appointments error:', err.message || err);
        setErrorMessage(err.message || 'Unable to load appointments.');
      }
    },
    [apiUrl, token, currentEmployeeId]
  );

  // Fetch Metadata (Clients & Departments)
  const fetchMetadata = useCallback(async () => {
    if (!token) return;
    try {
      const [cList, dList] = await Promise.all([
        appointmentService.getClients(apiUrl, token),
        appointmentService.getDepartments(apiUrl, token),
      ]);
      setClients(cList);
      setDepartments(dList);
    } catch (err: any) {
      console.warn('Fetch metadata error:', err.message || err);
    }
  }, [apiUrl, token]);

  // Initial load
  const loadAll = useCallback(
    async (force: boolean = false) => {
      setLoading(true);
      await Promise.all([fetchAppointmentsData(force), fetchMetadata()]);
      setLoading(false);
    },
    [fetchAppointmentsData, fetchMetadata]
  );

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  // Pull to refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    appointmentService.invalidateCache();
    await Promise.all([fetchAppointmentsData(true), fetchMetadata()]);
    setRefreshing(false);
  }, [fetchAppointmentsData, fetchMetadata]);

  // Handlers
  const handleOpenCreate = () => {
    setEditingItem(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (item: Appointment) => {
    setEditingItem(item);
    setIsFormOpen(true);
  };

  const handleCancelAppointment = (apt: Appointment) => {
    const doCancel = async () => {
      try {
        await appointmentService.updateAppointment(apiUrl, token, apt.id, {
          status: 'CANCELLED',
        });
        if (Platform.OS === 'web') {
          window.alert('Appointment cancelled successfully.');
        } else {
          Alert.alert('Cancelled', 'Appointment cancelled successfully.');
        }
        fetchAppointmentsData(true);
      } catch (err: any) {
        const msg = err.message || 'Failed to cancel appointment.';
        if (Platform.OS === 'web') {
          window.alert(msg);
        } else {
          Alert.alert('Error', msg);
        }
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Are you sure you want to cancel "${apt.title}"?`)) {
        doCancel();
      }
    } else {
      Alert.alert(
        'Cancel Appointment',
        `Are you sure you want to cancel "${apt.title}"?`,
        [
          { text: 'Keep Appointment', style: 'cancel' },
          {
            text: 'Yes, Cancel',
            style: 'destructive',
            onPress: doCancel,
          },
        ]
      );
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={['top']}
    >
      <View style={styles.mainWrapper}>
        {/* Sleek Top Navigation Bar */}
        <View
          style={[
            styles.topNavBar,
            {
              backgroundColor: theme.background,
              borderBottomColor: isDark ? '#262626' : '#f1f5f9',
            },
          ]}
        >
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.7}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/staff/settings' as any);
              }
            }}
          >
            <Feather name="chevron-left" size={20} color={theme.text} />
            <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>Back</Text>
          </TouchableOpacity>

          <Text style={[styles.pageNavTitle, { color: theme.text }]}>Appointments</Text>

          <TouchableOpacity
            style={[styles.refreshNavBtn, { backgroundColor: isDark ? '#222222' : '#f1f5f9' }]}
            activeOpacity={0.7}
            onPress={onRefresh}
          >
            <Feather
              name="refresh-cw"
              size={13}
              color={refreshing ? Brand.orange : theme.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={[styles.container, { backgroundColor: theme.background }]}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Brand.orange}
              colors={[Brand.orange]}
            />
          }
        >
          {/* Header Banner */}
          <AppointmentHeader
            onNewClick={handleOpenCreate}
            canCreate={canCreate}
            stats={stats}
          />

          {/* Error Banner if any */}
          {errorMessage && (
            <View style={styles.errorBanner}>
              <Feather name="alert-circle" size={15} color="#ef4444" />
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
              <TouchableOpacity onPress={() => fetchAppointmentsData(true)} style={styles.retryBtn}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Main Appointment List */}
          <AppointmentList
            data={appointments}
            loading={loading}
            onRefresh={onRefresh}
            onView={(item) => setViewingItem(item)}
            onEdit={canEdit ? handleOpenEdit : undefined}
            onCancel={handleCancelAppointment}
            canEdit={canEdit}
            onNewClick={handleOpenCreate}
            canCreate={canCreate}
          />
        </ScrollView>

        {/* Floating Action Button (FAB) for fast one-hand tap */}
        {canCreate && (
          <View style={[styles.fabWrap, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.fabBtn}
              activeOpacity={0.88}
              onPress={handleOpenCreate}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.fabBtnText}>New Appointment</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Details View Modal */}
        <AppointmentDetailsModal
          visible={!!viewingItem}
          appointment={viewingItem}
          onClose={() => setViewingItem(null)}
          onEdit={(apt) => {
            setViewingItem(null);
            handleOpenEdit(apt);
          }}
          onCancel={(apt) => {
            setViewingItem(null);
            handleCancelAppointment(apt);
          }}
          canEdit={canEdit}
        />

        {/* Create / Edit Form Modal */}
        <AppointmentFormModal
          visible={isFormOpen}
          onClose={() => {
            setIsFormOpen(false);
            setEditingItem(null);
          }}
          onSuccess={() => {
            fetchAppointmentsData(true);
          }}
          clients={clients}
          departments={departments}
          currentEmployeeId={currentEmployeeId}
          apiUrl={apiUrl}
          token={token}
          initialData={editingItem}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  mainWrapper: {
    flex: 1,
  },
  topNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pageNavTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  refreshNavBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 80,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    padding: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#ef4444',
    fontWeight: '600',
  },
  retryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#ef4444',
    borderRadius: 8,
  },
  retryBtnText: {
    fontSize: 11,
    color: '#ffffff',
    fontWeight: '700',
  },
  fabWrap: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Brand.orange,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  fabBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});

