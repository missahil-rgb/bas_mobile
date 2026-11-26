// Breadcrumb: bas_mobile/src/components/admin/tally/AdminTallyCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { TallyConnection, adminTallyService } from './adminTallyService';

export interface AdminTallyCardProps {
  connection: TallyConnection;
  isCopied: boolean;
  onCopyToken: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleActive?: () => void;
}

export const AdminTallyCard: React.FC<AdminTallyCardProps> = ({
  connection,
  isCopied,
  onCopyToken,
  onEdit,
  onDelete,
  onToggleActive,
}) => {
  const { isDark } = useTheme();
  const clientName = adminTallyService.getClientDisplayName(connection.client);
  const initial = (clientName || 'T').charAt(0).toUpperCase();
  const maskedToken = adminTallyService.maskToken(connection.agentToken);
  const syncLabel = adminTallyService.formatLastSync(connection.lastSyncAt);

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={() => {
        hapticFeedback.selection();
        onEdit();
      }}
      activeOpacity={0.78}
    >
      {/* Top Row: Orange Avatar + Client Name + Active Badge */}
      <View style={styles.topRow}>
        <View style={styles.nameSection}>
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.15)'
                  : '#fff7ed',
              },
            ]}
          >
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <View style={styles.nameWrapper}>
            <Text
              style={[
                styles.clientName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {clientName}
            </Text>
            <View style={styles.subRow}>
              <Feather
                name="layers"
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.subText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {connection.companyNames.length}{' '}
                {connection.companyNames.length === 1 ? 'Company' : 'Companies'}
                {connection.client?.email ? ` • ${connection.client.email}` : ''}
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={onToggleActive ? 0.72 : 1}
          onPress={() => {
            if (onToggleActive) {
              hapticFeedback.selection();
              onToggleActive();
            }
          }}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          style={[
            styles.statusBadge,
            connection.isActive
              ? {
                  backgroundColor: isDark
                    ? 'rgba(16, 185, 129, 0.14)'
                    : '#ecfdf5',
                  borderColor: isDark
                    ? 'rgba(16, 185, 129, 0.3)'
                    : '#a7f3d0',
                }
              : {
                  backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                  borderColor: isDark ? '#333333' : '#e2e8f0',
                },
          ]}
        >
          <Feather
            name={connection.isActive ? 'check-circle' : 'pause-circle'}
            size={10}
            color={
              connection.isActive
                ? isDark
                  ? '#34d399'
                  : '#059669'
                : isDark
                ? '#a3a3a3'
                : '#64748b'
            }
            style={{ marginRight: 3 }}
          />
          <Text
            style={[
              styles.statusText,
              {
                color: connection.isActive
                  ? isDark
                    ? '#34d399'
                    : '#059669'
                  : isDark
                  ? '#a3a3a3'
                  : '#64748b',
              },
            ]}
          >
            {connection.isActive ? 'Active' : 'Inactive'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Highlight Pill Row: Masked Token + Copy Button */}
      <View
        style={[
          styles.tokenPillRow,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="key" size={11} color={Brand.orange} />
        <Text
          style={[
            styles.tokenLabel,
            { color: isDark ? '#a8a29e' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          Token:{' '}
          <Text
            style={[
              styles.tokenMono,
              { color: isDark ? '#f5f5f4' : '#0f172a' },
            ]}
          >
            {maskedToken}
          </Text>
        </Text>

        <TouchableOpacity
          style={[
            styles.copyInlineBtn,
            {
              backgroundColor: isCopied
                ? isDark
                  ? 'rgba(16, 185, 129, 0.16)'
                  : '#ecfdf5'
                : isDark
                ? 'rgba(249, 115, 22, 0.14)'
                : '#fff7ed',
              borderColor: isCopied
                ? isDark
                  ? 'rgba(16, 185, 129, 0.35)'
                  : '#a7f3d0'
                : isDark
                ? 'rgba(249, 115, 22, 0.35)'
                : '#fed7aa',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onCopyToken();
          }}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          activeOpacity={0.75}
        >
          <Feather
            name={isCopied ? 'check' : 'copy'}
            size={11}
            color={isCopied ? '#10b981' : Brand.orange}
          />
          <Text
            style={[
              styles.copyInlineText,
              { color: isCopied ? '#10b981' : Brand.orange },
            ]}
          >
            {isCopied ? 'Copied' : 'Copy'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Linked Tally Companies Chips */}
      {connection.companyNames.length > 0 ? (
        <View style={styles.companiesWrap}>
          {connection.companyNames.map((comp, idx) => (
            <View
              key={`${comp}-${idx}`}
              style={[
                styles.companyTag,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.companyTagText,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
                numberOfLines={1}
              >
                {comp}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Bottom Meta Bar matching AdminReferralCard */}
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
        <View style={styles.dateMeta}>
          <Feather
            name="clock"
            size={11}
            color={
              connection.lastSyncAt
                ? '#10b981'
                : isDark
                ? '#737373'
                : '#94a3b8'
            }
          />
          <Text
            style={[
              styles.dateText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Last sync: {syncLabel}
          </Text>
        </View>

        <View style={styles.actionButtonGroup}>
          <TouchableOpacity
            style={[
              styles.iconBtn,
              { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onEdit();
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name="edit-2"
              size={12}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.iconBtn,
              {
                backgroundColor: isDark
                  ? 'rgba(239, 68, 68, 0.14)'
                  : '#fef2f2',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onDelete();
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="trash-2" size={12} color="#ef4444" />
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
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  avatarBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: Brand.orange,
  },
  nameWrapper: {
    flex: 1,
  },
  clientName: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  subText: {
    fontSize: 11,
    fontWeight: '600',
    flexShrink: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  tokenPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  tokenLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  tokenMono: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  copyInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  copyInlineText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  companiesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  companyTag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: '100%',
  },
  companyTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  dateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
