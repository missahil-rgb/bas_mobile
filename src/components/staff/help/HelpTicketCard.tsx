// Breadcrumb: bas_mobile/src/components/staff/help/HelpTicketCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { HelpTicket, helpService } from './helpService';

export interface HelpTicketCardProps {
  ticket: HelpTicket;
  viewMode: 'asked' | 'todo';
  onPress: () => void;
  onAccept?: (ticket: HelpTicket) => void;
  onReject?: (ticket: HelpTicket) => void;
  onComplete?: (ticket: HelpTicket) => void;
  isAccepting?: boolean;
  isRejecting?: boolean;
  isCompleting?: boolean;
}

export const HelpTicketCard: React.FC<HelpTicketCardProps> = ({
  ticket,
  viewMode,
  onPress,
  onAccept,
  onReject,
  onComplete,
  isAccepting = false,
  isRejecting = false,
  isCompleting = false,
}) => {
  const { theme, isDark } = useTheme();

  const statusTheme = helpService.getStatusTheme(ticket.status);
  const priorityTheme = helpService.getPriorityTheme(ticket.priority);
  const categoryLabel = helpService.getCategoryLabel(ticket.category);
  const categoryIcon = helpService.getCategoryIcon(ticket.category);
  const relativeTime = helpService.getRelativeTime(ticket.createdAt);

  const colleague = viewMode === 'asked' ? ticket.resolver : ticket.requester;
  const colleagueName = colleague?.employee
    ? `${colleague.employee.firstName || ''} ${colleague.employee.lastName || ''
      }`.trim() || colleague.username || 'Staff Member'
    : colleague?.username || 'Staff Member';

  const messageCount = ticket.chatMessages?.length || 0;
  const hasAttachment = Boolean(ticket.attachmentUrl);

  const statusUpper = (ticket.status || '').toUpperCase();
  const isPendingIncoming = viewMode === 'todo' && statusUpper === 'PENDING';
  const isAcceptedTodo =
    viewMode === 'todo' && (statusUpper === 'IN_PROGRESS' || statusUpper === 'ACCEPTED');

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      {/* Top Meta Row: Ticket Number & Priority/Status Badges */}
      <View style={styles.topRow}>
        <View style={styles.ticketNoWrapper}>
          <Feather
            name="tag"
            size={11}
            color={Brand.orange}
            style={styles.ticketNoIcon}
          />
          <Text
            style={[
              styles.ticketNoText,
              { color: isDark ? '#f5f5f5' : '#0f172a' },
            ]}
          >
            {ticket.ticketNumber || `#${ticket.id?.slice(0, 6)}`}
          </Text>
        </View>

        <View style={styles.badgesRight}>
          {ticket.priority && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: priorityTheme.bg,
                  borderColor: priorityTheme.border,
                },
              ]}
            >
              <Text
                style={[styles.badgeText, { color: priorityTheme.color }]}
              >
                {priorityTheme.label}
              </Text>
            </View>
          )}

          <View
            style={[
              styles.badge,
              {
                backgroundColor: statusTheme.bg,
                borderColor: statusTheme.border,
              },
            ]}
          >
            <Feather
              name={statusTheme.icon as any}
              size={9}
              color={statusTheme.color}
              style={{ marginRight: 3 }}
            />
            <Text style={[styles.badgeText, { color: statusTheme.color }]}>
              {statusTheme.label}
            </Text>
          </View>
        </View>
      </View>

      {/* Title */}
      <Text
        style={[
          styles.titleText,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
        numberOfLines={1}
      >
        {ticket.title}
      </Text>

      {/* Description Snippet (Compact 1 Line) */}
      {ticket.description ? (
        <Text
          style={[
            styles.descSnippet,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          {ticket.description}
        </Text>
      ) : null}

      {/* Compact Meta Row: Colleague & Category */}
      <View style={styles.metaRow}>
        {/* Colleague Info */}
        <View style={styles.colleagueInfo}>
          <Feather
            name={viewMode === 'asked' ? 'user-check' : 'user'}
            size={11}
            color={isDark ? '#737373' : '#94a3b8'}
          />
          <Text
            style={[
              styles.colleagueText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
            numberOfLines={1}
          >
            {viewMode === 'asked' ? 'To: ' : 'From: '}
            <Text
              style={{
                color: isDark ? '#e5e5e5' : '#334155',
                fontWeight: '600',
              }}
            >
              {colleagueName}
            </Text>
          </Text>
        </View>

        {/* Category Pill */}
        <View
          style={[
            styles.categoryPill,
            {
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.05)'
                : '#f1f5f9',
              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name={categoryIcon as any}
            size={10}
            color={Brand.orange}
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.categoryPillText,
              { color: isDark ? '#d4d4d4' : '#475569' },
            ]}
          >
            {categoryLabel}
          </Text>
        </View>

        {/* Indicators */}
        <View style={styles.indicatorsRight}>
          {hasAttachment && (
            <Feather
              name="paperclip"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
            />
          )}

          {messageCount > 0 && (
            <View style={styles.msgIndicator}>
              <Feather
                name="message-circle"
                size={11}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.indicatorText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                {messageCount}
              </Text>
            </View>
          )}

          <Text
            style={[
              styles.timeText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            {relativeTime}
          </Text>
        </View>
      </View>

      {/* Direct Accept / Reject Buttons for Incoming Tickets */}
      {isPendingIncoming && onAccept && onReject && (
        <View
          style={[
            styles.cardActionRow,
            {
              borderTopColor: isDark
                ? 'rgba(255, 255, 255, 0.07)'
                : 'rgba(0, 0, 0, 0.05)',
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.cardActionRejectBtn,
              {
                borderColor: isDark
                  ? 'rgba(239, 68, 68, 0.35)'
                  : 'rgba(239, 68, 68, 0.25)',
              },
            ]}
            onPress={(e) => {
              e.stopPropagation();
              onReject(ticket);
            }}
            disabled={isRejecting || isAccepting}
            activeOpacity={0.7}
          >
            {isRejecting ? (
              <ActivityIndicator size="small" color="#ef4444" />
            ) : (
              <>
                <Feather name="x" size={13} color="#ef4444" />
                <Text style={styles.cardActionRejectText}>Reject</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cardActionAcceptBtn}
            onPress={(e) => {
              e.stopPropagation();
              onAccept(ticket);
            }}
            disabled={isAccepting || isRejecting}
            activeOpacity={0.8}
          >
            {isAccepting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Feather name="check" size={13} color="#ffffff" />
                <Text style={styles.cardActionAcceptText}>Accept</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Direct Complete Button for Accepted / In-Progress Tickets */}
      {isAcceptedTodo && onComplete && (
        <View
          style={[
            styles.cardActionRow,
            {
              borderTopColor: isDark
                ? 'rgba(255, 255, 255, 0.07)'
                : 'rgba(0, 0, 0, 0.05)',
            },
          ]}
        >
          <TouchableOpacity
            style={styles.cardActionCompleteBtn}
            onPress={(e) => {
              e.stopPropagation();
              onComplete(ticket);
            }}
            disabled={isCompleting}
            activeOpacity={0.8}
          >
            {isCompleting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Feather name="check-circle" size={13} color="#ffffff" />
                <Text style={styles.cardActionCompleteText}>
                  Complete Ticket
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingTop: 10,
    paddingBottom: 10,
    marginHorizontal: 16,
    marginBottom: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 4,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  ticketNoWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ticketNoIcon: {
    marginRight: 4,
  },
  ticketNoText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  badgesRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  titleText: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
    marginBottom: 3,
  },
  descSnippet: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  colleagueInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 6,
  },
  colleagueText: {
    fontSize: 11,
    marginLeft: 4,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  categoryPillText: {
    fontSize: 10,
    fontWeight: '600',
  },
  indicatorsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  msgIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  indicatorText: {
    fontSize: 10,
    fontWeight: '600',
  },
  timeText: {
    fontSize: 10,
    fontWeight: '500',
  },
  cardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  cardActionRejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
  },
  cardActionRejectText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '700',
  },
  cardActionAcceptBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  cardActionAcceptText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  cardActionCompleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10b981',
    paddingVertical: 7,
    borderRadius: 8,
    gap: 5,
  },
  cardActionCompleteText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
