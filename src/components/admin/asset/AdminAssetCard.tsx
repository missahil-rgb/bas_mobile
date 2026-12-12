// Breadcrumb: bas_mobile/src/components/admin/asset/AdminAssetCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { Asset, adminAssetService } from './adminAssetService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminAssetCardProps {
  asset: Asset;
  onPress: () => void;
  onAssign?: () => void;
  onReturn?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const AdminAssetCard: React.FC<AdminAssetCardProps> = ({
  asset,
  onPress,
  onAssign,
  onReturn,
}) => {
  const { isDark } = useTheme();

  const statusTheme = adminAssetService.getStatusTheme(asset.status);
  const conditionTheme = adminAssetService.getConditionTheme(asset.condition);
  const categoryIcon = adminAssetService.getCategoryIcon(asset.category);
  const categoryLabel = adminAssetService.getCategoryLabel(asset.category);

  const isAvailable = (asset.status || '').toUpperCase() === 'AVAILABLE';
  const isAssigned = (asset.status || '').toUpperCase() === 'ASSIGNED';

  const holderName = asset.currentHolder
    ? `${asset.currentHolder.firstName || ''} ${asset.currentHolder.lastName || ''}`.trim()
    : null;

  const holderInitial = (holderName || 'E').charAt(0).toUpperCase();

  const brandModel = [asset.brand, asset.model].filter(Boolean).join(' ');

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
      activeOpacity={0.78}
    >
      {/* Top Row: Icon + Name/Code + Status Badge */}
      <View style={styles.topRow}>
        <View style={styles.leftSection}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.15)
                  : Brand.orangeBg,
              },
            ]}
          >
            <Feather
              name={categoryIcon as any}
              size={17}
              color={Brand.orange}
            />
          </View>

          <View style={styles.nameBlock}>
            <View style={styles.titleRow}>
              <Text
                style={[
                  styles.assetName,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {asset.name}
              </Text>
            </View>

            <View style={styles.metaRow}>
              <View
                style={[
                  styles.codePill,
                  {
                    backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.codeText,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  {asset.assetCode || 'NO-CODE'}
                </Text>
              </View>

              <Text
                style={[
                  styles.dotSeparator,
                  { color: isDark ? '#555555' : '#cbd5e1' },
                ]}
              >
                •
              </Text>

              <Text
                style={[
                  styles.categoryText,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
                numberOfLines={1}
              >
                {categoryLabel}
              </Text>
            </View>
          </View>
        </View>

        {/* Status Badge */}
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: statusTheme.bg,
              borderColor: statusTheme.border,
            },
          ]}
        >
          <Feather
            name={statusTheme.icon as any}
            size={9}
            color={statusTheme.color}
            style={{ marginRight: 3.5 }}
          />
          <Text style={[styles.statusText, { color: statusTheme.color }]}>
            {statusTheme.label}
          </Text>
        </View>
      </View>

      {/* Middle Specs & Details */}
      <View style={styles.specsRow}>
        {brandModel ? (
          <View style={styles.specItem}>
            <Feather
              name="tag"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.specText,
                { color: isDark ? '#d4d4d4' : '#334155' },
              ]}
              numberOfLines={1}
            >
              {brandModel}
            </Text>
          </View>
        ) : null}

        {asset.serialNumber ? (
          <View style={styles.specItem}>
            <Feather
              name="hash"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
              style={{ marginRight: 3 }}
            />
            <Text
              style={[
                styles.specText,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              SN: {asset.serialNumber}
            </Text>
          </View>
        ) : null}

        {asset.condition ? (
          <View
            style={[
              styles.conditionPill,
              {
                backgroundColor: conditionTheme.bg,
                borderColor: conditionTheme.border,
              },
            ]}
          >
            <Text
              style={[
                styles.conditionText,
                { color: conditionTheme.color },
              ]}
            >
              {conditionTheme.label}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Holder Row (If assigned) */}
      {isAssigned && holderName ? (
        <View
          style={[
            styles.holderRow,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View
            style={[
              styles.holderAvatar,
              {
                backgroundColor: isDark
                  ? 'rgba(59, 130, 246, 0.2)'
                  : '#dbeafe',
              },
            ]}
          >
            <Text style={styles.holderAvatarText}>{holderInitial}</Text>
          </View>
          <View style={styles.holderDetails}>
            <Text
              style={[
                styles.holderLabel,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Assigned to:
            </Text>
            <Text
              style={[
                styles.holderName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {holderName}
            </Text>
          </View>
          <Feather
            name="user-check"
            size={13}
            color="#3b82f6"
            style={{ marginLeft: 'auto' }}
          />
        </View>
      ) : null}

      {/* Bottom Meta & Quick Actions */}
      <View
        style={[
          styles.bottomMetaRow,
          {
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.06)'
              : 'rgba(0, 0, 0, 0.05)',
          },
        ]}
      >
        {/* Left: Value or Purchase Date */}
        <View style={styles.metaLeft}>
          {asset.purchasePrice && Number(asset.purchasePrice) > 0 ? (
            <View style={styles.pricePill}>
              <FontAwesome5 name="rupee-sign" size={9} color={Brand.orange} />
              <Text style={styles.priceText}>
                {adminAssetService.formatInr(asset.purchasePrice)}
              </Text>
            </View>
          ) : asset.purchaseDate ? (
            <View style={styles.dateMeta}>
              <Feather
                name="calendar"
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.dateText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                {adminAssetService.formatDate(asset.purchaseDate)}
              </Text>
            </View>
          ) : (
            <View style={styles.dateMeta}>
              <Feather
                name="clock"
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.dateText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                {adminAssetService.getRelativeTime(asset.createdAt)}
              </Text>
            </View>
          )}
        </View>

        {/* Right: Quick Action Buttons */}
        <View style={styles.actionGroup}>
          {isAvailable && onAssign ? (
            <TouchableOpacity
              style={[styles.actionBtn, styles.assignBtn]}
              onPress={() => {
                hapticFeedback.selection();
                onAssign();
              }}
              activeOpacity={0.8}
            >
              <Feather
                name="user-plus"
                size={11}
                color="#ffffff"
                style={{ marginRight: 4 }}
              />
              <Text style={styles.actionBtnText}>Assign</Text>
            </TouchableOpacity>
          ) : null}

          {isAssigned && onReturn ? (
            <TouchableOpacity
              style={[styles.actionBtn, styles.returnBtn]}
              onPress={() => {
                hapticFeedback.selection();
                onReturn();
              }}
              activeOpacity={0.8}
            >
              <Feather
                name="rotate-ccw"
                size={11}
                color="#ffffff"
                style={{ marginRight: 4 }}
              />
              <Text style={styles.actionBtnText}>Return</Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={[
              styles.detailChevronBtn,
              { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
            ]}
            onPress={onPress}
            activeOpacity={0.7}
          >
            <Feather
              name="chevron-right"
              size={14}
              color={isDark ? '#888888' : '#64748b'}
            />
          </TouchableOpacity>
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
    padding: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  leftSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  nameBlock: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  assetName: {
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2.5,
  },
  codePill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  codeText: {
    fontSize: 10.5,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  dotSeparator: {
    marginHorizontal: 5,
    fontSize: 10,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 0.5,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  specsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  specText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  conditionPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 0.5,
  },
  conditionText: {
    fontSize: 10,
    fontWeight: '700',
  },
  holderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  holderAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  holderAvatarText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#3b82f6',
  },
  holderDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  holderLabel: {
    fontSize: 11,
  },
  holderName: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pricePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  priceText: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.orange,
  },
  dateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 11,
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 6,
  },
  assignBtn: {
    backgroundColor: '#3b82f6',
  },
  returnBtn: {
    backgroundColor: '#8b5cf6',
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  detailChevronBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
