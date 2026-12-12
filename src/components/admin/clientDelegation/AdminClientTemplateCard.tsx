// Breadcrumb: bas_mobile/src/components/admin/clientDelegation/AdminClientTemplateCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { ConsumerSheet } from '../../../services/consumerDelegationService';
import { hapticFeedback } from '../../../utils/haptics';
import { getClientDisplayName } from './adminClientDelegationHelpers';

interface AdminClientTemplateCardProps {
  sheet: ConsumerSheet;
  usageCount: number;
  onOpenWorkspace: (sheet: ConsumerSheet, initialTab: 'LIST' | 'BULK') => void;
  onSingleCreate: (sheet: ConsumerSheet) => void;
  onDeleteSheet?: (sheetId: string) => void;
  canCreateTask?: boolean;
}

export const AdminClientTemplateCard: React.FC<
  AdminClientTemplateCardProps
> = ({
  sheet,
  usageCount,
  onOpenWorkspace,
  onSingleCreate,
  onDeleteSheet,
  canCreateTask = true,
}) => {
  const { isDark } = useTheme();
  const fields = Array.isArray(sheet.fields) ? sheet.fields : [];
  const assignedClient = sheet.allowedConsumers?.[0];

  const confirmDelete = () => {
    if (!onDeleteSheet) return;
    if (usageCount > 0) {
      Alert.alert(
        'Template In Use',
        `This template is used by ${usageCount} task(s). Delete those tasks first before deleting this template.`
      );
      return;
    }
    hapticFeedback.medium();
    Alert.alert(
      'Delete Template',
      `Are you sure you want to permanently delete "${sheet.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDeleteSheet(sheet.id),
        },
      ]
    );
  };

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
        onOpenWorkspace(sheet, 'LIST');
      }}
      activeOpacity={0.8}
    >
      {/* Header Row matching DelegationTemplates.tsx */}
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: isDark
                ? primaryAlpha(0.14)
                : Brand.orangeBg,
            },
          ]}
        >
          <Feather name="layers" size={18} color={Brand.orange} />
        </View>

        <View style={styles.titleCol}>
          <Text
            style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}
            numberOfLines={1}
          >
            {sheet.name}
          </Text>
          <View style={styles.clientRow}>
            <Feather
              name="user"
              size={11.5}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.clientText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              {assignedClient
                ? getClientDisplayName(assignedClient)
                : 'No Client Assigned'}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.fieldBadge,
            { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
          ]}
        >
          <Text
            style={[
              styles.fieldBadgeText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            {fields.length} Fields
          </Text>
        </View>

        {onDeleteSheet ? (
          <TouchableOpacity
            onPress={confirmDelete}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={[
              styles.deleteBtn,
              {
                backgroundColor: isDark ? '#1c1c1c' : '#fef2f2',
                opacity: usageCount > 0 ? 0.45 : 1,
              },
            ]}
          >
            <Feather name="trash-2" size={14} color="#ef4444" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Portal Actions: Open Workspace, Single, Bulk */}
      <View
        style={[
          styles.actionsRow,
          {
            borderTopColor: isDark
              ? 'rgba(255,255,255,0.08)'
              : 'rgba(0,0,0,0.06)',
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.workspaceBtn,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
            },
          ]}
          activeOpacity={0.75}
          onPress={() => {
            hapticFeedback.selection();
            onOpenWorkspace(sheet, 'LIST');
          }}
        >
          <Feather
            name="maximize-2"
            size={12.5}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
          <Text
            style={[
              styles.workspaceBtnText,
              { color: isDark ? '#e5e5e5' : '#334155' },
            ]}
          >
            Workspace
          </Text>
        </TouchableOpacity>

        {canCreateTask ? (
          <>
            <TouchableOpacity
              style={[
                styles.singleBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(59,130,246,0.16)'
                    : '#eff6ff',
                  borderColor: isDark
                    ? 'rgba(59,130,246,0.35)'
                    : '#bfdbfe',
                },
              ]}
              activeOpacity={0.8}
              onPress={() => {
                hapticFeedback.selection();
                onSingleCreate(sheet);
              }}
            >
              <Feather name="plus" size={13} color="#2563eb" />
              <Text style={styles.singleBtnText}>Single</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.bulkBtn}
              activeOpacity={0.85}
              onPress={() => {
                hapticFeedback.selection();
                onOpenWorkspace(sheet, 'BULK');
              }}
            >
              <Feather name="list" size={13} color="#ffffff" />
              <Text style={styles.bulkBtnText}>Bulk</Text>
            </TouchableOpacity>
          </>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  clientText: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  fieldBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  fieldBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  deleteBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  workspaceBtn: {
    flex: 1.2,
    height: 36,
    borderWidth: 1,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  workspaceBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  singleBtn: {
    flex: 0.9,
    height: 36,
    borderWidth: 1,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  singleBtnText: {
    color: '#2563eb',
    fontSize: 11.5,
    fontWeight: '800',
  },
  bulkBtn: {
    flex: 0.9,
    height: 36,
    backgroundColor: Brand.orange,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  bulkBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '800',
  },
});
