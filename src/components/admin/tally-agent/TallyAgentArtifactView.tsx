// Breadcrumb: bas_mobile/src/components/admin/tally-agent/TallyAgentArtifactView.tsx

import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { csvEscape, exportCsvFile } from '../../../utils/csvExportHelper';
import { formatDateIn, formatInrFull } from '../tally-suite';
import { ITallyAgentQueryResponse } from './tallyAgentTypes';

interface TallyAgentArtifactViewProps {
  result: ITallyAgentQueryResponse;
  onLoadMore: () => Promise<void>;
  loadingMore: boolean;
}

export const TallyAgentArtifactView: React.FC<TallyAgentArtifactViewProps> = ({
  result,
  onLoadMore,
  loadingMore,
}) => {
  const { theme } = useTheme();
  const hasVouchers = (result.vouchers?.length || 0) > 0;
  const [viewMode, setViewMode] = useState<'vouchers' | 'table'>(hasVouchers ? 'vouchers' : 'table');
  const [filterText, setFilterText] = useState('');
  const [expandedVoucherIdx, setExpandedVoucherIdx] = useState<number | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const filteredRows = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const rows = result.rows || [];
    if (!q) return rows;
    return rows.filter((r) =>
      Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q))
    );
  }, [result.rows, filterText]);

  const filteredVouchers = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const list = result.vouchers || [];
    if (!q) return list;
    return list.filter(
      (v) =>
        v.partyLedgerName.toLowerCase().includes(q) ||
        v.voucherType.toLowerCase().includes(q) ||
        v.voucherNumber.toLowerCase().includes(q) ||
        (v.narration || '').toLowerCase().includes(q)
    );
  }, [result.vouchers, filterText]);

  const handleExport = async () => {
    const cols = result.columns || [];
    if (cols.length === 0) return;
    const lines = [
      cols.map((c) => csvEscape(c.label)).join(','),
      ...filteredRows.map((row) =>
        cols.map((c) => csvEscape(row[c.key])).join(',')
      ),
    ];
    await exportCsvFile({
      csvContent: lines.join('\n'),
      fileName: `${result.intent?.queryType || 'tally_agent'}_${new Date().toISOString().slice(0, 10)}.csv`,
    });
  };

  const renderContent = (inModal = false) => (
    <View style={{ gap: 10 }}>
      {/* KPIs */}
      {(result.kpis || []).length > 0 && (
        <View style={styles.kpiWrap}>
          {result.kpis.map((k, i) => (
            <View
              key={`${k.label}-${i}`}
              style={[styles.kpiTile, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Text style={{ fontSize: 10, color: theme.textMuted, fontWeight: '700' }}>{k.label}</Text>
              <Text style={{ fontSize: 14, fontWeight: '900', color: Brand.orange }}>{k.value}</Text>
              {!!k.subtext && <Text style={{ fontSize: 10, color: theme.textSecondary }}>{k.subtext}</Text>}
            </View>
          ))}
        </View>
      )}

      {/* Toolbar */}
      <View style={styles.toolbar}>
        <TextInput
          value={filterText}
          onChangeText={setFilterText}
          placeholder="Filter rows..."
          placeholderTextColor={theme.textMuted}
          style={[styles.filterInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        {hasVouchers && (
          <TouchableOpacity
            onPress={() => setViewMode(viewMode === 'vouchers' ? 'table' : 'vouchers')}
            style={[styles.toolBtn, { backgroundColor: primaryAlpha(0.16), borderColor: Brand.orange }]}
          >
            <Text style={{ fontSize: 11, fontWeight: '800', color: Brand.orange }}>
              {viewMode === 'vouchers' ? 'Table' : 'Vouchers'}
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={handleExport}
          style={[styles.toolBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Feather name="download" size={13} color={theme.text} />
        </TouchableOpacity>
        {!inModal && (
          <TouchableOpacity
            onPress={() => setFullscreen(true)}
            style={[styles.toolBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <Feather name="maximize-2" size={13} color={theme.text} />
          </TouchableOpacity>
        )}
      </View>

      {/* Count Only */}
      {result.rows.length === 0 && result.packet?.countOnly && result.totalCount > 0 && (
        <TouchableOpacity
          onPress={onLoadMore}
          disabled={loadingMore}
          style={[styles.loadMoreBtn, { backgroundColor: Brand.orange }]}
        >
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#ffffff' }}>
            Load First Packet ({result.totalCount} records)
          </Text>
        </TouchableOpacity>
      )}

      {/* Vouchers or Rows */}
      {viewMode === 'vouchers' && hasVouchers ? (
        <View style={{ gap: 7 }}>
          {filteredVouchers.slice(0, inModal ? 250 : 40).map((v, idx) => {
            const exp = expandedVoucherIdx === idx;
            return (
              <TouchableOpacity
                key={`${v.guid || v.voucherNumber}-${idx}`}
                onPress={() => setExpandedVoucherIdx(exp ? null : idx)}
                style={[styles.vCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text, flex: 1 }}>
                    {v.voucherType} #{v.voucherNumber} · {v.partyLedgerName}
                  </Text>
                  <Text style={{ fontSize: 12.5, fontWeight: '900', color: Brand.orange }}>
                    {formatInrFull(v.amount)}
                  </Text>
                </View>
                <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                  {formatDateIn(v.date)}
                  {v.narration ? ` · ${v.narration}` : ''}
                </Text>
                {exp && (
                  <View style={{ marginTop: 6, gap: 4 }}>
                    {(v.entries || []).map((e, ei) => (
                      <View key={ei} style={styles.rowBetween}>
                        <Text style={{ fontSize: 11.5, color: theme.textSecondary, flex: 1 }}>
                          {e.ledgerName}
                        </Text>
                        <Text style={{ fontSize: 11.5, fontWeight: '700', color: e.drCr === 'Dr' ? '#EF4444' : '#10B981' }}>
                          {formatInrFull(e.amount)} {e.drCr}
                        </Text>
                      </View>
                    ))}
                    {(v.inventory || []).map((inv, ii) => (
                      <Text key={ii} style={{ fontSize: 11, color: '#60A5FA' }}>
                        Item: {inv.itemName} ({inv.quantity} @ {inv.rate}) = {formatInrFull(inv.amount)}
                      </Text>
                    ))}
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      ) : (
        <View style={{ gap: 6 }}>
          {filteredRows.slice(0, inModal ? 250 : 40).map((row, ri) => (
            <View key={ri} style={[styles.vCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              {(result.columns || []).map((col) => (
                <View key={col.key} style={styles.rowBetween}>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>{col.label}</Text>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.text }}>
                    {col.format === 'currency'
                      ? formatInrFull(Number(row[col.key] || 0))
                      : col.format === 'date'
                        ? formatDateIn(row[col.key])
                        : String(row[col.key] ?? '—')}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      )}

      {result.packet?.hasMore && (
        <TouchableOpacity
          onPress={onLoadMore}
          disabled={loadingMore}
          style={[styles.loadMoreBtn, { backgroundColor: primaryAlpha(0.18), borderColor: Brand.orange, borderWidth: 1 }]}
        >
          {loadingMore ? (
            <ActivityIndicator size="small" color={Brand.orange} />
          ) : (
            <Text style={{ fontSize: 12, fontWeight: '800', color: Brand.orange }}>
              Load More ({result.packet.loadedCount} / {result.packet.totalCount})
            </Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <>
      {renderContent(false)}
      <Modal visible={fullscreen} animationType="slide" onRequestClose={() => setFullscreen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.background, padding: 14 }}>
          <View style={[styles.rowBetween, { marginBottom: 12 }]}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text, flex: 1 }} numberOfLines={1}>
              {result.title}
            </Text>
            <TouchableOpacity onPress={() => setFullscreen(false)}>
              <Feather name="x" size={22} color={theme.text} />
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>{renderContent(true)}</ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  kpiWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  kpiTile: { width: '48.5%', borderRadius: 10, borderWidth: 1, padding: 9, gap: 2 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterInput: { flex: 1, height: 36, borderRadius: 9, borderWidth: 1, paddingHorizontal: 10, fontSize: 12 },
  toolBtn: { height: 36, paddingHorizontal: 10, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  vCard: { borderRadius: 11, borderWidth: 1, padding: 10, gap: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  loadMoreBtn: { height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
