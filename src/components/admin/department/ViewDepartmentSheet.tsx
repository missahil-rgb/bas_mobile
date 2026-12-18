// Breadcrumb: bas_mobile/src/components/admin/department/ViewDepartmentSheet.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { AdminDepartment, adminDepartmentService } from './adminDepartmentService';
import { hapticFeedback } from '../../../utils/haptics';
import { buildFileUrl } from '../../../utils/fileHelper';

export interface ViewDepartmentSheetProps {
  visible: boolean;
  department: AdminDepartment | null;
  apiUrl?: string;
  token?: string | null;
  onClose: () => void;
  onEdit: (department: AdminDepartment) => void;
  onAddMember?: (department: AdminDepartment) => void;
}

export const ViewDepartmentSheet: React.FC<ViewDepartmentSheetProps> = ({
  visible,
  department,
  apiUrl,
  token,
  onClose,
  onEdit,
  onAddMember,
}) => {
  const { isDark } = useTheme();
  const [memberSearch, setMemberSearch] = useState('');
  const [headImgError, setHeadImgError] = useState(false);

  // Full detailed department with populated employees list
  const [detailedDept, setDetailedDept] = useState<AdminDepartment | null>(null);
  const [loadingMembers, setLoadingMembers] = useState(false);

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

  // Current active department data (detailed if fetched, else initial prop)
  const currentDept = detailedDept || department;

  const rawHeadPic = currentDept?.headEmployee?.profilePicture;
  const headAvatarUrl = useMemo(() => {
    if (!rawHeadPic || headImgError) return null;
    if (rawHeadPic.startsWith('http://') || rawHeadPic.startsWith('https://')) return rawHeadPic;
    return apiUrl ? buildFileUrl(rawHeadPic, apiUrl) : null;
  }, [rawHeadPic, apiUrl, headImgError]);

  // Whenever modal opens or department changes, fetch full department details
  useEffect(() => {
    if (!visible || !department) {
      setDetailedDept(null);
      setLoadingMembers(false);
      setMemberSearch('');
      setHeadImgError(false);
      return;
    }

    setDetailedDept(department);
    setMemberSearch('');
    setHeadImgError(false);

    const hasEmployees = Array.isArray(department.employees) && department.employees.length > 0;

    if (apiUrl && token && department.id) {
      if (!hasEmployees) {
        setLoadingMembers(true);
      }

      adminDepartmentService
        .getDepartmentById(apiUrl, token, department.id)
        .then((fullData) => {
          if (fullData) {
            setDetailedDept((prev) => ({
              ...(prev || department),
              ...fullData,
            }));
          }
        })
        .catch((err) => {
          console.warn('Failed to load full department members:', err);
        })
        .finally(() => {
          setLoadingMembers(false);
        });
    }
  }, [visible, department?.id, apiUrl, token]);

  const headFullName = currentDept?.headEmployee
    ? `${currentDept.headEmployee.firstName || ''} ${currentDept.headEmployee.lastName || ''}`.trim()
    : null;

  const employeesList = Array.isArray(currentDept?.employees) ? currentDept.employees : [];

  const filteredMembers = useMemo(() => {
    if (!Array.isArray(employeesList)) return [];
    return employeesList.filter((m) => {
      if (!m || typeof m !== 'object') return false;
      if (!memberSearch.trim()) return true;
      const q = memberSearch.toLowerCase().trim();
      const fullName = `${m.firstName || ''} ${m.lastName || ''}`.toLowerCase();
      const desig = (m.designation || '').toLowerCase();
      const email = (m.email || '').toLowerCase();
      return fullName.includes(q) || desig.includes(q) || email.includes(q);
    });
  }, [employeesList, memberSearch]);

  // If no department is provided at all, don't render contents
  if (!department && !detailedDept) {
    return null;
  }

  const activeDept = currentDept || department!;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleBackdropPress} />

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
          {/* Top Pill Handle */}
          <View style={styles.handleContainer}>
            <View style={[styles.handleBar, { backgroundColor: isDark ? '#333333' : '#d1d5db' }]} />
          </View>

          {/* Modal Header */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f3f4f6' }]}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerIconBox,
                  {
                    backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
                  },
                ]}
              >
                <Feather name="layers" size={18} color={Brand.orange} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: isDark ? '#ffffff' : '#0f172a' }]} numberOfLines={1}>
                  {activeDept.name}
                </Text>
                {activeDept.parentDepartment?.name ? (
                  <Text style={[styles.modalSubtitle, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Sub-department of {activeDept.parentDepartment.name}
                  </Text>
                ) : (
                  <Text style={[styles.modalSubtitle, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Primary Organizational Unit
                  </Text>
                )}
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={isDark ? '#9ca3af' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Description / Overview if present */}
            {activeDept.description ? (
              <View
                style={[
                  styles.descCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#f1f5f9',
                  },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                  OVERVIEW
                </Text>
                <Text style={[styles.descText, { color: isDark ? '#e2e8f0' : '#334155' }]}>
                  {activeDept.description}
                </Text>
              </View>
            ) : null}

            {/* Head of Department Card if assigned */}
            {activeDept.headEmployee ? (
              <View
                style={[
                  styles.headCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#f1f5f9',
                  },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                  HEAD OF DEPARTMENT
                </Text>
                <View style={styles.headInfoRow}>
                  <View style={styles.avatarWrapper}>
                    {headAvatarUrl && !headImgError ? (
                      <Image
                        source={{ uri: headAvatarUrl }}
                        style={styles.avatarImage}
                        onError={() => setHeadImgError(true)}
                      />
                    ) : (
                      <View
                        style={[
                          styles.initialsBox,
                          { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#eef2ff' },
                        ]}
                      >
                        <Text style={[styles.initialsText, { color: '#6366f1' }]}>
                          {headFullName?.[0] || 'H'}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.headNameText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                      {headFullName}
                    </Text>
                    <Text style={[styles.headDesignationText, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                      {activeDept.headEmployee.designation || 'Department Head'}
                      {activeDept.headEmployee.email ? ` • ${activeDept.headEmployee.email}` : ''}
                    </Text>
                  </View>
                </View>
              </View>
            ) : null}

            {/* Team Members List */}
            <View style={styles.membersSection}>
              <View style={styles.membersHeaderRow}>
                <Text style={[styles.sectionTitle, { color: isDark ? '#9ca3af' : '#64748b', marginBottom: 0 }]}>
                  ASSIGNED MEMBERS ({loadingMembers ? '...' : employeesList.length})
                </Text>
                {onAddMember && (
                  <TouchableOpacity
                    style={[
                      styles.addMemberInlineBtn,
                      { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff' },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      onClose();
                      onAddMember(activeDept);
                    }}
                    activeOpacity={0.7}
                  >
                    <Feather name="user-plus" size={11} color="#3b82f6" style={{ marginRight: 4 }} />
                    <Text style={styles.addMemberInlineBtnText}>+ Add</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Members search filter if more than 3 members */}
              {employeesList.length > 3 && (
                <View
                  style={[
                    styles.searchWrapper,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="search" size={14} color={isDark ? '#9ca3af' : '#64748b'} />
                  <TextInput
                    style={[styles.searchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
                    placeholder="Search assigned members..."
                    placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                    value={memberSearch}
                    onChangeText={setMemberSearch}
                  />
                  {memberSearch ? (
                    <TouchableOpacity onPress={() => setMemberSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Feather name="x" size={14} color={isDark ? '#9ca3af' : '#64748b'} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              )}

              {loadingMembers ? (
                <View
                  style={[
                    styles.emptyMembersBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#f1f5f9',
                    },
                  ]}
                >
                  <ActivityIndicator size="small" color={Brand.orange} style={{ marginBottom: 8 }} />
                  <Text style={[styles.emptyMembersText, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    Loading assigned team members...
                  </Text>
                </View>
              ) : filteredMembers.length > 0 ? (
                filteredMembers.map((emp) => {
                  const empName = `${emp?.firstName || ''} ${emp?.lastName || ''}`.trim() || 'Staff Member';
                  const initials = `${emp?.firstName?.[0] || ''}${emp?.lastName?.[0] || ''}`.toUpperCase() || 'E';

                  return (
                    <View
                      key={emp?.id || Math.random().toString()}
                      style={[
                        styles.memberRow,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.memberAvatarBox,
                          {
                            backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
                          },
                        ]}
                      >
                        <Text style={[styles.memberInitials, { color: '#3b82f6' }]}>
                          {initials}
                        </Text>
                      </View>

                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={[styles.memberName, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                          {empName}
                        </Text>
                        <Text style={[styles.memberDesignation, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                          {emp?.designation || 'Staff Member'}
                          {emp?.email ? ` • ${emp.email}` : ''}
                        </Text>
                      </View>

                      {emp?.id === activeDept.headEmployeeId ? (
                        <View style={[styles.headTag, { backgroundColor: Brand.orange }]}>
                          <Text style={styles.headTagText}>HOD</Text>
                        </View>
                      ) : (
                        <View style={styles.activeDotContainer}>
                          <View style={styles.activeDot} />
                          <Text style={[styles.activeDotText, { color: '#10b981' }]}>Active</Text>
                        </View>
                      )}
                    </View>
                  );
                })
              ) : (
                <View
                  style={[
                    styles.emptyMembersBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#f1f5f9',
                    },
                  ]}
                >
                  <Feather name="users" size={24} color={isDark ? '#6b7280' : '#94a3b8'} style={{ marginBottom: 8 }} />
                  <Text style={[styles.emptyMembersTitle, { color: isDark ? '#f1f5f9' : '#0f172a' }]}>
                    {memberSearch ? 'No matching members found' : 'No team members assigned'}
                  </Text>
                  <Text style={[styles.emptyMembersText, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                    {memberSearch
                      ? `No members found matching "${memberSearch}"`
                      : 'You can assign employees to this department by editing it.'}
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Bottom Action Footer */}
          <View
            style={[
              styles.footerBar,
              {
                borderTopColor: isDark ? '#262626' : '#f3f4f6',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.closeModalBtn,
                {
                  borderColor: isDark ? '#333333' : '#d1d5db',
                  backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                },
              ]}
              onPress={closeWithAnimation}
              activeOpacity={0.7}
            >
              <Text style={[styles.closeModalBtnText, { color: isDark ? '#9ca3af' : '#4b5563' }]}>
                Close
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.editDeptBtn, { backgroundColor: Brand.orange }]}
              onPress={() => {
                hapticFeedback.selection();
                onClose();
                onEdit(activeDept);
              }}
              activeOpacity={0.88}
            >
              <Feather name="edit-2" size={14} color="#ffffff" style={{ marginRight: 6 }} />
              <Text style={styles.editDeptBtnText}>Edit Department</Text>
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
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 20,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  headerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  modalSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    maxHeight: 520,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  descCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  descText: {
    fontSize: 13,
    lineHeight: 19,
  },
  headCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  headInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  initialsBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontSize: 15,
    fontWeight: '800',
  },
  headNameText: {
    fontSize: 14,
    fontWeight: '700',
  },
  headDesignationText: {
    fontSize: 11.5,
    marginTop: 2,
  },
  membersSection: {
    marginBottom: 16,
  },
  membersHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  addMemberInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
  },
  addMemberInlineBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#3b82f6',
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 38,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 4,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  memberAvatarBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberInitials: {
    fontSize: 12,
    fontWeight: '700',
  },
  memberName: {
    fontSize: 13,
    fontWeight: '600',
  },
  memberDesignation: {
    fontSize: 11,
    marginTop: 1,
  },
  headTag: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
  },
  headTagText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '800',
  },
  activeDotContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  activeDotText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyMembersBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    borderRadius: 12,
    borderWidth: 1,
  },
  emptyMembersTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptyMembersText: {
    fontSize: 12,
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 17,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  closeModalBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
  },
  closeModalBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  editDeptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  editDeptBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
