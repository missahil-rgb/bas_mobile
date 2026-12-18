// Breadcrumb: bas_mobile/src/components/admin/notifications/AdminNotificationTemplateCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  NotificationTemplate,
  RoleOption,
  adminNotificationControlService,
} from './adminNotificationControlService';

export interface AdminNotificationTemplateCardProps {
  template: NotificationTemplate;
  roles: RoleOption[];
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export const AdminNotificationTemplateCard: React.FC<
  AdminNotificationTemplateCardProps
> = ({ template, roles, canEdit, canDelete, onEdit, onDelete }) => {
  const { isDark } = useTheme();
  const channel =
    template.channel ||
    (Array.isArray(template.channels) && template.channels.length > 0
      ? template.channels[0]
      : 'IN_APP');

  const roleName = template.targetRole
    ? roles.find((r) => r.id === template.targetRole)?.name || 'Custom Role'
    : null;

  const badgeColors =
    channel === 'EMAIL'
      ? {
          bg: isDark ? 'rgba(139, 92, 246, 0.14)' : '#f5f3ff',
          border: isDark ? 'rgba(139, 92, 246, 0.3)' : '#ddd6fe',
          text: isDark ? '#c4b5fd' : '#7c3aed',
        }
      : channel === 'WHATSAPP'
      ? {
          bg: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
          border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
          text: isDark ? '#34d399' : '#059669',
        }
      : {
          bg: isDark ? 'rgba(99, 102, 241, 0.14)' : '#eef2ff',
          border: isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe',
          text: isDark ? '#a5b4fc' : '#4f46e5',
        };

  const bodyPreview =
    adminNotificationControlService.stripHtmlForPreview(template.body) ||
    template.body ||
    'No template body';

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      activeOpacity={canEdit ? 0.78 : 1}
      onPress={() => {
        if (canEdit) {
          hapticFeedback.selection();
          onEdit();
        }
      }}
    >
      {/* Top Row: Icon + Template Name + Channel Badge */}
      <View style={styles.topRow}>
        <View style={styles.titleSection}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.15)
                  : Brand.orangeBg,
              },
            ]}
          >
            <Feather name="file-text" size={17} color={Brand.orange} />
          </View>

          <View style={styles.titleWrapper}>
            <Text
              style={[
                styles.nameText,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {template.name}
            </Text>
            <Text
              style={[
                styles.codeText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
              numberOfLines={1}
            >
              {template.code}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.channelBadge,
            {
              backgroundColor: badgeColors.bg,
              borderColor: badgeColors.border,
            },
          ]}
        >
          <Text style={[styles.channelBadgeText, { color: badgeColors.text }]}>
            {channel.replace('_', ' ')}
          </Text>
        </View>
      </View>

      {/* Subject & Optional Role Chip */}
      <View style={styles.metaRow}>
        {roleName ? (
          <View
            style={[
              styles.roleChip,
              {
                backgroundColor: isDark
                  ? 'rgba(59, 130, 246, 0.14)'
                  : '#eff6ff',
                borderColor: isDark
                  ? 'rgba(59, 130, 246, 0.3)'
                  : '#bfdbfe',
              },
            ]}
          >
            <Text style={styles.roleChipText}>Role: {roleName}</Text>
          </View>
        ) : null}
        {template.subject ? (
          <Text
            style={[
              styles.subjectText,
              { color: isDark ? '#d4d4d4' : '#334155' },
            ]}
            numberOfLines={1}
          >
            {template.subject}
          </Text>
        ) : null}
      </View>

      {/* Body Snippet Box */}
      <View
        style={[
          styles.bodyBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <Text
          style={[
            styles.bodySnippet,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={3}
        >
          {bodyPreview}
        </Text>
      </View>

      {/* Bottom Action Footer */}
      {(canEdit || canDelete || template.waTemplateName) && (
        <View
          style={[
            styles.footerRow,
            {
              borderTopColor: isDark
                ? 'rgba(255, 255, 255, 0.06)'
                : 'rgba(0, 0, 0, 0.05)',
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            {template.waTemplateName ? (
              <Text
                style={[
                  styles.waMetaText,
                  { color: isDark ? '#34d399' : '#059669' },
                ]}
                numberOfLines={1}
              >
                Meta: {template.waTemplateName}
              </Text>
            ) : null}
          </View>

          <View style={styles.actionsGroup}>
            {canEdit ? (
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  onEdit();
                }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather
                  name="edit-2"
                  size={12}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>
            ) : null}

            {canDelete ? (
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.14)'
                      : '#fef2f2',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  onDelete();
                }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="trash-2" size={12} color="#ef4444" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      )}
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
    gap: 10,
    marginBottom: 8,
  },
  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrapper: {
    flex: 1,
  },
  nameText: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  codeText: {
    fontSize: 10.5,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginTop: 2,
  },
  channelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  channelBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  roleChip: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  roleChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#3b82f6',
  },
  subjectText: {
    fontSize: 12.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  bodyBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  bodySnippet: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    marginTop: 10,
    borderTopWidth: 1,
  },
  waMetaText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

