// Breadcrumb: bas_mobile/src/components/staff/asset/AssetCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { Asset, ASSET_CATEGORY_LABELS, assetService } from './assetService';

export interface AssetCardProps {
  asset: Asset;
  onPress: () => void;
  onReportIssue: () => void;
  onRequestReturn: () => void;
}

export const AssetCard: React.FC<AssetCardProps> = ({
  asset,
  onPress,
  onReportIssue,
  onRequestReturn,
}) => {
  const { isDark } = useTheme();

  const isUnderRepair =
    asset.status === 'UNDER_REPAIR' || asset.status === 'UNDER_MAINTENANCE';

  const categoryLabel =
    ASSET_CATEGORY_LABELS[asset.category] || asset.category.replace(/_/g, ' ');

  // Status Styling
  const getStatusStyle = () => {
    if (isUnderRepair) {
      return {
        bg: isDark ? 'rgba(245, 158, 11, 0.15)' : '#fffbeb',
        border: isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
        text: '#d97706',
        label: 'In Maintenance',
        icon: 'tool' as const,
      };
    }
    return {
      bg: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
      border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
      text: '#10b981',
      label: 'Assigned (Active)',
      icon: 'check-circle' as const,
    };
  };

  const statusStyle = getStatusStyle();

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {/* Top Header: Asset Code & Status Badge */}
      <View style={styles.cardHeader}>
        <View style={styles.headerLeft}>
          <Feather name="box" size={13} color={Brand.orange} />
          <Text
            style={[
              styles.assetCode,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {asset.assetCode}
          </Text>
        </View>

        <View
          style={[
            styles.statusPill,
            {
              backgroundColor: statusStyle.bg,
              borderColor: statusStyle.border,
            },
          ]}
        >
          <Feather name={statusStyle.icon} size={10.5} color={statusStyle.text} />
          <Text style={[styles.statusText, { color: statusStyle.text }]}>
            {statusStyle.label}
          </Text>
        </View>
      </View>

      {/* Main Body: Name & Specs */}
      <View style={styles.cardBody}>
        <Text
          style={[
            styles.assetName,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
          numberOfLines={1}
        >
          {asset.name}
        </Text>

        <View style={styles.metaRow}>
          {asset.brand ? (
            <View style={styles.metaItem}>
              <Feather
                name="tag"
                size={11}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.metaText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {asset.brand} {asset.model ? `• ${asset.model}` : ''}
              </Text>
            </View>
          ) : null}

          {asset.serialNumber ? (
            <View style={styles.metaItem}>
              <Feather
                name="hash"
                size={11}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.metaText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                S/N: {asset.serialNumber}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.catRow}>
          <Text
            style={[
              styles.catText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Category: <Text style={{ fontWeight: '600' }}>{categoryLabel}</Text>
          </Text>
          {asset.warrantyExpiry ? (
            <Text
              style={[
                styles.warrantyText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Warranty: {assetService.formatDate(asset.warrantyExpiry)}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Card Footer: Quick Actions */}
      <View
        style={[
          styles.cardFooter,
          {
            borderTopColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        <View style={styles.actionLeft}>
          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: isDark ? '#262626' : '#f1f5f9',
                borderColor: isDark ? '#404040' : '#e2e8f0',
              },
            ]}
            onPress={onReportIssue}
            activeOpacity={0.7}
          >
            <Feather name="tool" size={11} color={Brand.orange} />
            <Text style={styles.actionBtnText}>Report Issue</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: isDark ? '#262626' : '#f1f5f9',
                borderColor: isDark ? '#404040' : '#e2e8f0',
              },
            ]}
            onPress={onRequestReturn}
            activeOpacity={0.7}
          >
            <Feather name="corner-up-left" size={11} color="#3b82f6" />
            <Text style={[styles.actionBtnText, { color: '#3b82f6' }]}>
              Return
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.viewLink}>
          <Text style={styles.viewLinkText}>Details</Text>
          <Feather name="chevron-right" size={13} color={Brand.orange} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  assetCode: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  cardBody: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 5,
  },
  assetName: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  catText: {
    fontSize: 11,
  },
  warrantyText: {
    fontSize: 11,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  actionBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Brand.orange,
  },
  viewLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewLinkText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Brand.orange,
  },
});

