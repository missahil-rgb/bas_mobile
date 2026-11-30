// Breadcrumb: bas_mobile/src/components/admin/employees/DeactivationModal.tsx

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  AdminEmployee,
  DeactivationSummary,
  adminEmployeeService,
} from '../../../services/adminEmployeeService';

interface DeactivationModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (employee: AdminEmployee, reason?: string) => Promise<void>;
  employee: AdminEmployee | null;
  apiUrl: string;
  token: string;
}

export const DeactivationModal: React.FC<DeactivationModalProps> = ({
  visible,
  onClose,
  onConfirm,
  employee,
  apiUrl,
  token,
}) => {
  const { theme, isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<DeactivationSummary | null>(null);
  const [forceReason, setForceReason] = useState('');

  // Bottom Sheet gesture and dismiss logic matching LeaveApplyModal
  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
    backdropOpacity,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  // Cache last active employee so modal animates out gracefully without vanishing
  const [cachedEmployee, setCachedEmployee] = useState<AdminEmployee | null>(employee);
  useEffect(() => {
    if (employee) {
      setCachedEmployee(employee);
    }
  }, [employee]);

  const activeEmp = employee || cachedEmployee;

  const fetchSummary = useCallback(
    async (isRefresh = false) => {
      const empId = activeEmp?.id;
      if (!empId || !apiUrl || !token) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const data = await adminEmployeeService.getDeactivationSummary(apiUrl, token, empId);
        setSummary(data);
      } catch {
        setSummary({
          employeeId: empId,
          employeeName: activeEmp?.name || `${activeEmp?.firstName} ${activeEmp?.lastName}`,
          hasDependencies: false,
          totalDependencies: 0,
          dependencies: {},
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeEmp, apiUrl, token]
  );

  useEffect(() => {
    if (visible && activeEmp?.id) {
      setForceReason('');
      fetchSummary();
    }
  }, [visible, activeEmp?.id, fetchSummary]);

  if (!activeEmp) return null;

  const bg = isDark ? '#000000' : '#ffffff';
  const cardBg = isDark ? '#141414' : '#ffffff';
  const dividerColor = isDark ? '#1f1f1f' : '#f1f5f9';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const textMutedColor = isDark ? '#94a3b8' : '#64748b';
  const orangeAccent = Brand.orange;
  const orangeIconColor = isDark ? '#fb923c' : '#ea580c';

  const fullName =
    `${activeEmp.firstName || ''} ${activeEmp.lastName || ''}`.trim() || activeEmp.name || 'Employee';
  const deptName =
    (activeEmp.department && typeof activeEmp.department === 'object'
      ? activeEmp.department.name
      : activeEmp.department) || 'General';
  const empId = activeEmp.id ? String(activeEmp.id).substring(0, 8).toUpperCase() : 'EMP';
  const initials = (
    String(activeEmp.firstName?.[0] || activeEmp.name?.[0] || 'E') +
    String(activeEmp.lastName?.[0] || '')
  ).toUpperCase();

  const handleDeactivate = async () => {
    setSubmitting(true);
    try {
      await onConfirm(activeEmp, forceReason);
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Deactivation Failed', err.message || 'Could not deactivate employee.');
    } finally {
      setSubmitting(false);
    }
  };

  const deps = summary?.dependencies || {};
  const hasDeps = (summary?.totalDependencies || 0) > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: 'rgba(0, 0, 0, 0.65)', opacity: backdropOpacity },
          ]}
        />
        <TouchableOpacity
          style={styles.touchOutside}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.modalSheet,
            {
              backgroundColor: cardBg,
              borderTopColor: dividerColor,
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Drag Handle (Swiping/dragging down closes the sheet) */}
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#4b5563' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header Bar matching LeaveApplyModal */}
          <View style={styles.modalHeader}>
            <View style={styles.headerTitleWrap}>
              <View style={[styles.headerIcon, { backgroundColor: '#ef4444' }]}>
                <Feather name="user-x" size={16} color="#ffffff" />
              </View>
              <View style={styles.headerTextWrap}>
                <Text style={[styles.modalTitle, { color: textColor }]}>
                  Deactivate Employee
                </Text>
                <Text style={[styles.modalSub, { color: textMutedColor }]}>
                  System Access Suspension & Handovers
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.06)'
                    : '#f1f5f9',
                },
              ]}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Feather name="x" size={18} color={textColor} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Body Content with Pull-To-Refresh */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={[styles.scrollContainer, { backgroundColor: cardBg }]}
            contentContainerStyle={styles.scrollContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchSummary(true)}
                tintColor={Brand.orange}
                colors={[Brand.orange]}
              />
            }
          >
            {/* Employee Header Profile Card */}
            <View
              style={[
                styles.employeeCard,
                {
                  backgroundColor: cardBg,
                  borderColor: isDark ? 'rgba(239, 68, 68, 0.25)' : '#fecaca',
                },
              ]}
            >
              <View style={styles.cardLeft}>
                <View
                  style={[
                    styles.avatarCircle,
                    {
                      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
                      borderColor: isDark ? 'rgba(239, 68, 68, 0.4)' : '#fca5a5',
                    },
                  ]}
                >
                  <Text style={[styles.avatarInitials, { color: '#ef4444' }]}>{initials}</Text>
                </View>

                <View style={styles.cardNameWrap}>
                  <Text style={[styles.cardName, { color: textColor }]} numberOfLines={1}>
                    {fullName}
                  </Text>
                  <Text style={[styles.cardRole, { color: textMutedColor }]} numberOfLines={1}>
                    {activeEmp.designation || 'Staff'} • {deptName}
                  </Text>
                  <Text style={[styles.cardIdText, { color: orangeIconColor }]}>ID: #{empId}</Text>
                </View>
              </View>

              <View style={[styles.statusBadge, { backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: '#ef4444' }]}>
                <View style={[styles.statusDot, { backgroundColor: '#ef4444' }]} />
                <Text style={[styles.statusText, { color: '#ef4444' }]}>SUSPEND LOGIN</Text>
              </View>
            </View>

            {/* Warning Explainer Box */}
            <View
              style={[
                styles.warningBox,
                {
                  backgroundColor: isDark ? 'rgba(239, 68, 68, 0.10)' : '#fef2f2',
                  borderColor: isDark ? 'rgba(239, 68, 68, 0.25)' : '#fee2e2',
                },
              ]}
            >
              <Feather name="alert-triangle" size={18} color="#ef4444" style={{ marginTop: 2 }} />
              <View style={styles.warningTextWrap}>
                <Text style={[styles.warningTitle, { color: '#ef4444' }]}>
                  Immediate Account Deactivation
                </Text>
                <Text style={[styles.warningDesc, { color: isDark ? '#fca5a5' : '#991b1b' }]}>
                  Deactivating will revoke all active mobile & web sessions immediately. The employee will no longer be able to log in or submit tasks.
                </Text>
              </View>
            </View>

            {/* Section: Active Responsibilities & Dependencies */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeadingRow}>
                <View style={[styles.headingAccentBar, { backgroundColor: '#ef4444' }]} />
                <Text style={[styles.sectionHeading, { color: textMutedColor }]}>
                  ACTIVE TASKS & ASSIGNMENTS ({summary?.totalDependencies || 0})
                </Text>
              </View>

              {loading ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="small" color="#ef4444" />
                  <Text style={[styles.loadingText, { color: textMutedColor }]}>
                    Inspecting checklists, delegations, memos and assets...
                  </Text>
                </View>
              ) : hasDeps ? (
                <View style={styles.depsContainer}>
                  <View
                    style={[
                      styles.dependencyAlertBox,
                      {
                        backgroundColor: isDark ? 'rgba(234, 179, 8, 0.12)' : '#fefce8',
                        borderColor: isDark ? 'rgba(234, 179, 8, 0.3)' : '#fde047',
                      },
                    ]}
                  >
                    <Feather name="alert-circle" size={16} color="#ca8a04" />
                    <Text
                      style={[styles.dependencyAlertText, { color: isDark ? '#fef08a' : '#854d0e' }]}
                    >
                      This employee currently holds {summary?.totalDependencies} active items that will require re-allocation:
                    </Text>
                  </View>

                  {/* Grid of Dependencies */}
                  <View style={styles.depsGrid}>
                    {deps.checklists && deps.checklists.length > 0 && (
                      <View style={[styles.depCard, { backgroundColor: cardBg, borderColor: dividerColor }]}>
                        <View style={[styles.depIconWrap, { backgroundColor: 'rgba(59, 130, 246, 0.12)' }]}>
                          <Feather name="check-square" size={16} color="#3b82f6" />
                        </View>
                        <View style={styles.depContent}>
                          <Text style={[styles.depCount, { color: textColor }]}>
                            {deps.checklists.length}
                          </Text>
                          <Text style={[styles.depTitle, { color: textMutedColor }]}>
                            Pending Checklists
                          </Text>
                        </View>
                      </View>
                    )}

                    {deps.memos && deps.memos.length > 0 && (
                      <View style={[styles.depCard, { backgroundColor: cardBg, borderColor: dividerColor }]}>
                        <View style={[styles.depIconWrap, { backgroundColor: 'rgba(139, 92, 246, 0.12)' }]}>
                          <Feather name="file-text" size={16} color="#8b5cf6" />
                        </View>
                        <View style={styles.depContent}>
                          <Text style={[styles.depCount, { color: textColor }]}>
                            {deps.memos.length}
                          </Text>
                          <Text style={[styles.depTitle, { color: textMutedColor }]}>
                            Active Work Memos
                          </Text>
                        </View>
                      </View>
                    )}

                    {deps.delegations && deps.delegations.length > 0 && (
                      <View style={[styles.depCard, { backgroundColor: cardBg, borderColor: dividerColor }]}>
                        <View style={[styles.depIconWrap, { backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}>
                          <Feather name="share-2" size={16} color="#10b981" />
                        </View>
                        <View style={styles.depContent}>
                          <Text style={[styles.depCount, { color: textColor }]}>
                            {deps.delegations.length}
                          </Text>
                          <Text style={[styles.depTitle, { color: textMutedColor }]}>
                            Delegated Tasks
                          </Text>
                        </View>
                      </View>
                    )}

                    {deps.fmsTasks && deps.fmsTasks.length > 0 && (
                      <View style={[styles.depCard, { backgroundColor: cardBg, borderColor: dividerColor }]}>
                        <View style={[styles.depIconWrap, { backgroundColor: 'rgba(249, 115, 22, 0.12)' }]}>
                          <Feather name="git-commit" size={16} color="#f97316" />
                        </View>
                        <View style={styles.depContent}>
                          <Text style={[styles.depCount, { color: textColor }]}>
                            {deps.fmsTasks.length}
                          </Text>
                          <Text style={[styles.depTitle, { color: textMutedColor }]}>
                            FMS Process Steps
                          </Text>
                        </View>
                      </View>
                    )}

                    {deps.appointments && deps.appointments.length > 0 && (
                      <View style={[styles.depCard, { backgroundColor: cardBg, borderColor: dividerColor }]}>
                        <View style={[styles.depIconWrap, { backgroundColor: 'rgba(236, 72, 153, 0.12)' }]}>
                          <Feather name="clock" size={16} color="#ec4899" />
                        </View>
                        <View style={styles.depContent}>
                          <Text style={[styles.depCount, { color: textColor }]}>
                            {deps.appointments.length}
                          </Text>
                          <Text style={[styles.depTitle, { color: textMutedColor }]}>
                            Appointments
                          </Text>
                        </View>
                      </View>
                    )}

                    {deps.assets && deps.assets.length > 0 && (
                      <View style={[styles.depCard, { backgroundColor: cardBg, borderColor: dividerColor }]}>
                        <View style={[styles.depIconWrap, { backgroundColor: 'rgba(6, 182, 212, 0.12)' }]}>
                          <Feather name="box" size={16} color="#06b6d4" />
                        </View>
                        <View style={styles.depContent}>
                          <Text style={[styles.depCount, { color: textColor }]}>
                            {deps.assets.length}
                          </Text>
                          <Text style={[styles.depTitle, { color: textMutedColor }]}>
                            Company Assets
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                </View>
              ) : (
                <View
                  style={[
                    styles.cleanCard,
                    {
                      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.10)' : '#f0fdf4',
                      borderColor: isDark ? 'rgba(16, 185, 129, 0.25)' : '#bbf7d0',
                    },
                  ]}
                >
                  <Feather name="check-circle" size={22} color="#10b981" />
                  <View style={styles.cleanContent}>
                    <Text style={[styles.cleanTitle, { color: isDark ? '#86efac' : '#166534' }]}>
                      Safe to Deactivate
                    </Text>
                    <Text style={[styles.cleanSubtitle, { color: isDark ? '#bbf7d0' : '#15803d' }]}>
                      No open checklists, work memos, or active delegations are currently assigned to this employee.
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* Section: Reason / Transition Note */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeadingRow}>
                <View style={styles.headingAccentBar} />
                <Text style={[styles.sectionHeading, { color: textMutedColor }]}>
                  DEACTIVATION REASON / AUDIT NOTE (OPTIONAL)
                </Text>
              </View>

              <TextInput
                style={[
                  styles.reasonInput,
                  {
                    backgroundColor: cardBg,
                    borderColor: dividerColor,
                    color: textColor,
                  },
                ]}
                placeholder="e.g. Resignation, end of contract, role change, handover complete..."
                placeholderTextColor={textMutedColor}
                value={forceReason}
                onChangeText={setForceReason}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>
          </ScrollView>

          {/* Fixed Sticky Action Bar at Bottom */}
          <View style={[styles.bottomBar, { backgroundColor: cardBg, borderTopColor: dividerColor }]}>
            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: dividerColor }]}
              onPress={closeWithAnimation}
              disabled={submitting}
              activeOpacity={0.7}
            >
              <Text style={[styles.cancelBtnText, { color: textMutedColor }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.confirmBtn, { backgroundColor: '#ef4444' }]}
              onPress={handleDeactivate}
              disabled={submitting || loading}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="user-x" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.confirmBtnText}>Confirm Deactivation</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  touchOutside: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    height: '90%',
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 6,
    width: '100%',
  },
  dragHandle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.1)',
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 11,
    fontWeight: '500',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 16,
  },
  employeeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: '900',
  },
  cardNameWrap: {
    flex: 1,
  },
  cardName: {
    fontSize: 15,
    fontWeight: '800',
  },
  cardRole: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  cardIdText: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  warningTextWrap: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 4,
  },
  warningDesc: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headingAccentBar: {
    width: 3,
    height: 14,
    borderRadius: 2,
    backgroundColor: Brand.orange,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  loadingBox: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '500',
  },
  depsContainer: {
    gap: 12,
  },
  dependencyAlertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  dependencyAlertText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    lineHeight: 16,
  },
  depsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  depCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    width: '48%',
  },
  depIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  depContent: {
    flex: 1,
  },
  depCount: {
    fontSize: 16,
    fontWeight: '900',
  },
  depTitle: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  cleanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  cleanContent: {
    flex: 1,
  },
  cleanTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  cleanSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  reasonInput: {
    minHeight: 75,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 13,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  confirmBtn: {
    flex: 2,
    height: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});
