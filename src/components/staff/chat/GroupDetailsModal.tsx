import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { chatService, GroupDetails } from '../../../services/chatService';
import { buildFileUrl } from '../../../utils/fileHelper';

interface GroupDetailsModalProps {
  visible: boolean;
  conversationId: string;
  apiUrl: string;
  token: string;
  currentUserId?: string;
  onClose: () => void;
  onLeftGroup: () => void;
}

export const GroupDetailsModal: React.FC<GroupDetailsModalProps> = ({
  visible,
  conversationId,
  apiUrl,
  token,
  currentUserId,
  onClose,
  onLeftGroup,
}) => {
  const { theme, isDark } = useTheme();

  const [details, setDetails] = useState<GroupDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (visible && conversationId) {
      fetchDetails();
    }
  }, [visible, conversationId]);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const data = await chatService.getGroupDetails(apiUrl, token, conversationId);
      setDetails(data);
    } catch (e) {
      console.warn('Error fetching group details:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveGroup = () => {
    Alert.alert(
      'Leave Group',
      'Are you sure you want to leave this group conversation?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            setLeaving(true);
            try {
              await chatService.leaveGroup(apiUrl, token, conversationId);
              onClose();
              onLeftGroup();
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Failed to leave group.');
            } finally {
              setLeaving(false);
            }
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.background }]}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: theme.headerBg,
              borderBottomColor: theme.headerBorder,
            },
          ]}
        >
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Group Info
          </Text>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Feather name="x" size={22} color={theme.text} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.centerLoading}>
            <ActivityIndicator size="large" color={Brand.orange} />
            <Text style={[styles.loadingText, { color: theme.textMuted }]}>
              Loading group info...
            </Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            {/* Group Banner */}
            <View
              style={[
                styles.groupBannerCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                },
              ]}
            >
              <View style={[styles.groupIconBox, { backgroundColor: Brand.orange }]}>
                <Feather name="users" size={32} color="#ffffff" />
              </View>

              <Text style={[styles.groupName, { color: theme.text }]}>
                {details?.name || 'Group Conversation'}
              </Text>

              {details?.description ? (
                <Text
                  style={[styles.groupDescription, { color: theme.textSecondary }]}
                >
                  {details.description}
                </Text>
              ) : null}

              <Text style={[styles.groupMeta, { color: theme.textMuted }]}>
                {details?.participants?.length || 0} participants
              </Text>
            </View>

            {/* Participants list */}
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
              PARTICIPANTS
            </Text>

            <View
              style={[
                styles.participantsCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                },
              ]}
            >
              {details?.participants?.map((p, idx) => {
                const name = p.firstName
                  ? `${p.firstName} ${p.lastName || ''}`.trim()
                  : p.username || 'Member';
                const initial = (name[0] || 'U').toUpperCase();
                const avatarUrl = p.profilePicture
                  ? buildFileUrl(p.profilePicture, apiUrl)
                  : null;
                const isMe = p.userId === currentUserId;

                return (
                  <View
                    key={p.userId || idx}
                    style={[
                      styles.participantRow,
                      idx < (details?.participants?.length || 0) - 1 && [
                        styles.participantDivider,
                        { borderBottomColor: theme.cardBorder },
                      ],
                    ]}
                  >
                    {/* Avatar */}
                    <View style={styles.participantAvatarWrap}>
                      {avatarUrl ? (
                        <Image
                          source={{ uri: avatarUrl }}
                          style={styles.participantAvatarImg}
                        />
                      ) : (
                        <View
                          style={[
                            styles.participantAvatarBox,
                            { backgroundColor: Brand.orange },
                          ]}
                        >
                          <Text style={styles.participantAvatarInitial}>
                            {initial}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.participantInfo}>
                      <Text
                        style={[styles.participantName, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {name} {isMe ? '(You)' : ''}
                      </Text>
                      <Text
                        style={[
                          styles.participantHandle,
                          { color: theme.textSecondary },
                        ]}
                      >
                        @{p.username || 'user'}
                      </Text>
                    </View>

                    {p.isAdmin && (
                      <View style={styles.adminBadge}>
                        <Text style={styles.adminBadgeText}>ADMIN</Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>

            {/* Leave Group Action */}
            <TouchableOpacity
              style={styles.leaveBtn}
              onPress={handleLeaveGroup}
              disabled={leaving}
              activeOpacity={0.7}
            >
              {leaving ? (
                <ActivityIndicator size="small" color="#ef4444" />
              ) : (
                <>
                  <Feather name="log-out" size={16} color="#ef4444" />
                  <Text style={styles.leaveBtnText}>Leave Group</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 4,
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
  content: {
    padding: 16,
  },
  groupBannerCard: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 20,
  },
  groupIconBox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  groupName: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center',
  },
  groupDescription: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 8,
  },
  groupMeta: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginLeft: 4,
  },
  participantsCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 24,
  },
  participantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  participantDivider: {
    borderBottomWidth: 1,
  },
  participantAvatarWrap: {
    marginRight: 12,
  },
  participantAvatarImg: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  participantAvatarBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  participantAvatarInitial: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  participantInfo: {
    flex: 1,
  },
  participantName: {
    fontSize: 14,
    fontWeight: '700',
  },
  participantHandle: {
    fontSize: 11,
    marginTop: 1,
  },
  adminBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(239,68,68,0.15)',
  },
  adminBadgeText: {
    color: '#ef4444',
    fontSize: 9,
    fontWeight: '800',
  },
  leaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(239,68,68,0.1)',
    gap: 8,
  },
  leaveBtnText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '800',
  },
});
