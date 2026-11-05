import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { StatusBadge } from '../../common/ui/StatusBadge';

export const ClientSupportCard: React.FC = () => {
  const { theme, isDark } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: theme.cardBorder,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: isDark ? 'rgba(14,165,233,0.18)' : '#f0f9ff' },
            ]}
          >
            <Feather name="headphones" size={16} color="#0ea5e9" />
          </View>
          <Text style={[styles.title, { color: theme.text }]}>Dedicated Support</Text>
        </View>
        <StatusBadge label="1 Open Ticket" variant="info" size="sm" />
      </View>

      {/* Relationship Manager Contact Box */}
      <View style={[styles.managerBox, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
        <View style={styles.managerLeft}>
          <View style={[styles.avatarBox, { backgroundColor: '#0ea5e9' }]}>
            <Text style={styles.avatarText}>VM</Text>
          </View>
          <View>
            <Text style={[styles.managerName, { color: theme.text }]}>Vikram Malhotra</Text>
            <Text style={[styles.managerRole, { color: theme.textSecondary }]}>
              Senior Relationship Manager
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.chatBtn, { backgroundColor: isDark ? 'rgba(14,165,233,0.2)' : '#e0f2fe' }]}
        >
          <Feather name="message-square" size={16} color="#0ea5e9" />
        </TouchableOpacity>
      </View>

      {/* Active Ticket */}
      <View style={[styles.ticketBox, { borderTopWidth: 1, borderTopColor: theme.border }]}>
        <View style={styles.ticketTop}>
          <Text style={[styles.ticketId, { color: theme.textMuted }]}>#TCK-9412</Text>
          <Text style={[styles.ticketTime, { color: theme.textMuted }]}>Updated 1h ago</Text>
        </View>
        <Text style={[styles.ticketSubject, { color: theme.text }]}>
          E-Invoicing API Schema Integration Query
        </Text>
        <Text style={[styles.ticketMsg, { color: theme.textSecondary }]}>
          Technical team is verifying your GSTN portal credentials.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    marginTop: 18,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  managerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  managerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  managerName: {
    fontSize: 13,
    fontWeight: '700',
  },
  managerRole: {
    fontSize: 11,
    marginTop: 1,
  },
  chatBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticketBox: {
    paddingTop: 10,
  },
  ticketTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  ticketId: {
    fontSize: 11,
    fontWeight: '700',
  },
  ticketTime: {
    fontSize: 10,
  },
  ticketSubject: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  ticketMsg: {
    fontSize: 11,
    marginTop: 2,
  },
});
