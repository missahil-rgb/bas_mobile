// Breadcrumb: bas_mobile/src/app/admin/chat.tsx

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  RefreshControl,
  Platform,
  StatusBar,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { SkeletonLoader } from '../../components/common';
import { chatStorageService } from '../../services/chatStorageService';
import { hapticFeedback } from '../../utils/haptics';
import {
  ChatConversationRow,
  ActiveChatScreen,
  NewChatModal,
  GroupDetailsModal,
  ProfilePhotoPreviewModal,
  ProfilePhotoPreviewData,
} from '../../components/staff/chat';

type ChatFilterTab = 'CHATS' | 'GROUPS' | 'UNREAD';

export default function AdminChatScreen() {
  const { theme, isDark } = useTheme();
  const { token, user, apiUrl } = useAuth();
  const { onScroll: onTabBarScroll } = useTabBarScroll();
  const router = useRouter();
  const params = useLocalSearchParams<{ userId?: string; chatId?: string }>();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0
  );

  const {
    conversations,
    loading,
    refreshing,
    activeChatId,
    setActiveChatId,
    fetchConversations,
    startDM,
    createGroup,
    isOtherUserOnline,
  } = useChat();

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<ChatFilterTab>('CHATS');
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [isGroupDetailsOpen, setIsGroupDetailsOpen] = useState(false);
  const [previewProfile, setPreviewProfile] =
    useState<ProfilePhotoPreviewData | null>(null);

  const processedUserId = useRef<string | null>(null);

  // Clear activeChatId when leaving Admin Chat so banners behave accurately
  useEffect(() => {
    return () => {
      setActiveChatId(null);
    };
  }, [setActiveChatId]);

  // Pre-sync conversation messages into local storage on screen open
  useEffect(() => {
    if (apiUrl && token && conversations && conversations.length > 0) {
      chatStorageService
        .syncAllConversationsOneByOne(apiUrl, token, conversations)
        .catch(() => {});
    }
  }, [apiUrl, token, conversations]);

  // Auto-open or start DM when navigated with ?userId=...
  useEffect(() => {
    const targetUserId = params.userId;
    if (!targetUserId || !token || processedUserId.current === targetUserId) {
      return;
    }

    processedUserId.current = targetUserId;

    const resolveChat = async () => {
      try {
        const existing = conversations.find(
          (c) =>
            c.type === 'DIRECT' &&
            c.participants.some((p) => p.userId === targetUserId)
        );

        if (existing) {
          setActiveChatId(existing.id);
        } else {
          await startDM(targetUserId);
        }
      } catch (err) {
        console.warn('Failed to auto-start chat for user:', targetUserId, err);
        processedUserId.current = null;
      }
    };

    resolveChat();
  }, [params.userId, conversations, token, startDM, setActiveChatId]);

  // Handle direct deep-linking with ?chatId=...
  useEffect(() => {
    if (params.chatId) {
      setActiveChatId(params.chatId);
    }
  }, [params.chatId, setActiveChatId]);

  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      if (activeTab === 'CHATS' && c.type !== 'DIRECT') return false;
      if (activeTab === 'GROUPS' && c.type !== 'GROUP') return false;
      if (activeTab === 'UNREAD' && (c.unreadCount || 0) <= 0) return false;

      if (!search.trim()) return true;
      const term = search.toLowerCase();

      if (c.name && c.name.toLowerCase().includes(term)) return true;

      const matchedParticipant = c.participants?.some((p) => {
        const fullName = `${p.firstName || ''} ${p.lastName || ''}`.toLowerCase();
        return (
          fullName.includes(term) ||
          (p.username || '').toLowerCase().includes(term)
        );
      });
      if (matchedParticipant) return true;

      if (
        c.lastMessage?.content &&
        c.lastMessage.content.toLowerCase().includes(term)
      ) {
        return true;
      }

      return false;
    });
  }, [conversations, activeTab, search]);

  const stats = useMemo(() => {
    let unreadTotal = 0;
    let chatsUnread = 0;
    let groupsUnread = 0;

    conversations.forEach((c) => {
      const count = c.unreadCount || 0;
      if (count > 0) {
        unreadTotal += count;
        if (c.type === 'DIRECT') chatsUnread += count;
        if (c.type === 'GROUP') groupsUnread += count;
      }
    });

    return { unreadTotal, chatsUnread, groupsUnread };
  }, [conversations]);

  const activeChat = useMemo(
    () => conversations.find((c) => c.id === activeChatId) || null,
    [conversations, activeChatId]
  );

  const handleBackFromList = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin');
    }
  }, [router]);

  // Hardware BackHandler for conversation list & modals (ActiveChatScreen handles its own when open)
  useEffect(() => {
    if (Platform.OS === 'web' || activeChat) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (previewProfile) {
        setPreviewProfile(null);
        return true;
      }
      if (isNewChatOpen) {
        setIsNewChatOpen(false);
        return true;
      }
      handleBackFromList();
      return true;
    });
    return () => sub.remove();
  }, [activeChat, previewProfile, isNewChatOpen, handleBackFromList]);

  const handleBackFromChat = useCallback(() => {
    setActiveChatId(null);
    fetchConversations();
  }, [setActiveChatId, fetchConversations]);

  const handleRefreshConversations = useCallback(() => {
    fetchConversations();
  }, [fetchConversations]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {activeChat && token ? (
        <View style={{ flex: 1, backgroundColor: theme.background }}>
          <ActiveChatScreen
            key={activeChat.id}
            conversation={activeChat}
            currentUserId={user?.id || user?.userId}
            apiUrl={apiUrl}
            token={token}
            isOnline={isOtherUserOnline(activeChat)}
            onBack={handleBackFromChat}
            onOpenDetails={() => setIsGroupDetailsOpen(true)}
            onRefreshConversations={handleRefreshConversations}
          />

          {activeChat.type === 'GROUP' && (
            <GroupDetailsModal
              visible={isGroupDetailsOpen}
              conversationId={activeChat.id}
              apiUrl={apiUrl}
              token={token}
              currentUserId={user?.id || user?.userId}
              onClose={() => setIsGroupDetailsOpen(false)}
              onLeftGroup={() => {
                setActiveChatId(null);
                fetchConversations();
              }}
            />
          )}
        </View>
      ) : (
        <View
          style={[styles.rootContainer, { backgroundColor: theme.headerBg }]}
        >
          {/* Top Header Bar with Back button & Unread badge */}
          <View
            style={[
              styles.headerBar,
              {
                backgroundColor: theme.headerBg,
                borderBottomColor: theme.headerBorder,
                paddingTop: topInset > 0 ? topInset + 6 : 14,
              },
            ]}
          >
            <View style={styles.headerLeftGroup}>
              <TouchableOpacity
                onPress={handleBackFromList}
                style={[
                  styles.backIconBtn,
                  { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                ]}
                activeOpacity={0.7}
                accessibilityLabel="Go back"
              >
                <Feather name="chevron-left" size={20} color={theme.text} />
              </TouchableOpacity>

              <View style={styles.headerTitleRow}>
                <Text style={[styles.pageTitle, { color: theme.text }]}>
                  Messages
                </Text>
                {stats.unreadTotal > 0 && (
                  <View style={styles.totalUnreadBadge}>
                    <Text style={styles.totalUnreadText}>
                      {stats.unreadTotal > 99 ? '99+' : stats.unreadTotal}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.refreshBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                fetchConversations(true);
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Refresh messages"
            >
              <Feather
                name="refresh-cw"
                size={16}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {/* Search Input Bar */}
          <View
            style={[styles.searchWrapper, { backgroundColor: theme.headerBg }]}
          >
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: theme.inputBg,
                  borderColor: theme.border,
                },
              ]}
            >
              <Feather name="search" size={16} color={theme.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: theme.text }]}
                placeholder="Search conversations, members..."
                placeholderTextColor={theme.textMuted}
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Feather name="x" size={16} color={theme.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Filter Tabs (Direct Chats / Groups / Unread) */}
          <View
            style={[
              styles.tabsRow,
              {
                backgroundColor: theme.headerBg,
                borderBottomColor: theme.headerBorder,
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.tabItem,
                activeTab === 'CHATS' && [
                  styles.tabItemActive,
                  { borderBottomColor: Brand.orange },
                ],
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setActiveTab('CHATS');
              }}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.tabItemText,
                  {
                    color:
                      activeTab === 'CHATS' ? Brand.orange : theme.textSecondary,
                    fontWeight: activeTab === 'CHATS' ? '800' : '600',
                  },
                ]}
              >
                Direct Chats
              </Text>
              {stats.chatsUnread > 0 && (
                <View style={styles.tabDotBadge}>
                  <Text style={styles.tabDotText}>{stats.chatsUnread}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabItem,
                activeTab === 'GROUPS' && [
                  styles.tabItemActive,
                  { borderBottomColor: Brand.orange },
                ],
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setActiveTab('GROUPS');
              }}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.tabItemText,
                  {
                    color:
                      activeTab === 'GROUPS'
                        ? Brand.orange
                        : theme.textSecondary,
                    fontWeight: activeTab === 'GROUPS' ? '800' : '600',
                  },
                ]}
              >
                Groups
              </Text>
              {stats.groupsUnread > 0 && (
                <View style={styles.tabDotBadge}>
                  <Text style={styles.tabDotText}>{stats.groupsUnread}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabItem,
                activeTab === 'UNREAD' && [
                  styles.tabItemActive,
                  { borderBottomColor: Brand.orange },
                ],
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setActiveTab('UNREAD');
              }}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.tabItemText,
                  {
                    color:
                      activeTab === 'UNREAD'
                        ? Brand.orange
                        : theme.textSecondary,
                    fontWeight: activeTab === 'UNREAD' ? '800' : '600',
                  },
                ]}
              >
                Unread
              </Text>
            </TouchableOpacity>
          </View>

          {/* Main Conversation Feed */}
          <View
            style={[styles.feedContainer, { backgroundColor: theme.background }]}
          >
            {loading ? (
              <SkeletonLoader type="chat" />
            ) : filteredConversations.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View
                  style={[
                    styles.emptyIconCircle,
                    { backgroundColor: isDark ? '#141414' : '#fff7ed' },
                  ]}
                >
                  <Feather
                    name="message-square"
                    size={34}
                    color={Brand.orange}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  {search ? 'No matches found' : 'No conversations yet'}
                </Text>
                <Text
                  style={[styles.emptySubtitle, { color: theme.textSecondary }]}
                >
                  {search
                    ? 'Try a different search keyword'
                    : 'Start a direct chat with your team or create a project group'}
                </Text>
                <TouchableOpacity
                  style={styles.emptyActionBtn}
                  onPress={() => setIsNewChatOpen(true)}
                  activeOpacity={0.7}
                >
                  <Feather name="plus" size={16} color="#ffffff" />
                  <Text style={styles.emptyActionBtnText}>Start New Chat</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={filteredConversations}
                keyExtractor={(item) => item.id}
                onScroll={onTabBarScroll}
                scrollEventThrottle={16}
                contentContainerStyle={{
                  paddingBottom: Math.max(insets.bottom, 16) + 84,
                }}
                renderItem={({ item }) => (
                  <ChatConversationRow
                    conversation={item}
                    currentUserId={user?.id || user?.userId}
                    isOnline={isOtherUserOnline(item)}
                    onPress={() => setActiveChatId(item.id)}
                    onAvatarPress={(data) => setPreviewProfile(data)}
                    apiUrl={apiUrl}
                  />
                )}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={() => fetchConversations(true)}
                    tintColor={Brand.orange}
                    colors={[Brand.orange]}
                  />
                }
              />
            )}
          </View>

          {/* Floating Action Button (FAB) */}
          <TouchableOpacity
            style={[
              styles.fabBtn,
              { bottom: Math.max(insets.bottom, 16) + 18 },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              setIsNewChatOpen(true);
            }}
            activeOpacity={0.85}
          >
            <Feather name="edit" size={20} color="#ffffff" />
          </TouchableOpacity>
        </View>
      )}

      {/* New Chat Modal */}
      {token && (
        <NewChatModal
          visible={isNewChatOpen}
          onClose={() => setIsNewChatOpen(false)}
          onStartDM={async (targetUserId) => {
            await startDM(targetUserId);
          }}
          onCreateGroup={async (name, desc, participants) => {
            await createGroup(name, desc, participants);
          }}
          apiUrl={apiUrl}
          token={token}
          currentUserId={user?.id || user?.userId}
        />
      )}

      {/* WhatsApp-style Profile Photo Preview Popup */}
      <ProfilePhotoPreviewModal
        visible={Boolean(previewProfile)}
        data={previewProfile}
        onClose={() => setPreviewProfile(null)}
        onOpenChat={(conversationId) => {
          setPreviewProfile(null);
          setActiveChatId(conversationId);
        }}
        onOpenInfo={(data) => {
          setPreviewProfile(null);
          setActiveChatId(data.conversationId);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    minHeight: 56,
  },
  headerLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  totalUnreadBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: Brand.orange,
  },
  totalUnreadText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  refreshBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrapper: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    marginRight: 22,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    gap: 6,
  },
  tabItemActive: {
    borderBottomWidth: 2,
  },
  tabItemText: {
    fontSize: 13,
  },
  tabDotBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
    backgroundColor: Brand.orange,
  },
  tabDotText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
  feedContainer: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 18,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 6,
  },
  emptyActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  fabBtn: {
    position: 'absolute',
    right: 20,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 99,
  },
});

