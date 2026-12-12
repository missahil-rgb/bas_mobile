// Breadcrumb: bas_mobile/src/components/admin/notifications/AdminNotificationEventCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  NotificationEvent,
  NotificationRule,
  RoleOption,
  adminNotificationControlService,
} from './adminNotificationControlService';

export interface AdminNotificationEventCardProps {
  event: NotificationEvent;
  roles: RoleOption[];
  onToggleRule: (ruleId: string, currentActive: boolean) => void;
  onConfigureRule: (rule: NotificationRule, category: string) => void;
}

export const AdminNotificationEventCard: React.FC<
  AdminNotificationEventCardProps
> = ({ event, roles, onToggleRule, onConfigureRule }) => {
  const { isDark } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* Event Header */}
      <View
        style={[
          styles.eventHeader,
          { borderBottomColor: isDark ? '#222222' : '#f1f5f9' },
        ]}
      >
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor: isDark
                ? primaryAlpha(0.14)
                : Brand.orangeBg,
            },
          ]}
        >
          <Feather name="activity" size={16} color={Brand.orange} />
        </View>

        <View style={styles.titleBlock}>
          <View style={styles.titleTopRow}>
            <Text
              style={[
                styles.eventName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {event.name}
            </Text>
            <View
              style={[
                styles.catBadge,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.catBadgeText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {event.category || 'General'}
              </Text>
            </View>
          </View>
          {event.description ? (
            <Text
              style={[
                styles.eventDesc,
                { color: isDark ? '#737373' : '#64748b' },
              ]}
              numberOfLines={2}
            >
              {event.description}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Routing Rules List */}
      <View style={styles.rulesList}>
        {!event.rules || event.rules.length === 0 ? (
          <View
            style={[
              styles.noRulesBox,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <Text
              style={[
                styles.noRulesText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              No routing rules configured.
            </Text>
          </View>
        ) : (
          event.rules.map((rule) => {
            const hasMultiTargets =
              Array.isArray(rule.targets) && rule.targets.length > 0;
            const targetSummary = hasMultiTargets
              ? `Custom Routing (${rule.targets!.length} Target${
                  rule.targets!.length > 1 ? 's' : ''
                })`
              : adminNotificationControlService.formatRecipientType(
                  rule.recipientType
                );

            const resolvedRoleName =
              rule.recipientType === 'ROLE' && rule.targetId
                ? roles.find((r) => r.id === rule.targetId)?.name || '...'
                : null;

            const activeChannels = Array.isArray(rule.channels)
              ? rule.channels
              : [];

            return (
              <View
                key={rule.id}
                style={[
                  styles.ruleRow,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#282828' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.ruleLeft}>
                  <View
                    style={[
                      styles.ruleIconBox,
                      {
                        backgroundColor: isDark
                          ? primaryAlpha(0.14)
                          : Brand.orangeBg,
                      },
                    ]}
                  >
                    <Feather name="users" size={14} color={Brand.orange} />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.ruleTitle,
                        { color: isDark ? '#f5f5f5' : '#1e293b' },
                      ]}
                      numberOfLines={1}
                    >
                      {targetSummary}
                    </Text>

                    {resolvedRoleName ? (
                      <Text
                        style={[
                          styles.ruleRoleText,
                          { color: isDark ? '#737373' : '#64748b' },
                        ]}
                        numberOfLines={1}
                      >
                        Role: {resolvedRoleName}
                      </Text>
                    ) : null}

                    {activeChannels.length > 0 ? (
                      <View style={styles.channelChipsRow}>
                        {activeChannels.map((ch) => (
                          <View
                            key={ch}
                            style={[
                              styles.miniChannelChip,
                              {
                                backgroundColor:
                                  ch === 'WHATSAPP'
                                    ? isDark
                                      ? 'rgba(16, 185, 129, 0.14)'
                                      : '#ecfdf5'
                                    : ch === 'EMAIL'
                                    ? isDark
                                      ? 'rgba(59, 130, 246, 0.14)'
                                      : '#eff6ff'
                                    : isDark
                                    ? primaryAlpha(0.14)
                                    : Brand.orangeBg,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.miniChannelText,
                                {
                                  color:
                                    ch === 'WHATSAPP'
                                      ? '#10b981'
                                      : ch === 'EMAIL'
                                      ? '#3b82f6'
                                      : Brand.orange,
                                },
                              ]}
                            >
                              {ch.replace('_', '-')}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </View>
                </View>

                <View style={styles.ruleControls}>
                  <TouchableOpacity
                    style={[
                      styles.gearBtn,
                      {
                        backgroundColor: isDark ? '#242424' : '#ffffff',
                        borderColor: isDark ? '#333333' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      onConfigureRule(rule, event.category);
                    }}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Feather
                      name="settings"
                      size={14}
                      color={isDark ? '#d4d4d4' : '#475569'}
                    />
                  </TouchableOpacity>

                  <Switch
                    value={Boolean(rule.isActive)}
                    onValueChange={() => {
                      hapticFeedback.selection();
                      onToggleRule(rule.id, Boolean(rule.isActive));
                    }}
                    trackColor={{
                      false: isDark ? '#333333' : '#cbd5e1',
                      true: Brand.orange,
                    }}
                    thumbColor="#ffffff"
                  />
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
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
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingBottom: 10,
    marginBottom: 10,
    borderBottomWidth: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
  },
  titleTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  eventName: {
    fontSize: 14.5,
    fontWeight: '800',
    flex: 1,
    letterSpacing: -0.2,
  },
  catBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 7,
    borderWidth: 1,
  },
  catBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  eventDesc: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500',
    marginTop: 3,
  },
  rulesList: {
    gap: 8,
  },
  noRulesBox: {
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingVertical: 14,
    alignItems: 'center',
  },
  noRulesText: {
    fontSize: 12,
    fontWeight: '600',
  },
  ruleRow: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ruleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  ruleIconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  ruleRoleText: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  channelChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  miniChannelChip: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  miniChannelText: {
    fontSize: 9,
    fontWeight: '800',
  },
  ruleControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gearBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

