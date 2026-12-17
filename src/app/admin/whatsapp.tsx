// Breadcrumb: bas_mobile/src/app/admin/whatsapp.tsx

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { connectSocket, getSocket } from '../../utils/socketClient';
import { AdminWhatsAppDeliveryLogsModal } from '../../components/admin/notifications/AdminWhatsAppDeliveryLogsModal';
import {
  WA_COLORS,
  WhatsAppAiTriageView,
  WhatsAppConversationItem,
  WhatsAppDevicePairingModal,
  WhatsAppLinkedChannelItem,
  WhatsAppLiveChatConversationItem,
  WhatsAppLiveChatMessageItem,
  WhatsAppLiveDeskView,
  WhatsAppMessageItem,
  whatsappChatService,
  whatsappCompanionService,
} from '../../components/admin/whatsapp';

export default function AdminWhatsAppScreen() {
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme } = useTheme();
  const router = useRouter();

  const canViewWhatsAppPage = hasCapability('view_whatsapp_chat_page');
  const canListConversations = hasCapability('list_whatsapp_conversations');
  const canViewMessages = hasCapability('view_whatsapp_messages');
  const canSendMessages = hasCapability('send_whatsapp_message');
  const canManageDevices = hasCapability('manage_whatsapp_devices');
  const canManageTemplates = hasCapability('manage_whatsapp_templates');
  const canViewAiTriage = hasCapability('view_whatsapp_ai_triage');
  const canManageAiTriage = hasCapability('manage_whatsapp_ai_triage');

  const canViewLiveDesk = canViewWhatsAppPage && (canListConversations || canViewMessages);
  const hasAnyAccess = canViewLiveDesk || canViewAiTriage;

  const [viewMode, setViewMode] = useState<'LIVE_DESK' | 'AI_DASHBOARD'>(
    canViewLiveDesk ? 'LIVE_DESK' : 'AI_DASHBOARD'
  );
  const [needsReviewCount, setNeedsReviewCount] = useState(0);
  const [triageRefreshTick, setTriageRefreshTick] = useState(0);

  // Live Desk shared state for Socket.IO updates
  const [selectedChannel, setSelectedChannel] = useState<string>('official');
  const [linkedChannels, setLinkedChannels] = useState<WhatsAppLinkedChannelItem[]>([]);
  const [conversations, setConversations] = useState<WhatsAppConversationItem[]>([]);
  const [selectedConv, setSelectedConv] = useState<WhatsAppConversationItem | null>(null);
  const [messages, setMessages] = useState<WhatsAppMessageItem[]>([]);
  const [companionChats, setCompanionChats] = useState<WhatsAppLiveChatConversationItem[]>([]);
  const [selectedCompanionChat, setSelectedCompanionChat] =
    useState<WhatsAppLiveChatConversationItem | null>(null);
  const [companionMessages, setCompanionMessages] = useState<WhatsAppLiveChatMessageItem[]>([]);
  const [brokenMediaIds, setBrokenMediaIds] = useState<Set<string>>(() => new Set());

  // Modals & Toast
  const [showPairingModal, setShowPairingModal] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedChannelRef = useRef(selectedChannel);
  const selectedConvRef = useRef(selectedConv);
  const selectedCompanionChatRef = useRef(selectedCompanionChat);

  useEffect(() => {
    selectedChannelRef.current = selectedChannel;
  }, [selectedChannel]);

  useEffect(() => {
    selectedConvRef.current = selectedConv;
  }, [selectedConv]);

  useEffect(() => {
    selectedCompanionChatRef.current = selectedCompanionChat;
  }, [selectedCompanionChat]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 2800);
  }, []);

  const loadCompanionChannels = useCallback(async () => {
    if (!apiUrl || !token || !canViewLiveDesk) return;
    try {
      const list = await whatsappCompanionService.getChannels(apiUrl, token);
      setLinkedChannels(list);
      setSelectedChannel((prev) => {
        if (prev !== 'official' && !list.some((c) => c.instanceId === prev)) {
          setSelectedCompanionChat(null);
          setCompanionMessages([]);
          return 'official';
        }
        return prev;
      });
    } catch {
      // silent
    }
  }, [apiUrl, token, canViewLiveDesk]);

  const refreshNeedsReviewBadge = useCallback(() => {
    if (!apiUrl || !token || !canViewAiTriage) return;
    whatsappCompanionService
      .getAiTriageFeed(apiUrl, token, 'NEEDS_REVIEW')
      .then((res) => {
        setNeedsReviewCount(res?.stats?.needsReview || 0);
      })
      .catch(() => {});
  }, [apiUrl, token, canViewAiTriage]);

  useEffect(() => {
    loadCompanionChannels();
    refreshNeedsReviewBadge();
  }, [loadCompanionChannels, refreshNeedsReviewBadge]);

  // Real-Time Socket.IO Engine (parity with bas_frontend AdminWhatsAppPage)
  useEffect(() => {
    if (!apiUrl || !token || !hasAnyAccess) return;
    const sock = getSocket() || connectSocket(token, apiUrl);
    if (!sock) return;

    const joinRoom = () => {
      sock.emit('join_room', 'whatsapp-chat');
    };
    if (sock.connected) joinRoom();
    sock.on('connect', joinRoom);

    // Official Cloud API events
    const handleNewOfficialMessage = (payload: {
      conversation: WhatsAppConversationItem;
      message: WhatsAppMessageItem;
    }) => {
      const { conversation: updatedConv, message } = payload;
      const curSelected = selectedConvRef.current;
      const isViewing = curSelected?.id === updatedConv.id;

      setConversations((prev) => {
        const idx = prev.findIndex((c) => c.id === updatedConv.id);
        if (idx > -1) {
          const copy = [...prev];
          copy[idx] = {
            ...copy[idx],
            ...updatedConv,
            unreadCount: isViewing
              ? 0
              : copy[idx].unreadCount + (message.direction === 'INBOUND' ? 1 : 0),
          };
          const [moved] = copy.splice(idx, 1);
          return [moved, ...copy];
        }
        return [{ ...updatedConv, unreadCount: isViewing ? 0 : 1 }, ...prev];
      });

      if (isViewing) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === message.id || m.waMessageId === message.waMessageId)) {
            return prev;
          }
          return [...prev, message];
        });
        if (message.direction === 'INBOUND') {
          whatsappChatService.markAsRead(apiUrl, token, curSelected.id).catch(() => {});
        }
      }
    };

    const handleOfficialStatusUpdate = (payload: {
      waMessageId: string;
      status: 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
      errorMessage?: string | null;
    }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.waMessageId === payload.waMessageId
            ? { ...m, status: payload.status, errorMessage: payload.errorMessage ?? m.errorMessage }
            : m
        )
      );
    };

    const handleOfficialConvRead = (payload: { conversationId: string; unreadCount: number }) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === payload.conversationId ? { ...c, unreadCount: payload.unreadCount } : c
        )
      );
    };

    // Staff Companion Device events
    const handleCompanionLiveMessage = (data: {
      instanceId: string;
      message: WhatsAppLiveChatMessageItem;
      unreadCount?: number;
      isNewMessage?: boolean;
    }) => {
      if (selectedChannelRef.current !== data.instanceId) return;
      const curSelected = selectedCompanionChatRef.current;
      const isViewing = curSelected?.remoteJid === data.message.remoteJid;

      if (data.message.mediaUrl) {
        setBrokenMediaIds((prev) => {
          if (!prev.has(data.message.id)) return prev;
          const next = new Set(prev);
          next.delete(data.message.id);
          return next;
        });
      }

      if (isViewing) {
        setCompanionMessages((prev) => {
          if (prev.some((m) => m.id === data.message.id)) {
            return prev.map((m) => (m.id === data.message.id ? { ...m, ...data.message } : m));
          }
          return [...prev, data.message];
        });
        if (!data.message.fromMe) {
          whatsappCompanionService
            .markAsRead(apiUrl, token, data.instanceId, data.message.remoteJid)
            .catch(() => {});
        }
      }

      setCompanionChats((prev) => {
        const idx = prev.findIndex((c) => c.remoteJid === data.message.remoteJid);
        if (idx > -1) {
          const updated = [...prev];
          const existing = updated[idx];
          updated[idx] = {
            ...existing,
            lastMessage: data.message,
            lastMessageTimestamp: Math.max(
              existing.lastMessageTimestamp || 0,
              data.message.timestamp
            ),
            unreadCount: isViewing
              ? 0
              : typeof data.unreadCount === 'number'
                ? data.unreadCount
                : data.isNewMessage !== false && !data.message.fromMe
                  ? (existing.unreadCount || 0) + 1
                  : existing.unreadCount || 0,
          };
          updated.sort((a, b) => (b.lastMessageTimestamp || 0) - (a.lastMessageTimestamp || 0));
          return updated;
        }
        return [
          {
            instanceId: data.instanceId,
            remoteJid: data.message.remoteJid,
            phoneNumber: data.message.senderPhone,
            name: data.message.senderName || data.message.senderPhone,
            unreadCount: isViewing ? 0 : data.message.fromMe ? 0 : 1,
            lastMessage: data.message,
            lastMessageTimestamp: data.message.timestamp,
          },
          ...prev,
        ];
      });
    };

    const handleCompanionStatus = (payload: {
      instanceId: string;
      remoteJid: string;
      messageId: string;
      status: 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
    }) => {
      if (selectedChannelRef.current !== payload.instanceId) return;
      if (selectedCompanionChatRef.current?.remoteJid === payload.remoteJid) {
        setCompanionMessages((prev) =>
          prev.map((m) => (m.id === payload.messageId ? { ...m, status: payload.status } : m))
        );
      }
      setCompanionChats((prev) =>
        prev.map((c) =>
          c.remoteJid === payload.remoteJid && c.lastMessage?.id === payload.messageId
            ? { ...c, lastMessage: { ...c.lastMessage, status: payload.status } }
            : c
        )
      );
    };

    const handleCompanionUpdated = (payload: {
      instanceId: string;
      remoteJid: string;
      message: WhatsAppLiveChatMessageItem;
    }) => {
      if (selectedChannelRef.current !== payload.instanceId) return;
      if (selectedCompanionChatRef.current?.remoteJid === payload.remoteJid) {
        setCompanionMessages((prev) =>
          prev.map((m) => (m.id === payload.message.id ? { ...m, ...payload.message } : m))
        );
      }
      setCompanionChats((prev) =>
        prev.map((c) =>
          c.remoteJid === payload.remoteJid && c.lastMessage?.id === payload.message.id
            ? { ...c, lastMessage: { ...c.lastMessage, ...payload.message } }
            : c
        )
      );
    };

    const handleCompanionDeleted = (payload: {
      instanceId: string;
      remoteJid: string;
      messageId: string;
      forEveryone: boolean;
      message?: WhatsAppLiveChatMessageItem;
      lastMessage?: WhatsAppLiveChatMessageItem;
    }) => {
      if (selectedChannelRef.current !== payload.instanceId) return;
      if (selectedCompanionChatRef.current?.remoteJid === payload.remoteJid) {
        setCompanionMessages((prev) =>
          payload.forEveryone && payload.message
            ? prev.map((m) => (m.id === payload.messageId ? payload.message! : m))
            : prev.filter((m) => m.id !== payload.messageId)
        );
      }
      setCompanionChats((prev) =>
        prev.map((c) => {
          if (c.remoteJid !== payload.remoteJid) return c;
          if (payload.forEveryone && payload.message && c.lastMessage?.id === payload.messageId) {
            return { ...c, lastMessage: payload.message };
          }
          if (!payload.forEveryone && c.lastMessage?.id === payload.messageId) {
            return { ...c, lastMessage: payload.lastMessage };
          }
          return c;
        })
      );
    };

    const handleCompanionChatUpdated = (payload: {
      instanceId: string;
      remoteJid: string;
      unreadCount?: number;
    }) => {
      if (selectedChannelRef.current !== payload.instanceId) return;
      if (typeof payload.unreadCount !== 'number') return;
      setCompanionChats((prev) =>
        prev.map((c) =>
          c.remoteJid === payload.remoteJid ? { ...c, unreadCount: payload.unreadCount! } : c
        )
      );
    };

    const handleHistorySynced = (payload: { instanceId: string }) => {
      if (selectedChannelRef.current === payload.instanceId && apiUrl && token) {
        whatsappCompanionService
          .getRecentChats(apiUrl, token, payload.instanceId)
          .then(setCompanionChats)
          .catch(() => {});
      }
    };

    const handleAiEvent = () => {
      refreshNeedsReviewBadge();
      setTriageRefreshTick((t) => t + 1);
    };

    sock.on('new_whatsapp_message', handleNewOfficialMessage);
    sock.on('whatsapp_message_status', handleOfficialStatusUpdate);
    sock.on('whatsapp_conversation_read', handleOfficialConvRead);
    sock.on('whatsapp:live_message', handleCompanionLiveMessage);
    sock.on('whatsapp:message_status_update', handleCompanionStatus);
    sock.on('whatsapp:message_updated', handleCompanionUpdated);
    sock.on('whatsapp:message_deleted', handleCompanionDeleted);
    sock.on('whatsapp:chat_updated', handleCompanionChatUpdated);
    sock.on('whatsapp:history_synced', handleHistorySynced);
    sock.on('whatsapp:status', loadCompanionChannels);
    sock.on('whatsapp:channels_updated', loadCompanionChannels);
    sock.on('whatsapp:ai_triage_event', handleAiEvent);
    sock.on('whatsapp:ai_triage_updated', handleAiEvent);

    return () => {
      sock.off('connect', joinRoom);
      sock.off('new_whatsapp_message', handleNewOfficialMessage);
      sock.off('whatsapp_message_status', handleOfficialStatusUpdate);
      sock.off('whatsapp_conversation_read', handleOfficialConvRead);
      sock.off('whatsapp:live_message', handleCompanionLiveMessage);
      sock.off('whatsapp:message_status_update', handleCompanionStatus);
      sock.off('whatsapp:message_updated', handleCompanionUpdated);
      sock.off('whatsapp:message_deleted', handleCompanionDeleted);
      sock.off('whatsapp:chat_updated', handleCompanionChatUpdated);
      sock.off('whatsapp:history_synced', handleHistorySynced);
      sock.off('whatsapp:status', loadCompanionChannels);
      sock.off('whatsapp:channels_updated', loadCompanionChannels);
      sock.off('whatsapp:ai_triage_event', handleAiEvent);
      sock.off('whatsapp:ai_triage_updated', handleAiEvent);
    };
  }, [apiUrl, token, hasAnyAccess, loadCompanionChannels, refreshNeedsReviewBadge]);

  if (!hasAnyAccess) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.deniedWrap}>
          <Feather name="shield" size={38} color="#ef4444" />
          <Text style={[styles.deniedTitle, { color: theme.text }]}>Access Restricted</Text>
          <Text style={[styles.deniedSub, { color: theme.textSecondary }]}>
            Missing WhatsApp Desk or AI Triage capabilities on your account.
          </Text>
          <TouchableOpacity
            onPress={() => router.replace('/admin/settings' as any)}
            style={[styles.backBtnPill, { backgroundColor: WA_COLORS.emerald }]}
          >
            <Text style={styles.backBtnPillText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.surface }]}
      edges={['top', 'left', 'right', 'bottom']}
    >
      {/* Top Navigation & View Switcher */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.replace('/admin/settings' as any)}
          style={styles.navBackBtn}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>

        <View style={styles.switcherTrack}>
          {canViewLiveDesk && (
            <TouchableOpacity
              onPress={() => setViewMode('LIVE_DESK')}
              style={[
                styles.switchTab,
                viewMode === 'LIVE_DESK' && {
                  backgroundColor: WA_COLORS.emerald,
                },
              ]}
            >
              <Feather
                name="message-circle"
                size={13}
                color={viewMode === 'LIVE_DESK' ? '#ffffff' : theme.textSecondary}
              />
              <Text
                style={[
                  styles.switchTabText,
                  { color: viewMode === 'LIVE_DESK' ? '#ffffff' : theme.textSecondary },
                ]}
              >
                Live Desk
              </Text>
            </TouchableOpacity>
          )}

          {canViewAiTriage && (
            <TouchableOpacity
              onPress={() => setViewMode('AI_DASHBOARD')}
              style={[
                styles.switchTab,
                viewMode === 'AI_DASHBOARD' && {
                  backgroundColor: WA_COLORS.emerald,
                },
              ]}
            >
              <Feather
                name="zap"
                size={13}
                color={viewMode === 'AI_DASHBOARD' ? '#ffffff' : theme.textSecondary}
              />
              <Text
                style={[
                  styles.switchTabText,
                  { color: viewMode === 'AI_DASHBOARD' ? '#ffffff' : theme.textSecondary },
                ]}
              >
                AI Triage
              </Text>
              {needsReviewCount > 0 && (
                <View style={styles.reviewBadge}>
                  <Text style={styles.reviewBadgeText}>{needsReviewCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1 }}>
        {viewMode === 'LIVE_DESK' && canViewLiveDesk ? (
          <WhatsAppLiveDeskView
            apiUrl={apiUrl}
            token={token}
            canListConversations={canListConversations}
            canViewMessages={canViewMessages}
            canSendMessages={canSendMessages}
            canManageDevices={canManageDevices}
            canManageTemplates={canManageTemplates}
            linkedChannels={linkedChannels}
            onRefreshChannels={loadCompanionChannels}
            onOpenDevicePairing={() => setShowPairingModal(true)}
            onOpenDeliveryLogs={() => setShowLogsModal(true)}
            selectedChannel={selectedChannel}
            onSelectChannel={(chId) => {
              setSelectedChannel(chId);
              setSelectedConv(null);
              setSelectedCompanionChat(null);
            }}
            conversations={conversations}
            setConversations={setConversations}
            selectedConv={selectedConv}
            setSelectedConv={setSelectedConv}
            messages={messages}
            setMessages={setMessages}
            companionChats={companionChats}
            setCompanionChats={setCompanionChats}
            selectedCompanionChat={selectedCompanionChat}
            setSelectedCompanionChat={setSelectedCompanionChat}
            companionMessages={companionMessages}
            setCompanionMessages={setCompanionMessages}
            brokenMediaIds={brokenMediaIds}
            setBrokenMediaIds={setBrokenMediaIds}
            onShowToast={showToast}
          />
        ) : (
          <WhatsAppAiTriageView
            apiUrl={apiUrl}
            token={token}
            canViewTriage={canViewAiTriage}
            canManageTriage={canManageAiTriage}
            onStatsUpdated={setNeedsReviewCount}
            onBackToLiveDesk={canViewLiveDesk ? () => setViewMode('LIVE_DESK') : undefined}
            onShowToast={showToast}
            refreshTrigger={triageRefreshTick}
          />
        )}
      </View>

      {/* Device Pairing QR Modal */}
      <WhatsAppDevicePairingModal
        visible={showPairingModal}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setShowPairingModal(false)}
        onChannelUpdated={loadCompanionChannels}
      />

      {/* Existing Delivery Logs & Meta Health Modal */}
      <AdminWhatsAppDeliveryLogsModal
        visible={showLogsModal}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setShowLogsModal(false)}
      />

      {/* Toast Overlay */}
      {toastMsg && (
        <View style={styles.toastWrap} pointerEvents="none">
          <View style={styles.toastPill}>
            <Feather name="check-circle" size={14} color="#34d399" />
            <Text style={styles.toastText}>{toastMsg}</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  navBackBtn: {
    padding: 6,
    borderRadius: 10,
  },
  switcherTrack: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(100,116,139,0.12)',
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  switchTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: 9,
  },
  switchTabText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  reviewBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 99,
    backgroundColor: '#fef3c7',
  },
  reviewBadgeText: {
    color: '#b45309',
    fontSize: 10,
    fontWeight: '800',
  },
  deniedWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  deniedTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  deniedSub: {
    fontSize: 13,
    textAlign: 'center',
  },
  backBtnPill: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 6,
  },
  backBtnPillText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  toastWrap: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  toastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 99,
    backgroundColor: '#0f172a',
    elevation: 6,
  },
  toastText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '600',
  },
});
