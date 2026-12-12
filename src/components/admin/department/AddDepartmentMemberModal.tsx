// Breadcrumb: bas_mobile/src/components/admin/department/AddDepartmentMemberModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Animated,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  AdminDepartment,
  DepartmentEmployee,
  adminDepartmentService,
} from './adminDepartmentService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AddDepartmentMemberModalProps {
  visible: boolean;
  department: AdminDepartment | null;
  employees: DepartmentEmployee[];
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const AddDepartmentMemberModal: React.FC<AddDepartmentMemberModalProps> = ({
  visible,
  department,
  employees,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [existingMemberIds, setExistingMemberIds] = useState<string[]>([]);
  const [loadingCurrent, setLoadingCurrent] = useState(false);
  const [saving, setSaving] = useState(false);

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

  // Whenever modal opens, fetch current members of the department to determine already-assigned IDs
  useEffect(() => {
    if (!visible || !department) {
      setSelectedIds([]);
      setSearchQuery('');
      setExistingMemberIds([]);
      setLoadingCurrent(false);
      return;
    }

    setSelectedIds([]);
    setSearchQuery('');

    const initialIds = (department.employees || []).map((e) => e.id);
    setExistingMemberIds(initialIds);

    if (apiUrl && token && department.id) {
      setLoadingCurrent(true);
      adminDepartmentService
        .getDepartmentById(apiUrl, token, department.id)
        .then((fullDept) => {
          if (fullDept && Array.isArray(fullDept.employees)) {
            const currentIds = fullDept.employees.map((e) => e.id);
            setExistingMemberIds(currentIds);
          }
        })
        .catch((err) => {
          console.warn('Could not fetch existing department members:', err);
        })
        .finally(() => {
          setLoadingCurrent(false);
        });
    }
  }, [visible, department?.id, apiUrl, token]);

  const existingSet = useMemo(() => new Set(existingMemberIds), [existingMemberIds]);

  // Filter employees matching search query, excluding the HoD if already head
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      // Exclude Head of department from members list
      if (department?.headEmployeeId && emp.id === department.headEmployeeId) {
        return false;
      }

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.toLowerCase();
      const desig = (emp.designation || '').toLowerCase();
      const email = (emp.email || '').toLowerCase();
      return fullName.includes(q) || desig.includes(q) || email.includes(q);
    });
  }, [employees, department?.headEmployeeId, searchQuery]);

  const toggleSelect = (id: string) => {
    hapticFeedback.selection();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!apiUrl || !token || !department || selectedIds.length === 0) return;

    hapticFeedback.medium();
    setSaving(true);

    try {
      // Combine existing members with newly selected members
      const combinedIds = Array.from(new Set([...existingMemberIds, ...selectedIds]));

      await adminDepartmentService.updateDepartment(apiUrl, token, department.id, {
        employeeIds: combinedIds,
      });

      hapticFeedback.success();
      setSaving(false);
      closeWithAnimation();
      setTimeout(() => {
        Alert.alert(
          'Members Added',
          `${selectedIds.length} staff member${selectedIds.length === 1 ? '' : 's'} assigned to ${department.name}.`
        );
        onSuccess();
      }, 250);
    } catch (err: any) {
      setSaving(false);
      hapticFeedback.error();
      Alert.alert(
        'Assignment Failed',
        err.message || 'Could not assign members to department.'
      );
    }
  };

  if (!department) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={saving ? undefined : closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={saving ? undefined : handleBackdropPress}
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
          {/* Top Grabber Handle */}
          <View style={styles.handleContainer}>
            <View style={[styles.handleBar, { backgroundColor: isDark ? '#333333' : '#d1d5db' }]} />
          </View>

          {/* Header */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f3f4f6' }]}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerIconBox,
                  {
                    backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
                  },
                ]}
              >
                <Feather name="user-plus" size={18} color="#3b82f6" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: isDark ? '#ffffff' : '#0f172a' }]} numberOfLines={1}>
                  Add Member
                </Text>
                <Text style={[styles.modalSubtitle, { color: isDark ? '#9ca3af' : '#64748b' }]} numberOfLines={1}>
                  Assign staff to {department.name}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              disabled={saving}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={isDark ? '#9ca3af' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Search Input */}
          <View style={styles.searchWrapper}>
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Feather name="search" size={14} color={isDark ? '#9ca3af' : '#64748b'} />
              <TextInput
                style={[styles.searchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
                placeholder="Search staff by name or role..."
                placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                value={searchQuery}
                onChangeText={setSearchQuery}
                clearButtonMode="while-editing"
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Feather name="x" size={14} color={isDark ? '#9ca3af' : '#64748b'} />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {/* Employees List */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {loadingCurrent ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color={Brand.orange} style={{ marginBottom: 6 }} />
                <Text style={[styles.loadingText, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                  Loading department roster...
                </Text>
              </View>
            ) : filteredEmployees.length > 0 ? (
              filteredEmployees.map((emp) => {
                const isAlreadyMember = existingSet.has(emp.id);
                const isSelected = selectedIds.includes(emp.id);
                const empName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || 'Staff Member';
                const initials = `${emp.firstName?.[0] || ''}${emp.lastName?.[0] || ''}`.toUpperCase() || 'E';

                return (
                  <TouchableOpacity
                    key={emp.id}
                    style={[
                      styles.empRow,
                      {
                        backgroundColor: isSelected
                          ? isDark
                            ? primaryAlpha(0.12)
                            : Brand.orangeBg
                          : isDark
                            ? '#1a1a1a'
                            : '#ffffff',
                        borderColor: isSelected
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#e2e8f0',
                        opacity: isAlreadyMember ? 0.6 : 1,
                      },
                    ]}
                    onPress={() => {
                      if (!isAlreadyMember) {
                        toggleSelect(emp.id);
                      }
                    }}
                    disabled={isAlreadyMember || saving}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.avatarBox,
                        {
                          backgroundColor: isSelected
                            ? Brand.orange
                            : isDark
                              ? '#262626'
                              : '#f1f5f9',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.avatarText,
                          {
                            color: isSelected
                              ? '#ffffff'
                              : isDark
                                ? '#d4d4d4'
                                : '#475569',
                          },
                        ]}
                      >
                        {initials}
                      </Text>
                    </View>

                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={[styles.empNameText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                        {empName}
                      </Text>
                      <Text style={[styles.empRoleText, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                        {emp.designation || 'Staff Member'}
                        {emp.email ? ` • ${emp.email}` : ''}
                      </Text>
                    </View>

                    {isAlreadyMember ? (
                      <View
                        style={[
                          styles.alreadyBadge,
                          {
                            backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
                          },
                        ]}
                      >
                        <Text style={[styles.alreadyBadgeText, { color: '#10b981' }]}>
                          Assigned
                        </Text>
                      </View>
                    ) : (
                      <View
                        style={[
                          styles.checkbox,
                          {
                            borderColor: isSelected
                              ? Brand.orange
                              : isDark
                                ? '#404040'
                                : '#cbd5e1',
                            backgroundColor: isSelected ? Brand.orange : 'transparent',
                          },
                        ]}
                      >
                        {isSelected && <Feather name="check" size={12} color="#ffffff" />}
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })
            ) : (
              <View style={styles.emptyBox}>
                <Feather name="users" size={24} color={isDark ? '#6b7280' : '#94a3b8'} style={{ marginBottom: 6 }} />
                <Text style={[styles.emptyText, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                  {searchQuery ? 'No staff matching search' : 'No available staff to add'}
                </Text>
              </View>
            )}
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
                styles.cancelBtn,
                {
                  borderColor: isDark ? '#333333' : '#d1d5db',
                  backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                },
              ]}
              onPress={closeWithAnimation}
              disabled={saving}
            >
              <Text style={[styles.cancelBtnText, { color: isDark ? '#9ca3af' : '#4b5563' }]}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.saveBtn,
                {
                  backgroundColor: selectedIds.length > 0 ? Brand.orange : isDark ? '#262626' : '#e2e8f0',
                  opacity: saving ? 0.7 : 1,
                },
              ]}
              onPress={handleSave}
              disabled={selectedIds.length === 0 || saving}
              activeOpacity={0.88}
            >
              {saving ? (
                <View style={styles.btnInner}>
                  <ActivityIndicator size="small" color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.saveBtnTextActive}>Assigning...</Text>
                </View>
              ) : (
                <View style={styles.btnInner}>
                  <Feather
                    name="plus"
                    size={14}
                    color={selectedIds.length > 0 ? '#ffffff' : isDark ? '#737373' : '#94a3b8'}
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={
                      selectedIds.length > 0
                        ? styles.saveBtnTextActive
                        : [styles.saveBtnTextDisabled, { color: isDark ? '#737373' : '#94a3b8' }]
                    }
                  >
                    Add {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
                  </Text>
                </View>
              )}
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
    maxHeight: '85%',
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
    paddingBottom: 12,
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
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrapper: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 4,
  },
  scrollArea: {
    maxHeight: 400,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  loadingText: {
    fontSize: 12,
  },
  empRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  avatarBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 12,
    fontWeight: '700',
  },
  empNameText: {
    fontSize: 13,
    fontWeight: '600',
  },
  empRoleText: {
    fontSize: 11,
    marginTop: 1,
  },
  alreadyBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
  },
  alreadyBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
  },
  emptyText: {
    fontSize: 12.5,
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
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnTextActive: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtnTextDisabled: {
    fontSize: 13,
    fontWeight: '700',
  },
});
