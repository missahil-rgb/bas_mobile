// Breadcrumb: bas_mobile/src/components/admin/stock/StockProduct360Modal.tsx

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { TallyBottomSheet, formatDateIn, formatInrCompact, formatInrFull } from '../tally-suite';
import { stockAnalyticsService } from './stockService';
import { IStockProduct360 } from './stockTypes';

interface StockProduct360ModalProps {
  visible: boolean;
  itemId: string | null;
  companyName?: string;
  apiUrl: string;
  token?: string | null;
  onClose: () => void;
}

export const StockProduct360Modal: React.FC<StockProduct360ModalProps> = ({
  visible,
  itemId,
  companyName,
  apiUrl,
  token,
  onClose,
}) => {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<IStockProduct360 | null>(null);

  useEffect(() => {
    if (!visible || !itemId || !apiUrl || !token) return;
    let active = true;
    setLoading(true);
    setError('');
    stockAnalyticsService
      .getItem360(apiUrl, token, itemId, companyName)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: any) => {
        if (active) setError(err?.message || 'Unable to load SKU 360 profile');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, itemId, companyName, apiUrl, token]);

  const item = data?.item;

  return (
    <TallyBottomSheet
      visible={visible}
      onClose={onClose}
      title={item?.name || itemId || 'Product 360°'}
      subtitle={item ? `${item.stockGroup} · SKU: ${item.sku} · ${item.uom}` : undefined}
    >
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Brand.orange} />
          <Text style={{ fontSize: 12.5, color: theme.textMuted }}>Loading SKU telemetry...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Feather name="alert-circle" size={28} color="#EF4444" />
          <Text style={{ fontSize: 13, color: '#EF4444', textAlign: 'center' }}>{error}</Text>
        </View>
      ) : data && item ? (
        <View style={{ gap: 11, paddingBottom: 16 }}>
          {/* 4 Metric Tiles */}
          <View style={styles.grid}>
            <View style={[styles.tile, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.tileLbl, { color: theme.textMuted }]}>On-Hand Stock</Text>
              <Text style={[styles.tileVal, { color: theme.text }]}>
                {item.closingQty} {item.uom}
              </Text>
              <Text style={{ fontSize: 11, color: Brand.orange, fontWeight: '700' }}>
                {formatInrCompact(item.stockValue)}
              </Text>
            </View>
            <View style={[styles.tile, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.tileLbl, { color: theme.textMuted }]}>Margin %</Text>
              <Text
                style={[
                  styles.tileVal,
                  { color: item.grossMarginPct >= 0 ? '#10B981' : '#EF4444' },
                ]}
              >
                {Number(item.grossMarginPct || 0).toFixed(1)}%
              </Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>
                Buy {formatInrFull(item.purchaseRate)} · Sell {formatInrFull(item.salesRate)}
              </Text>
            </View>
            <View style={[styles.tile, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.tileLbl, { color: theme.textMuted }]}>Turnover & Cycle</Text>
              <Text style={[styles.tileVal, { color: '#60A5FA' }]}>
                {Number(item.inventoryTurnoverRatio || 0).toFixed(1)}x ITR
              </Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>
                {item.inventoryDays}d cycle
              </Text>
            </View>
            <View style={[styles.tile, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.tileLbl, { color: theme.textMuted }]}>FSND & ABC Tier</Text>
              <Text style={[styles.tileVal, { color: Brand.orange }]}>
                {item.fsndClassification.toUpperCase()}
              </Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>
                ABC Stock: {item.abcStockValueCategory} · Sales: {item.abcSalesCategory}
              </Text>
            </View>
          </View>

          {/* Recommendations */}
          {data.recommendations?.length > 0 && (
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Recommendations</Text>
              {data.recommendations.map((rec, i) => (
                <Text key={i} style={{ fontSize: 12, color: theme.textSecondary }}>
                  • {rec}
                </Text>
              ))}
            </View>
          )}

          {/* Reorder & Runway */}
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Reorder & Supply Runway</Text>
            <Text style={{ fontSize: 12, color: theme.textSecondary }}>
              ROP: {item.reorderPoint} {item.uom} · Safety Stock: {item.safetyStock} {item.uom} · Suggested Order: {item.suggestedPurchaseQty} {item.uom}
            </Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
              Preferred Supplier: {item.preferredSupplier || '—'} · Lead Time: {item.leadTimeDays}d
            </Text>
          </View>

          {/* Godown Breakdown */}
          {data.godownBreakdown?.length > 0 && (
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Godown Allocation</Text>
              {data.godownBreakdown.map((g, i) => (
                <View key={`${g.godownName}-${i}`} style={styles.rowBetween}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text }}>
                    {g.godownName}
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textSecondary }}>
                    {g.quantity} {item.uom} · {formatInrCompact(g.value)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Recent Vouchers */}
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Recent Voucher Movements ({data.vouchers?.length || 0})
            </Text>
            {(data.vouchers || []).length === 0 ? (
              <Text style={{ fontSize: 12, color: theme.textMuted }}>No recent movements recorded.</Text>
            ) : (
              data.vouchers.slice(0, 20).map((v, i) => (
                <View key={`${v.voucherNumber}-${i}`} style={[styles.vRow, { borderBottomColor: theme.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }} numberOfLines={1}>
                      {v.voucherType} #{v.voucherNumber} · {v.partyLedger}
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>
                      {formatDateIn(v.date)} · {v.godown || 'Main'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={{
                        fontSize: 12.5,
                        fontWeight: '800',
                        color: v.movement === 'in' ? '#10B981' : '#EF4444',
                      }}
                    >
                      {v.movement === 'in' ? '+' : '-'}{v.quantity} {v.unit}
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>
                      {formatInrCompact(v.amount)}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      ) : null}
    </TallyBottomSheet>
  );
};

const styles = StyleSheet.create({
  center: { paddingVertical: 40, alignItems: 'center', gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '48.5%', borderRadius: 12, borderWidth: 1, padding: 10, gap: 2 },
  tileLbl: { fontSize: 10.5, fontWeight: '600' },
  tileVal: { fontSize: 15, fontWeight: '900' },
  card: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 6 },
  cardTitle: { fontSize: 13, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  vRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth, gap: 8 },
});
