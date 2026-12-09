// Breadcrumb: bas_mobile/src/components/admin/payroll/AdminSalaryStructureDetailModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { SalaryMaster, adminPayrollService } from './adminPayrollService';

export interface AdminSalaryStructureDetailModalProps {
  visible: boolean;
  structure: SalaryMaster | null;
  onClose: () => void;
  onEdit: (structure: SalaryMaster) => void;
  apiUrl: string;
  token: string | null;
}

export const AdminSalaryStructureDetailModal: React.FC<
  AdminSalaryStructureDetailModalProps
> = ({ visible, structure, onClose, onEdit, apiUrl, token }) => {
  const { isDark } = useTheme();
  const [downloading, setDownloading] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  if (!structure) return null;

  const { employee, ctc, monthlyGross, isActive, effectiveFrom, details } =
    structure;
  const firstName = employee?.firstName || '';
  const lastName = employee?.lastName || '';
  const fullName = `${firstName} ${lastName}`.trim() || 'Employee';
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'S';

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const handleDownload = async () => {
    if (!apiUrl || !token) return;
    setDownloading(true);
    try {
      await adminPayrollService.downloadStructurePdf(
        apiUrl,
        token,
        structure.id,
        fullName
      );
    } catch (err: any) {
      Alert.alert('Download Error', err?.message || 'Could not download structure PDF.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.dismissOverlay}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.grabberWrapper} {...panResponder.panHandlers}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Salary Structure
              </Text>
              <View style={styles.headerMetaRow}>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: isActive
                        ? isDark
                          ? 'rgba(16,185,129,0.14)'
                          : '#ecfdf5'
                        : isDark
                        ? '#262626'
                        : '#f1f5f9',
                      borderColor: isActive
                        ? isDark
                          ? 'rgba(16,185,129,0.3)'
                          : '#a7f3d0'
                        : isDark
                        ? '#404040'
                        : '#cbd5e1',
                    },
                  ]}
                >
                  <Feather
                    name={isActive ? 'check-circle' : 'x-circle'}
                    size={10}
                    color={isActive ? '#10b981' : '#64748b'}
                    style={{ marginRight: 3 }}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: isActive ? '#10b981' : '#64748b' },
                    ]}
                  >
                    {isActive ? 'Active' : 'Inactive'}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.effLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  • Eff: {formatDate(effectiveFrom)}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleDownload}
              disabled={downloading}
              style={[
                styles.headerActionBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
            >
              {downloading ? (
                <ActivityIndicator size="small" color={Brand.orange} />
              ) : (
                <Feather name="download" size={16} color={Brand.orange} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                closeWithAnimation();
                onEdit(structure);
              }}
              style={[
                styles.headerActionBtn,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  marginLeft: 8,
                },
              ]}
            >
              <Feather name="edit-3" size={16} color="#6366f1" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.headerActionBtn,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  marginLeft: 8,
                },
              ]}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollBody}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Employee Profile */}
            <View
              style={[
                styles.profileCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View
                style={[
                  styles.avatarBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(99, 102, 241, 0.14)'
                      : '#eef2ff',
                    borderColor: isDark
                      ? 'rgba(99, 102, 241, 0.3)'
                      : '#c7d2fe',
                  },
                ]}
              >
                <Text style={styles.avatarText}>{initials}</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.empName,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {fullName}
                </Text>
                <Text
                  style={[
                    styles.empMeta,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  ID: {employee?.id?.slice(-6).toUpperCase() || 'N/A'}
                  {employee?.departmentName ? ` • ${employee.departmentName}` : ''}
                </Text>
              </View>
            </View>

            {/* CTC Summary Cards */}
            <View style={styles.summaryRow}>
              <View
                style={[
                  styles.summaryCard,
                  {
                    backgroundColor: isDark
                      ? 'rgba(59, 130, 246, 0.08)'
                      : '#eff6ff',
                    borderColor: isDark
                      ? 'rgba(59, 130, 246, 0.25)'
                      : '#bfdbfe',
                  },
                ]}
              >
                <Text style={[styles.summaryLabel, { color: '#3b82f6' }]}>
                  ANNUAL CTC
                </Text>
                <Text
                  style={[
                    styles.summaryValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {adminPayrollService.formatInr(ctc, true)}
                </Text>
              </View>

              <View
                style={[
                  styles.summaryCard,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.08)'
                      : '#ecfdf5',
                    borderColor: isDark
                      ? 'rgba(16, 185, 129, 0.25)'
                      : '#a7f3d0',
                  },
                ]}
              >
                <Text style={[styles.summaryLabel, { color: '#10b981' }]}>
                  MONTHLY GROSS
                </Text>
                <Text
                  style={[
                    styles.summaryValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {adminPayrollService.formatInr(monthlyGross, true)}
                </Text>
              </View>
            </View>

            {/* Component Breakdown */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              COMPONENT BREAKDOWN ({details?.length || 0})
            </Text>

            <View
              style={[
                styles.breakdownCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              {details && details.length > 0 ? (
                details.map((det, idx) => {
                  const isEarning = det.component?.type === 'EARNING';
                  return (
                    <View
                      key={det.id || idx}
                      style={[
                        styles.detRow,
                        idx < details.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.typeStripe,
                          { backgroundColor: isEarning ? '#10b981' : '#ef4444' },
                        ]}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.detName,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                        >
                          {det.component?.name || 'Component'}
                        </Text>
                        <Text
                          style={[
                            styles.detType,
                            { color: isEarning ? '#10b981' : '#ef4444' },
                          ]}
                        >
                          {det.component?.type || 'EARNING'}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.detAmt,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {adminPayrollService.formatInr(det.amount, true)}
                      </Text>
                    </View>
                  );
                })
              ) : (
                <Text
                  style={[
                    styles.emptyText,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  No component details available.
                </Text>
              )}
            </View>

            {/* Audit Trail */}
            <View
              style={[
                styles.auditBox,
                { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
              ]}
            >
              <Feather
                name="clock"
                size={12}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.auditText,
                  { color: isDark ? '#737373' : '#64748b' },
                ]}
              >
                Last edited by{' '}
                <Text style={{ fontWeight: '700' }}>
                  {structure.updatedBy || 'System Admin'}
                </Text>{' '}
                on {formatDate(structure.updatedAt || effectiveFrom)}
                {structure.updatedAt ? ` at ${formatTime(structure.updatedAt)}` : ''}
              </Text>
            </View>

            {/* Bottom Actions */}
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={[
                  styles.pdfBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onPress={handleDownload}
                disabled={downloading}
              >
                {downloading ? (
                  <ActivityIndicator size="small" color={Brand.orange} />
                ) : (
                  <>
                    <Feather name="download" size={14} color={Brand.orange} />
                    <Text
                      style={[
                        styles.pdfBtnText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      Download PDF
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.editActionBtn, { backgroundColor: Brand.orange }]}
                onPress={() => {
                  onClose();
                  setTimeout(() => onEdit(structure), 80);
                }}
              >
                <Feather name="edit-3" size={14} color="#ffffff" />
                <Text style={styles.editActionBtnText}>Revise Structure</Text>
              </TouchableOpacity>
            </View>

            <View style={{ height: 30 }} />
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  effLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginLeft: 6,
    flexShrink: 1,
  },
  headerActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#6366f1',
  },
  empName: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  empMeta: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  summaryLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 15.5,
    fontWeight: '900',
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  breakdownCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  detRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  typeStripe: {
    width: 4,
    height: 28,
    borderRadius: 2,
    marginRight: 10,
  },
  detName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  detType: {
    fontSize: 9.5,
    fontWeight: '800',
    marginTop: 2,
  },
  detAmt: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  emptyText: {
    padding: 20,
    textAlign: 'center',
    fontSize: 12.5,
  },
  auditBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    marginTop: 16,
    paddingTop: 12,
  },
  auditText: {
    flex: 1,
    fontSize: 11,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  pdfBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pdfBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
  editActionBtn: {
    flex: 1.2,
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  editActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});

