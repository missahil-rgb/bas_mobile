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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { SkeletonLoader } from '../../components/common';
import { chatService } from '../../services/chatService';
import { chatStorageService } from '../../services/chatStorageService';
import { hapticFeedback } from '../../utils/haptics';
import {
  ChatConversationRow,
  type ConversationRoleLabel,
  ActiveChatScreen,
  NewChatModal,
  GroupDetailsModal,
  ProfilePhotoPreviewModal,
  ProfilePhotoPreviewData,
} from '../../components/staff/chat';

type ChatFilterTab = 'CHATS' | 'GROUPS';

export default function AdminChatScreen() {
  const { theme, isDark } = useTheme();
  const { token, user, apiUrl, portal } = useAuth();
  const { onScroll: onTabBarScroll, resetTabBar } = useTabBarScroll();
  const navigation = useNavigation();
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
  const [userRolesById, setUserRolesById] = useState<
    Record<string, ConversationRoleLabel>
  >({});

  const processedUserId = useRef<string | null>(null);

  // Resolve participant roles (Admin / Client / Employee) from existing chat directory
  useEffect(() => {
    if (!apiUrl || !token) return;
    let active = true;
    chatService
      .getDirectory(apiUrl, token)
      .then((directory) => {
        if (!active || !Array.isArray(directory)) return;
        const map: Record<string, ConversationRoleLabel> = {};
        for (const u of directory) {
          if (!u?.id) continue;
          const roles = Array.isArray(u.roles) ? u.roles : [];
          const firstRole = roles[0];
          const roleStr = (
            typeof firstRole === 'string'
              ? firstRole
              : firstRole?.name || ''
          ).toUpperCase();
          if (u.client || roleStr.includes('CLIENT')) {
            map[String(u.id)] = 'Client';
          } else if (roleStr.includes('ADMIN')) {
            map[String(u.id)] = 'Admin';
          } else {
            map[String(u.id)] = 'Employee';
          }
        }
        setUserRolesById(map);
      })
      .catch(() => {
        // Optional enrichment only; silently ignore if unavailable
      });
    return () => {
      active = false;
    };
  }, [apiUrl, token]);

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
        .catch(() => { });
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

  const activeChat = useMemo(
    () => conversations.find((c) => c.id === activeChatId) || null,
    [conversations, activeChatId]
  );

  // Hide Liquid Glass tab bar when inside a conversation so it never covers the composer/keyboard
  useEffect(() => {
    if (activeChat) {
      navigation.setOptions({
        tabBarStyle: { display: 'none' },
      });
    } else {
      navigation.setOptions({
        tabBarStyle: undefined,
      });
      resetTabBar();
    }

    return () => {
      navigation.setOptions({
        tabBarStyle: undefined,
      });
    };
  }, [activeChat, navigation, resetTabBar]);

  const handleBackFromList = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace((portal === 'client' ? '/client' : '/admin') as any);
    }
  }, [router, portal]);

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
        <SafeAreaView
          edges={['top']}
          style={[
            styles.rootContainer,
            { backgroundColor: isDark ? theme.headerBg : '#FFFFFF' },
          ]}
        >
          {/* Native Header Row */}
          <View
            style={[
              styles.headerBar,
              {
                backgroundColor: isDark ? theme.headerBg : '#FFFFFF',
                paddingTop:
                  topInset > insets.top ? Math.max(0, topInset - insets.top) + 6 : 8,
              },
            ]}
          >
            <TouchableOpacity
              onPress={handleBackFromList}
              style={[
                styles.backIconBtn,
                {
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  borderWidth: 1,
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
              activeOpacity={0.78}
              accessibilityLabel="Go back"
            >
              <Feather
                name="arrow-left"
                size={18}
                color={theme.text}
              />
            </TouchableOpacity>

            <Text
              style={[
                styles.pageTitle,
                { color: isDark ? theme.text : '#0F172A' },
              ]}
            >
              Chats
            </Text>
          </View>

          {/* Rounded Search Input Bar */}
          <View
            style={[
              styles.searchWrapper,
              { backgroundColor: isDark ? theme.headerBg : '#FFFFFF' },
            ]}
          >
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: isDark ? theme.inputBg : '#F3F4F6',
                },
              ]}
            >
              <Feather
                name="search"
                size={16}
                color={isDark ? theme.textMuted : '#9CA3AF'}
              />
              <TextInput
                style={[
                  styles.searchInput,
                  { color: isDark ? theme.text : '#0F172A' },
                ]}
                placeholder="Search conversations, members..."
                placeholderTextColor={isDark ? theme.textMuted : '#9CA3AF'}
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearch('')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityLabel="Clear search"
                >
                  <Feather
                    name="x"
                    size={16}
                    color={isDark ? theme.textMuted : '#9CA3AF'}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Filter Pills (Direct Chats / Groups) */}
          <View
            style={[
              styles.tabsRow,
              {
                backgroundColor: isDark ? theme.headerBg : '#FFFFFF',
                borderBottomColor: isDark ? theme.headerBorder : '#F1F5F9',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.pillChip,
                activeTab === 'CHATS'
                  ? {
                      backgroundColor: isDark
                        ? primaryAlpha(0.16)
                        : Brand.orangeBg,
                      borderColor: isDark
                        ? 'rgba(251, 146, 60, 0.45)'
                        : '#FED7AA',
                    }
                  : {
                      backgroundColor: isDark ? '#1a1a1a' : '#F3F4F6',
                      borderColor: 'transparent',
                    },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setActiveTab('CHATS');
              }}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.pillChipText,
                  {
                    color:
                      activeTab === 'CHATS'
                        ? isDark
                          ? Brand.lightOrange
                          : Brand.darkOrange
                        : isDark
                          ? theme.textSecondary
                          : '#4B5563',
                    fontWeight: activeTab === 'CHATS' ? '700' : '600',
                  },
                ]}
                maxFontSizeMultiplier={1.2}
              >
                Direct Chats
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.pillChip,
                activeTab === 'GROUPS'
                  ? {
                      backgroundColor: isDark
                        ? primaryAlpha(0.16)
                        : Brand.orangeBg,
                      borderColor: isDark
                        ? 'rgba(251, 146, 60, 0.45)'
                        : '#FED7AA',
                    }
                  : {
                      backgroundColor: isDark ? '#1a1a1a' : '#F3F4F6',
                      borderColor: 'transparent',
                    },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setActiveTab('GROUPS');
              }}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.pillChipText,
                  {
                    color:
                      activeTab === 'GROUPS'
                        ? isDark
                          ? Brand.lightOrange
                          : Brand.darkOrange
                        : isDark
                          ? theme.textSecondary
                          : '#4B5563',
                    fontWeight: activeTab === 'GROUPS' ? '700' : '600',
                  },
                ]}
                maxFontSizeMultiplier={1.2}
              >
                Groups
              </Text>
            </TouchableOpacity>
          </View>

          {/* Main Conversation Feed */}
          <View
            style={[
              styles.feedContainer,
              { backgroundColor: isDark ? theme.background : '#FFFFFF' },
            ]}
          >
            {loading ? (
              <SkeletonLoader type="chat" />
            ) : filteredConversations.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View
                  style={[
                    styles.emptyIconCircle,
                    { backgroundColor: isDark ? '#141414' : Brand.orangeBg },
                  ]}
                >
                  <Feather
                    name="message-square"
                    size={34}
                    color={Brand.orange}
                  />
                </View>
                <Text
                  style={[
                    styles.emptyTitle,
                    { color: isDark ? theme.text : '#0F172A' },
                  ]}
                >
                  {search ? 'No matches found' : 'No conversations yet'}
                </Text>
                <Text
                  style={[
                    styles.emptySubtitle,
                    { color: isDark ? theme.textSecondary : '#64748B' },
                  ]}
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
                style={{
                  flex: 1,
                  backgroundColor: isDark ? theme.background : '#FFFFFF',
                }}
                contentContainerStyle={{
                  paddingTop: 2,
                  paddingBottom: 140 + insets.bottom,
                }}
                renderItem={({ item, index }) => {
                  const myId = user?.id || user?.userId;
                  const otherParticipant =
                    item.type === 'DIRECT'
                      ? item.participants?.find(
                          (p) => String(p.userId) !== String(myId)
                        )
                      : undefined;
                  const roleLabel = otherParticipant?.userId
                    ? userRolesById[String(otherParticipant.userId)]
                    : undefined;

                  return (
                    <ChatConversationRow
                      conversation={item}
                      currentUserId={myId}
                      isOnline={isOtherUserOnline(item)}
                      roleLabel={roleLabel}
                      rowIndex={index}
                      onPress={() => setActiveChatId(item.id)}
                      onAvatarPress={(data) => setPreviewProfile(data)}
                      apiUrl={apiUrl}
                    />
                  );
                }}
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
              { bottom: Math.max(insets.bottom, 16) + 84 },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              setIsNewChatOpen(true);
            }}
            activeOpacity={0.85}
          >
            <Feather name="edit" size={20} color="#ffffff" />
          </TouchableOpacity>
        </SafeAreaView>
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
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  backIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
    includeFontPadding: false,
  },
  searchWrapper: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  pillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 6,
  },
  pillChipText: {
    fontSize: 13,
    includeFontPadding: false,
    textAlignVertical: 'center',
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

