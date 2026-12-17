import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { ClientChallan } from '../../../client';
import { ClientBottomSheet } from '../ClientBottomSheet';

export interface ClientChallanDetailModalProps {
  challan: ClientChallan | null;
  onClose: () => void;
}

const formatCurrency = (amount?: number) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const ClientChallanDetailModal: React.FC<ClientChallanDetailModalProps> = ({
  challan,
  onClose,
}) => {
  const { isDark } = useTheme();
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const mutedColor = isDark ? '#a3a3a3' : '#64748b';

  const creatorName = challan?.challanBy?.employee
    ? `${challan.challanBy.employee.firstName} ${challan.challanBy.employee.lastName}`.trim()
    : challan?.challanBy?.username || 'N/A';

  return (
    <ClientBottomSheet
      visible={!!challan}
      onClose={onClose}
      maxHeight="84%"
      header={
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={[styles.typeTag, { color: Brand.orange }]}>
              {challan?.challanType || 'TAX CHALLAN'}
            </Text>
            <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
              {challan?.firmName || 'Challan Details'}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose}>
            <Feather name="x" size={20} color={mutedColor} />
          </TouchableOpacity>
        </View>
      }
    >
      {challan ? (
        <View
          style={[
            styles.detailCard,
            { backgroundColor: isDark ? '#1c1c1e' : '#f8fafc', borderColor },
          ]}
        >
          {[
            ['Firm Name', challan.firmName || 'N/A'],
            ['File No', challan.fileNo || 'N/A'],
            ['Challan Type', challan.challanType || 'N/A'],
            ['Tax Period', `${challan.taxMonth} ${challan.taxYear}`],
            ['Challan Ref No', challan.challanRefNo || 'Pending'],
            ['Payment Mode', challan.paymentMode || 'N/A'],
            ['Received Date', formatDate(challan.receivedDate)],
            ['Challan Date', formatDate(challan.challanDate)],
            ['Amount Received', formatCurrency(challan.amountReceived)],
            ['Challan Paid', formatCurrency(challan.challanAmount)],
            ['Balance', formatCurrency(challan.balance)],
            ['Created By', creatorName],
          ].map(([label, val], idx, arr) => (
            <View
              key={label}
              style={[
                styles.row,
                idx < arr.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: borderColor,
                },
              ]}
            >
              <Text style={[styles.rowLabel, { color: mutedColor }]}>{label}</Text>
              <Text style={[styles.rowVal, { color: textColor }]}>{val}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </ClientBottomSheet>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  typeTag: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  title: { fontSize: 18, fontWeight: '800', marginTop: 2 },
  detailCard: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    gap: 10,
  },
  rowLabel: { fontSize: 13, fontWeight: '600' },
  rowVal: { fontSize: 13, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
});
