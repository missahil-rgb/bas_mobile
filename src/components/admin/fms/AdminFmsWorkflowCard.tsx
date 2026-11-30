// Breadcrumb: bas_mobile/src/components/admin/fms/AdminFmsWorkflowCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminFmsTemplate,
  formatFmsDateOnly,
  getFmsCreatorName,
  parseFmsHeaderSchema,
} from './adminFmsService';

export interface AdminFmsWorkflowCardProps {
  template: AdminFmsTemplate;
  creatorMap: Record<string, string>;
  onPress: () => void;
  onStart?: () => void;
  onToggleStatus?: () => void;
  onPurgeTests?: () => void;
  onDelete?: () => void;
}

const getFieldTypeIcon = (type?: string): keyof typeof Feather.glyphMap => {
  switch (String(type || '').toUpperCase()) {
    case 'NUMBER':
      return 'hash';
    case 'DATE':
    case 'TIMESTAMP':
      return 'calendar';
    case 'DROPDOWN':
    case 'SELECT':
    case 'CHECKLIST':
      return 'list';
    case 'FILE':
      return 'paperclip';
    case 'CLIENT_SELECT':
      return 'briefcase';
    case 'EMPLOYEE_SELECT':
      return 'user';
    case 'DEPARTMENT_SELECT':
      return 'grid';
    case 'BOOLEAN':
      return 'toggle-right';
    case 'AUTO_ID':
      return 'tag';
    default:
      return 'type';
  }
};

export const AdminFmsWorkflowCard: React.FC<AdminFmsWorkflowCardProps> = ({
  template,
  creatorMap,
  onPress,
  onStart,
  onToggleStatus,
  onPurgeTests,
  onDelete,
}) => {
  const { isDark } = useTheme();
  const isActive = Boolean(template.isActive);
  const headerFields = parseFmsHeaderSchema(template.headerSchema);
  const stepCount =
    typeof template.stepCount === 'number'
      ? template.stepCount
      : Array.isArray(template.steps)
        ? template.steps.length
        : 0;
  const runningCount = template.taskCount ?? 0;
  const creatorName = getFmsCreatorName(template, creatorMap);
  const createdDateLabel = formatFmsDateOnly(template.createdAt);

  const initials = (template.name || 'F').trim().charAt(0).toUpperCase() || 'F';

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
        onPress();
      }}
      activeOpacity={0.86}
    >
      {/* Top Row matching AdminClientCard / AdminChecklistCard */}
      <View style={styles.topRow}>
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
          <Text style={styles.avatarText}>{initials}</Text>
          <View
            style={[
              styles.avatarDot,
              {
                backgroundColor: isActive ? '#10b981' : '#f59e0b',
                borderColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          />
        </View>

        <View style={styles.nameBlock}>
          <Text
            style={[
              styles.title,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            numberOfLines={1}
          >
            {template.name}
          </Text>
          <View style={styles.subMetaRow}>
            <Text style={styles.versionHighlight}>
              v{template.version || 1}
            </Text>
            <Text style={styles.subMetaSep}>•</Text>
            <Text
              style={[
                styles.subMetaText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              {stepCount} {stepCount === 1 ? 'Step' : 'Steps'}
            </Text>
            <Text style={styles.subMetaSep}>•</Text>
            <Text
              style={[
                styles.subMetaText,
                {
                  color:
                    runningCount > 0
                      ? '#10b981'
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  fontWeight: runningCount > 0 ? '700' : '500',
                },
              ]}
            >
              {runningCount} Running
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: isActive
                ? isDark
                  ? 'rgba(16, 185, 129, 0.14)'
                  : '#ecfdf5'
                : isDark
                  ? 'rgba(245, 158, 11, 0.14)'
                  : '#fffbeb',
              borderColor: isActive
                ? isDark
                  ? 'rgba(16, 185, 129, 0.28)'
                  : '#a7f3d0'
                : isDark
                  ? 'rgba(245, 158, 11, 0.28)'
                  : '#fde68a',
            },
          ]}
        >
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isActive ? '#10b981' : '#f59e0b' },
            ]}
          />
          <Text
            style={[
              styles.statusText,
              { color: isActive ? '#10b981' : '#f59e0b' },
            ]}
          >
            {isActive ? 'Active' : 'Draft'}
          </Text>
        </View>
      </View>

      {/* Middle Warm Stone Info Strip matching AdminClientCard */}
      <View
        style={[
          styles.metaStrip,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Text
          style={[
            styles.description,
            {
              color: template.description
                ? isDark
                  ? '#d4d4d4'
                  : '#475569'
                : isDark
                  ? '#737373'
                  : '#94a3b8',
              fontStyle: template.description ? 'normal' : 'italic',
            },
          ]}
          numberOfLines={2}
        >
          {template.description || 'No workflow description provided.'}
        </Text>

        {headerFields.length > 0 ? (
          <View style={styles.fieldTagsWrap}>
            {headerFields.slice(0, 4).map((field, idx) => (
              <View
                key={`${field.key || idx}-${idx}`}
                style={[
                  styles.fieldPill,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                  },
                ]}
              >
                <Feather
                  name={getFieldTypeIcon(field.type)}
                  size={10}
                  color={Brand.orange}
                />
                <Text
                  style={[
                    styles.fieldPillText,
                    { color: isDark ? '#e2e8f0' : '#334155' },
                  ]}
                  numberOfLines={1}
                >
                  {field.label || field.key}
                </Text>
              </View>
            ))}
            {headerFields.length > 4 ? (
              <View
                style={[
                  styles.fieldPill,
                  {
                    backgroundColor: isDark
                      ? 'rgba(249, 115, 22, 0.14)'
                      : '#fff7ed',
                    borderColor: isDark
                      ? 'rgba(249, 115, 22, 0.3)'
                      : '#fed7aa',
                  },
                ]}
              >
                <Text style={[styles.fieldPillText, { color: Brand.orange }]}>
                  +{headerFields.length - 4} more
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Bottom Action Bar matching AdminClientCard */}
      <View
        style={[
          styles.bottomMetaRow,
          { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
        ]}
      >
        <View style={styles.metaInfoLeft}>
          <View style={styles.creatorRow}>
            <Feather
              name="user"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.creatorText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {creatorName} • {createdDateLabel}
            </Text>
          </View>

          {!isActive && onPurgeTests ? (
            <TouchableOpacity
              style={[
                styles.purgePillBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.14)'
                    : '#fef2f2',
                  borderColor: isDark
                    ? 'rgba(239, 68, 68, 0.28)'
                    : '#fecaca',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onPurgeTests();
              }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Feather name="refresh-ccw" size={10} color="#ef4444" />
              <Text style={styles.purgePillText}>Clear Tests</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.actionGroup}>
          {onToggleStatus ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isActive
                    ? isDark
                      ? '#1f1f1f'
                      : '#f1f5f9'
                    : isDark
                      ? 'rgba(16, 185, 129, 0.14)'
                      : '#ecfdf5',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onToggleStatus();
              }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Feather
                name="power"
                size={13}
                color={
                  isActive
                    ? isDark
                      ? '#a3a3a3'
                      : '#64748b'
                    : '#10b981'
                }
              />
            </TouchableOpacity>
          ) : null}

          {onDelete ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.14)'
                    : '#fef2f2',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onDelete();
              }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Feather name="trash-2" size={13} color="#ef4444" />
            </TouchableOpacity>
          ) : null}

          {isActive && onStart ? (
            <TouchableOpacity
              style={[
                styles.startPillBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(16, 185, 129, 0.16)'
                    : '#ecfdf5',
                  borderColor: isDark
                    ? 'rgba(16, 185, 129, 0.3)'
                    : '#a7f3d0',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onStart();
              }}
            >
              <Feather name="play" size={11} color="#10b981" />
              <Text style={styles.startPillText}>Start</Text>
            </TouchableOpacity>
          ) : null}

          {/* Signature Solid Brand.orange View CTA Pill matching AdminClientCard */}
          <TouchableOpacity
            style={styles.detailsBtn}
            onPress={(e) => {
              e.stopPropagation();
              hapticFeedback.selection();
              onPress();
            }}
          >
            <Text style={styles.detailsBtnText}>View</Text>
            <Feather name="chevron-right" size={13} color="#ffffff" />
          </TouchableOpacity>
        </View>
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
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
    position: 'relative',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: Brand.orange,
  },
  avatarDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
  },
  nameBlock: {
    flex: 1,
    paddingRight: 8,
  },
  title: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  subMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 2,
  },
  versionHighlight: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Brand.orange,
  },
  subMetaSep: {
    fontSize: 10,
    color: '#94a3b8',
  },
  subMetaText: {
    fontSize: 11,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  metaStrip: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  description: {
    fontSize: 12,
    lineHeight: 17,
  },
  fieldTagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  fieldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
    maxWidth: 135,
  },
  fieldPillText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  metaInfoLeft: {
    flex: 1,
    marginRight: 8,
    gap: 5,
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  creatorText: {
    fontSize: 11,
    fontWeight: '500',
    flexShrink: 1,
  },
  purgePillBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  purgePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ef4444',
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  startPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#10b981',
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Brand.orange,
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    borderRadius: 8,
  },
  detailsBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '800',
  },
});
