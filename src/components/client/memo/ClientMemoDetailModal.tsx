import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { ClientMemo } from '../../../client';
import { ClientBottomSheet } from '../ClientBottomSheet';

export interface ClientMemoDetailModalProps {
  memo: ClientMemo | null;
  onClose: () => void;
}

const formatDate = (dateStr?: string) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatCurrency = (amount?: number) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const personName = (p?: { firstName: string; lastName: string }) =>
  p ? `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'N/A' : 'N/A';

export const ClientMemoDetailModal: React.FC<ClientMemoDetailModalProps> = ({
  memo,
  onClose,
}) => {
  const { isDark } = useTheme();
  const balance = Math.max(0, Number(memo?.tentativeFees || 0) - Number(memo?.advance || 0));

  return (
    <ClientBottomSheet
      visible={!!memo}
      onClose={onClose}
      maxHeight="85%"
      header={
        <View
          style={[
            styles.header,
            { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
          ]}
        >
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={[styles.memoNo, { color: Brand.orange }]} numberOfLines={1}>
              #{memo?.memoNo || 'MEMO'}
            </Text>
            <Text
              style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}
              numberOfLines={1}
            >
              {memo?.workType || 'Work Memo'}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Feather name="x" size={20} color={isDark ? '#ffffff' : '#0f172a'} />
          </TouchableOpacity>
        </View>
      }
    >
      {memo ? (
        <>
          {memo.description ? (
            <View
              style={[
                styles.noteBox,
                {
                  backgroundColor: isDark ? '#1c1c1e' : '#f8fafc',
                  borderColor: isDark ? '#27272a' : '#e2e8f0',
                },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                DESCRIPTION
              </Text>
              <Text style={[styles.noteText, { color: isDark ? '#e4e4e7' : '#1e293b' }]}>
                {memo.description}
              </Text>
            </View>
          ) : null}

          {memo.specialNotes ? (
            <View
              style={[
                styles.noteBox,
                {
                  backgroundColor: isDark ? '#1c1c1e' : '#f8fafc',
                  borderColor: isDark ? '#27272a' : '#e2e8f0',
                },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                SPECIAL NOTES
              </Text>
              <Text style={[styles.noteText, { color: isDark ? '#e4e4e7' : '#1e293b' }]}>
                {memo.specialNotes}
              </Text>
            </View>
          ) : null}

          <View
            style={[
              styles.detailCard,
              {
                backgroundColor: isDark ? '#1c1c1e' : '#f8fafc',
                borderColor: isDark ? '#27272a' : '#e2e8f0',
              },
            ]}
          >
            {[
              ['Status', (memo.status || 'PENDING').replace(/_/g, ' ')],
              ['Department', memo.department?.name || 'N/A'],
              ['Due Date', formatDate(memo.dueDate)],
              ['Created', formatDate(memo.createdAt)],
              ['Primary In-Charge', personName(memo.primaryInCharge)],
              ['Secondary In-Charge', personName(memo.secondaryInCharge)],
              ['CRM', personName(memo.assignedCrm)],
              ['PC', personName(memo.assignedPc)],
              ['Tentative Fees', formatCurrency(memo.tentativeFees)],
              ['Advance Paid', formatCurrency(memo.advance)],
              ['Balance', formatCurrency(balance)],
              ['Payment Mode', memo.paymentMode || 'N/A'],
            ].map(([label, val], idx, arr) => (
              <View
                key={label}
                style={[
                  styles.row,
                  idx < arr.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: isDark ? '#27272a' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={[styles.rowLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  {label}
                </Text>
                <Text style={[styles.rowVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {val}
                </Text>
              </View>
            ))}
          </View>
        </>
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
  memoNo: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  title: { fontSize: 18, fontWeight: '800', marginTop: 2 },
  closeBtn: { padding: 4 },
  noteBox: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 4 },
  sectionTitle: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  noteText: { fontSize: 13.5, lineHeight: 19 },
  detailCard: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
  },
  rowLabel: { fontSize: 13, fontWeight: '600' },
  rowVal: { fontSize: 13, fontWeight: '700' },
});
