// Breadcrumb: bas_mobile/src/components/admin/video/AdminVideoCard.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { copyTextToClipboard } from '../../../utils/clipboardHelper';
import {
  VideoMeetingRecord,
  DEFAULT_TIMEZONE,
  formatMeetingDateTime,
  getMeetingHostName,
  getMeetingStatusTheme,
  isMeetingPast,
  isMeetingToday,
  isRejoinAvailable,
} from './adminVideoService';

export interface AdminVideoCardProps {
  meeting: VideoMeetingRecord;
  canEdit?: boolean;
  canDelete?: boolean;
  participantNameMap?: Record<string, string>;
  onPress: () => void;
  onReschedule?: () => void;
  onDelete?: () => void;
}

export const AdminVideoCard: React.FC<AdminVideoCardProps> = ({
  meeting,
  canEdit = false,
  canDelete = false,
  participantNameMap = {},
  onPress,
  onReschedule,
  onDelete,
}) => {
  const { isDark } = useTheme();
  const [copied, setCopied] = useState(false);

  const statusTheme = getMeetingStatusTheme(meeting);
  const past = isMeetingPast(meeting);
  const today = isMeetingToday(meeting.scheduledAt);
  const hostName = getMeetingHostName(meeting);
  const isCancelled = (meeting.status || '').toUpperCase() === 'CANCELLED';
  const isCompletedOrCancelled = past || isCancelled;
  const showCopyLink = Boolean(meeting.joinUrl) && !isCompletedOrCancelled;

  // Never show Join once a meeting is completed or cancelled
  const showJoinButton =
    !isCompletedOrCancelled &&
    Boolean(meeting.zoomMeetingId || meeting.startUrl || meeting.joinUrl) &&
    Boolean(meeting.startUrl || meeting.joinUrl);

  const resolvedParticipants = (() => {
    const seenIds = new Set<string>();
    const names: string[] = [];

    for (const p of meeting.participants || []) {
      const pid = String(p.userId || p.id || '');
      if (pid) {
        if (seenIds.has(pid)) continue;
        seenIds.add(pid);
      }
      const mapped =
        (pid && participantNameMap[pid]) ||
        (p.employeeId && participantNameMap[String(p.employeeId)]) ||
        (p.clientId && participantNameMap[String(p.clientId)]) ||
        '';
      const bestName =
        mapped ||
        (p.name && p.name !== 'Unknown Participant' ? p.name.trim() : '');
      if (bestName) names.push(bestName);
    }

    if (meeting.participantId) {
      const legacyId = String(meeting.participantId);
      if (!seenIds.has(legacyId)) {
        seenIds.add(legacyId);
        const mapped = participantNameMap[legacyId];
        if (mapped) names.push(mapped);
      }
    }

    return {
      count: Math.max(names.length, seenIds.size),
      names,
    };
  })();

  const participantsCount = resolvedParticipants.count;

  const participantSummary = (() => {
    const names = resolvedParticipants.names;
    if (names.length === 0) {
      return participantsCount > 0 ? `${participantsCount} Invited` : 'Open / Link Invite';
    }
    if (names.length <= 2) return names.join(', ');
    return `${names[0]}, ${names[1]} +${names.length - 2}`;
  })();

  const handleJoin = async () => {
    const targetUrl = meeting.startUrl || meeting.joinUrl;
    if (!targetUrl) {
      Alert.alert('Unavailable', 'Meeting join link is not available.');
      return;
    }
    hapticFeedback.selection();
    try {
      await Linking.openURL(targetUrl);
    } catch {
      Alert.alert('Unable to Open', 'Could not launch Zoom meeting link.');
    }
  };

  const handleCopyLink = async () => {
    if (!meeting.joinUrl) {
      Alert.alert('Unavailable', 'Invite link is not available.');
      return;
    }
    hapticFeedback.selection();
    const ok = await copyTextToClipboard(meeting.joinUrl);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
          opacity: isCancelled ? 0.8 : 1,
        },
      ]}
    >
      {/* Top Row: Status Icon + Title/Host + Badges */}
      <View style={styles.topRow}>
        <TouchableOpacity
          style={styles.headerLeftTouchable}
          onPress={() => {
            hapticFeedback.selection();
            onPress();
          }}
          activeOpacity={0.75}
        >
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: isDark
                  ? statusTheme.bgDark
                  : statusTheme.bgLight,
                borderColor: isDark
                  ? statusTheme.borderDark
                  : statusTheme.borderLight,
              },
            ]}
          >
            <Feather
              name={statusTheme.icon}
              size={18}
              color={statusTheme.color}
            />
          </View>

          <View style={styles.infoCol}>
            <View style={styles.nameRow}>
              <Text
                style={[
                  styles.titleText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {meeting.title || 'Instant Consultation'}
              </Text>
              <Feather
                name="chevron-right"
                size={14}
                color={isDark ? '#6b7280' : '#94a3b8'}
                style={{ marginLeft: 3, marginTop: 1 }}
              />
            </View>

            <Text
              style={[
                styles.subText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              Host:{' '}
              <Text
                style={{
                  fontWeight: '600',
                  color: isDark ? '#e2e8f0' : '#334155',
                }}
              >
                {hostName}
              </Text>
            </Text>

            <Text
              style={[
                styles.metaIdText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
              numberOfLines={1}
            >
              Zoom ID: {meeting.zoomMeetingId || 'N/A'}
            </Text>
          </View>
        </TouchableOpacity>

        {today && !isCancelled ? (
          <View style={styles.badgesCol}>
            <View
              style={[
                styles.todayBadge,
                {
                  backgroundColor: isDark
                    ? 'rgba(6, 182, 212, 0.15)'
                    : '#ecfeff',
                  borderColor: isDark
                    ? 'rgba(6, 182, 212, 0.35)'
                    : '#a5f3fc',
                },
              ]}
            >
              <Text style={styles.todayText}>TODAY</Text>
            </View>
          </View>
        ) : null}
      </View>

      {/* Date & Guest Info in Text Form */}
      <TouchableOpacity
        style={styles.metaInfoCol}
        onPress={() => {
          hapticFeedback.selection();
          onPress();
        }}
        activeOpacity={0.8}
      >
        <View style={styles.metaInfoRow}>
          <Feather
            name="calendar"
            size={12}
            color={Brand.orange}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.metaInfoText,
              { color: isDark ? '#d4d4d4' : '#475569' },
            ]}
            numberOfLines={1}
          >
            {meeting.scheduledAt
              ? `${formatMeetingDateTime(meeting.scheduledAt, meeting.timezone)} (${
                  meeting.timezone === DEFAULT_TIMEZONE
                    ? 'IST'
                    : meeting.timezone || 'IST'
                })`
              : 'Instant Meeting'}
          </Text>
        </View>

        <View style={styles.metaInfoRow}>
          <Feather
            name="users"
            size={12}
            color="#6366f1"
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.metaInfoText,
              { color: isDark ? '#a5b4fc' : '#4f46e5' },
            ]}
            numberOfLines={1}
          >
            {participantsCount > 0 && resolvedParticipants.names.length > 0
              ? `${participantsCount} Guest${participantsCount > 1 ? 's' : ''}: ${participantSummary}`
              : participantSummary}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Bottom Action Strip */}
      <View
        style={[
          styles.actionsRow,
          { borderTopColor: isDark ? '#222222' : '#f1f5f9' },
        ]}
      >
        <View style={styles.leftActions}>
          {showJoinButton && (
            <TouchableOpacity
              style={[
                styles.primaryActionBtn,
                {
                  backgroundColor: past ? '#475569' : Brand.orange,
                },
              ]}
              onPress={handleJoin}
              activeOpacity={0.85}
            >
              <Feather name="video" size={12} color="#ffffff" />
              <Text style={styles.primaryActionText}>Join</Text>
            </TouchableOpacity>
          )}

          {showCopyLink && (
            <TouchableOpacity
              style={[
                styles.secondaryActionBtn,
                {
                  backgroundColor: copied
                    ? isDark
                      ? 'rgba(16, 185, 129, 0.16)'
                      : '#ecfdf5'
                    : isDark
                      ? '#1f1f1f'
                      : '#f8fafc',
                  borderColor: copied
                    ? '#10b981'
                    : isDark
                      ? '#2e2e2e'
                      : '#e2e8f0',
                },
              ]}
              onPress={handleCopyLink}
              activeOpacity={0.78}
            >
              <Feather
                name={copied ? 'check' : 'copy'}
                size={12}
                color={
                  copied ? '#10b981' : isDark ? '#d4d4d4' : '#475569'
                }
              />
              <Text
                style={[
                  styles.secondaryActionText,
                  {
                    color: copied
                      ? '#10b981'
                      : isDark
                        ? '#d4d4d4'
                        : '#334155',
                  },
                ]}
              >
                {copied ? 'Copied!' : 'Copy Link'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.rightActions}>
          {!past && !isCancelled && canEdit && onReschedule ? (
            <TouchableOpacity
              style={[
                styles.iconActionBtn,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onReschedule();
              }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Feather name="edit-2" size={13} color={Brand.orange} />
            </TouchableOpacity>
          ) : null}

          {!past && !isCancelled && canDelete && onDelete ? (
            <TouchableOpacity
              style={[
                styles.iconActionBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.12)'
                    : '#fef2f2',
                  borderColor: isDark
                    ? 'rgba(239, 68, 68, 0.25)'
                    : '#fecaca',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onDelete();
              }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Feather name="trash-2" size={13} color="#ef4444" />
            </TouchableOpacity>
          ) : null}

          <View
            style={[
              styles.statusActionBadge,
              {
                backgroundColor: isDark
                  ? statusTheme.bgDark
                  : statusTheme.bgLight,
                borderColor: isDark
                  ? statusTheme.borderDark
                  : statusTheme.borderLight,
              },
            ]}
          >
            <Feather
              name={statusTheme.icon}
              size={10.5}
              color={statusTheme.color}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.statusBadgeText, { color: statusTheme.color }]}>
              {statusTheme.label}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeftTouchable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleText: {
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  subText: {
    fontSize: 12,
    marginTop: 2,
  },
  metaIdText: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  badgesCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  statusActionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  todayBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
    borderWidth: 1,
  },
  todayText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#06b6d4',
  },
  metaInfoCol: {
    gap: 5,
    marginTop: 10,
  },
  metaInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaInfoText: {
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 11,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
    flex: 1,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    borderRadius: 8,
  },
  primaryActionText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  secondaryActionText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  iconActionBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
