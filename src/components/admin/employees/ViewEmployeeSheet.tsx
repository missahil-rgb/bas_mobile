// Breadcrumb: bas_mobile/src/components/admin/employees/ViewEmployeeSheet.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Platform,
  Linking,
  Image,
  Alert,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { AdminEmployee } from '../../../services/adminEmployeeService';
import { buildFileUrl } from '../../../utils/fileHelper';
import { hapticFeedback } from '../../../utils/haptics';

interface ViewEmployeeSheetProps {
  visible: boolean;
  onClose: () => void;
  employee: AdminEmployee | null;
  apiUrl: string;
  token: string;
  onEdit: (employee: AdminEmployee) => void;
  onToggleStatus: (employee: AdminEmployee) => void;
}

export const ViewEmployeeSheet: React.FC<ViewEmployeeSheetProps> = ({
  visible,
  onClose,
  employee,
  apiUrl,
  onEdit,
  onToggleStatus,
}) => {
  const { isDark } = useTheme();
  const [avatarError, setAvatarError] = useState(false);

  // Bottom Sheet gesture and dismiss logic matching ViewUserSheet / ViewDepartmentSheet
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

  // Cache last active employee so modal animates out gracefully without vanishing
  const [cachedEmployee, setCachedEmployee] = useState<AdminEmployee | null>(employee);
  useEffect(() => {
    if (employee) {
      setCachedEmployee(employee);
      setAvatarError(false);
    }
  }, [employee]);

  const activeEmp = employee || cachedEmployee;

  const rawPic = activeEmp?.profilePicture;
  const avatarUri = useMemo(() => {
    if (!rawPic || avatarError) return null;
    return buildFileUrl(rawPic, apiUrl);
  }, [rawPic, apiUrl, avatarError]);

  if (!activeEmp) return null;

  const orangeAccent = Brand.orange; // #F97316
  const pillBg = isDark ? primaryAlpha(0.12) : Brand.orangeBg;
  const pillBorder = isDark ? primaryAlpha(0.25) : Brand.orangeBorder;
  const pillText = isDark ? Brand.lightOrange : Brand.deepOrange;

  const fullName =
    `${activeEmp.firstName || ''} ${activeEmp.lastName || ''}`.trim() || activeEmp.name || 'Employee';
  const deptName =
    (activeEmp.department && typeof activeEmp.department === 'object'
      ? activeEmp.department.name
      : activeEmp.department) || 'General';
  const email = activeEmp.email || activeEmp.user?.email || '';
  const phone = activeEmp.phoneNumber || '';
  const isActive = activeEmp.status === 'ACTIVE';
  const empId =
    (activeEmp as any).displayId ||
    (activeEmp as any).employeeCode ||
    (activeEmp.id ? String(activeEmp.id) : 'EMP');

  const initials = (
    String(activeEmp.firstName?.[0] || activeEmp.name?.[0] || 'E') +
    String(activeEmp.lastName?.[0] || '')
  ).toUpperCase();

  const handleCall = () => {
    if (!phone) {
      Alert.alert('No Phone', 'This employee has no phone number registered.');
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert('Error', 'Unable to dial phone number.');
    });
  };

  const handleEmail = () => {
    if (!email) {
      Alert.alert('No Email', 'This employee has no email address registered.');
      return;
    }
    Linking.openURL(`mailto:${email}`).catch(() => {
      Alert.alert('Error', 'Unable to open email client.');
    });
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Sheet Handle */}
          <View style={styles.handleContainer}>
            <View style={[styles.handle, { backgroundColor: isDark ? '#333333' : '#cbd5e1' }]} />
          </View>

          {/* Modal Navbar */}
          <View style={[styles.navRow, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <View style={styles.navTitleWrap}>
              <View
                style={[
                  styles.navTag,
                  {
                    backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
                  },
                ]}
              >
                <Feather name="user" size={12} color={orangeAccent} />
                <Text style={[styles.navTagText, { color: orangeAccent }]}>EMPLOYEE OVERVIEW</Text>
              </View>
              <Text style={[styles.navTitle, { color: isDark ? '#ffffff' : '#0f172a' }]} numberOfLines={1}>
                {fullName}
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather name="x" size={18} color={isDark ? '#d4d4d4' : '#475569'} />
            </TouchableOpacity>
          </View>

          {/* Sheet Scroll Area */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
          >
            {/* Top Profile Card */}
            <View
              style={[
                styles.profileBox,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.avatarWrap}>
                {avatarUri ? (
                  <Image
                    source={{ uri: avatarUri }}
                    style={styles.avatarImg}
                    onError={() => setAvatarError(true)}
                  />
                ) : (
                  <View
                    style={[
                      styles.initialsBox,
                      {
                        backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
                        borderColor: isDark ? primaryAlpha(0.3) : Brand.orangeBorder,
                      },
                    ]}
                  >
                    <Text style={styles.initialsText}>{initials}</Text>
                  </View>
                )}
              </View>

              <View style={styles.profileMeta}>
                <View style={styles.profileHeaderRow}>
                  <Text
                    style={[styles.profileFullName, { color: isDark ? '#ffffff' : '#0f172a' }]}
                    numberOfLines={1}
                  >
                    {fullName}
                  </Text>
                  <View
                    style={[
                      styles.statusPill,
                      isActive
                        ? {
                          backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
                          borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
                        }
                        : {
                          backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2',
                          borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
                        },
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: isActive ? '#10b981' : '#ef4444' },
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusText,
                        { color: isActive ? '#10b981' : '#ef4444' },
                      ]}
                    >
                      {isActive ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.profileRole, { color: isDark ? '#a3a3a3' : '#64748b' }]} numberOfLines={1}>
                  {activeEmp.designation || 'Staff'} • {deptName}
                </Text>

                <View style={styles.profileTagRow}>
                  <View
                    style={[
                      styles.tagPill,
                      { backgroundColor: pillBg, borderColor: pillBorder },
                    ]}
                  >
                    <Text style={[styles.tagPillText, { color: pillText }]}>
                      ID: #{empId}
                    </Text>
                  </View>

                  {(activeEmp.dateOfJoining || activeEmp.createdAt) && (
                    <Text style={[styles.joinedText, { color: isDark ? '#737373' : '#94a3b8' }]}>
                      Joined {formatDate(activeEmp.dateOfJoining || activeEmp.createdAt)}
                    </Text>
                  )}
                </View>
              </View>
            </View>

            {/* SECTION 1: WORK & EMPLOYMENT */}
            <View style={styles.sectionHeader}>
              <View style={[styles.accentBar, { backgroundColor: orangeAccent }]} />
              <Text style={[styles.sectionTitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                WORK & EMPLOYMENT
              </Text>
            </View>

            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.infoRow}>
                <View style={styles.infoLeft}>
                  <Feather name="layers" size={14} color={orangeAccent} style={styles.infoIcon} />
                  <Text style={[styles.infoLabel, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Department
                  </Text>
                </View>
                <Text style={[styles.infoValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {deptName}
                </Text>
              </View>
              <View style={[styles.rowDivider, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]} />

              <View style={styles.infoRow}>
                <View style={styles.infoLeft}>
                  <Feather name="briefcase" size={14} color={orangeAccent} style={styles.infoIcon} />
                  <Text style={[styles.infoLabel, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Designation
                  </Text>
                </View>
                <Text style={[styles.infoValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {activeEmp.designation || 'Staff'}
                </Text>
              </View>
              <View style={[styles.rowDivider, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]} />

              <View style={styles.infoRow}>
                <View style={styles.infoLeft}>
                  <Feather name="hash" size={14} color={orangeAccent} style={styles.infoIcon} />
                  <Text style={[styles.infoLabel, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Staff ID
                  </Text>
                </View>
                <Text
                  selectable
                  style={[styles.infoValue, { color: isDark ? '#ffffff' : '#0f172a' }]}
                >
                  #{empId}
                </Text>
              </View>
              <View style={[styles.rowDivider, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]} />

              <View style={styles.infoRow}>
                <View style={styles.infoLeft}>
                  <Feather name="calendar" size={14} color={orangeAccent} style={styles.infoIcon} />
                  <Text style={[styles.infoLabel, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Joining Date
                  </Text>
                </View>
                <Text style={[styles.infoValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {formatDate(activeEmp.dateOfJoining || activeEmp.createdAt)}
                </Text>
              </View>
              <View style={[styles.rowDivider, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]} />

              <View style={styles.infoRow}>
                <View style={styles.infoLeft}>
                  <Feather name="shield" size={14} color={orangeAccent} style={styles.infoIcon} />
                  <Text style={[styles.infoLabel, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Status
                  </Text>
                </View>
                <Text
                  style={[
                    styles.infoValue,
                    { color: isActive ? '#10b981' : '#ef4444', fontWeight: '800' },
                  ]}
                >
                  {isActive ? 'Active Employee' : 'Deactivated'}
                </Text>
              </View>
            </View>

            {/* SECTION 2: PERSONAL DETAILS */}
            <View style={styles.sectionHeader}>
              <View style={[styles.accentBar, { backgroundColor: '#3b82f6' }]} />
              <Text style={[styles.sectionTitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                PERSONAL DETAILS
              </Text>
            </View>

            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.infoRow}>
                <View style={styles.infoLeft}>
                  <Feather name="mail" size={14} color="#3b82f6" style={styles.infoIcon} />
                  <Text style={[styles.infoLabel, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Email
                  </Text>
                </View>
                {email ? (
                  <TouchableOpacity onPress={handleEmail} style={{ flex: 1, alignItems: 'flex-end' }}>
                    <Text
                      style={[styles.infoValue, { color: '#3b82f6', textDecorationLine: 'underline' }]}
                      numberOfLines={1}
                    >
                      {email}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={[styles.infoValue, { color: isDark ? '#737373' : '#94a3b8' }]}>—</Text>
                )}
              </View>
              <View style={[styles.rowDivider, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]} />

              <View style={styles.infoRow}>
                <View style={styles.infoLeft}>
                  <Feather name="phone" size={14} color="#10b981" style={styles.infoIcon} />
                  <Text style={[styles.infoLabel, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Phone
                  </Text>
                </View>
                {phone ? (
                  <TouchableOpacity onPress={handleCall} style={{ flex: 1, alignItems: 'flex-end' }}>
                    <Text
                      style={[styles.infoValue, { color: '#10b981', textDecorationLine: 'underline' }]}
                    >
                      {phone}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={[styles.infoValue, { color: isDark ? '#737373' : '#94a3b8' }]}>—</Text>
                )}
              </View>
              <View style={[styles.rowDivider, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]} />

              <View style={styles.infoRow}>
                <View style={styles.infoLeft}>
                  <Feather name="user" size={14} color="#8b5cf6" style={styles.infoIcon} />
                  <Text style={[styles.infoLabel, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Gender
                  </Text>
                </View>
                <Text style={[styles.infoValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {activeEmp.gender || '—'}
                </Text>
              </View>
              <View style={[styles.rowDivider, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]} />

              <View style={styles.infoRow}>
                <View style={styles.infoLeft}>
                  <Feather name="calendar" size={14} color="#f59e0b" style={styles.infoIcon} />
                  <Text style={[styles.infoLabel, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Date of Birth
                  </Text>
                </View>
                <Text style={[styles.infoValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {formatDate(activeEmp.dateOfBirth)}
                </Text>
              </View>
              <View style={[styles.rowDivider, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]} />

              <View style={styles.infoRow}>
                <View style={styles.infoLeft}>
                  <Feather name="map-pin" size={14} color="#ec4899" style={styles.infoIcon} />
                  <Text style={[styles.infoLabel, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Address
                  </Text>
                </View>
                <Text
                  style={[styles.infoValue, { color: isDark ? '#ffffff' : '#0f172a', flex: 1, textAlign: 'right' }]}
                >
                  {activeEmp.address || '—'}
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Sticky Bottom Actions */}
          <View
            style={[
              styles.bottomBar,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.actionBtnSecondary,
                {
                  borderColor: isDark ? '#333333' : '#cbd5e1',
                },
              ]}
              onPress={closeWithAnimation}
              activeOpacity={0.7}
            >
              <Text style={[styles.actionBtnTextSec, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                Close
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtnPrimary, { backgroundColor: orangeAccent }]}
              onPress={() => {
                hapticFeedback.selection();
                closeWithAnimation();
                setTimeout(() => onEdit(activeEmp), 250);
              }}
              activeOpacity={0.7}
            >
              <Feather name="edit-2" size={14} color="#ffffff" />
              <Text style={styles.actionBtnTextPri}>Edit Employee</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    height: '85%',
    maxHeight: '85%',
    overflow: 'hidden',
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  navTitleWrap: {
    gap: 3,
    flex: 1,
  },
  navTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    gap: 4,
  },
  navTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 30,
  },
  profileBox: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    alignItems: 'center',
  },
  avatarWrap: {
    width: 52,
    height: 52,
  },
  avatarImg: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  initialsBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontSize: 18,
    fontWeight: '800',
    color: Brand.orange,
  },
  profileMeta: {
    flex: 1,
    gap: 2,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileFullName: {
    fontSize: 16,
    fontWeight: '800',
    flex: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  profileRole: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  profileTagRow: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 5,
    marginTop: 5,
  },
  tagPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  tagPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  joinedText: {
    fontSize: 11,
    fontWeight: '500',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  accentBar: {
    width: 3,
    height: 14,
    borderRadius: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  infoCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  infoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoIcon: {
    width: 16,
  },
  infoLabel: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 12.5,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: 12,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    borderTopWidth: 1,
    gap: 10,
  },
  actionBtnSecondary: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnTextSec: {
    fontSize: 13,
    fontWeight: '700',
  },
  actionBtnPrimary: {
    flex: 1.5,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionBtnTextPri: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
});
