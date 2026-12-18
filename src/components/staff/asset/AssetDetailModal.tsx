// Breadcrumb: bas_mobile/src/components/staff/asset/AssetDetailModal.tsx

import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { Asset, ASSET_CATEGORY_LABELS, assetService } from './assetService';

export interface AssetDetailModalProps {
  visible: boolean;
  onClose: () => void;
  asset: Asset | null;
  onReportIssue: () => void;
  onRequestReturn: () => void;
}

export const AssetDetailModal: React.FC<AssetDetailModalProps> = ({
  visible,
  onClose,
  asset,
  onReportIssue,
  onRequestReturn,
}) => {
  const { isDark } = useTheme();

  if (!asset) return null;

  const isUnderRepair =
    asset.status === 'UNDER_REPAIR' || asset.status === 'UNDER_MAINTENANCE';

  const categoryLabel =
    ASSET_CATEGORY_LABELS[asset.category] || asset.category.replace(/_/g, ' ');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheetContainer,
            { backgroundColor: isDark ? '#121212' : '#ffffff' },
          ]}
        >
          {/* Sheet Handle */}
          <View style={styles.handleContainer}>
            <View
              style={[
                styles.handle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Navbar */}
          <View
            style={[
              styles.navRow,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={styles.navTitleWrap}>
              <View
                style={[
                  styles.navTag,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.15)'
                      : '#ecfdf5',
                  },
                ]}
              >
                <Feather name="box" size={12} color="#10b981" />
                <Text style={styles.navTagText}>ASSET DETAILS</Text>
              </View>
              <Text
                style={[
                  styles.navTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {asset.assetCode}
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Asset Title Banner */}
            <View
              style={[
                styles.assetBanner,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.assetBannerName,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {asset.name}
              </Text>

              <View style={styles.statusPillRow}>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: isUnderRepair
                        ? isDark
                          ? 'rgba(245, 158, 11, 0.2)'
                          : '#fef3c7'
                        : isDark
                          ? 'rgba(16, 185, 129, 0.2)'
                          : '#dcfce7',
                    },
                  ]}
                >
                  <Feather
                    name={isUnderRepair ? 'tool' : 'check-circle'}
                    size={11}
                    color={isUnderRepair ? '#d97706' : '#10b981'}
                  />
                  <Text
                    style={[
                      styles.statusPillText,
                      { color: isUnderRepair ? '#d97706' : '#10b981' },
                    ]}
                  >
                    {isUnderRepair ? 'Under Maintenance' : 'Assigned (Active)'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Specification Details Section */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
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
                  Technical Specifications
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  Category
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' },
                  ]}
                >
                  {categoryLabel}
                </Text>
              </View>

              {asset.brand ? (
                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Brand / Manufacturer
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {asset.brand}
                  </Text>
                </View>
              ) : null}

              {asset.model ? (
                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Model
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {asset.model}
                  </Text>
                </View>
              ) : null}

              {asset.serialNumber ? (
                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Serial Number
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: isDark ? '#ffffff' : '#0f172a', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
                    ]}
                  >
                    {asset.serialNumber}
                  </Text>
                </View>
              ) : null}

              {asset.warrantyExpiry ? (
                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Warranty Valid Till
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {assetService.formatDate(asset.warrantyExpiry)}
                  </Text>
                </View>
              ) : null}

              {asset.assignedBy?.username ? (
                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Assigned By
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {asset.assignedBy.username}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={{ height: 16 }} />
          </ScrollView>

          {/* Footer Actions */}
          <View
            style={[
              styles.footerActions,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.issueBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={() => {
                onClose();
                onReportIssue();
              }}
              activeOpacity={0.7}
            >
              <Feather name="tool" size={14} color={Brand.orange} />
              <Text style={styles.issueBtnText}>Report Issue</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.returnBtn,
                { backgroundColor: Brand.orange },
              ]}
              onPress={() => {
                onClose();
                onRequestReturn();
              }}
              activeOpacity={0.8}
            >
              <Feather name="corner-up-left" size={14} color="#ffffff" />
              <Text style={styles.returnBtnText}>Request Return</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    minHeight: '55%',
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  navTitleWrap: {
    gap: 2,
  },
  navTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
  },
  navTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: 0.5,
  },
  navTitle: {
    fontSize: 16,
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
    gap: 12,
  },
  assetBanner: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  assetBannerName: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  statusPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 5,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  sectionCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'right',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  issueBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: 12,
    gap: 6,
  },
  issueBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Brand.orange,
  },
  returnBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: 12,
    gap: 6,
  },
  returnBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
});
