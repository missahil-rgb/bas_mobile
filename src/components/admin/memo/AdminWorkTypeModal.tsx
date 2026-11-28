// Breadcrumb: bas_mobile/src/components/admin/memo/AdminWorkTypeModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import { AdminWorkTypeOption, adminMemoService } from './adminMemoService';

export interface AdminWorkTypeModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  initialWorkTypes: AdminWorkTypeOption[];
  onChanged: () => void;
}

export const AdminWorkTypeModal: React.FC<AdminWorkTypeModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  initialWorkTypes,
  onChanged,
}) => {
  const { isDark } = useTheme();
  const [list, setList] = useState<AdminWorkTypeOption[]>(initialWorkTypes);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({ visible, onClose });

  useEffect(() => {
    if (visible) {
      setList(initialWorkTypes);
      setNewName('');
    }
  }, [visible, initialWorkTypes]);

  const handleAdd = async () => {
    if (!newName.trim() || !apiUrl || !token) return;
    setSaving(true);
    try {
      const created = await adminMemoService.createWorkType(
        apiUrl,
        token,
        newName
      );
      setList((prev) => [...prev, created]);
      setNewName('');
      hapticFeedback.success();
      onChanged();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Create Failed', err?.message || 'Unable to add work type.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: AdminWorkTypeOption) => {
    try {
      await adminMemoService.updateWorkType(apiUrl, token, item.id, {
        isActive: !item.isActive,
      });
      setList((prev) =>
        prev.map((x) =>
          x.id === item.id ? { ...x, isActive: !item.isActive } : x
        )
      );
      hapticFeedback.selection();
      onChanged();
    } catch (err: any) {
      Alert.alert('Update Failed', err?.message || 'Unable to toggle status.');
    }
  };

  const handleDelete = (item: AdminWorkTypeOption) => {
    Alert.alert('Delete Work Type', `Remove "${item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await adminMemoService.deleteWorkType(apiUrl, token, item.id);
            setList((prev) => prev.filter((x) => x.id !== item.id));
            hapticFeedback.success();
            onChanged();
          } catch {
            Alert.alert('Delete Failed', 'Work type may already be in use.');
          }
        },
      },
    ]);
  };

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
            <Text
              style={[
                styles.headerTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Manage Work Types
            </Text>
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

          <View style={styles.addRow}>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="New work type name..."
              placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
              style={[
                styles.addInput,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                  color: isDark ? '#ffffff' : '#0f172a',
                },
              ]}
            />
            <TouchableOpacity
              style={styles.addBtn}
              onPress={handleAdd}
              disabled={saving || !newName.trim()}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="plus" size={16} color="#ffffff" />
              )}
            </TouchableOpacity>
          </View>

          <FlatList
            data={list}
            keyExtractor={(it) => it.id}
            contentContainerStyle={styles.listPad}
            renderItem={({ item }) => (
              <View
                style={[
                  styles.itemRow,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.itemName,
                    {
                      color: isDark ? '#ffffff' : '#0f172a',
                      opacity: item.isActive !== false ? 1 : 0.45,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>

                <TouchableOpacity
                  onPress={() => handleToggle(item)}
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor:
                        item.isActive !== false
                          ? 'rgba(16, 185, 129, 0.14)'
                          : 'rgba(148, 163, 184, 0.16)',
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '700',
                      color: item.isActive !== false ? '#10b981' : '#94a3b8',
                    }}
                  >
                    {item.isActive !== false ? 'Active' : 'Inactive'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleDelete(item)}
                  style={styles.delBtn}
                >
                  <Feather name="trash-2" size={14} color="#ef4444" />
                </TouchableOpacity>
              </View>
            )}
          />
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
    maxHeight: '80%',
    height: '72%',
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
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  addInput: {
    flex: 1,
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 11,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listPad: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  itemName: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },
  delBtn: {
    padding: 4,
  },
});

