// Breadcrumb: bas_mobile/src/app/staff/contacts.tsx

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
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  CrmContact,
  CrmAccountOption,
  ContactStatsSummary,
  crmContactService,
} from '../../services/crmContactService';
import {
  ContactHeaderCard,
  ContactFilterBar,
  ContactCard,
  ContactDetailModal,
  CreateContactModal,
} from '../../components/staff/contacts';

export default function StaffContactsScreen() {
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { isDark } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  // Data State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [accounts, setAccounts] = useState<CrmAccountOption[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGender, setSelectedGender] = useState('ALL');

  // Modals State
  const [selectedContact, setSelectedContact] = useState<CrmContact | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Fetch linked accounts for dropdown
  const loadAccounts = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const list = await crmContactService.fetchAccounts(apiUrl, token);
      setAccounts(list);
    } catch {
      // Ignore fallback
    }
  }, [apiUrl, token]);

  // Fetch contacts from backend
  const loadContacts = useCallback(
    async (isRefresh = false, pageNum = 1) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await crmContactService.fetchContacts(apiUrl, token, {
          search: searchTerm.trim() || undefined,
          gender: selectedGender !== 'ALL' ? selectedGender : undefined,
          page: pageNum,
          limit: 30,
        });

        if (pageNum === 1) {
          setContacts(res.data);
        } else {
          setContacts((prev) => [...prev, ...res.data]);
        }

        setPage(pageNum);
        setTotalPages(res.meta.totalPages);
        setTotalRecords(res.meta.total);
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to load contacts');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, searchTerm, selectedGender]
  );

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    loadContacts(false, 1);
  }, [loadContacts]);

  // Hardware Back Button Handler for Android
  const handleBack = useCallback(() => {
    router.replace('/staff/settings' as any);
  }, [router]);

  useFocusEffect(
    useCallback(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [handleBack])
  );

  // Computed metrics
  const stats: ContactStatsSummary = useMemo(() => {
    return crmContactService.calculateStats(contacts);
  }, [contacts]);

  // Gender Counts for Filter Pills
  const genderCounts = useMemo(() => {
    let maleCount = 0;
    let femaleCount = 0;
    let otherCount = 0;

    for (const c of contacts) {
      const g = (c.gender || '').toUpperCase();
      if (g === 'MALE') maleCount++;
      else if (g === 'FEMALE') femaleCount++;
      else if (g) otherCount++;
    }

    return {
      ALL: contacts.length,
      MALE: maleCount,
      FEMALE: femaleCount,
      OTHER: otherCount,
    };
  }, [contacts]);

  // Filtered List on Frontend for instant search response
  const filteredContacts = useMemo(() => {
    return contacts.filter((c) => {
      const q = searchTerm.trim().toLowerCase();
      if (selectedGender !== 'ALL' && (c.gender || '').toUpperCase() !== selectedGender) {
        return false;
      }
      if (!q) return true;

      const nameMatch =
        (c.name || '').toLowerCase().includes(q) ||
        `${c.firstName || ''} ${c.lastName || ''}`.toLowerCase().includes(q);
      const emailMatch = (c.emailId || '').toLowerCase().includes(q);
      const phoneMatch = (c.phoneNumber || '').toLowerCase().includes(q);
      const desigMatch = (c.designation || '').toLowerCase().includes(q);
      const entityMatch =
        (c.account?.name || '').toLowerCase().includes(q) ||
        (c.client?.companyName || '').toLowerCase().includes(q) ||
        (c.accountName || '').toLowerCase().includes(q) ||
        (c.clientName || '').toLowerCase().includes(q);

      return nameMatch || emailMatch || phoneMatch || desigMatch || entityMatch;
    });
  }, [contacts, searchTerm, selectedGender]);

  // Handlers
  const handleOpenNewContact = () => {
    setSelectedContact(null);
    setShowCreateModal(true);
  };

  const handleOpenEdit = (contact: CrmContact) => {
    setSelectedContact(contact);
    setShowCreateModal(true);
  };

  const handleOpenDetail = (contact: CrmContact) => {
    setSelectedContact(contact);
    setShowDetailModal(true);
  };

  // Submit Handler: Create or Update Contact
  const handleCreateOrUpdateSubmit = async (payload: Partial<CrmContact>) => {
    if (!apiUrl || !token) return;
    if (selectedContact && selectedContact.id) {
      await crmContactService.updateContact(apiUrl, token, selectedContact.id, payload);
    } else {
      await crmContactService.createContact(apiUrl, token, payload);
    }
    loadContacts(true, 1);
  };

  // Delete Handler
  const handleDeleteContact = async (id: string) => {
    if (!apiUrl || !token) return;
    try {
      await crmContactService.deleteContact(apiUrl, token, id);
      setShowDetailModal(false);
      loadContacts(true, 1);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to delete contact');
    }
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
          onPress={handleBack}
          style={styles.backBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Go Back"
        >
          <Feather name="chevron-left" size={20} color={isDark ? '#ffffff' : '#0f172a'} />
          <Text style={[styles.backBtnText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>Back</Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text style={[styles.navTitle, { color: isDark ? '#ffffff' : '#0f172a' }]} numberOfLines={1}>
            Contacts
          </Text>
        </View>

        <View style={styles.navRightWrap}>
          <TouchableOpacity
            onPress={() => loadContacts(true, 1)}
            style={[
              styles.refreshBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
            ]}
            activeOpacity={0.7}
            disabled={refreshing}
            accessibilityLabel="Refresh Contacts"
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={Brand.orange} />
            ) : (
              <Feather
                name="refresh-cw"
                size={14}
                color={isDark ? '#ffffff' : '#0f172a'}
              />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Virtualized Contacts List */}
      <FlatList
        data={filteredContacts}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadContacts(true, 1)}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
        ListHeaderComponent={
          <>
            {/* Header Metrics Card */}
            <ContactHeaderCard stats={stats} onNewContact={handleOpenNewContact} />

            {/* Filter Bar with Search & Gender Pills */}
            <ContactFilterBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedGender={selectedGender}
              onGenderChange={setSelectedGender}
              genderCounts={genderCounts}
            />
          </>
        }
        renderItem={({ item, index }) => (
          <ContactCard
            contact={item}
            index={index}
            onPress={() => handleOpenDetail(item)}
            onEdit={() => handleOpenEdit(item)}
            onDelete={() => handleDeleteContact(item.id)}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <SkeletonLoader type="list" count={4} />
          ) : (
            <View style={styles.emptyContainer}>
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: isDark ? '#261b11' : Brand.orangeBg },
                ]}
              >
                <Feather name="users" size={28} color={Brand.orange} />
              </View>
              <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                No Contacts Found
              </Text>
              <Text style={[styles.emptySubtitle, { color: isDark ? '#737373' : '#64748b' }]}>
                {searchTerm || selectedGender !== 'ALL'
                  ? 'No contacts match your current search or gender filter criteria.'
                  : 'You have zero contacts recorded in your CRM directory.'}
              </Text>
              <TouchableOpacity
                style={[styles.emptyActionBtn, { backgroundColor: Brand.orange }]}
                onPress={handleOpenNewContact}
                activeOpacity={0.8}
              >
                <Feather name="plus" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.emptyActionBtnText}>Add First Contact</Text>
              </TouchableOpacity>
            </View>
          )
        }
      />

      {/* 1. Detail Drawer Modal */}
      <ContactDetailModal
        visible={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        contact={selectedContact}
        onEdit={(contact) => {
          setShowDetailModal(false);
          handleOpenEdit(contact);
        }}
        onDelete={handleDeleteContact}
      />

      {/* 2. Create / Edit Contact Modal */}
      <CreateContactModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateOrUpdateSubmit}
        initialContact={selectedContact}
        accounts={accounts}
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
  navTitleContainer: {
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
    paddingBottom: 110,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 50,
    paddingHorizontal: 30,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

