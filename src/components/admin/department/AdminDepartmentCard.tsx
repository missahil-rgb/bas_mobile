// Breadcrumb: bas_mobile/src/components/admin/department/AdminDepartmentCard.tsx

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { AdminDepartment } from './adminDepartmentService';
import { hapticFeedback } from '../../../utils/haptics';
import { buildFileUrl } from '../../../utils/fileHelper';

export interface AdminDepartmentCardProps {
  department: AdminDepartment;
  apiUrl?: string;
  onView: (department: AdminDepartment) => void;
  onAddMember: (department: AdminDepartment) => void;
  onEdit: (department: AdminDepartment) => void;
  onDelete: (department: AdminDepartment) => void;
}

// Icon & Color styling helper based on department title (matching frontend theme)
const getDeptIconAndColors = (name: string, isDark: boolean) => {
  const n = (name || '').toLowerCase();

  if (n.includes('hr') || n.includes('human') || n.includes('people')) {
    return {
      icon: 'users' as const,
      color: '#f43f5e',
      bg: isDark ? 'rgba(244, 63, 94, 0.12)' : '#fff1f2',
      border: isDark ? 'rgba(244, 63, 94, 0.25)' : '#ffe4e6',
    };
  }
  if (n.includes('finance') || n.includes('account') || n.includes('tax') || n.includes('audit')) {
    return {
      icon: 'dollar-sign' as const,
      color: '#10b981',
      bg: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ecfdf5',
      border: isDark ? 'rgba(16, 185, 129, 0.25)' : '#d1fae5',
    };
  }
  if (n.includes('it') || n.includes('tech') || n.includes('dev') || n.includes('software')) {
    return {
      icon: 'cpu' as const,
      color: '#3b82f6',
      bg: isDark ? 'rgba(59, 130, 246, 0.12)' : '#eff6ff',
      border: isDark ? 'rgba(59, 130, 246, 0.25)' : '#dbeafe',
    };
  }
  if (n.includes('market') || n.includes('sales') || n.includes('crm')) {
    return {
      icon: 'pie-chart' as const,
      color: '#8b5cf6',
      bg: isDark ? 'rgba(139, 92, 246, 0.12)' : '#f5f3ff',
      border: isDark ? 'rgba(139, 92, 246, 0.25)' : '#ede9fe',
    };
  }
  if (n.includes('security') || n.includes('admin') || n.includes('mgmt')) {
    return {
      icon: 'shield' as const,
      color: '#64748b',
      bg: isDark ? 'rgba(100, 116, 139, 0.12)' : '#f8fafc',
      border: isDark ? 'rgba(100, 116, 139, 0.25)' : '#e2e8f0',
    };
  }

  return {
    icon: 'briefcase' as const,
    color: Brand.orange,
    bg: isDark ? primaryAlpha(0.12) : Brand.orangeBg,
    border: isDark ? primaryAlpha(0.25) : '#fed7aa',
  };
};

export const AdminDepartmentCard: React.FC<AdminDepartmentCardProps> = ({
  department,
  apiUrl,
  onView,
  onAddMember,
  onEdit,
  onDelete,
}) => {
  const { isDark } = useTheme();
  const [headImgError, setHeadImgError] = useState(false);

  const themeStyle = useMemo(
    () => getDeptIconAndColors(department.name, isDark),
    [department.name, isDark]
  );

  const headFullName = department.headEmployee
    ? `${department.headEmployee.firstName || ''} ${department.headEmployee.lastName || ''}`.trim()
    : null;

  const headInitials = department.headEmployee
    ? `${department.headEmployee.firstName?.[0] || ''}${department.headEmployee.lastName?.[0] || ''}`
        .toUpperCase() || 'H'
    : '?';

  const headAvatarUrl = useMemo(() => {
    const raw = department.headEmployee?.profilePicture;
    if (!raw || headImgError) return null;
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
    return apiUrl ? buildFileUrl(raw, apiUrl) : null;
  }, [department.headEmployee?.profilePicture, apiUrl, headImgError]);

  const memberCount = department._count?.employees ?? (department.employees?.length || 0);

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
      {/* Top Header: Dept Icon + Name (Clickable to open View drawer) + Members Count */}
      <View style={styles.topRow}>
        <TouchableOpacity
          style={styles.headerLeft}
          onPress={() => {
            hapticFeedback.selection();
            onView(department);
          }}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: themeStyle.bg,
                borderColor: themeStyle.border,
              },
            ]}
          >
            <Feather name={themeStyle.icon} size={17} color={themeStyle.color} />
          </View>

          <View style={styles.titleContainer}>
            <View style={styles.titleRow}>
              <Text
                style={[
                  styles.deptName,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={2}
              >
                {department.name}
              </Text>
              <Feather
                name="chevron-right"
                size={14}
                color={isDark ? '#6b7280' : '#94a3b8'}
                style={{ marginLeft: 3, marginTop: 3 }}
              />
            </View>

            {department.parentDepartment?.name ? (
              <View style={styles.subDeptTag}>
                <Feather name="corner-down-right" size={10} color={isDark ? '#9ca3af' : '#64748b'} />
                <Text
                  style={[styles.subDeptText, { color: isDark ? '#9ca3af' : '#64748b' }]}
                  numberOfLines={1}
                >
                  Sub-dept of {department.parentDepartment.name}
                </Text>
              </View>
            ) : (
              <Text style={[styles.categoryTag, { color: isDark ? '#737373' : '#94a3b8' }]}>
                Primary Unit
              </Text>
            )}
          </View>
        </TouchableOpacity>

        {/* Members Count Badge */}
        <TouchableOpacity
          style={[
            styles.membersBadge,
            {
              backgroundColor: themeStyle.bg,
              borderColor: themeStyle.border,
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onView(department);
          }}
          activeOpacity={0.7}
        >
          <Feather name="users" size={11} color={themeStyle.color} />
          <Text style={[styles.membersBadgeText, { color: themeStyle.color }]}>
            {memberCount}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Description */}
      {department.description ? (
        <Text
          style={[styles.description, { color: isDark ? '#a3a3a3' : '#64748b' }]}
          numberOfLines={2}
        >
          {department.description}
        </Text>
      ) : null}

      {/* Head of Department Pill (only shown when a head is assigned) */}
      {department.headEmployee ? (
        <View
          style={[
            styles.headPillContainer,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
              borderColor: isDark ? '#262626' : '#f1f5f9',
            },
          ]}
        >
          <View style={styles.headAvatarWrap}>
            {headAvatarUrl && !headImgError ? (
              <Image
                source={{ uri: headAvatarUrl }}
                style={styles.headAvatarImg}
                onError={() => setHeadImgError(true)}
              />
            ) : (
              <View
                style={[
                  styles.headInitialsBox,
                  {
                    backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#eef2ff',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.headInitialsText,
                    {
                      color: '#6366f1',
                    },
                  ]}
                >
                  {headInitials}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.headTextContainer}>
            <Text style={[styles.headLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
              HEAD OF DEPARTMENT
            </Text>
            <View>
              <Text
                style={[
                  styles.headName,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {headFullName}
              </Text>
              {department.headEmployee.designation ? (
                <Text
                  style={[styles.headDesignation, { color: isDark ? '#9ca3af' : '#64748b' }]}
                  numberOfLines={1}
                >
                  {department.headEmployee.designation}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      ) : null}

      {/* Action Buttons Row: Add, Edit, Delete */}
      <View
        style={[
          styles.actionRow,
          {
            borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9',
          },
        ]}
      >
        {/* Add Employee */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            hapticFeedback.selection();
            onAddMember(department);
          }}
          activeOpacity={0.7}
        >
          <Feather name="user-plus" size={13} color="#3b82f6" />
          <Text style={[styles.actionBtnText, { color: '#3b82f6' }]}>
            + Add
          </Text>
        </TouchableOpacity>

        <View
          style={[
            styles.actionDivider,
            { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
          ]}
        />

        {/* Edit */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            hapticFeedback.selection();
            onEdit(department);
          }}
          activeOpacity={0.7}
        >
          <Feather name="edit-2" size={13} color={Brand.orange} />
          <Text style={[styles.actionBtnText, { color: Brand.orange }]}>
            Edit
          </Text>
        </TouchableOpacity>

        <View
          style={[
            styles.actionDivider,
            { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
          ]}
        />

        {/* Delete */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            hapticFeedback.medium();
            onDelete(department);
          }}
          activeOpacity={0.7}
        >
          <Feather name="trash-2" size={13} color="#ef4444" />
          <Text style={[styles.actionBtnText, { color: '#ef4444' }]}>
            Delete
          </Text>
        </TouchableOpacity>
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
    padding: 13,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  titleContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deptName: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    lineHeight: 20,
  },
  subDeptTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  subDeptText: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
  categoryTag: {
    fontSize: 10.5,
    fontWeight: '500',
    marginTop: 2,
  },
  membersBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 2,
  },
  membersBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  description: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 8,
  },
  headPillContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  headAvatarWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
  },
  headAvatarImg: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  headInitialsBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headInitialsText: {
    fontSize: 12,
    fontWeight: '700',
  },
  headTextContainer: {
    flex: 1,
  },
  headLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 1,
  },
  headName: {
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 17,
  },
  headDesignation: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 15,
  },
  headUnassigned: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: 8,
    marginTop: 2,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 5,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  actionDivider: {
    width: 1,
    height: 16,
  },
});
