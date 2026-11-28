// Breadcrumb: bas_mobile/src/components/admin/gst/AdminGstApiLogsModal.tsx

import React, { useState, useEffect, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  GstApiLogItem,
  GstApiLogSummary,
  adminGstService,
  formatGstDateTime,
} from './adminGstService';

export interface AdminGstApiLogsModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
}

export const AdminGstApiLogsModal: React.FC<AdminGstApiLogsModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
}) => {
  const { isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SUCCESS' | 'FAILED'>(
    'ALL'
  );
  const [logs, setLogs] = useState<GstApiLogItem[]>([]);
  const [summary, setSummary] = useState<GstApiLogSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({ visible, onClose });

  const loadLogs = useCallback(async () => {
    if (!visible || !apiUrl || !token) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminGstService.getApiLogs(apiUrl, token, {
        page: 1,
        limit: 20,
        status: statusFilter,
      });
      setLogs(res.logs);
      setSummary(res.summary);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load GST API logs.');
    } finally {
      setLoading(false);
    }
  }, [visible, apiUrl, token, statusFilter]);

  useEffect(() => {
    if (visible) {
      loadLogs();
    }
  }, [visible, loadLogs]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.handleZone}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={styles.headerCol}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                GST API Tracker
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Recent GSP API calls, response times & failures (20 rows)
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {/* Summary KPI Grid */}
          {summary ? (
            <View style={styles.kpiRow}>
              <View
                style={[
                  styles.kpiBox,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.kpiLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Total
                </Text>
                <Text
                  style={[
                    styles.kpiValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {summary.totalCalls}
                </Text>
              </View>

              <View
                style={[
                  styles.kpiBox,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.kpiLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Today
                </Text>
                <Text style={[styles.kpiValue, { color: '#3b82f6' }]}>
                  {summary.todayCalls}
                </Text>
              </View>

              <View
                style={[
                  styles.kpiBox,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.kpiLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Month
                </Text>
                <Text style={[styles.kpiValue, { color: '#10b981' }]}>
                  {summary.monthCalls}
                </Text>
              </View>

              <View
                style={[
                  styles.kpiBox,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.kpiLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Failed
                </Text>
                <Text style={[styles.kpiValue, { color: '#ef4444' }]}>
                  {summary.failedCalls}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Filter Pills */}
          <View style={styles.filterRow}>
            {(['ALL', 'SUCCESS', 'FAILED'] as const).map((st) => {
              const active = statusFilter === st;
              return (
                <TouchableOpacity
                  key={st}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active
                        ? Brand.orange
                        : isDark
                          ? '#141414'
                          : '#f8fafc',
                      borderColor: active
                        ? Brand.orange
                        : isDark
                          ? '#262626'
                          : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setStatusFilter(st);
                  }}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      {
                        color: active
                          ? '#ffffff'
                          : isDark
                            ? '#d4d4d4'
                            : '#334155',
                      },
                    ]}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="small" color={Brand.orange} />
              <Text
                style={[
                  styles.loadingText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Loading GST API usage logs...
              </Text>
            </View>
          ) : errorMsg ? (
            <View style={styles.centerBox}>
              <Feather name="alert-circle" size={24} color="#ef4444" />
              <Text style={styles.errText}>{errorMsg}</Text>
            </View>
          ) : (
            <FlatList
              data={logs}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listPad}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isOk = item.status === 'SUCCESS';
                const dt = formatGstDateTime(item.calledAt);
                const clientLabel =
                  item.client?.companyName ||
                  `${item.client?.firstName || ''} ${item.client?.lastName || ''}`.trim() ||
                  item.gstin ||
                  'System';
                return (
                  <View
                    style={[
                      styles.logCard,
                      {
                        backgroundColor: isDark ? '#141414' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <View style={styles.logTop}>
                      <Text
                        style={[
                          styles.apiName,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {item.apiName || item.endpoint}
                      </Text>
                      <View
                        style={[
                          styles.codePill,
                          {
                            backgroundColor: isOk
                              ? 'rgba(16, 185, 129, 0.14)'
                              : 'rgba(239, 68, 68, 0.14)',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.codePillText,
                            { color: isOk ? '#10b981' : '#ef4444' },
                          ]}
                        >
                          {item.statusCode} {item.status}
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={[
                        styles.logClient,
                        { color: isDark ? '#a3a3a3' : '#475569' },
                      ]}
                      numberOfLines={1}
                    >
                      {clientLabel}
                      {item.pageName ? ` • ${item.pageName}` : ''}
                    </Text>

                    <View style={styles.logBottom}>
                      <Text
                        style={[
                          styles.logTime,
                          { color: isDark ? '#737373' : '#64748b' },
                        ]}
                      >
                        {dt.date} {dt.time}
                      </Text>
                      {typeof item.responseTimeMs === 'number' ? (
                        <Text style={styles.latencyText}>
                          {item.responseTimeMs} ms
                        </Text>
                      ) : null}
                    </View>
                  </View>
                );
              }}
              ListEmptyComponent={
                <View style={styles.centerBox}>
                  <Text
                    style={[
                      styles.loadingText,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    No GST API logs recorded yet.
                  </Text>
                </View>
              }
            />
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    height: '82%',
  },
  handleZone: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerCol: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  kpiBox: {
    flex: 1,
    borderRadius: 11,
    borderWidth: 1,
    paddingVertical: 9,
    alignItems: 'center',
  },
  kpiLabel: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  kpiValue: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  centerBox: {
    padding: 36,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  errText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ef4444',
    textAlign: 'center',
  },
  listPad: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 10,
  },
  logCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  logTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  apiName: {
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
  },
  codePill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  codePillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  logClient: {
    fontSize: 12,
    fontWeight: '500',
  },
  logBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  logTime: {
    fontSize: 11,
    fontWeight: '600',
  },
  latencyText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
});

