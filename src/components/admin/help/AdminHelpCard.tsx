// Breadcrumb: bas_mobile/src/components/admin/help/AdminHelpCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminHelpRequest,
  formatCategoryLabel,
  formatShortDate,
  formatUserName,
  getInitials,
  getPriorityTheme,
  getStatusTheme,
} from './adminHelpService';

export interface AdminHelpCardProps {
  ticket: AdminHelpRequest;
  onPress: (ticket: AdminHelpRequest) => void;
}

export const AdminHelpCard: React.FC<AdminHelpCardProps> = ({
  ticket,
  onPress,
}) => {
  const { isDark } = useTheme();
  const statusTheme = getStatusTheme(ticket.status, isDark);
  const priorityTheme = getPriorityTheme(ticket.priority, isDark);

  const requesterName = formatUserName(ticket.requester);
  const resolverName = formatUserName(ticket.resolver);
  const initial = getInitials(requesterName);
  const msgCount = Array.isArray(ticket.chatMessages)
    ? ticket.chatMessages.length
    : 0;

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
        onPress(ticket);
      }}
      activeOpacity={0.78}
    >
      {/* Top Row matching AdminReferralCard */}
      <View style={styles.topRow}>
        <View style={styles.nameSection}>
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.15)'
                  : '#fff7ed',
              },
            ]}
          >
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <View style={styles.nameWrapper}>
            <Text
              style={[
                styles.title,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {ticket.title}
            </Text>
            <View style={styles.subRow}>
              <Feather
                name="tag"
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.subText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {ticket.ticketNumber || 'SLIP'} •{' '}
                {formatCategoryLabel(ticket.category)}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: statusTheme.bg,
              borderColor: statusTheme.border,
            },
          ]}
        >
          <View
            style={[styles.statusDot, { backgroundColor: statusTheme.dot }]}
          />
          <Text style={[styles.statusText, { color: statusTheme.text }]}>
            {statusTheme.label}
          </Text>
        </View>
      </View>

      {/* Highlight Pill Row matching AdminReferralCard referrerRow */}
      <View
        style={[
          styles.transferPillRow,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="user-check" size={11} color={Brand.orange} />
        <Text
          style={[
            styles.transferText,
            { color: isDark ? '#a8a29e' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          <Text
            style={{
              color: isDark ? '#f5f5f4' : '#0f172a',
              fontWeight: '700',
            }}
          >
            {requesterName}
          </Text>
          {'  ->  '}
          <Text
            style={{
              color: isDark ? '#f5f5f4' : '#0f172a',
              fontWeight: '700',
            }}
          >
            {resolverName}
          </Text>
        </Text>

        <View
          style={[
            styles.priorityPill,
            {
              backgroundColor: priorityTheme.bg,
              borderColor: priorityTheme.border,
            },
          ]}
        >
          <Text style={[styles.priorityText, { color: priorityTheme.text }]}>
            {priorityTheme.label}
          </Text>
        </View>
      </View>

      {!!ticket.description && (
        <Text
          style={[
            styles.description,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          "{ticket.description}"
        </Text>
      )}

      {/* Bottom Meta Row matching AdminReferralCard */}
      <View
        style={[
          styles.bottomMetaRow,
          {
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.06)'
              : 'rgba(0, 0, 0, 0.05)',
          },
        ]}
      >
        <View style={styles.metaLeftRow}>
          <View style={styles.metaItem}>
            <Feather
              name="clock"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.dateText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              {formatShortDate(ticket.createdAt)}
            </Text>
          </View>

          {!!ticket.dueDate && (
            <View style={styles.metaItem}>
              <Feather name="calendar" size={11} color={Brand.orange} />
              <Text style={[styles.dateText, { color: Brand.orange }]}>
                Due {formatShortDate(ticket.dueDate)}
              </Text>
            </View>
          )}

          {!!ticket.attachmentUrl && (
            <Feather
              name="paperclip"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
            />
          )}

          {msgCount > 0 && (
            <View style={styles.metaItem}>
              <Feather
                name="message-square"
                size={11}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
              <Text
                style={[
                  styles.dateText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {msgCount}
              </Text>
            </View>
          )}

          {!!ticket.rating && (
            <View style={styles.metaItem}>
              <Feather name="star" size={11} color="#f59e0b" />
              <Text style={[styles.dateText, { color: '#f59e0b' }]}>
                {ticket.rating}
              </Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          style={[styles.detailsBtn, { backgroundColor: Brand.orange }]}
          onPress={() => {
            hapticFeedback.selection();
            onPress(ticket);
          }}
          activeOpacity={0.82}
        >
          <Feather
            name="eye"
            size={10}
            color="#ffffff"
            style={{ marginRight: 4 }}
          />
          <Text style={styles.detailsBtnText}>Details</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '800',
    color: Brand.orange,
  },
  nameWrapper: {
    flex: 1,
  },
  title: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  subText: {
    fontSize: 11,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  transferPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  transferText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  priorityPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  priorityText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  description: {
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 10,
  },
  metaLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    flex: 1,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 8,
  },
  detailsBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
});
