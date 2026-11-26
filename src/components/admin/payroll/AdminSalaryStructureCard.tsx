// Breadcrumb: bas_mobile/src/components/admin/payroll/AdminSalaryStructureCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { SalaryMaster, adminPayrollService } from './adminPayrollService';

export interface AdminSalaryStructureCardProps {
  structure: SalaryMaster;
  downloading?: boolean;
  onPress: () => void;
  onEdit: () => void;
  onDownload: () => void;
}

export const AdminSalaryStructureCard: React.FC<AdminSalaryStructureCardProps> = ({
  structure,
  downloading,
  onPress,
  onEdit,
  onDownload,
}) => {
  const { isDark } = useTheme();

  const firstName = structure.employee?.firstName || '';
  const lastName = structure.employee?.lastName || '';
  const fullName = `${firstName} ${lastName}`.trim() || 'Employee';
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'S';
  const deptName = structure.employee?.departmentName || 'General';
  const effectiveStr = structure.effectiveFrom
    ? new Date(structure.effectiveFrom).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'N/A';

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
      activeOpacity={0.78}
    >
      {/* Top Row: Avatar + Employee Identity + Active Badge */}
      <View style={styles.topRow}>
        <View style={styles.nameSection}>
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isDark
                  ? 'rgba(99, 102, 241, 0.14)'
                  : '#eef2ff',
              },
            ]}
          >
            <Text style={styles.avatarText}>{initials}</Text>
          </View>

          <View style={styles.nameWrapper}>
            <Text
              style={[
                styles.empName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {fullName}
            </Text>
            <View style={styles.subMetaRow}>
              <Feather
                name="calendar"
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.subMetaText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {deptName} • Eff: {effectiveStr}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: structure.isActive
                ? isDark
                  ? 'rgba(59, 130, 246, 0.15)'
                  : '#eff6ff'
                : isDark
                ? '#262626'
                : '#f1f5f9',
              borderColor: structure.isActive
                ? isDark
                  ? 'rgba(59, 130, 246, 0.35)'
                  : '#bfdbfe'
                : isDark
                ? '#404040'
                : '#cbd5e1',
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              {
                color: structure.isActive
                  ? isDark
                    ? '#60a5fa'
                    : '#2563eb'
                  : isDark
                  ? '#737373'
                  : '#64748b',
              },
            ]}
          >
            {structure.isActive ? 'Active' : 'Inactive'}
          </Text>
        </View>
      </View>

      {/* Financials Strip */}
      <View
        style={[
          styles.financialBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.finCol}>
          <Text
            style={[
              styles.finLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            ANNUAL CTC
          </Text>
          <Text
            style={[
              styles.finValue,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {adminPayrollService.formatInr(structure.ctc)}
          </Text>
        </View>

        <View style={styles.finColRight}>
          <Text
            style={[
              styles.finLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            MONTHLY GROSS
          </Text>
          <Text style={[styles.finValueGreen, { color: '#10b981' }]}>
            {adminPayrollService.formatInr(structure.monthlyGross)}
          </Text>
        </View>
      </View>

      {/* Footer Actions */}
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
        <View style={styles.componentsInfo}>
          <Feather
            name="pie-chart"
            size={11}
            color={isDark ? '#737373' : '#94a3b8'}
          />
          <Text
            style={[
              styles.metaText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            {structure.details?.length || 0} Components
          </Text>
        </View>

        <View style={styles.actionGroup}>
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
            onPress={onDownload}
            disabled={downloading}
            activeOpacity={0.75}
          >
            {downloading ? (
              <ActivityIndicator size="small" color={Brand.orange} />
            ) : (
              <>
                <Feather
                  name="download"
                  size={11}
                  color={isDark ? '#d4d4d4' : '#334155'}
                />
                <Text
                  style={[
                    styles.secondaryBtnText,
                    { color: isDark ? '#d4d4d4' : '#334155' },
                  ]}
                >
                  PDF
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.editBtn, { backgroundColor: Brand.orange }]}
            onPress={onEdit}
            activeOpacity={0.82}
          >
            <Feather
              name="edit-3"
              size={11}
              color="#ffffff"
              style={{ marginRight: 4 }}
            />
            <Text style={styles.editBtnText}>Edit</Text>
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
    fontSize: 15,
    fontWeight: '800',
    color: '#6366f1',
  },
  nameWrapper: {
    flex: 1,
  },
  empName: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  subMetaText: {
    fontSize: 11,
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  financialBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  finCol: {
    flex: 1,
  },
  finColRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  finLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  finValue: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  finValueGreen: {
    fontSize: 14.5,
    fontWeight: '900',
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 10,
  },
  componentsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  secondaryBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
});

