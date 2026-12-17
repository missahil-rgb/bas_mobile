// Breadcrumb: bas_mobile/src/components/admin/whatsapp/WhatsAppDevicePairingModal.tsx

import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { getSocket } from '../../../utils/socketClient';
import { hapticFeedback } from '../../../utils/haptics';
import { whatsappCompanionService } from './whatsappService';
import { WA_COLORS, WhatsAppLinkedChannelItem } from './whatsappTypes';

export interface WhatsAppDevicePairingModalProps {
  visible: boolean;
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onChannelUpdated?: () => void;
  maxChannels?: number;
}

export const WhatsAppDevicePairingModal: React.FC<WhatsAppDevicePairingModalProps> = ({
  visible,
  apiUrl,
  token,
  onClose,
  onChannelUpdated,
  maxChannels = 10,
}) => {
  const { theme, isDark } = useTheme();
  const [channels, setChannels] = useState<WhatsAppLinkedChannelItem[]>([]);
  const [loading, setLoading] = useState(false);

  const [newLabel, setNewLabel] = useState('');
  const [pairingChannel, setPairingChannel] = useState<WhatsAppLinkedChannelItem | null>(null);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [pairingStatus, setPairingStatus] = useState<string>('DISCONNECTED');
  const [creating, setCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeInstanceIdRef = useRef<string | null>(null);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const fetchChannels = async () => {
    if (!apiUrl || !token) return;
    try {
      setLoading(true);
      const list = await whatsappCompanionService.getChannels(apiUrl, token);
      setChannels(list);
      const activeId = activeInstanceIdRef.current;
      if (activeId) {
        const current = list.find((c) => c.instanceId === activeId);
        if (current) {
          setPairingChannel(current);
          if (current.status === 'CONNECTED') {
            setPairingStatus('CONNECTED');
            setQrCodeDataUrl(null);
            onChannelUpdated?.();
          } else if (current.qrCode) {
            setQrCodeDataUrl(current.qrCode);
            setPairingStatus('QR_READY');
          } else {
            setPairingStatus(current.status || 'CONNECTING');
          }
        }
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to load linked devices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!visible) {
      activeInstanceIdRef.current = null;
      setPairingChannel(null);
      setQrCodeDataUrl(null);
      setErrorMessage(null);
      return;
    }
    fetchChannels();
  }, [visible]);

  // 2s fallback polling while actively pairing
  useEffect(() => {
    if (!visible || !pairingChannel || pairingStatus === 'CONNECTED') return;
    const interval = setInterval(() => {
      fetchChannels();
    }, 2000);
    return () => clearInterval(interval);
  }, [visible, pairingChannel?.instanceId, pairingStatus]);

  // Real-time Socket.IO updates for QR & connection status
  useEffect(() => {
    if (!visible) return;
    const sock = getSocket();
    if (!sock) return;

    const handleQr = (data: { instanceId: string; qrCode: string }) => {
      if (activeInstanceIdRef.current === data.instanceId) {
        setQrCodeDataUrl(data.qrCode);
        setPairingStatus('QR_READY');
      }
    };

    const handleStatus = (data: {
      instanceId: string;
      status: string;
      phoneNumber?: string;
    }) => {
      if (activeInstanceIdRef.current === data.instanceId) {
        setPairingStatus(data.status);
        if (data.status === 'CONNECTED') {
          setQrCodeDataUrl(null);
          onChannelUpdated?.();
        }
      }
      fetchChannels();
    };

    sock.on('whatsapp:qr', handleQr);
    sock.on('whatsapp:status', handleStatus);
    return () => {
      sock.off('whatsapp:qr', handleQr);
      sock.off('whatsapp:status', handleStatus);
    };
  }, [visible]);

  const startPairingFor = async (instanceId: string, label: string) => {
    activeInstanceIdRef.current = instanceId;
    setErrorMessage(null);
    setQrCodeDataUrl(null);
    setPairingStatus('CONNECTING');
    try {
      const ch = await whatsappCompanionService.pairChannel(apiUrl, token, {
        instanceId,
        label,
      });
      setPairingChannel(ch);
      if (ch.qrCode) {
        setQrCodeDataUrl(ch.qrCode);
        setPairingStatus('QR_READY');
      } else {
        setPairingStatus(ch.status || 'CONNECTING');
      }
      await fetchChannels();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to initiate device pairing.');
      setPairingStatus('DISCONNECTED');
    }
  };

  const handleStartPairing = async () => {
    if (!newLabel.trim()) {
      setErrorMessage('Please provide a label for this WhatsApp number (e.g., Sales Desk).');
      return;
    }
    if (channels.length >= maxChannels) {
      setErrorMessage(`Maximum limit of ${maxChannels} linked WhatsApp numbers reached.`);
      return;
    }

    hapticFeedback.selection();
    setCreating(true);
    const label = newLabel.trim();
    const instanceId = `staff_${Date.now()}`;
    try {
      await startPairingFor(instanceId, label);
      setNewLabel('');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteChannel = (instanceId: string, label: string) => {
    const confirmDelete = async () => {
      try {
        await whatsappCompanionService.deleteChannel(apiUrl, token, instanceId);
        if (pairingChannel?.instanceId === instanceId) {
          activeInstanceIdRef.current = null;
          setPairingChannel(null);
          setQrCodeDataUrl(null);
        }
        hapticFeedback.success();
        await fetchChannels();
        onChannelUpdated?.();
      } catch (err: any) {
        setErrorMessage(err?.message || 'Failed to delete device');
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Disconnect & delete WhatsApp device "${label}"?`)) {
        confirmDelete();
      }
      return;
    }

    Alert.alert(
      'Delete WhatsApp Device',
      `Are you sure you want to disconnect and delete "${label}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: confirmDelete },
      ]
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={closeWithAnimation}>
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Header with Emerald Accent */}
          <View
            {...panResponder.panHandlers}
            style={[styles.header, { backgroundColor: WA_COLORS.emeraldDark }]}
          >
            <View style={styles.grabber} />
            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                <View style={styles.headerIcon}>
                  <Feather name="smartphone" size={18} color="#ffffff" />
                </View>
                <View>
                  <Text style={styles.headerTitle}>Staff WhatsApp Devices</Text>
                  <Text style={styles.headerSub}>Link physical WhatsApp numbers via QR code</Text>
                </View>
              </View>
              <TouchableOpacity onPress={closeWithAnimation} style={styles.closeBtn}>
                <Feather name="x" size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {errorMessage && (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: isDark ? 'rgba(239,68,68,0.14)' : '#fef2f2',
                    borderColor: isDark ? 'rgba(239,68,68,0.35)' : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-circle" size={15} color="#ef4444" />
                <Text style={[styles.errorText, { color: isDark ? '#fca5a5' : '#b91c1c' }]}>
                  {errorMessage}
                </Text>
                <TouchableOpacity onPress={() => setErrorMessage(null)}>
                  <Feather name="x" size={14} color="#ef4444" />
                </TouchableOpacity>
              </View>
            )}

            {/* Active Pairing / QR Card */}
            {pairingChannel && (
              <View
                style={[
                  styles.qrCard,
                  {
                    backgroundColor: isDark ? '#111b21' : WA_COLORS.chromeLight,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={[styles.qrTitle, { color: theme.text }]}>
                  Pairing Device:{' '}
                  <Text style={{ color: WA_COLORS.emerald }}>{pairingChannel.label}</Text>
                </Text>

                {pairingStatus === 'CONNECTED' ? (
                  <View style={styles.qrStateWrap}>
                    <View style={styles.connectedCircle}>
                      <Feather name="check-circle" size={40} color={WA_COLORS.emerald} />
                    </View>
                    <Text style={[styles.connectedTitle, { color: WA_COLORS.emerald }]}>
                      Device Connected Successfully!
                    </Text>
                    <Text style={[styles.qrHint, { color: theme.textSecondary }]}>
                      Incoming and outgoing messages from this phone will now sync live.
                    </Text>
                    <TouchableOpacity
                      onPress={() => setPairingChannel(null)}
                      style={[styles.primaryBtn, { backgroundColor: WA_COLORS.emerald }]}
                    >
                      <Text style={styles.primaryBtnText}>Done</Text>
                    </TouchableOpacity>
                  </View>
                ) : qrCodeDataUrl ? (
                  <View style={styles.qrStateWrap}>
                    <View style={styles.qrImageWrap}>
                      <Image
                        source={{ uri: qrCodeDataUrl }}
                        style={styles.qrImage}
                        resizeMode="contain"
                      />
                    </View>
                    <View style={styles.stepsBox}>
                      <Text style={[styles.stepsHeading, { color: theme.text }]}>
                        How to link this device:
                      </Text>
                      <Text style={[styles.stepLine, { color: theme.textSecondary }]}>
                        1. Open WhatsApp on the staff member's mobile phone
                      </Text>
                      <Text style={[styles.stepLine, { color: theme.textSecondary }]}>
                        2. Tap Settings or Menu (⋮) → Linked Devices
                      </Text>
                      <Text style={[styles.stepLine, { color: theme.textSecondary }]}>
                        3. Tap Link a Device and scan this QR code
                      </Text>
                    </View>
                  </View>
                ) : pairingStatus === 'DISCONNECTED' ? (
                  <View style={styles.qrStateWrap}>
                    <Feather name="alert-triangle" size={28} color="#d97706" />
                    <Text style={[styles.qrHint, { color: '#d97706', fontWeight: '600' }]}>
                      Failed to connect to WhatsApp WebSocket.
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        startPairingFor(pairingChannel.instanceId, pairingChannel.label)
                      }
                      style={[styles.primaryBtn, { backgroundColor: WA_COLORS.emerald }]}
                    >
                      <Text style={styles.primaryBtnText}>Retry QR</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.qrStateWrap}>
                    <ActivityIndicator size="large" color={WA_COLORS.emerald} />
                    <Text style={[styles.qrHint, { color: theme.textSecondary }]}>
                      Connecting to WhatsApp WebSocket and generating QR code...
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Add New Channel Box */}
            <View
              style={[
                styles.addCard,
                {
                  backgroundColor: isDark ? 'rgba(16,185,129,0.08)' : '#ecfdf5',
                  borderColor: isDark ? 'rgba(16,185,129,0.28)' : '#a7f3d0',
                },
              ]}
            >
              <Text style={[styles.addTitle, { color: isDark ? '#6ee7b7' : '#065f46' }]}>
                Pair New Staff Phone
              </Text>
              <View style={styles.addFormRow}>
                <TextInput
                  style={[
                    styles.addInput,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                  placeholder="Label e.g. Admin Desk, Reception, Tax Cell..."
                  placeholderTextColor={theme.textMuted}
                  value={newLabel}
                  onChangeText={setNewLabel}
                  editable={!creating}
                />
                <TouchableOpacity
                  onPress={handleStartPairing}
                  disabled={creating || channels.length >= maxChannels}
                  style={[
                    styles.pairBtn,
                    {
                      backgroundColor: WA_COLORS.emerald,
                      opacity: creating || channels.length >= maxChannels ? 0.5 : 1,
                    },
                  ]}
                >
                  {creating ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather name="maximize" size={14} color="#ffffff" />
                      <Text style={styles.pairBtnText}>Pair QR</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Configured Channels List */}
            <View style={styles.listHeader}>
              <Text style={[styles.listTitle, { color: theme.textSecondary }]}>
                CONFIGURED CHANNELS ({channels.length}/{maxChannels})
              </Text>
              <TouchableOpacity onPress={fetchChannels} style={styles.refreshBtn}>
                <Feather
                  name="refresh-cw"
                  size={12}
                  color={WA_COLORS.emerald}
                />
                <Text style={[styles.refreshText, { color: WA_COLORS.emerald }]}>Refresh</Text>
              </TouchableOpacity>
            </View>

            {loading && channels.length === 0 ? (
              <ActivityIndicator style={{ marginVertical: 20 }} color={WA_COLORS.emerald} />
            ) : channels.length === 0 ? (
              <View
                style={[
                  styles.emptyBox,
                  { backgroundColor: theme.inputBg, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                  No staff devices linked yet. Enter a label above and tap Pair QR to link your first phone.
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.channelsBox,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                {channels.map((ch, idx) => {
                  const isConn = ch.status === 'CONNECTED';
                  return (
                    <View
                      key={ch.instanceId}
                      style={[
                        styles.channelRow,
                        idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
                      ]}
                    >
                      <View
                        style={[
                          styles.channelIcon,
                          {
                            backgroundColor: isConn
                              ? isDark
                                ? 'rgba(16,185,129,0.16)'
                                : '#d1fae5'
                              : isDark
                                ? 'rgba(245,158,11,0.16)'
                                : '#fef3c7',
                          },
                        ]}
                      >
                        <Feather
                          name="smartphone"
                          size={16}
                          color={isConn ? WA_COLORS.emerald : '#d97706'}
                        />
                      </View>

                      <View style={styles.channelInfo}>
                        <View style={styles.channelNameRow}>
                          <Text style={[styles.channelLabel, { color: theme.text }]} numberOfLines={1}>
                            {ch.label}
                          </Text>
                          <View
                            style={[
                              styles.statusPill,
                              {
                                backgroundColor: isConn
                                  ? isDark
                                    ? 'rgba(16,185,129,0.2)'
                                    : '#d1fae5'
                                  : isDark
                                    ? 'rgba(245,158,11,0.2)'
                                    : '#fef3c7',
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusPillText,
                                { color: isConn ? WA_COLORS.emerald : '#d97706' },
                              ]}
                            >
                              {ch.status}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.channelMetaRow}>
                          {ch.phoneNumber ? (
                            <Text style={[styles.channelMeta, { color: theme.textSecondary }]}>
                              📞 {ch.phoneNumber}
                            </Text>
                          ) : null}
                          {ch.employeeName ? (
                            <Text style={[styles.channelMeta, { color: theme.textSecondary }]}>
                              👤 {ch.employeeName}
                            </Text>
                          ) : null}
                        </View>
                      </View>

                      <View style={styles.channelActions}>
                        {!isConn && (
                          <TouchableOpacity
                            onPress={() => {
                              setPairingChannel(ch);
                              startPairingFor(ch.instanceId, ch.label);
                            }}
                            style={[
                              styles.scanQrBtn,
                              {
                                backgroundColor: isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5',
                                borderColor: isDark ? 'rgba(16,185,129,0.35)' : '#a7f3d0',
                              },
                            ]}
                          >
                            <Text style={[styles.scanQrText, { color: WA_COLORS.emerald }]}>
                              Scan QR
                            </Text>
                          </TouchableOpacity>
                        )}
                        <TouchableOpacity
                          onPress={() => handleDeleteChannel(ch.instanceId, ch.label)}
                          style={styles.deleteBtn}
                        >
                          <Feather name="trash-2" size={16} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  header: {
    paddingTop: 8,
    paddingBottom: 14,
    paddingHorizontal: 16,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.45)',
    alignSelf: 'center',
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  headerSub: {
    color: '#d1fae5',
    fontSize: 11,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  content: {
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    gap: 14,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  qrCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  qrTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: 10,
  },
  qrStateWrap: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  connectedCircle: {
    padding: 10,
    borderRadius: 99,
    backgroundColor: 'rgba(16,185,129,0.12)',
  },
  connectedTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  qrImageWrap: {
    padding: 10,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  qrImage: {
    width: 190,
    height: 190,
  },
  stepsBox: {
    alignSelf: 'stretch',
    gap: 3,
  },
  stepsHeading: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  stepLine: {
    fontSize: 11.5,
    lineHeight: 17,
  },
  qrHint: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  primaryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  addCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  addTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  addFormRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addInput: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 12.5,
  },
  pairBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pairBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  listTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  refreshText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  emptyBox: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  channelsBox: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 10,
  },
  channelIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelInfo: {
    flex: 1,
    minWidth: 0,
  },
  channelNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  channelLabel: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  statusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusPillText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  channelMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  channelMeta: {
    fontSize: 11,
  },
  channelActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scanQrBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  scanQrText: {
    fontSize: 11,
    fontWeight: '700',
  },
  deleteBtn: {
    padding: 6,
  },
});
