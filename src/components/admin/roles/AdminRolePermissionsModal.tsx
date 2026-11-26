// Breadcrumb: bas_mobile/src/components/admin/roles/AdminRolePermissionsModal.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  Animated,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  RoleDefinition,
  Capability,
  GroupedCapabilities,
  adminRoleService,
} from './adminRoleService';

export interface AdminRolePermissionsModalProps {
  visible: boolean;
  role: RoleDefinition | null;
  capabilities: GroupedCapabilities;
  capsError?: string | null;
  loadingCaps?: boolean;
  canManageCapabilities: boolean;
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onRefreshData: () => Promise<void>;
}

type MatrixListItem =
  | {
      kind: 'category';
      key: string;
      category: string;
      catIds: string[];
      selectedCount: number;
      totalCount: number;
      isCollapsed: boolean;
    }
  | {
      kind: 'capability';
      key: string;
      cap: Capability;
      isLastInGroup: boolean;
    };

interface MatrixCategoryHeaderProps {
  category: string;
  catIds: string[];
  selectedCount: number;
  totalCount: number;
  isCollapsed: boolean;
  isDark: boolean;
  canManageCapabilities: boolean;
  onToggleCollapse: (category: string) => void;
  onToggleGroupSelect: (category: string) => void;
  onDeleteGroup: (category: string, ids: string[]) => void;
}

const MatrixCategoryHeader = React.memo<MatrixCategoryHeaderProps>(
  ({
    category,
    catIds,
    selectedCount,
    totalCount,
    isCollapsed,
    isDark,
    canManageCapabilities,
    onToggleCollapse,
    onToggleGroupSelect,
    onDeleteGroup,
  }) => {
    const isCatFull = totalCount > 0 && selectedCount === totalCount;

    return (
      <View
        style={[
          styles.categoryHeaderCard,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
          isCollapsed ? styles.categoryHeaderCollapsed : styles.categoryHeaderExpanded,
        ]}
      >
        <View
          style={[
            styles.categoryHeaderInner,
            !isCollapsed && {
              borderBottomColor: isDark ? '#262626' : '#f1f5f9',
              borderBottomWidth: 1,
              paddingBottom: 10,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.categoryTitleWrap}
            onPress={() => onToggleCollapse(category)}
            activeOpacity={0.7}
          >
            <Feather
              name={isCollapsed ? 'chevron-right' : 'chevron-down'}
              size={14}
              color={Brand.orange}
            />
            <Text
              style={[
                styles.categoryTitle,
                { color: isDark ? '#e5e5e5' : '#334155' },
              ]}
              numberOfLines={1}
            >
              {category}
            </Text>
            <Text
              style={[
                styles.categoryCount,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              ({selectedCount}/{totalCount})
            </Text>
          </TouchableOpacity>

          <View style={styles.categoryHeaderActions}>
            {canManageCapabilities ? (
              <TouchableOpacity
                onPress={() => onDeleteGroup(category, catIds)}
                style={[
                  styles.catDeleteBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.12)'
                      : '#fef2f2',
                  },
                ]}
              >
                <Feather name="trash-2" size={12} color="#ef4444" />
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              onPress={() => onToggleGroupSelect(category)}
              style={[
                styles.catToggleBtn,
                {
                  backgroundColor: isCatFull
                    ? isDark
                      ? 'rgba(239, 68, 68, 0.14)'
                      : '#fef2f2'
                    : isDark
                    ? 'rgba(249, 115, 22, 0.14)'
                    : '#fff7ed',
                },
              ]}
            >
              <Text
                style={[
                  styles.catToggleText,
                  { color: isCatFull ? '#ef4444' : Brand.orange },
                ]}
              >
                {isCatFull ? 'Clear' : 'Select All'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }
);

interface MatrixCapabilityRowProps {
  cap: Capability;
  isSelected: boolean;
  isLastInGroup: boolean;
  isDark: boolean;
  canManageCapabilities: boolean;
  onToggle: (id: string) => void;
  onRequestDelete: (cap: Capability) => void;
}

const MatrixCapabilityRow = React.memo<MatrixCapabilityRowProps>(
  ({
    cap,
    isSelected,
    isLastInGroup,
    isDark,
    canManageCapabilities,
    onToggle,
    onRequestDelete,
  }) => {
    return (
      <View
        style={[
          styles.capRowOuterWrapper,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
          isLastInGroup && styles.capRowOuterLast,
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onToggle(cap.id)}
          style={[
            styles.capItemRow,
            {
              backgroundColor: isSelected
                ? isDark
                  ? 'rgba(16, 185, 129, 0.12)'
                  : '#ecfdf5'
                : isDark
                ? '#141414'
                : '#f8fafc',
              borderColor: isSelected
                ? isDark
                  ? 'rgba(16, 185, 129, 0.35)'
                  : '#a7f3d0'
                : isDark
                ? '#262626'
                : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.capItemLeft}>
            <View
              style={[
                styles.capStatusCircle,
                {
                  backgroundColor: isSelected
                    ? '#10b981'
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
            >
              <Feather
                name={isSelected ? 'check' : 'x'}
                size={11}
                color={
                  isSelected ? '#ffffff' : isDark ? '#737373' : '#64748b'
                }
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.capItemName,
                  {
                    color: isSelected
                      ? isDark
                        ? '#6ee7b7'
                        : '#065f46'
                      : isDark
                      ? '#d4d4d4'
                      : '#334155',
                  },
                ]}
                numberOfLines={1}
              >
                {cap.name}
              </Text>
              {cap.description ? (
                <Text
                  style={[
                    styles.capItemDesc,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                  numberOfLines={2}
                >
                  {cap.description}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.capItemRight}>
            {canManageCapabilities ? (
              <TouchableOpacity
                onPress={() => onRequestDelete(cap)}
                style={styles.singleDeleteBtn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Feather
                  name="trash-2"
                  size={13}
                  color={isDark ? '#525252' : '#94a3b8'}
                />
              </TouchableOpacity>
            ) : null}

            <View
              style={[
                styles.grantedPill,
                {
                  backgroundColor: isSelected
                    ? isDark
                      ? 'rgba(16, 185, 129, 0.2)'
                      : '#d1fae5'
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.grantedPillText,
                  {
                    color: isSelected
                      ? isDark
                        ? '#6ee7b7'
                        : '#047857'
                      : isDark
                      ? '#8c8c8c'
                      : '#64748b',
                  },
                ]}
              >
                {isSelected ? 'GRANTED' : 'DENIED'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  }
);

export const AdminRolePermissionsModal: React.FC<
  AdminRolePermissionsModalProps
> = ({
  visible,
  role,
  capabilities,
  capsError,
  loadingCaps = false,
  canManageCapabilities,
  apiUrl,
  token,
  onClose,
  onRefreshData,
}) => {
  const { isDark } = useTheme();

  const [isMatrixReady, setIsMatrixReady] = useState(false);
  const [selectedCapIds, setSelectedCapIds] = useState<string[]>([]);
  const [initialCapIds, setInitialCapIds] = useState<string[]>([]);
  const [capSearch, setCapSearch] = useState('');
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(
    () => new Set()
  );
  const [saving, setSaving] = useState(false);

  // Nested sub-panel states (avoids native stacked Modal bugs on iOS/Android)
  const [showCreateCapPanel, setShowCreateCapPanel] = useState(false);
  const [newCapName, setNewCapName] = useState('');
  const [newCapCategory, setNewCapCategory] = useState('');
  const [newCapDesc, setNewCapDesc] = useState('');
  const [creatingCap, setCreatingCap] = useState(false);
  const [createCapError, setCreateCapError] = useState('');

  // Delete capability 5-second safety countdown state (matches web DeleteCapabilityModal)
  const [deleteTarget, setDeleteTarget] = useState<{
    name: string;
    ids: string[];
  } | null>(null);
  const [countdown, setCountdown] = useState(5);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [deletingCap, setDeletingCap] = useState(false);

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

  // Yield 1 animation frame before mounting virtualized list so sheet slides in cleanly
  useEffect(() => {
    if (!visible) {
      setIsMatrixReady(false);
      return;
    }
    const frame = requestAnimationFrame(() => {
      setIsMatrixReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [visible]);

  // Sync selected capabilities when role opens/updates
  useEffect(() => {
    if (visible && role) {
      const ids = (role.roleCaps || [])
        .map((rc) => rc?.capability?.id)
        .filter(Boolean);
      setSelectedCapIds(ids);
      setInitialCapIds(ids);
      setCapSearch('');
      setCollapsedCategories(new Set());
      setShowCreateCapPanel(false);
      setDeleteTarget(null);
    }
  }, [visible, role]);

  // Reset countdown when delete target opens/closes
  useEffect(() => {
    if (deleteTarget) {
      setCountdown(5);
      setIsCountingDown(false);
      setDeletingCap(false);
    }
  }, [deleteTarget]);

  // 5-second timer after first delete tap
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    if (deleteTarget && isCountingDown && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [deleteTarget, isCountingDown, countdown]);

  const selectedCapSet = useMemo(
    () => new Set(selectedCapIds),
    [selectedCapIds]
  );

  const existingCategories = useMemo(
    () => Object.keys(capabilities || {}).sort(),
    [capabilities]
  );

  const filteredCapabilities = useMemo(() => {
    const safeCaps = capabilities || {};
    const q = capSearch.trim().toLowerCase();
    if (!q) return safeCaps;

    const result: GroupedCapabilities = {};
    Object.entries(safeCaps).forEach(([category, caps]) => {
      const matched = (caps || []).filter(
        (c) =>
          (c.name || '').toLowerCase().includes(q) ||
          (c.description || '').toLowerCase().includes(q) ||
          category.toLowerCase().includes(q)
      );
      if (matched.length > 0) {
        result[category] = matched;
      }
    });
    return result;
  }, [capabilities, capSearch]);

  const categoryEntries = useMemo(
    () => Object.entries(filteredCapabilities || {}),
    [filteredCapabilities]
  );

  const flatMatrixItems = useMemo<MatrixListItem[]>(() => {
    if (!visible || !isMatrixReady) return [];
    const items: MatrixListItem[] = [];
    const hasSearch = capSearch.trim().length > 0;

    categoryEntries.forEach(([category, caps]) => {
      const catIds = caps.map((c) => c.id);
      let selectedCount = 0;
      for (const id of catIds) {
        if (selectedCapSet.has(id)) selectedCount++;
      }
      const isCollapsed = !hasSearch && collapsedCategories.has(category);

      items.push({
        kind: 'category',
        key: `cat::${category}`,
        category,
        catIds,
        selectedCount,
        totalCount: catIds.length,
        isCollapsed,
      });

      if (!isCollapsed) {
        caps.forEach((cap, idx) => {
          items.push({
            kind: 'capability',
            key: `cap::${cap.id}`,
            cap,
            isLastInGroup: idx === caps.length - 1,
          });
        });
      }
    });

    return items;
  }, [
    visible,
    isMatrixReady,
    categoryEntries,
    selectedCapSet,
    collapsedCategories,
    capSearch,
  ]);

  const totalCapsCount = useMemo(
    () =>
      Object.values(capabilities || {}).reduce(
        (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
        0
      ),
    [capabilities]
  );

  const allCollapsed = useMemo(
    () =>
      categoryEntries.length > 0 &&
      categoryEntries.every(([cat]) => collapsedCategories.has(cat)),
    [categoryEntries, collapsedCategories]
  );

  const toggleCapability = useCallback((capId: string) => {
    hapticFeedback.selection();
    setSelectedCapIds((prev) =>
      prev.includes(capId)
        ? prev.filter((id) => id !== capId)
        : [...prev, capId]
    );
  }, []);

  const toggleCategoryCollapse = useCallback((category: string) => {
    hapticFeedback.selection();
    setCollapsedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  }, []);

  const handleToggleCollapseAll = () => {
    hapticFeedback.selection();
    if (allCollapsed) {
      setCollapsedCategories(new Set());
    } else {
      setCollapsedCategories(
        new Set(categoryEntries.map(([category]) => category))
      );
    }
  };

  const toggleCategoryGroup = useCallback(
    (category: string) => {
      hapticFeedback.selection();
      const catCaps = filteredCapabilities[category] || [];
      const catIds = catCaps.map((c) => c.id);
      if (catIds.length === 0) return;

      setSelectedCapIds((prev) => {
        const prevSet = new Set(prev);
        const allSelected = catIds.every((id) => prevSet.has(id));
        if (allSelected) {
          const catIdSet = new Set(catIds);
          return prev.filter((id) => !catIdSet.has(id));
        }
        return Array.from(new Set([...prev, ...catIds]));
      });
    },
    [filteredCapabilities]
  );

  const handleDeleteGroup = useCallback((category: string, ids: string[]) => {
    hapticFeedback.selection();
    setDeleteTarget({ name: category, ids });
  }, []);

  const handleDeleteCap = useCallback((cap: Capability) => {
    hapticFeedback.selection();
    setDeleteTarget({ name: cap.name, ids: [cap.id] });
  }, []);

  const handleSelectAllFiltered = () => {
    hapticFeedback.selection();
    const visibleIds = Object.values(filteredCapabilities || {})
      .flat()
      .map((c) => c.id);
    setSelectedCapIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
  };

  const handleDeselectAll = () => {
    hapticFeedback.selection();
    if (!capSearch.trim()) {
      setSelectedCapIds([]);
    } else {
      const visibleIds = new Set(
        Object.values(filteredCapabilities || {})
          .flat()
          .map((c) => c.id)
      );
      setSelectedCapIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    }
  };

  const handleSavePermissions = async () => {
    if (!role || !apiUrl || !token || saving) return;
    setSaving(true);
    try {
      await adminRoleService.assignCapabilitiesToRole(
        apiUrl,
        token,
        role.id,
        selectedCapIds,
        initialCapIds
      );
      await onRefreshData();
      hapticFeedback.success();
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Update Failed',
        err?.message || 'Failed to update role permissions.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCapability = async () => {
    if (!apiUrl || !token || creatingCap) return;
    setCreateCapError('');
    setCreatingCap(true);
    try {
      const created = await adminRoleService.createCapability(apiUrl, token, {
        name: newCapName,
        capabilityCategory: newCapCategory,
        description: newCapDesc,
      });
      hapticFeedback.success();
      setNewCapName('');
      setNewCapCategory('');
      setNewCapDesc('');
      setShowCreateCapPanel(false);
      await onRefreshData();
      if (created?.id) {
        setSelectedCapIds((prev) =>
          prev.includes(created.id) ? prev : [...prev, created.id]
        );
      }
    } catch (err: any) {
      hapticFeedback.error();
      setCreateCapError(err?.message || 'Failed to create capability.');
    } finally {
      setCreatingCap(false);
    }
  };

  const handleDeleteCapabilityAction = async () => {
    if (!deleteTarget || !apiUrl || !token) return;
    if (!isCountingDown) {
      hapticFeedback.selection();
      setIsCountingDown(true);
      return;
    }
    if (countdown > 0 || deletingCap) return;

    setDeletingCap(true);
    try {
      await adminRoleService.bulkDeleteCapabilities(
        apiUrl,
        token,
        deleteTarget.ids
      );
      const deletedSet = new Set(deleteTarget.ids);
      setSelectedCapIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      setInitialCapIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      hapticFeedback.success();
      setDeleteTarget(null);
      await onRefreshData();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Delete Failed',
        err?.message || 'Failed to delete capability.'
      );
    } finally {
      setDeletingCap(false);
    }
  };

  const renderMatrixItem = useCallback(
    ({ item }: { item: MatrixListItem }) => {
      if (item.kind === 'category') {
        return (
          <MatrixCategoryHeader
            category={item.category}
            catIds={item.catIds}
            selectedCount={item.selectedCount}
            totalCount={item.totalCount}
            isCollapsed={item.isCollapsed}
            isDark={isDark}
            canManageCapabilities={canManageCapabilities}
            onToggleCollapse={toggleCategoryCollapse}
            onToggleGroupSelect={toggleCategoryGroup}
            onDeleteGroup={handleDeleteGroup}
          />
        );
      }

      return (
        <MatrixCapabilityRow
          cap={item.cap}
          isSelected={selectedCapSet.has(item.cap.id)}
          isLastInGroup={item.isLastInGroup}
          isDark={isDark}
          canManageCapabilities={canManageCapabilities}
          onToggle={toggleCapability}
          onRequestDelete={handleDeleteCap}
        />
      );
    },
    [
      isDark,
      canManageCapabilities,
      selectedCapSet,
      toggleCategoryCollapse,
      toggleCategoryGroup,
      handleDeleteGroup,
      toggleCapability,
      handleDeleteCap,
    ]
  );

  if (!role) return null;

  const portalTheme = adminRoleService.getPortalTheme(role.portalGroup, isDark);
  const sanitizedPreview = newCapName.trim().toLowerCase().replace(/\s+/g, '_');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (deleteTarget) {
          setDeleteTarget(null);
        } else if (showCreateCapPanel) {
          setShowCreateCapPanel(false);
        } else {
          closeWithAnimation();
        }
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <TouchableOpacity
          style={styles.backdropSpacer}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Drag Handle + Sheet Header */}
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View
              style={[
                styles.dragBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
            <View
              style={[
                styles.headerRow,
                { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View style={styles.headerLeft}>
                <View
                  style={[
                    styles.headerIconBox,
                    { backgroundColor: portalTheme.iconBg },
                  ]}
                >
                  <Feather
                    name="shield"
                    size={18}
                    color={portalTheme.iconColor}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    Security Clearance: {role.name}
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    {selectedCapIds.length} OF {totalCapsCount} CAPABILITIES
                    GRANTED
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Sub-view 1: Create New Capability Panel */}
          {showCreateCapPanel ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.subPanelScroll}
              style={{ flex: 1 }}
            >
              <View style={styles.subPanelTopBar}>
                <TouchableOpacity
                  onPress={() => setShowCreateCapPanel(false)}
                  style={[
                    styles.backChip,
                    { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                  ]}
                >
                  <Feather
                    name="arrow-left"
                    size={14}
                    color={isDark ? '#ffffff' : '#0f172a'}
                  />
                  <Text
                    style={[
                      styles.backChipText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Back to Matrix
                  </Text>
                </TouchableOpacity>
                <Text style={[styles.subPanelBadge, { color: '#10b981' }]}>
                  NEW CAPABILITY
                </Text>
              </View>

              {createCapError ? (
                <View
                  style={[
                    styles.errorBanner,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.14)'
                        : '#fef2f2',
                      borderColor: isDark
                        ? 'rgba(239, 68, 68, 0.35)'
                        : '#fecaca',
                    },
                  ]}
                >
                  <Feather name="alert-circle" size={14} color="#ef4444" />
                  <Text style={styles.errorBannerText}>{createCapError}</Text>
                </View>
              ) : null}

              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                CAPABILITY NAME (MIN 3 CHARS)
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="tag"
                  size={14}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. view_financial_reports"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={newCapName}
                  onChangeText={setNewCapName}
                  autoCapitalize="none"
                />
              </View>
              {sanitizedPreview.length > 0 ? (
                <Text
                  style={[
                    styles.sanitizedHint,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  Stored key:{' '}
                  <Text style={{ fontWeight: '800' }}>{sanitizedPreview}</Text>
                </Text>
              ) : null}

              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 14 },
                ]}
              >
                CATEGORY GROUP (MIN 2 CHARS)
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="folder"
                  size={14}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. ANALYTICAL-DASHBOARD"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={newCapCategory}
                  onChangeText={setNewCapCategory}
                  autoCapitalize="characters"
                />
              </View>

              {existingCategories.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginTop: 8 }}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {existingCategories.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => {
                        hapticFeedback.selection();
                        setNewCapCategory(cat);
                      }}
                      style={[
                        styles.catSuggestionChip,
                        {
                          backgroundColor:
                            newCapCategory.trim().toUpperCase() === cat
                              ? isDark
                                ? 'rgba(249, 115, 22, 0.2)'
                                : '#fff7ed'
                              : isDark
                              ? '#1e1e1e'
                              : '#f1f5f9',
                          borderColor:
                            newCapCategory.trim().toUpperCase() === cat
                              ? Brand.orange
                              : isDark
                              ? '#333333'
                              : '#e2e8f0',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.catSuggestionText,
                          {
                            color:
                              newCapCategory.trim().toUpperCase() === cat
                                ? Brand.orange
                                : isDark
                                ? '#a3a3a3'
                                : '#475569',
                          },
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              ) : null}

              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 14 },
                ]}
              >
                DESCRIPTION (OPTIONAL)
              </Text>
              <View
                style={[
                  styles.textareaBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="align-left"
                  size={14}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginTop: 2, marginRight: 10 }}
                />
                <TextInput
                  style={[
                    styles.textareaInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Briefly describe what this capability allows..."
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={newCapDesc}
                  onChangeText={setNewCapDesc}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.subPanelFooter}>
                <TouchableOpacity
                  onPress={() => setShowCreateCapPanel(false)}
                  style={[
                    styles.cancelBtn,
                    { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                  ]}
                >
                  <Text
                    style={[
                      styles.cancelBtnText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleCreateCapability}
                  disabled={
                    creatingCap ||
                    newCapName.trim().length < 3 ||
                    newCapCategory.trim().length < 2
                  }
                  style={[
                    styles.saveBtn,
                    {
                      opacity:
                        creatingCap ||
                        newCapName.trim().length < 3 ||
                        newCapCategory.trim().length < 2
                          ? 0.5
                          : 1,
                    },
                  ]}
                >
                  {creatingCap ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Feather name="check" size={15} color="#ffffff" />
                  )}
                  <Text style={styles.saveBtnText}>Create</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          ) : deleteTarget ? (
            /* Sub-view 2: Delete Capability Confirmation with 5-second safety countdown */
            <View style={styles.deletePanelBox}>
              <View
                style={[
                  styles.deleteHeaderBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.12)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.3)'
                      : '#fecaca',
                  },
                ]}
              >
                <View
                  style={[
                    styles.deleteIconCircle,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.2)'
                        : '#fee2e2',
                    },
                  ]}
                >
                  <Feather name="alert-triangle" size={22} color="#ef4444" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.deletePanelTitle}>
                    {deleteTarget.ids.length > 1
                      ? 'Bulk Delete Capabilities?'
                      : 'Permanently Delete Capability?'}
                  </Text>
                  <Text
                    style={[
                      styles.deletePanelSub,
                      { color: isDark ? '#fca5a5' : '#991b1b' },
                    ]}
                  >
                    You are about to delete{' '}
                    {deleteTarget.ids.length > 1
                      ? `all ${deleteTarget.ids.length} capabilities in `
                      : 'the '}
                    <Text style={{ fontWeight: '800' }}>
                      {deleteTarget.name}
                    </Text>{' '}
                    from the database.
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.warningBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(245, 158, 11, 0.12)'
                      : '#fffbeb',
                    borderColor: isDark
                      ? 'rgba(245, 158, 11, 0.3)'
                      : '#fde68a',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.warningText,
                    { color: isDark ? '#fcd34d' : '#92400e' },
                  ]}
                >
                  <Text style={{ fontWeight: '800' }}>Warning: </Text>
                  Any feature in the application that relies on{' '}
                  {deleteTarget.ids.length > 1
                    ? 'these permissions'
                    : 'this specific permission'}{' '}
                  will instantly restrict access for all users. This action
                  cannot be undone.
                </Text>
              </View>

              <View style={styles.subPanelFooter}>
                <TouchableOpacity
                  onPress={() => setDeleteTarget(null)}
                  disabled={deletingCap}
                  style={[
                    styles.cancelBtn,
                    { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                  ]}
                >
                  <Text
                    style={[
                      styles.cancelBtnText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleDeleteCapabilityAction}
                  disabled={deletingCap || (isCountingDown && countdown > 0)}
                  style={[
                    styles.dangerBtn,
                    {
                      opacity:
                        deletingCap || (isCountingDown && countdown > 0)
                          ? 0.55
                          : 1,
                    },
                  ]}
                >
                  {deletingCap ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Feather name="trash-2" size={14} color="#ffffff" />
                  )}
                  <Text style={styles.dangerBtnText}>
                    {deletingCap
                      ? 'Deleting...'
                      : !isCountingDown
                      ? deleteTarget.ids.length > 1
                        ? `Delete All (${deleteTarget.ids.length})`
                        : 'Delete'
                      : countdown > 0
                      ? `Wait ${countdown}s`
                      : 'Force Delete'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            /* Main View: Flattened Virtualized Capabilities Matrix */
            <>
              <View
                style={[
                  styles.toolbarBox,
                  {
                    backgroundColor: isDark ? '#0f0f0f' : '#f8fafc',
                    borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.toolbarSearchRow}>
                  <View
                    style={[
                      styles.searchInputWrap,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                        borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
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
                      style={[
                        styles.searchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="Search capabilities or category..."
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={capSearch}
                      onChangeText={setCapSearch}
                      autoCapitalize="none"
                    />
                    {capSearch.length > 0 ? (
                      <TouchableOpacity onPress={() => setCapSearch('')}>
                        <Feather
                          name="x-circle"
                          size={14}
                          color={isDark ? '#737373' : '#94a3b8'}
                        />
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  {canManageCapabilities ? (
                    <TouchableOpacity
                      onPress={() => {
                        hapticFeedback.selection();
                        setCreateCapError('');
                        setShowCreateCapPanel(true);
                      }}
                      style={[
                        styles.addCapBtn,
                        {
                          backgroundColor: isDark ? '#1e1e1e' : '#ffffff',
                          borderColor: isDark ? '#333333' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather name="plus" size={18} color={Brand.orange} />
                    </TouchableOpacity>
                  ) : null}
                </View>

                <View style={styles.bulkActionsRow}>
                  <TouchableOpacity
                    onPress={handleSelectAllFiltered}
                    style={[
                      styles.bulkBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                        borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                      },
                    ]}
                  >
                    <Feather
                      name="check-square"
                      size={13}
                      color={Brand.orange}
                    />
                    <Text style={[styles.bulkBtnText, { color: Brand.orange }]}>
                      Select All
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleDeselectAll}
                    style={[
                      styles.bulkBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                        borderColor: isDark ? '#2e2e2e' : '#fecaca',
                      },
                    ]}
                  >
                    <Feather name="square" size={13} color="#ef4444" />
                    <Text style={[styles.bulkBtnText, { color: '#ef4444' }]}>
                      Deselect All
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleToggleCollapseAll}
                    style={[
                      styles.collapseAllBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                        borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                      },
                    ]}
                  >
                    <Feather
                      name={allCollapsed ? 'chevrons-down' : 'chevrons-up'}
                      size={14}
                      color={isDark ? '#a3a3a3' : '#64748b'}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {!isMatrixReady || loadingCaps ? (
                <View style={styles.matrixLoadingBox}>
                  <ActivityIndicator size="large" color={Brand.orange} />
                  <Text
                    style={[
                      styles.matrixLoadingText,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    Loading capabilities...
                  </Text>
                </View>
              ) : capsError ? (
                <View style={styles.emptySearchBox}>
                  <Feather name="alert-circle" size={28} color="#ef4444" />
                  <Text
                    style={[
                      styles.emptySearchText,
                      { color: isDark ? '#fca5a5' : '#b91c1c' },
                    ]}
                  >
                    {capsError}
                  </Text>
                  <TouchableOpacity
                    onPress={onRefreshData}
                    style={styles.retryBtn}
                  >
                    <Feather name="refresh-cw" size={13} color="#ffffff" />
                    <Text style={styles.retryBtnText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              ) : flatMatrixItems.length === 0 ? (
                <View style={styles.emptySearchBox}>
                  <Feather
                    name={capSearch ? 'search' : 'shield-off'}
                    size={28}
                    color={isDark ? '#525252' : '#94a3b8'}
                  />
                  <Text
                    style={[
                      styles.emptySearchText,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    {capSearch
                      ? `No capabilities match "${capSearch}"`
                      : 'No capabilities loaded yet.'}
                  </Text>
                  {!capSearch ? (
                    <TouchableOpacity
                      onPress={onRefreshData}
                      style={styles.retryBtn}
                    >
                      <Feather name="refresh-cw" size={13} color="#ffffff" />
                      <Text style={styles.retryBtnText}>Reload</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : (
                <FlatList
                  data={flatMatrixItems}
                  keyExtractor={(item) => item.key}
                  renderItem={renderMatrixItem}
                  extraData={selectedCapSet}
                  initialNumToRender={14}
                  maxToRenderPerBatch={10}
                  windowSize={5}
                  updateCellsBatchingPeriod={16}
                  removeClippedSubviews={Platform.OS !== 'web'}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  onScroll={handleScroll}
                  onScrollEndDrag={handleScrollEndDrag}
                  scrollEventThrottle={16}
                  style={styles.matrixList}
                  contentContainerStyle={styles.matrixScrollContent}
                />
              )}

              {/* Sticky Footer */}
              <View
                style={[
                  styles.footerRow,
                  {
                    borderTopColor: isDark ? '#262626' : '#e2e8f0',
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                  },
                ]}
              >
                <TouchableOpacity
                  onPress={closeWithAnimation}
                  style={[
                    styles.cancelBtn,
                    { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                  ]}
                >
                  <Text
                    style={[
                      styles.cancelBtnText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleSavePermissions}
                  disabled={saving}
                  style={[styles.saveBtn, { opacity: saving ? 0.6 : 1 }]}
                  activeOpacity={0.85}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Feather name="save" size={15} color="#ffffff" />
                  )}
                  <Text style={styles.saveBtnText}>
                    {saving ? 'Saving...' : 'Save Permissions'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
    justifyContent: 'flex-end',
  },
  backdropSpacer: {
    flex: 1,
  },
  sheetContainer: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    height: '88%',
    maxHeight: '92%',
    overflow: 'hidden',
  },
  dragArea: {
    paddingTop: 10,
  },
  dragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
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
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbarBox: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  toolbarSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInputWrap: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  addCapBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulkActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  bulkBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  bulkBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  collapseAllBtn: {
    width: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matrixList: {
    flex: 1,
  },
  matrixScrollContent: {
    paddingTop: 14,
    paddingBottom: 24,
  },
  matrixLoadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  matrixLoadingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptySearchBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 10,
  },
  emptySearchText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 4,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  categoryHeaderCard: {
    marginHorizontal: 16,
    paddingHorizontal: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  categoryHeaderExpanded: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 8,
  },
  categoryHeaderCollapsed: {
    borderRadius: 16,
    borderBottomWidth: 1,
    paddingBottom: 12,
    marginBottom: 10,
  },
  categoryHeaderInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: 8,
    paddingVertical: 2,
  },
  categoryTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    flexShrink: 1,
  },
  categoryCount: {
    fontSize: 11,
    fontWeight: '700',
  },
  categoryHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catDeleteBtn: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catToggleBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },
  catToggleText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  capRowOuterWrapper: {
    marginHorizontal: 16,
    paddingHorizontal: 12,
    paddingBottom: 7,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  capRowOuterLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingBottom: 12,
    marginBottom: 10,
  },
  capItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
    gap: 8,
  },
  capItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  capStatusCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  capItemName: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  capItemDesc: {
    fontSize: 10.5,
    marginTop: 1,
    lineHeight: 14,
  },
  capItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  singleDeleteBtn: {
    padding: 4,
  },
  grantedPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  grantedPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  subPanelScroll: {
    padding: 18,
    paddingBottom: 28,
  },
  subPanelTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  backChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  subPanelBadge: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorBannerText: {
    flex: 1,
    color: '#ef4444',
    fontSize: 12.5,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 7,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
  },
  textInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
  },
  sanitizedHint: {
    fontSize: 11,
    marginTop: 5,
    marginLeft: 2,
  },
  catSuggestionChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  catSuggestionText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  textareaBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    minHeight: 84,
  },
  textareaInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    minHeight: 60,
  },
  subPanelFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
    paddingBottom: Platform.OS === 'ios' ? 14 : 6,
  },
  deletePanelBox: {
    flex: 1,
    padding: 18,
    gap: 14,
  },
  deleteHeaderBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  deleteIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deletePanelTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#ef4444',
    marginBottom: 4,
  },
  deletePanelSub: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
  },
  warningBox: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  warningText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#dc2626',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    minWidth: 135,
  },
  dangerBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});
