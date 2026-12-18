import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { ClientChallan } from '../../../client';

export interface ClientChallanCardProps {
  challan: ClientChallan;
  onPress: () => void;
  onDownloadChallan?: () => void;
  downloading?: boolean;
}

const formatCurrency = (amount?: number) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

export const ClientChallanCard: React.FC<ClientChallanCardProps> = ({
  challan,
  onPress,
  onDownloadChallan,
  downloading = false,
}) => {
  const { isDark } = useTheme();
  const isSettled = Number(challan.balance || 0) <= 0;
  const title = challan.firmName || 'Tax Challan';
  const initial = title.charAt(0).toUpperCase() || 'T';
  const creatorName = challan.challanBy?.employee
    ? `${challan.challanBy.employee.firstName} ${challan.challanBy.employee.lastName}`.trim()
    : challan.challanBy?.username || 'Team';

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
        onPress();
      }}
      activeOpacity={0.78}
    >
      <View style={styles.topRow}>
        <View style={styles.leftRow}>
          <View
            style={[
              styles.avatarBox,
              { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg },
            ]}
          >
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}
              numberOfLines={1}
            >
              {title}
            </Text>
            <Text
              style={[styles.subText, { color: isDark ? '#737373' : '#94a3b8' }]}
              numberOfLines={1}
            >
              {challan.challanType || 'TAX'} • {challan.taxMonth} {challan.taxYear}
              {challan.fileNo ? ` • File ${challan.fileNo}` : ''}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: isSettled
                ? 'rgba(16, 185, 129, 0.14)'
                : 'rgba(239, 68, 68, 0.14)',
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              { color: isSettled ? '#10b981' : '#ef4444' },
            ]}
          >
            {isSettled ? 'SETTLED' : `DUE ${formatCurrency(challan.balance)}`}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.amountsRow,
          { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
        ]}
      >
        <View style={styles.amountCol}>
          <Text style={[styles.amountLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
            Received
          </Text>
          <Text style={[styles.amountVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
            {formatCurrency(challan.amountReceived)}
          </Text>
        </View>
        <View style={styles.amountCol}>
          <Text style={[styles.amountLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
            Paid
          </Text>
          <Text style={[styles.amountVal, { color: '#10b981' }]}>
            {formatCurrency(challan.challanAmount)}
          </Text>
        </View>
        <View style={[styles.amountCol, styles.rightCol]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.amountLabel, { color: isDark ? '#737373' : '#94a3b8' }]}>
              By {creatorName}
            </Text>
            <View style={styles.refRow}>
              <Feather name="hash" size={10} color={isDark ? '#737373' : '#94a3b8'} />
              <Text
                style={[styles.refText, { color: isDark ? '#a3a3a3' : '#475569' }]}
                numberOfLines={1}
              >
                {challan.challanRefNo || 'Pending'}
              </Text>
            </View>
          </View>

          {onDownloadChallan ? (
            <TouchableOpacity
              style={[
                styles.downloadBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(16, 185, 129, 0.16)'
                    : '#ecfdf5',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                if (downloading) return;
                hapticFeedback.selection();
                onDownloadChallan();
              }}
              disabled={downloading}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Download challan"
            >
              {downloading ? (
                <ActivityIndicator size="small" color="#059669" />
              ) : (
                <Feather name="download" size={12} color="#059669" />
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '800', color: Brand.orange },
  title: { fontSize: 15, fontWeight: '700' },
  subText: { fontSize: 12, fontWeight: '500', marginTop: 1 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: '800' },
  amountsRow: {
    flexDirection: 'row',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  amountCol: { flex: 1 },
  amountLabel: { fontSize: 11, fontWeight: '600' },
  amountVal: { fontSize: 13.5, fontWeight: '800', marginTop: 2 },
  refRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  refText: { fontSize: 12, fontWeight: '700' },
  rightCol: {
    flex: 1.25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  downloadBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
