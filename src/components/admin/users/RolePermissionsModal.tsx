// Breadcrumb: bas_mobile/src/components/admin/users/RolePermissionsModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  RoleDefinition,
  GroupedCapabilities,
  Capability,
  adminUserService,
} from './adminUserService';
import { hapticFeedback } from '../../../utils/haptics';

export interface RolePermissionsModalProps {
  visible: boolean;
  role: RoleDefinition | null;
  groupedCapabilities: GroupedCapabilities;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onSuccess: () => void;
}

export const RolePermissionsModal: React.FC<RolePermissionsModalProps> = ({
  visible,
  role,
  groupedCapabilities,
  onClose,
  apiUrl,
  token,
  onSuccess,
}) => {
  const { isDark } = useTheme();

  const [selectedCapIds, setSelectedCapIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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

  useEffect(() => {
    if (visible && role) {
      setErrorMsg('');
      setSearchQuery('');

      const activeIds: string[] = [];

      if (Array.isArray(role.roleCaps)) {
        role.roleCaps.forEach((rc) => {
          if (rc.capability?.id) activeIds.push(rc.capability.id);
        });
      }

      if (activeIds.length === 0 && Array.isArray(role.capabilities)) {
        Object.values(groupedCapabilities).forEach((caps) => {
          caps.forEach((cap) => {
            if (role.capabilities.includes(cap.name)) {
              activeIds.push(cap.id);
            }
          });
        });
      }

      setSelectedCapIds(Array.from(new Set(activeIds)));

      const expandMap: Record<string, boolean> = {};
      Object.keys(groupedCapabilities).forEach((cat) => {
        expandMap[cat] = true;
      });
      setExpandedCategories(expandMap);
    }
  }, [visible, role, groupedCapabilities]);

  if (!visible || !role) return null;

  const toggleCategoryExpand = (cat: string) => {
    hapticFeedback.selection();
    setExpandedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const toggleCapability = (capId: string) => {
    hapticFeedback.selection();
    setSelectedCapIds((prev) =>
      prev.includes(capId) ? prev.filter((id) => id !== capId) : [...prev, capId]
    );
  };

  const toggleCategoryAll = (cat: string, caps: Capability[]) => {
    hapticFeedback.selection();
    const catCapIds = caps.map((c) => c.id);
    const allSelected = catCapIds.every((id) => selectedCapIds.includes(id));

    if (allSelected) {
      setSelectedCapIds((prev) => prev.filter((id) => !catCapIds.includes(id)));
    } else {
      setSelectedCapIds((prev) => Array.from(new Set([...prev, ...catCapIds])));
    }
  };

  const handleSubmit = async () => {
    if (!apiUrl || !token || !role) return;

    setSubmitting(true);
    hapticFeedback.medium();
    setErrorMsg('');

    try {
      await adminUserService.assignCapabilities(apiUrl, token, role.id, selectedCapIds);
      hapticFeedback.success();
      onSuccess();
      onClose();
    } catch (err: any) {
      hapticFeedback.error();
      setErrorMsg(err.message || 'Failed to update role permissions.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={closeWithAnimation}>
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
          {/* Sheet Handle */}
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
                    backgroundColor: isDark ? 'rgba(139, 92, 246, 0.15)' : '#f5f3ff',
                  },
                ]}
              >
                <Feather name="sliders" size={12} color="#8b5cf6" />
                <Text style={styles.navTagText}>PERMISSIONS MATRIX</Text>
              </View>
              <Text style={[styles.navTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {role.name} Permissions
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

          {/* Search Box */}
          <View style={styles.searchWrap}>
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Feather name="search" size={14} color={isDark ? '#737373' : '#94a3b8'} style={{ marginRight: 8 }} />
              <TextInput
                style={[styles.searchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
                placeholder="Filter capabilities..."
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCapitalize="none"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Feather name="x" size={13} color={isDark ? '#a3a3a3' : '#64748b'} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Scrollable Capabilities Categories */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
          >
            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Feather name="alert-circle" size={14} color="#ef4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {Object.entries(groupedCapabilities).map(([catName, rawCaps]) => {
              const filteredCaps = rawCaps.filter(
                (c) =>
                  c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  (c.description || '').toLowerCase().includes(searchQuery.toLowerCase())
              );

              if (filteredCaps.length === 0) return null;

              const isExpanded = expandedCategories[catName] !== false;
              const catCapIds = filteredCaps.map((c) => c.id);
              const selectedCount = catCapIds.filter((id) => selectedCapIds.includes(id)).length;
              const allSelected = selectedCount === catCapIds.length;

              return (
                <View
                  key={catName}
                  style={[
                    styles.categoryCard,
                    {
                      backgroundColor: isDark ? '#141414' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  {/* Category Header */}
                  <TouchableOpacity
                    style={[
                      styles.categoryHeader,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                      },
                    ]}
                    onPress={() => toggleCategoryExpand(catName)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.catTitleRow}>
                      <Feather
                        name={isExpanded ? 'chevron-down' : 'chevron-right'}
                        size={16}
                        color={isDark ? '#a3a3a3' : '#64748b'}
                      />
                      <Text style={[styles.catTitleText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                        {catName}
                      </Text>
                      <View
                        style={[
                          styles.catCountBadge,
                          {
                            backgroundColor: selectedCount > 0 ? '#8b5cf6' : isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.catCountText,
                            { color: selectedCount > 0 ? '#ffffff' : isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          {selectedCount}/{filteredCaps.length}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        toggleCategoryAll(catName, filteredCaps);
                      }}
                      style={styles.toggleAllBtn}
                    >
                      <Text style={[styles.toggleAllText, { color: Brand.orange }]}>
                        {allSelected ? 'Clear All' : 'Select All'}
                      </Text>
                    </TouchableOpacity>
                  </TouchableOpacity>

                  {/* Category Items */}
                  {isExpanded && (
                    <View style={styles.capsList}>
                      {filteredCaps.map((cap) => {
                        const isChecked = selectedCapIds.includes(cap.id);
                        return (
                          <TouchableOpacity
                            key={cap.id}
                            style={[
                              styles.capItemRow,
                              {
                                borderBottomColor: isDark ? '#1f1f1f' : '#f8fafc',
                              },
                              isChecked && {
                                backgroundColor: isDark ? 'rgba(139, 92, 246, 0.08)' : '#faf5ff',
                              },
                            ]}
                            onPress={() => toggleCapability(cap.id)}
                            activeOpacity={0.7}
                          >
                            <View
                              style={[
                                styles.checkbox,
                                isChecked
                                  ? { backgroundColor: '#8b5cf6', borderColor: '#8b5cf6' }
                                  : { borderColor: isDark ? '#404040' : '#cbd5e1' },
                              ]}
                            >
                              {isChecked && <Feather name="check" size={12} color="#ffffff" />}
                            </View>

                            <View style={styles.capTextCol}>
                              <Text
                                style={[
                                  styles.capName,
                                  { color: isDark ? '#ffffff' : '#0f172a' },
                                  isChecked && { color: isDark ? '#c4b5fd' : '#6d28d9' },
                                ]}
                              >
                                {cap.name}
                              </Text>
                              {cap.description && (
                                <Text
                                  style={[
                                    styles.capDesc,
                                    { color: isDark ? '#a3a3a3' : '#64748b' },
                                  ]}
                                  numberOfLines={2}
                                >
                                  {cap.description}
                                </Text>
                              )}
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>

          {/* Sticky Bottom Bar */}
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
                styles.cancelBtn,
                {
                  borderColor: isDark ? '#333333' : '#cbd5e1',
                },
              ]}
              onPress={closeWithAnimation}
              disabled={submitting}
              activeOpacity={0.7}
            >
              <Text style={[styles.cancelBtnText, { color: isDark ? '#d4d4d4' : '#475569' }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: '#8b5cf6' }]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.7}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <Feather name="check-circle" size={15} color="#ffffff" />
                  <Text style={styles.submitBtnText}>
                    Save Permissions ({selectedCapIds.length})
                  </Text>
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
    height: '90%',
    maxHeight: '90%',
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
    color: '#8b5cf6',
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
  searchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    paddingVertical: 0,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 12,
    paddingBottom: 30,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  errorText: {
    fontSize: 12,
    color: '#ef4444',
    fontWeight: '600',
    flex: 1,
  },
  categoryCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  catTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catTitleText: {
    fontSize: 13,
    fontWeight: '700',
  },
  catCountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  catCountText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  toggleAllBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  toggleAllText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  capsList: {
    paddingVertical: 4,
  },
  capItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  capTextCol: {
    flex: 1,
    gap: 2,
  },
  capName: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  capDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    borderTopWidth: 1,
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
    fontSize: 13.5,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 2,
    height: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  submitBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ffffff',
  },
});
