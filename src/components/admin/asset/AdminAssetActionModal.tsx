// Breadcrumb: bas_mobile/src/components/admin/asset/AdminAssetActionModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  Asset,
  Employee,
  AssetCondition,
  ASSET_CONDITIONS,
} from './adminAssetService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminAssetActionModalProps {
  visible: boolean;
  mode: 'ASSIGN' | 'RETURN';
  asset: Asset | null;
  employees: Employee[];
  onClose: () => void;
  onAssignConfirm: (assetId: string, employeeId: string, remarks?: string) => Promise<void>;
  onReturnConfirm: (assetId: string, returnCondition: string, remarks?: string) => Promise<void>;
}

export const AdminAssetActionModal: React.FC<AdminAssetActionModalProps> = ({
  visible,
  mode,
  asset,
  employees,
  onClose,
  onAssignConfirm,
  onReturnConfirm,
}) => {
  const { isDark } = useTheme();

  // Assign state
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [remarks, setRemarks] = useState('');

  // Return state
  const [returnCondition, setReturnCondition] = useState<string>('GOOD');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setSelectedEmployeeId('');
    setEmployeeSearch('');
    setRemarks('');
    setReturnCondition('GOOD');
    setErrorMsg('');
  }, [visible, mode, asset]);

  // Filtered employees for assign mode
  const filteredEmployees = useMemo(() => {
    if (!employeeSearch.trim()) return employees;
    const q = employeeSearch.toLowerCase();
    return employees.filter((e) => {
      const name = `${e.firstName || ''} ${e.lastName || ''}`.toLowerCase();
      const email = (e.email || '').toLowerCase();
      const dept = (e.department || '').toLowerCase();
      return name.includes(q) || email.includes(q) || dept.includes(q);
    });
  }, [employees, employeeSearch]);

  const handleSubmit = async () => {
    if (!asset) return;

    if (mode === 'ASSIGN') {
      if (!selectedEmployeeId) {
        setErrorMsg('Please select an employee to allocate this asset to.');
        return;
      }
    }

    setLoading(true);
    setErrorMsg('');

    try {
      if (mode === 'ASSIGN') {
        await onAssignConfirm(asset.id, selectedEmployeeId, remarks);
      } else {
        await onReturnConfirm(asset.id, returnCondition, remarks);
      }
      hapticFeedback.success();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Action failed. Please try again.');
      hapticFeedback.error();
    } finally {
      setLoading(false);
    }
  };

  if (!asset) return null;

  const holderName = asset.currentHolder
    ? `${asset.currentHolder.firstName || ''} ${asset.currentHolder.lastName || ''}`.trim()
    : 'Staff Member';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalContainer,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          {/* Modal Header */}
          <View
            style={[
              styles.modalHeader,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {mode === 'ASSIGN' ? 'Assign Asset' : 'Return Asset to Stock'}
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                {asset.name} ({asset.assetCode || 'NO-CODE'})
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Modal Content */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {errorMsg ? (
              <View style={styles.errorAlert}>
                <Feather name="alert-circle" size={14} color="#ef4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {mode === 'ASSIGN' ? (
              <>
                {/* Employee Search & Picker */}
                <View style={styles.inputGroup}>
                  <Text
                    style={[
                      styles.inputLabel,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Select Staff Member <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>

                  {/* Search box */}
                  <View
                    style={[
                      styles.searchBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                      },
                    ]}
                  >
                    <Feather
                      name="search"
                      size={14}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={{ marginRight: 8 }}
                    />
                    <TextInput
                      value={employeeSearch}
                      onChangeText={setEmployeeSearch}
                      placeholder="Search employee by name, email..."
                      placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                      style={[
                        styles.searchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    />
                  </View>

                  {/* Employee List */}
                  <View
                    style={[
                      styles.employeeListContainer,
                      {
                        backgroundColor: isDark ? '#181818' : '#f8fafc',
                        borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      },
                    ]}
                  >
                    <ScrollView
                      nestedScrollEnabled
                      style={{ maxHeight: 180 }}
                      showsVerticalScrollIndicator={false}
                    >
                      {filteredEmployees.length === 0 ? (
                        <View style={styles.emptyEmployees}>
                          <Text
                            style={[
                              styles.emptyEmployeesText,
                              { color: isDark ? '#737373' : '#94a3b8' },
                            ]}
                          >
                            No employees found.
                          </Text>
                        </View>
                      ) : (
                        filteredEmployees.map((emp) => {
                          const isSelected = selectedEmployeeId === emp.id;
                          const name = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
                          const initial = (name || 'E').charAt(0).toUpperCase();

                          return (
                            <TouchableOpacity
                              key={emp.id}
                              style={[
                                styles.employeeItem,
                                {
                                  backgroundColor: isSelected
                                    ? isDark
                                      ? 'rgba(59, 130, 246, 0.2)'
                                      : '#eff6ff'
                                    : 'transparent',
                                  borderBottomColor: isDark
                                    ? '#222222'
                                    : '#f1f5f9',
                                },
                              ]}
                              onPress={() => {
                                hapticFeedback.selection();
                                setSelectedEmployeeId(emp.id);
                              }}
                              activeOpacity={0.7}
                            >
                              <View
                                style={[
                                  styles.empAvatar,
                                  {
                                    backgroundColor: isSelected
                                      ? '#3b82f6'
                                      : isDark
                                      ? '#262626'
                                      : '#e2e8f0',
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.empAvatarText,
                                    {
                                      color: isSelected
                                        ? '#ffffff'
                                        : isDark
                                        ? '#a3a3a3'
                                        : '#475569',
                                    },
                                  ]}
                                >
                                  {initial}
                                </Text>
                              </View>

                              <View style={{ flex: 1 }}>
                                <Text
                                  style={[
                                    styles.empName,
                                    {
                                      color: isDark ? '#ffffff' : '#0f172a',
                                      fontWeight: isSelected ? '700' : '500',
                                    },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {name}
                                </Text>
                                <Text
                                  style={[
                                    styles.empSub,
                                    { color: isDark ? '#737373' : '#94a3b8' },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {emp.email || emp.department || 'Staff'}
                                </Text>
                              </View>

                              {isSelected ? (
                                <Feather name="check-circle" size={16} color="#3b82f6" />
                              ) : null}
                            </TouchableOpacity>
                          );
                        })
                      )}
                    </ScrollView>
                  </View>
                </View>

                {/* Remarks Input */}
                <View style={styles.inputGroup}>
                  <Text
                    style={[
                      styles.inputLabel,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Allocation Remarks (Optional)
                  </Text>
                  <TextInput
                    value={remarks}
                    onChangeText={setRemarks}
                    placeholder="e.g. Issued for remote work / new project"
                    placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                        color: isDark ? '#ffffff' : '#0f172a',
                      },
                    ]}
                  />
                </View>
              </>
            ) : (
              <>
                {/* Return Mode */}
                <View
                  style={[
                    styles.currentHolderCard,
                    {
                      backgroundColor: isDark ? '#181818' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text style={[styles.holderInfoLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
                    Returning from Custodian:
                  </Text>
                  <Text style={[styles.holderInfoName, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {holderName}
                  </Text>
                </View>

                {/* Return Condition */}
                <View style={styles.inputGroup}>
                  <Text
                    style={[
                      styles.inputLabel,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Condition Upon Return <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>

                  <View style={styles.conditionOptionsRow}>
                    {ASSET_CONDITIONS.map((cond) => {
                      const isSelected = returnCondition === cond.value;
                      return (
                        <TouchableOpacity
                          key={cond.value}
                          style={[
                            styles.condBtn,
                            {
                              backgroundColor: isSelected
                                ? isDark
                                  ? 'rgba(139, 92, 246, 0.2)'
                                  : '#f3e8ff'
                                : isDark
                                ? '#1a1a1a'
                                : '#f8fafc',
                              borderColor: isSelected
                                ? '#8b5cf6'
                                : isDark
                                ? '#2e2e2e'
                                : '#cbd5e1',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setReturnCondition(cond.value);
                          }}
                          activeOpacity={0.7}
                        >
                          <Text
                            style={[
                              styles.condBtnText,
                              {
                                color: isSelected
                                  ? '#8b5cf6'
                                  : isDark
                                  ? '#a3a3a3'
                                  : '#64748b',
                                fontWeight: isSelected ? '700' : '500',
                              },
                            ]}
                          >
                            {cond.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Return Remarks */}
                <View style={styles.inputGroup}>
                  <Text
                    style={[
                      styles.inputLabel,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Return Notes / Assessment
                  </Text>
                  <TextInput
                    value={remarks}
                    onChangeText={setRemarks}
                    placeholder="e.g. Device returned in clean condition with charger"
                    placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                        color: isDark ? '#ffffff' : '#0f172a',
                      },
                    ]}
                  />
                </View>
              </>
            )}
          </ScrollView>

          {/* Modal Footer */}
          <View
            style={[
              styles.modalFooter,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                  borderColor: isDark ? '#333333' : '#e2e8f0',
                },
              ]}
              onPress={onClose}
              disabled={loading}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.confirmBtn,
                {
                  backgroundColor: mode === 'ASSIGN' ? '#3b82f6' : '#8b5cf6',
                  opacity: loading ? 0.7 : 1,
                },
              ]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" style={{ marginRight: 8 }} />
              ) : (
                <Feather
                  name={mode === 'ASSIGN' ? 'user-plus' : 'rotate-ccw'}
                  size={15}
                  color="#ffffff"
                  style={{ marginRight: 6 }}
                />
              )}
              <Text style={styles.confirmBtnText}>
                {loading
                  ? 'Processing...'
                  : mode === 'ASSIGN'
                  ? 'Confirm Assignment'
                  : 'Process Return'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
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
  modalContainer: {
    maxHeight: '85%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 20,
    gap: 12,
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    padding: 10,
    borderRadius: 8,
    gap: 8,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    paddingVertical: 0,
  },
  employeeListContainer: {
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  emptyEmployees: {
    padding: 16,
    alignItems: 'center',
  },
  emptyEmployeesText: {
    fontSize: 12,
  },
  employeeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 10,
  },
  empAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empAvatarText: {
    fontSize: 12,
    fontWeight: '700',
  },
  empName: {
    fontSize: 12.5,
  },
  empSub: {
    fontSize: 10.5,
    marginTop: 1,
  },
  textInput: {
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  currentHolderCard: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  holderInfoLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  holderInfoName: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  conditionOptionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  condBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  condBtnText: {
    fontSize: 11.5,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderTopWidth: 1,
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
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
    height: 42,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
