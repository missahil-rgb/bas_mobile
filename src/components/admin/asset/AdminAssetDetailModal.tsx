// Breadcrumb: bas_mobile/src/components/admin/asset/AdminAssetDetailModal.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { Asset, adminAssetService } from './adminAssetService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminAssetDetailModalProps {
  visible: boolean;
  asset: Asset | null;
  onClose: () => void;
  onAssign?: (asset: Asset) => void;
  onReturn?: (asset: Asset) => void;
  onEdit?: (asset: Asset) => void;
  onDelete?: (asset: Asset) => void;
}

export const AdminAssetDetailModal: React.FC<AdminAssetDetailModalProps> = ({
  visible,
  asset,
  onClose,
  onAssign,
  onReturn,
  onEdit,
  onDelete,
}) => {
  const { isDark } = useTheme();

  if (!asset) return null;

  const statusTheme = adminAssetService.getStatusTheme(asset.status);
  const conditionTheme = adminAssetService.getConditionTheme(asset.condition);
  const categoryIcon = adminAssetService.getCategoryIcon(asset.category);
  const categoryLabel = adminAssetService.getCategoryLabel(asset.category);

  const isAvailable = (asset.status || '').toUpperCase() === 'AVAILABLE';
  const isAssigned = (asset.status || '').toUpperCase() === 'ASSIGNED';

  const holderName = asset.currentHolder
    ? `${asset.currentHolder.firstName || ''} ${asset.currentHolder.lastName || ''}`.trim()
    : null;

  const formatDateTime = (raw?: string) => {
    if (!raw) return '—';
    const d = new Date(raw);
    if (isNaN(d.getTime())) return '—';
    const datePart = d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timePart = d.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${datePart}, ${timePart}`;
  };

  // Check if warranty is expired
  const isWarrantyExpired = asset.warrantyExpiry
    ? new Date(asset.warrantyExpiry).getTime() < Date.now()
    : null;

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
            <View style={styles.headerLeft}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Asset Dossier
              </Text>
              <View
                style={[
                  styles.headerCodePill,
                  { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                ]}
              >
                <Text
                  style={[
                    styles.headerCodeText,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  {asset.assetCode || 'NO-CODE'}
                </Text>
              </View>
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

          {/* Modal Scroll Content */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Hero Card */}
            <View
              style={[
                styles.heroCard,
                {
                  backgroundColor: isDark ? '#181818' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.heroTop}>
                <View
                  style={[
                    styles.heroIconBox,
                    {
                      backgroundColor: isDark
                        ? primaryAlpha(0.18)
                        : Brand.orangeBg,
                    },
                  ]}
                >
                  <Feather
                    name={categoryIcon as any}
                    size={24}
                    color={Brand.orange}
                  />
                </View>

                <View style={styles.heroNameCol}>
                  <Text
                    style={[
                      styles.heroName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {asset.name}
                  </Text>
                  <Text
                    style={[
                      styles.heroCategory,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    {categoryLabel}
                  </Text>
                </View>
              </View>

              {/* Status and Condition Pills */}
              <View style={styles.badgesRow}>
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: statusTheme.bg,
                      borderColor: statusTheme.border,
                    },
                  ]}
                >
                  <Feather
                    name={statusTheme.icon as any}
                    size={11}
                    color={statusTheme.color}
                    style={{ marginRight: 4 }}
                  />
                  <Text style={[styles.badgeText, { color: statusTheme.color }]}>
                    {statusTheme.label}
                  </Text>
                </View>

                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: conditionTheme.bg,
                      borderColor: conditionTheme.border,
                    },
                  ]}
                >
                  <Text style={[styles.badgeText, { color: conditionTheme.color }]}>
                    {conditionTheme.label}
                  </Text>
                </View>
              </View>
            </View>

            {/* Current Allocation Section (if assigned) */}
            {isAssigned && holderName ? (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isDark ? '#181818' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.sectionHeader}>
                  <Feather name="user-check" size={14} color="#3b82f6" />
                  <Text
                    style={[
                      styles.sectionTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Current Custodian / Holder
                  </Text>
                </View>

                <View style={styles.holderBlock}>
                  <View
                    style={[
                      styles.holderAvatarLarge,
                      {
                        backgroundColor: isDark
                          ? 'rgba(59, 130, 246, 0.2)'
                          : '#dbeafe',
                      },
                    ]}
                  >
                    <Text style={styles.holderAvatarTextLarge}>
                      {holderName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.holderNameLarge,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {holderName}
                    </Text>
                    {asset.currentHolder?.email ? (
                      <Text
                        style={[
                          styles.holderSub,
                          { color: isDark ? '#8c8c8c' : '#64748b' },
                        ]}
                      >
                        {asset.currentHolder.email}
                      </Text>
                    ) : null}
                    {asset.currentHolder?.department ? (
                      <Text
                        style={[
                          styles.holderDept,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        Dept: {asset.currentHolder.department}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </View>
            ) : null}

            {/* Specifications Section */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#181818' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeader}>
                <Feather name="info" size={14} color={Brand.orange} />
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Specifications & Identity
                </Text>
              </View>

              <View style={styles.gridContainer}>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Brand / Manufacturer
                  </Text>
                  <Text style={[styles.infoVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {asset.brand || '—'}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Model Number
                  </Text>
                  <Text style={[styles.infoVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {asset.model || '—'}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Serial Number
                  </Text>
                  <Text style={[styles.infoVal, { color: isDark ? '#ffffff' : '#0f172a', fontFamily: 'monospace' }]}>
                    {asset.serialNumber || '—'}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Location / Desk
                  </Text>
                  <Text style={[styles.infoVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {asset.location || 'HQ Office'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Financial & Procurement Section */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#181818' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeader}>
                <FontAwesome5 name="rupee-sign" size={13} color="#10b981" />
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Financials & Procurement
                </Text>
              </View>

              <View style={styles.gridContainer}>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Purchase Price
                  </Text>
                  <Text style={[styles.infoVal, { color: '#10b981', fontWeight: '800' }]}>
                    {adminAssetService.formatInr(asset.purchasePrice)}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Purchase Date
                  </Text>
                  <Text style={[styles.infoVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {adminAssetService.formatDate(asset.purchaseDate)}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Vendor Name
                  </Text>
                  <Text style={[styles.infoVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {asset.vendorName || '—'}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Invoice Number
                  </Text>
                  <Text style={[styles.infoVal, { color: isDark ? '#ffffff' : '#0f172a', fontFamily: 'monospace' }]}>
                    {asset.invoiceNumber || '—'}
                  </Text>
                </View>

                {asset.invoiceUrl ? (
                  <View style={styles.infoRow}>
                    <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                      Invoice Link
                    </Text>
                    <Text style={[styles.infoVal, { color: Brand.orange }]} numberOfLines={1}>
                      {asset.invoiceUrl}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* Warranty & Support Section */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#181818' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeader}>
                <Feather name="shield" size={14} color="#6366f1" />
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Warranty & Support
                </Text>
              </View>

              <View style={styles.gridContainer}>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Warranty Expiry
                  </Text>
                  <Text style={[styles.infoVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {adminAssetService.formatDate(asset.warrantyExpiry)}
                  </Text>
                </View>

                {isWarrantyExpired !== null ? (
                  <View style={styles.infoRow}>
                    <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                      Warranty Status
                    </Text>
                    <Text
                      style={[
                        styles.infoVal,
                        {
                          color: isWarrantyExpired ? '#ef4444' : '#10b981',
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {isWarrantyExpired ? 'Expired' : 'Active'}
                    </Text>
                  </View>
                ) : null}

                {asset.supportContact ? (
                  <View style={styles.infoRow}>
                    <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                      Support Contact
                    </Text>
                    <Text style={[styles.infoVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                      {asset.supportContact}
                    </Text>
                  </View>
                ) : null}

                {asset.warrantyDuration ? (
                  <View style={styles.infoRow}>
                    <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                      Warranty Duration
                    </Text>
                    <Text style={[styles.infoVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                      {asset.warrantyDuration}
                    </Text>
                  </View>
                ) : null}

                {asset.warrantyCardUrl ? (
                  <View style={styles.infoRow}>
                    <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                      Warranty Document
                    </Text>
                    <Text style={[styles.infoVal, { color: Brand.orange }]} numberOfLines={1}>
                      {asset.warrantyCardUrl}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Registered On
                  </Text>
                  <Text style={[styles.infoVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {formatDateTime(asset.createdAt)}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: isDark ? '#8c8c8c' : '#64748b' }]}>
                    Last Updated
                  </Text>
                  <Text style={[styles.infoVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {formatDateTime(asset.updatedAt)}
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>

          {/* Modal Action Buttons Footer */}
          <View
            style={[
              styles.footer,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            {isAvailable && onAssign ? (
              <TouchableOpacity
                style={[styles.footerMainBtn, { backgroundColor: '#3b82f6' }]}
                onPress={() => {
                  hapticFeedback.selection();
                  onAssign(asset);
                }}
                activeOpacity={0.8}
              >
                <Feather name="user-plus" size={15} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.footerMainBtnText}>Assign Asset</Text>
              </TouchableOpacity>
            ) : null}

            {isAssigned && onReturn ? (
              <TouchableOpacity
                style={[styles.footerMainBtn, { backgroundColor: '#8b5cf6' }]}
                onPress={() => {
                  hapticFeedback.selection();
                  onReturn(asset);
                }}
                activeOpacity={0.8}
              >
                <Feather name="rotate-ccw" size={15} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.footerMainBtnText}>Return to Stock</Text>
              </TouchableOpacity>
            ) : null}

            <View style={styles.footerSecondaryRow}>
              {onEdit ? (
                <TouchableOpacity
                  style={[
                    styles.secondaryBtn,
                    {
                      backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    onEdit(asset);
                  }}
                  activeOpacity={0.7}
                >
                  <Feather name="edit-2" size={14} color={isDark ? '#d4d4d4' : '#334155'} />
                  <Text
                    style={[
                      styles.secondaryBtnText,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Edit Asset
                  </Text>
                </TouchableOpacity>
              ) : null}

              {onDelete ? (
                <TouchableOpacity
                  style={[
                    styles.secondaryBtn,
                    styles.deleteBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.12)'
                        : '#fef2f2',
                      borderColor: isDark
                        ? 'rgba(239, 68, 68, 0.25)'
                        : '#fee2e2',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    onDelete(asset);
                  }}
                  activeOpacity={0.7}
                >
                  <Feather name="trash-2" size={14} color="#ef4444" />
                  <Text style={[styles.secondaryBtnText, { color: '#ef4444' }]}>
                    Delete
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    maxHeight: '90%',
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerCodePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  headerCodeText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: 'monospace',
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
    paddingBottom: 24,
    gap: 12,
  },
  heroCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  heroIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  heroNameCol: {
    flex: 1,
  },
  heroName: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  heroCategory: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 0.5,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  holderBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  holderAvatarLarge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  holderAvatarTextLarge: {
    fontSize: 16,
    fontWeight: '800',
    color: '#3b82f6',
  },
  holderNameLarge: {
    fontSize: 14,
    fontWeight: '700',
  },
  holderSub: {
    fontSize: 12,
    marginTop: 1,
  },
  holderDept: {
    fontSize: 11,
    marginTop: 1,
  },
  gridContainer: {
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  infoVal: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  footer: {
    padding: 14,
    borderTopWidth: 1,
    gap: 8,
  },
  footerMainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: 10,
  },
  footerMainBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  footerSecondaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  deleteBtn: {
    flex: 0.6,
  },
  secondaryBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
