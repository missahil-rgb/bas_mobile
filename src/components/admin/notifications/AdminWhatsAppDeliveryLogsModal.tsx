// Breadcrumb: bas_mobile/src/components/admin/notifications/AdminWhatsAppDeliveryLogsModal.tsx

import React, { useState, useEffect, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
  Platform,
  Animated,
  Alert,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  WhatsAppDeliveryLogItem,
  WhatsAppMetaHealth,
  adminNotificationControlService,
} from './adminNotificationControlService';

export interface AdminWhatsAppDeliveryLogsModalProps {
  visible: boolean;
  apiUrl: string;
  token: string | null;
  onClose: () => void;
}

type LogStatusFilter = 'ALL' | 'FAILED' | 'SENT' | 'DELIVERED';

export const AdminWhatsAppDeliveryLogsModal: React.FC<
  AdminWhatsAppDeliveryLogsModalProps
> = ({ visible, apiUrl, token, onClose }) => {
  const { isDark } = useTheme();
  const [logs, setLogs] = useState<WhatsAppDeliveryLogItem[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    sent: 0,
    delivered: 0,
    read: 0,
    failed: 0,
  });
  const [health, setHealth] = useState<WhatsAppMetaHealth | null>(null);
  const [statusFilter, setStatusFilter] = useState<LogStatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const loadLogs = useCallback(async () => {
    if (!apiUrl || !token) return;
    setLoading(true);
    try {
      const [logsRes, healthRes] = await Promise.all([
        adminNotificationControlService.getDeliveryLogs(apiUrl, token, {
          status: statusFilter,
          search: search.trim(),
          page,
          limit: 25,
        }),
        adminNotificationControlService.getMetaHealth(apiUrl, token),
      ]);
      if (logsRes?.data) {
        setLogs(logsRes.data);
        setStats(
          logsRes.stats || {
            total: 0,
            sent: 0,
            delivered: 0,
            read: 0,
            failed: 0,
          }
        );
        setTotalPages(logsRes.totalPages || 1);
      }
      if (healthRes) setHealth(healthRes);
    } catch {
      // keep existing UI state on transient error
    } finally {
      setLoading(false);
    }
  }, [apiUrl, token, statusFilter, search, page]);

  useEffect(() => {
    if (visible) {
      loadLogs();
    }
  }, [visible, loadLogs]);

  const handleClearStale = () => {
    Alert.alert(
      'Clear Stale Queue?',
      `Mark ${stats.sent} unconfirmed queued messages as Dropped/Failed so audit records reflect stale expired sends?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: async () => {
            setClearing(true);
            try {
              await adminNotificationControlService.markStaleSentAsFailed(
                apiUrl,
                token,
                'Dropped by Meta: Message dispatched while phone number registration was EXPIRED'
              );
              hapticFeedback.success();
              await loadLogs();
            } catch (err: any) {
              hapticFeedback.error();
              Alert.alert('Error', err?.message || 'Failed to clear queue.');
            } finally {
              setClearing(false);
            }
          },
        },
      ]
    );
  };

  const renderLogItem = ({ item }: { item: WhatsAppDeliveryLogItem }) => {
    const cli = item.conversation?.client;
    const emp = item.conversation?.employee;
    const contactName = cli
      ? `${cli.firstName || ''} ${cli.lastName || ''}`.trim() ||
        cli.companyName ||
        'Client'
      : emp
      ? `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || 'Employee'
      : item.conversation?.profileName || 'Unknown';

    const statusBadge =
      item.status === 'FAILED'
        ? {
            bg: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
            border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
            color: '#ef4444',
          }
        : item.status === 'DELIVERED' || item.status === 'READ'
        ? {
            bg: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
            border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
            color: '#10b981',
          }
        : {
            bg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#eff6ff',
            border: isDark ? 'rgba(59, 130, 246, 0.3)' : '#bfdbfe',
            color: '#3b82f6',
          };

    return (
      <View
        style={[
          styles.logCard,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#282828' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.logTop}>
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.logName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {contactName}
            </Text>
            <Text
              style={[
                styles.logPhone,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              {item.conversation?.waId
                ? `+${item.conversation.waId}`
                : 'No WA ID'}{' '}
              • {item.messageType}
            </Text>
          </View>

          <View
            style={[
              styles.logStatusBadge,
              {
                backgroundColor: statusBadge.bg,
                borderColor: statusBadge.border,
              },
            ]}
          >
            <Text style={[styles.logStatusText, { color: statusBadge.color }]}>
              {item.status}
            </Text>
          </View>
        </View>

        {item.body ? (
          <Text
            style={[
              styles.logBody,
              { color: isDark ? '#d4d4d4' : '#334155' },
            ]}
            numberOfLines={2}
          >
            {item.body}
          </Text>
        ) : null}

        {item.errorMessage ? (
          <View style={styles.errorDetailRow}>
            <Feather name="alert-triangle" size={11} color="#ef4444" />
            <Text style={styles.errorDetailText}>{item.errorMessage}</Text>
          </View>
        ) : null}

        <Text
          style={[
            styles.logTime,
            { color: isDark ? '#737373' : '#94a3b8' },
          ]}
        >
          {new Date(item.createdAt).toLocaleString()}
        </Text>
      </View>
    );
  };

  const filterChips: { key: LogStatusFilter; label: string }[] = [
    { key: 'ALL', label: `All (${stats.total})` },
    { key: 'FAILED', label: `Failed (${stats.failed})` },
    { key: 'SENT', label: `Sent (${stats.sent})` },
    {
      key: 'DELIVERED',
      label: `Delivered (${stats.delivered + stats.read})`,
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={{ flex: 1, minHeight: 24 }}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View
              style={[
                styles.dragBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
            <View
              style={[
                styles.headerRow,
                { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View style={styles.headerLeft}>
                <View
                  style={[
                    styles.headerIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.14)'
                        : '#ecfdf5',
                    },
                  ]}
                >
                  <Feather name="activity" size={18} color="#10b981" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    WhatsApp Delivery Logs
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    {health?.displayPhoneNumber || 'META CLOUD HEALTH MONITOR'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={loadLogs}
                style={[
                  styles.iconRoundBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="refresh-cw"
                  size={15}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.iconRoundBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Meta Alert + Health Summary */}
          {health?.isCodeExpired ? (
            <TouchableOpacity
              style={styles.expiredBanner}
              onPress={() =>
                Linking.openURL(
                  'https://business.facebook.com/wa/manage/phone-numbers/'
                ).catch(() => {})
              }
            >
              <Feather name="alert-octagon" size={15} color="#dc2626" />
              <Text style={styles.expiredText}>
                Phone verification EXPIRED in Meta Cloud API. Tap to verify in
                Meta Business Suite.
              </Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.controlsBlock}>
            <View style={styles.searchRow}>
              <View
                style={[
                  styles.searchBar,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="search"
                  size={14}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
                <TextInput
                  style={[
                    styles.searchInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Search phone number or contact..."
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={search}
                  onChangeText={(txt) => {
                    setSearch(txt);
                    setPage(1);
                  }}
                />
              </View>

              {stats.sent > 0 ? (
                <TouchableOpacity
                  style={styles.clearQueueBtn}
                  onPress={handleClearStale}
                  disabled={clearing}
                >
                  {clearing ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.clearQueueText}>Clear Stale</Text>
                  )}
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.filterRow}>
              {filterChips.map((chip) => {
                const active = statusFilter === chip.key;
                return (
                  <TouchableOpacity
                    key={chip.key}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active
                          ? Brand.orange
                          : isDark
                          ? '#1a1a1a'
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
                      setStatusFilter(chip.key);
                      setPage(1);
                    }}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        {
                          color: active
                            ? '#ffffff'
                            : isDark
                            ? '#a3a3a3'
                            : '#64748b',
                        },
                      ]}
                    >
                      {chip.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <FlatList
            data={logs}
            keyExtractor={(item, idx) => item.id || `wa-log-${idx}`}
            renderItem={renderLogItem}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              loading ? (
                <ActivityIndicator
                  size="small"
                  color={Brand.orange}
                  style={{ marginVertical: 30 }}
                />
              ) : (
                <Text
                  style={[
                    styles.emptyText,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  No WhatsApp delivery logs matched.
                </Text>
              )
            }
          />

          {totalPages > 1 ? (
            <View
              style={[
                styles.paginationRow,
                { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <TouchableOpacity
                disabled={page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
                style={[styles.pageBtn, { opacity: page <= 1 ? 0.4 : 1 }]}
              >
                <Feather
                  name="chevron-left"
                  size={16}
                  color={isDark ? '#ffffff' : '#0f172a'}
                />
              </TouchableOpacity>
              <Text
                style={[
                  styles.pageLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Page {page} of {totalPages}
              </Text>
              <TouchableOpacity
                disabled={page >= totalPages}
                onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                style={[
                  styles.pageBtn,
                  { opacity: page >= totalPages ? 0.4 : 1 },
                ]}
              >
                <Feather
                  name="chevron-right"
                  size={16}
                  color={isDark ? '#ffffff' : '#0f172a'}
                />
              </TouchableOpacity>
            </View>
          ) : null}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    height: '86%',
    overflow: 'hidden',
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
  },
  dragArea: {
    paddingTop: 10,
  },
  dragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  headerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 1,
  },
  iconRoundBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expiredBanner: {
    marginHorizontal: 16,
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expiredText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#ef4444',
  },
  controlsBlock: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBar: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    paddingVertical: 0,
  },
  clearQueueBtn: {
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#e11d48',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearQueueText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '800',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 10,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    gap: 8,
  },
  logCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  logTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  logName: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  logPhone: {
    fontSize: 11,
    fontWeight: '600',
  },
  logStatusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  logStatusText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  logBody: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4,
  },
  errorDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  errorDetailText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: '#ef4444',
  },
  logTime: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 6,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 12.5,
    fontWeight: '600',
    paddingVertical: 30,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  pageBtn: {
    padding: 6,
  },
  pageLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
});

