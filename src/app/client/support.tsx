import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { StatusBadge } from '../../components/client';
import { ClientSupportTicket } from '../../client/types';

const INITIAL_TICKETS: ClientSupportTicket[] = [
  {
    id: 't-1',
    ticketNumber: 'TCK-9412',
    subject: 'E-Invoicing API Schema Integration Query',
    category: 'GST',
    status: 'open',
    lastUpdated: '1 hour ago',
  },
  {
    id: 't-2',
    ticketNumber: 'TCK-8801',
    subject: 'Quarter 1 Advance Tax Challan Copy Request',
    category: 'Billing',
    status: 'resolved',
    lastUpdated: 'Oct 22, 2026',
  },
];

export default function ClientSupportScreen() {
  const { theme, isDark } = useTheme();
  const { token, apiUrl } = useAuth();
  const { onScroll: onTabBarScroll } = useTabBarScroll();
  const [tickets, setTickets] = useState<ClientSupportTicket[]>(INITIAL_TICKETS);
  const [refreshing, setRefreshing] = useState(false);
  const [showNewTicketModal, setShowNewTicketModal] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState<'GST' | 'Billing' | 'Tally' | 'General'>('GST');

  const fetchTickets = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const res = await fetch(`${apiUrl}/consumer/complaints?_t=${Date.now()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Cache-Control': 'no-cache',
        },
      });
      if (res.ok) {
        const raw = await res.json();
        const list = Array.isArray(raw) ? raw : raw?.data || [];
        if (list.length > 0) {
          const mapped: ClientSupportTicket[] = list.map((c: any) => ({
            id: String(c.id),
            ticketNumber: c.ticketNumber || `TCK-${String(c.id).substring(0, 4).toUpperCase()}`,
            subject: c.title || c.subject || 'Support Request',
            category: (c.category || 'General') as any,
            status: (String(c.status || 'open').toLowerCase() === 'resolved' ? 'resolved' : 'open') as any,
            lastUpdated: c.updatedAt ? new Date(c.updatedAt).toLocaleDateString() : 'Recently',
          }));
          setTickets(mapped);
        }
      }
    } catch (e) {
      console.warn('Support ticket refresh error:', e);
    }
  }, [apiUrl, token]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchTickets();
    } finally {
      setRefreshing(false);
    }
  }, [fetchTickets]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleCreateTicket = () => {
    if (!ticketSubject.trim()) return;
    const newT: ClientSupportTicket = {
      id: `t-${Date.now()}`,
      ticketNumber: `TCK-${Math.floor(1000 + Math.random() * 9000)}`,
      subject: ticketSubject.trim(),
      category: ticketCategory,
      status: 'open',
      lastUpdated: 'Just now',
    };
    setTickets([newT, ...tickets]);
    setTicketSubject('');
    setShowNewTicketModal(false);
    if (Platform.OS === 'web') {
      window.alert('Ticket submitted successfully.');
    } else {
      Alert.alert('Ticket Created', 'Your relationship manager has been notified.');
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.headerBg }]}>
      <View style={[styles.header, { backgroundColor: theme.headerBg }]}>
        <View>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Help & Support</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Dedicated assistance & relationship manager channel
          </Text>
        </View>

        <TouchableOpacity
          style={styles.newTicketBtn}
          onPress={() => setShowNewTicketModal(true)}
        >
          <Feather name="plus" size={16} color="#ffffff" />
          <Text style={styles.newTicketText}>New Ticket</Text>
        </TouchableOpacity>
      </View>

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
        {/* Relationship Manager Contact Box */}
        <View style={[styles.rmBox, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={styles.rmLeft}>
            <View style={[styles.rmAvatar, { backgroundColor: Brand.orange }]}>
              <Text style={styles.rmAvatarText}>VM</Text>
            </View>
            <View>
              <Text style={[styles.rmName, { color: theme.text }]}>Vikram Malhotra</Text>
              <Text style={[styles.rmRole, { color: theme.textSecondary }]}>
                Dedicated Relationship Manager
              </Text>
              <Text style={[styles.rmAvailability, { color: '#16a34a' }]}>
                ● Available (Response within 30 mins)
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.callBtn, { backgroundColor: isDark ? primaryAlpha(0.2) : Brand.orangeBg }]}
            onPress={() => Alert.alert('Direct Line', 'Connecting to Relationship Manager line: +91 98110 XXXXX')}
          >
            <Feather name="phone-call" size={16} color={Brand.orange} />
          </TouchableOpacity>
        </View>

        {/* Tickets Section */}
        <Text style={[styles.sectionHeading, { color: theme.textMuted }]}>SUPPORT TICKETS</Text>
        <View style={styles.list}>
          {tickets.map((tck) => (
            <View
              key={tck.id}
              style={[
                styles.ticketCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <View style={styles.ticketTop}>
                <View style={styles.ticketNumRow}>
                  <Text style={[styles.ticketNum, { color: Brand.orange }]}>{tck.ticketNumber}</Text>
                  <Text style={[styles.ticketCat, { color: theme.textMuted }]}>• {tck.category}</Text>
                </View>

                <StatusBadge
                  label={tck.status === 'resolved' ? 'Resolved' : 'Active'}
                  variant={tck.status === 'resolved' ? 'success' : 'info'}
                  size="sm"
                />
              </View>

              <Text style={[styles.ticketSubject, { color: theme.text }]}>{tck.subject}</Text>

              <View style={[styles.ticketBottom, { borderTopColor: theme.border }]}>
                <Text style={[styles.updatedText, { color: theme.textMuted }]}>
                  Updated {tck.lastUpdated}
                </Text>
                <TouchableOpacity
                  style={styles.viewRow}
                  onPress={() => Alert.alert('Ticket Thread', `Opening discussion for ${tck.ticketNumber}`)}
                >
                  <Text style={[styles.viewText, { color: Brand.orange }]}>View Thread</Text>
                  <Feather name="chevron-right" size={14} color={Brand.orange} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* New Ticket Modal */}
      {showNewTicketModal && (
        <Modal visible={showNewTicketModal} transparent animationType="fade" onRequestClose={() => setShowNewTicketModal(false)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.card, borderColor: theme.cardBorder, borderWidth: 1 }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>Raise Support Ticket</Text>
                <TouchableOpacity onPress={() => setShowNewTicketModal(false)}>
                  <Feather name="x" size={20} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.modalSub, { color: theme.textSecondary }]}>
                Describe your inquiry or grievance and our team will attend to it.
              </Text>

              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                value={ticketSubject}
                onChangeText={setTicketSubject}
                placeholder="Brief summary of issue or question..."
                placeholderTextColor={theme.textMuted}
              />

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalCancel} onPress={() => setShowNewTicketModal(false)}>
                  <Text style={[styles.cancelText, { color: theme.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalSubmit} onPress={handleCreateTicket}>
                  <Text style={styles.submitText}>Submit</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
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
  newTicketBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  newTicketText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  rmBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 20,
  },
  rmLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rmAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rmAvatarText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  rmName: {
    fontSize: 14,
    fontWeight: '800',
  },
  rmRole: {
    fontSize: 11,
    marginTop: 2,
  },
  rmAvailability: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
    marginLeft: 4,
  },
  list: {
    gap: 12,
  },
  ticketCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  ticketTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ticketNumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ticketNum: {
    fontSize: 13,
    fontWeight: '800',
  },
  ticketCat: {
    fontSize: 11,
  },
  ticketSubject: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },
  ticketBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  updatedText: {
    fontSize: 11,
  },
  viewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewText: {
    fontSize: 11,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 12,
    marginBottom: 14,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancel: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  cancelText: {
    fontWeight: '700',
    fontSize: 13,
  },
  modalSubmit: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  submitText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
  },
});
