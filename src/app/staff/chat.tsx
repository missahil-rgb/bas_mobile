import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { chatStorageService } from '../../services/chatStorageService';
import {
  ChatConversationRow,
  ActiveChatScreen,
  NewChatModal,
  GroupDetailsModal,
  ProfilePhotoPreviewModal,
  ProfilePhotoPreviewData,
} from '../../components/staff/chat';

type ChatFilterTab = 'CHATS' | 'GROUPS' | 'UNREAD';

export default function StaffChatScreen() {
  const { theme, isDark } = useTheme();
  const { token, user, apiUrl } = useAuth();
  const navigation = useNavigation();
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
  const [previewProfile, setPreviewProfile] = useState<ProfilePhotoPreviewData | null>(null);

  const processedUserId = useRef<string | null>(null);

  // Clear activeChatId when unmounting from the Chat tab so other tabs don't suppress banners
  useEffect(() => {
    return () => {
      setActiveChatId(null);
    };
  }, [setActiveChatId]);

  // Pre-sync conversations messages one by one into local storage file on chat page open
  useEffect(() => {
    if (apiUrl && token && conversations && conversations.length > 0) {
      chatStorageService.syncAllConversationsOneByOne(apiUrl, token, conversations).catch(() => { });
    }
  }, [apiUrl, token, conversations]);

  // Handle URL Param Deep-linking (e.g. from Employee Directory or User Card)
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

  // Handle chatId param if provided
  useEffect(() => {
    if (params.chatId) {
      setActiveChatId(params.chatId);
    }
  }, [params.chatId, setActiveChatId]);

  // Filter conversations based on active tab and search
  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      // Tab filter
      if (activeTab === 'CHATS' && c.type !== 'DIRECT') return false;
      if (activeTab === 'GROUPS' && c.type !== 'GROUP') return false;
      if (activeTab === 'UNREAD' && (c.unreadCount || 0) <= 0) return false;

      // Search filter
      if (!search.trim()) return true;
      const term = search.toLowerCase();

      // Check group or participant names
      if (c.name && c.name.toLowerCase().includes(term)) return true;

      const matchedParticipant = c.participants?.some((p) => {
        const fullName = `${p.firstName || ''} ${p.lastName || ''}`.toLowerCase();
        return fullName.includes(term) || (p.username || '').toLowerCase().includes(term);
      });
      if (matchedParticipant) return true;

      if (c.lastMessage?.content && c.lastMessage.content.toLowerCase().includes(term)) {
        return true;
      }

      return false;
    });
  }, [conversations, activeTab, search]);

  // Statistics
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

  // Calculate theme-accurate tab bar style to ensure it never reverts to default light/white
  const currentTabBarStyle = useMemo(
    () => ({
      backgroundColor: theme.tabBarBg,
      borderTopColor: theme.tabBarBorder,
      borderTopWidth: 1,
      height: Platform.OS === 'ios' ? 88 : 64,
      paddingBottom: Platform.OS === 'ios' ? 28 : 10,
      paddingTop: 8,
      ...Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: isDark ? 0.35 : 0.05,
          shadowRadius: 8,
        },
        android: {
          elevation: 8,
        },
        web: {
          boxShadow: isDark
            ? '0 -2px 10px rgba(0,0,0,0.4)'
            : '0 -2px 10px rgba(0,0,0,0.04)',
        },
      }),
    }),
    [theme.tabBarBg, theme.tabBarBorder, isDark]
  );

  // Automatically hide bottom tab bar when inside an active conversation, restore theme style when closed
  useEffect(() => {
    if (activeChat) {
      navigation.setOptions({
        tabBarStyle: { display: 'none' },
      });
    } else {
      navigation.setOptions({
        tabBarStyle: currentTabBarStyle,
      });
    }

    return () => {
      navigation.setOptions({
        tabBarStyle: currentTabBarStyle,
      });
    };
  }, [activeChat, navigation, currentTabBarStyle]);

  const handleBackFromChat = useCallback(() => {
    setActiveChatId(null);
    fetchConversations();
  }, [setActiveChatId, fetchConversations]);

  const handleRefreshConversations = useCallback(() => {
    fetchConversations();
  }, [fetchConversations]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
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
        <View style={[styles.rootContainer, { backgroundColor: theme.headerBg }]}>
          {/* Top Header Bar */}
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
            <View style={styles.headerTitleRow}>
              <Text style={[styles.pageTitle, { color: theme.text }]}>Messages</Text>
              {stats.unreadTotal > 0 && (
                <View style={styles.totalUnreadBadge}>
                  <Text style={styles.totalUnreadText}>
                    {stats.unreadTotal > 99 ? '99+' : stats.unreadTotal}
                  </Text>
                </View>
              )}
            </View>

            {/* Action button to create new chat or group */}
            <TouchableOpacity
              style={[
                styles.newChatBtn,
                { backgroundColor: Brand.orange },
              ]}
              onPress={() => setIsNewChatOpen(true)}
              activeOpacity={0.7}
            >
              <Feather name="plus" size={19} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {/* Search Input Bar */}
          <View style={[styles.searchWrapper, { backgroundColor: theme.headerBg }]}>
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

          {/* Filter Tabs (Chats / Groups / Unread) */}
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
              onPress={() => setActiveTab('CHATS')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.tabItemText,
                  {
                    color: activeTab === 'CHATS' ? Brand.orange : theme.textSecondary,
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
              onPress={() => setActiveTab('GROUPS')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.tabItemText,
                  {
                    color: activeTab === 'GROUPS' ? Brand.orange : theme.textSecondary,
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
              onPress={() => setActiveTab('UNREAD')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.tabItemText,
                  {
                    color: activeTab === 'UNREAD' ? Brand.orange : theme.textSecondary,
                    fontWeight: activeTab === 'UNREAD' ? '800' : '600',
                  },
                ]}
              >
                Unread
              </Text>
            </TouchableOpacity>
          </View>

          {/* Main Conversation Feed */}
          <View style={[styles.feedContainer, { backgroundColor: theme.background }]}>
            {loading ? (
              <View style={styles.centerLoading}>
                <ActivityIndicator size="large" color={Brand.orange} />
                <Text style={[styles.loadingText, { color: theme.textMuted }]}>
                  Loading conversations...
                </Text>
              </View>
            ) : filteredConversations.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View
                  style={[
                    styles.emptyIconCircle,
                    { backgroundColor: isDark ? '#141414' : '#fff7ed' },
                  ]}
                >
                  <Feather name="message-square" size={34} color={Brand.orange} />
                </View>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  {search ? 'No matches found' : 'No conversations yet'}
                </Text>
                <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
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
            style={styles.fabBtn}
            onPress={() => setIsNewChatOpen(true)}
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
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pageTitle: {
    fontSize: 22,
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
  newChatBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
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
  centerLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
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
    bottom: 22,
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
  },
});
