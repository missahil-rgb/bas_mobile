import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { chatService } from '../../../services/chatService';
import { buildFileUrl } from '../../../utils/fileHelper';

interface NewChatModalProps {
  visible: boolean;
  onClose: () => void;
  onStartDM: (userId: string) => Promise<void>;
  onCreateGroup: (name: string, description: string, participants: string[]) => Promise<void>;
  apiUrl: string;
  token: string;
  currentUserId?: string;
}

type TabMode = 'DM' | 'GROUP';
type RoleFilter = 'ALL' | 'STAFF' | 'ADMIN' | 'CLIENT';

export const NewChatModal: React.FC<NewChatModalProps> = ({
  visible,
  onClose,
  onStartDM,
  onCreateGroup,
  apiUrl,
  token,
  currentUserId,
}) => {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const containerTopPadding =
    Platform.OS === 'ios'
      ? 6
      : Math.max(insets.top, StatusBar.currentHeight || 24, 12);

  const [mode, setMode] = useState<TabMode>('DM');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  // Group creation fields
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (visible) {
      fetchDirectory();
      setSearch('');
      setSelectedUserIds([]);
      setGroupName('');
      setGroupDescription('');
      setRoleFilter('ALL');
      setMode('DM');
    }
  }, [visible]);

  const fetchDirectory = async () => {
    setLoading(true);
    try {
      const data = await chatService.getDirectory(apiUrl, token);
      setUsers(Array.isArray(data) ? data : []);
    } catch (e) {
      console.warn('Error fetching directory:', e);
    } finally {
      setLoading(false);
    }
  };

  const getUserName = (u: any) => {
    if (u.client?.companyName) return u.client.contactPersonName || u.client.companyName;
    if (u.employee?.firstName) return `${u.employee.firstName} ${u.employee.lastName || ''}`.trim();
    return u.username || 'User';
  };

  const getUserRole = (u: any): string => {
    const roles = Array.isArray(u.roles) ? u.roles : [];
    if (roles.length === 0) return 'STAFF';
    const first = roles[0];
    return (typeof first === 'string' ? first : first.name || 'STAFF').toUpperCase();
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (u.id === currentUserId) return false;

      const name = getUserName(u).toLowerCase();
      const uname = (u.username || '').toLowerCase();
      const term = search.toLowerCase();
      const role = getUserRole(u);

      const matchesSearch = name.includes(term) || uname.includes(term) || role.toLowerCase().includes(term);
      if (!matchesSearch) return false;

      if (roleFilter === 'ALL') return true;
      if (roleFilter === 'STAFF') return role.includes('STAFF') || role.includes('EMPLOYEE');
      if (roleFilter === 'ADMIN') return role.includes('ADMIN');
      if (roleFilter === 'CLIENT') return role.includes('CLIENT');

      return true;
    });
  }, [users, currentUserId, search, roleFilter]);

  const toggleSelectUser = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((uid) => uid !== id) : [...prev, id]
    );
  };

  const handleCreateGroupPress = async () => {
    if (!groupName.trim()) {
      Alert.alert('Validation Error', 'Please enter a group name.');
      return;
    }
    if (selectedUserIds.length === 0) {
      Alert.alert('Validation Error', 'Please select at least one participant.');
      return;
    }

    setCreating(true);
    try {
      await onCreateGroup(groupName.trim(), groupDescription.trim(), selectedUserIds);
      onClose();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to create group.');
    } finally {
      setCreating(false);
    }
  };

  const renderUserItem = ({ item }: { item: any }) => {
    const name = getUserName(item);
    const role = getUserRole(item);
    const initial = (name[0] || 'U').toUpperCase();
    const avatarUrl = item.employee?.profilePicture || item.profilePicture
      ? buildFileUrl(item.employee?.profilePicture || item.profilePicture, apiUrl)
      : null;

    const isSelected = selectedUserIds.includes(item.id);

    return (
      <TouchableOpacity
        style={[
          styles.userRow,
          {
            backgroundColor: theme.card,
            borderBottomColor: theme.cardBorder,
          },
        ]}
        activeOpacity={0.7}
        onPress={() => {
          if (mode === 'DM') {
            onStartDM(item.id);
            onClose();
          } else {
            toggleSelectUser(item.id);
          }
        }}
      >
        {/* Avatar */}
        <View style={styles.userAvatarWrap}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.userAvatarImg} />
          ) : (
            <View style={[styles.userAvatarBox, { backgroundColor: Brand.orange }]}>
              <Text style={styles.userAvatarInitial}>{initial}</Text>
            </View>
          )}
        </View>

        {/* Info */}
        <View style={styles.userInfoWrap}>
          <Text style={[styles.userName, { color: theme.text }]} numberOfLines={1}>
            {name}
          </Text>
          <Text style={[styles.userHandle, { color: theme.textSecondary }]} numberOfLines={1}>
            @{item.username || 'user'} • {item.employee?.designation || role}
          </Text>
        </View>

        {/* Role badge or Checkbox */}
        {mode === 'DM' ? (
          <View
            style={[
              styles.roleBadge,
              {
                backgroundColor: role.includes('ADMIN')
                  ? isDark
                    ? 'rgba(239,68,68,0.2)'
                    : '#fee2e2'
                  : role.includes('CLIENT')
                    ? isDark
                      ? 'rgba(79,70,229,0.2)'
                      : '#e0e7ff'
                    : isDark
                      ? primaryAlpha(0.2)
                      : Brand.orangeBorder,
              },
            ]}
          >
            <Text
              style={[
                styles.roleBadgeText,
                {
                  color: role.includes('ADMIN')
                    ? '#ef4444'
                    : role.includes('CLIENT')
                      ? '#6366f1'
                      : Brand.orange,
                },
              ]}
            >
              {role}
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.checkbox,
              {
                borderColor: isSelected ? Brand.orange : theme.border,
                backgroundColor: isSelected ? Brand.orange : 'transparent',
              },
            ]}
          >
            {isSelected && <Feather name="check" size={14} color="#ffffff" />}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[
          styles.safeArea,
          {
            backgroundColor: theme.background,
            paddingTop: containerTopPadding,
            paddingBottom: Math.max(insets.bottom, 10),
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Modal Top Header */}
        <View
          style={[
            styles.modalHeader,
            {
              backgroundColor: theme.headerBg,
              borderBottomColor: theme.headerBorder,
            },
          ]}
        >
          <Text
            style={[styles.modalTitle, { color: theme.text }]}
            numberOfLines={1}
          >
            {mode === 'DM' ? 'New Message' : 'Create New Group'}
          </Text>
          <TouchableOpacity
            style={[
              styles.closeBtn,
              { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
            ]}
            onPress={onClose}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel="Close"
          >
            <Feather name="x" size={20} color={theme.text} />
          </TouchableOpacity>
        </View>

        {/* Mode Tabs */}
        <View
          style={[
            styles.tabsRow,
            {
              backgroundColor: isDark ? '#141414' : '#f1f5f9',
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.tabBtn,
              mode === 'DM' && [
                styles.tabBtnActive,
                { backgroundColor: theme.card },
              ],
            ]}
            onPress={() => setMode('DM')}
            activeOpacity={0.7}
          >
            <Feather
              name="user"
              size={15}
              color={mode === 'DM' ? Brand.orange : theme.textMuted}
            />
            <Text
              style={[
                styles.tabBtnText,
                {
                  color: mode === 'DM' ? theme.text : theme.textMuted,
                  fontWeight: mode === 'DM' ? '800' : '600',
                },
              ]}
            >
              Direct Message
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabBtn,
              mode === 'GROUP' && [
                styles.tabBtnActive,
                { backgroundColor: theme.card },
              ],
            ]}
            onPress={() => setMode('GROUP')}
            activeOpacity={0.7}
          >
            <Feather
              name="users"
              size={15}
              color={mode === 'GROUP' ? Brand.orange : theme.textMuted}
            />
            <Text
              style={[
                styles.tabBtnText,
                {
                  color: mode === 'GROUP' ? theme.text : theme.textMuted,
                  fontWeight: mode === 'GROUP' ? '800' : '600',
                },
              ]}
            >
              New Group
            </Text>
          </TouchableOpacity>
        </View>

        {/* Group Info Input Fields */}
        {mode === 'GROUP' && (
          <View
            style={[
              styles.groupFieldsCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <TextInput
              style={[
                styles.inputField,
                {
                  backgroundColor: theme.inputBg,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="Group Name (e.g. GST Audit Team)*"
              placeholderTextColor={theme.textMuted}
              value={groupName}
              onChangeText={setGroupName}
            />
            <TextInput
              style={[
                styles.inputField,
                {
                  backgroundColor: theme.inputBg,
                  color: theme.text,
                  borderColor: theme.border,
                  marginTop: 8,
                },
              ]}
              placeholder="Description (Optional)"
              placeholderTextColor={theme.textMuted}
              value={groupDescription}
              onChangeText={setGroupDescription}
            />
          </View>
        )}

        {/* Search Bar */}
        <View style={styles.searchWrapper}>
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
              placeholder="Search by name, role, username..."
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

        {/* Role Filter Pills */}
        <View style={styles.pillsRow}>
          {(['ALL', 'STAFF', 'ADMIN', 'CLIENT'] as RoleFilter[]).map((rf) => (
            <TouchableOpacity
              key={rf}
              style={[
                styles.pillBtn,
                roleFilter === rf
                  ? { backgroundColor: Brand.orange, borderColor: Brand.orange }
                  : {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: theme.border,
                  },
              ]}
              onPress={() => setRoleFilter(rf)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.pillText,
                  {
                    color: roleFilter === rf ? '#ffffff' : theme.textSecondary,
                    fontWeight: roleFilter === rf ? '800' : '600',
                  },
                ]}
              >
                {rf}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Users List */}
        {loading ? (
          <View style={styles.centerLoading}>
            <ActivityIndicator size="large" color={Brand.orange} />
            <Text style={[styles.loadingText, { color: theme.textMuted }]}>
              Loading directory...
            </Text>
          </View>
        ) : filteredUsers.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Feather name="users" size={32} color={theme.textMuted} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No users found matching your criteria
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredUsers}
            keyExtractor={(item) => item.id}
            renderItem={renderUserItem}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
          />
        )}

        {/* Group Submit Button Bar */}
        {mode === 'GROUP' && (
          <View
            style={[
              styles.groupSubmitBar,
              {
                backgroundColor: theme.card,
                borderTopColor: theme.cardBorder,
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.createGroupBtn,
                {
                  backgroundColor:
                    groupName.trim() && selectedUserIds.length > 0
                      ? Brand.orange
                      : isDark
                        ? '#262626'
                        : '#cbd5e1',
                },
              ]}
              disabled={!groupName.trim() || selectedUserIds.length === 0 || creating}
              onPress={handleCreateGroupPress}
              activeOpacity={0.7}
            >
              {creating ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.createGroupBtnText}>
                  Create Group ({selectedUserIds.length} Selected)
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    marginRight: 12,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
  },
  tabBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabBtnText: {
    fontSize: 13,
  },
  groupFieldsCard: {
    marginHorizontal: 16,
    marginTop: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  inputField: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  searchWrapper: {
    paddingHorizontal: 16,
    marginTop: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  pillBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 11,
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
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
  listContent: {
    paddingBottom: 20,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  userAvatarWrap: {
    marginRight: 12,
  },
  userAvatarImg: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  userAvatarBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarInitial: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  userInfoWrap: {
    flex: 1,
    minWidth: 0,
    marginRight: 10,
  },
  userName: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  userHandle: {
    fontSize: 11,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  roleBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupSubmitBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  createGroupBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createGroupBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
});
