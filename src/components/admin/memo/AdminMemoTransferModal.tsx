// Breadcrumb: bas_mobile/src/components/admin/memo/AdminMemoTransferModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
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
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminFmsTemplateOption,
  AdminMemoRecord,
  adminMemoService,
  getMemoClientDisplay,
} from './adminMemoService';

export interface AdminMemoTransferModalProps {
  visible: boolean;
  onClose: () => void;
  memo: AdminMemoRecord | null;
  workflows: AdminFmsTemplateOption[];
  apiUrl: string;
  token: string;
  onTransferred: () => void;
}

const normalizeKey = (s: string) =>
  (s || '').toLowerCase().replace(/[_-\s]/g, '');

export const AdminMemoTransferModal: React.FC<AdminMemoTransferModalProps> = ({
  visible,
  onClose,
  memo,
  workflows,
  apiUrl,
  token,
  onTransferred,
}) => {
  const { isDark } = useTheme();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({ visible, onClose });

  useEffect(() => {
    if (visible) {
      setSearch('');
      setSelectedId('');
    }
  }, [visible, memo?.id]);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    const activeOnly = workflows.filter((w) => w.isActive !== false);
    if (!q) return activeOnly;
    return activeOnly.filter(
      (w) =>
        (w.name || '').toLowerCase().includes(q) ||
        (w.groupId || '').toLowerCase().includes(q)
    );
  }, [workflows, search]);

  const selectedTemplate = useMemo(
    () => workflows.find((w) => w.id === selectedId) || null,
    [workflows, selectedId]
  );

  const handleConfirmTransfer = async () => {
    if (!memo || !selectedTemplate || !apiUrl || !token) return;
    setSubmitting(true);

    try {
      const mapData: Record<string, any> = {};
      const clientName =
        memo.clientName ||
        (memo.client
          ? `${memo.client.firstName || ''} ${memo.client.lastName || ''}`.trim()
          : '');
      const firmName = memo.firmName || memo.client?.companyName || '';
      const clientContact =
        memo.clientContact ||
        memo.client?.phoneNumber ||
        memo.client?.emailId ||
        '';
      const fileNo = memo.fileNo || memo.client?.fileNo || '';
      const dueStr = memo.dueDate ? memo.dueDate.split('T')[0] : '';

      (selectedTemplate.headerSchema || []).forEach((field: any) => {
        const k = field.key;
        const nk = normalizeKey(k);
        const nl = normalizeKey(field.label);

        if (nk === 'clientid') mapData[k] = memo.clientId;
        else if (nk === 'primaryinchargeid') mapData[k] = memo.primaryInChargeId;
        else if (nk === 'secondaryinchargeid') mapData[k] = memo.secondaryInChargeId;
        else if (nk === 'assignedcrmid') mapData[k] = memo.assignedCrmId;
        else if (nk === 'assignedpcid') mapData[k] = memo.assignedPcId;
        else if (nk === 'departmentid') mapData[k] = memo.departmentId;
        else if (nk.includes('clientname') || nl.includes('clientname') || nk === 'client') {
          mapData[k] = clientName;
        } else if (nk.includes('firmname') || nl.includes('firmname') || nk.includes('company')) {
          mapData[k] = firmName;
        } else if (nk.includes('contact') || nl.includes('contact') || nk.includes('phone')) {
          mapData[k] = clientContact;
        } else if (nk.includes('fileno') || nl.includes('fileno')) {
          mapData[k] = fileNo;
        } else if (nk.includes('work') || nl.includes('work') || nk.includes('title')) {
          mapData[k] = memo.workType;
        } else if (nk.includes('memono') || nl.includes('memono')) {
          mapData[k] = memo.memoNo;
        } else if (nk.includes('desc') || nl.includes('desc')) {
          mapData[k] = memo.description;
        } else if (nk.includes('note') || nl.includes('note')) {
          mapData[k] = memo.specialNotes;
        } else if (nk.includes('fee') || nl.includes('fee') || nk.includes('amount')) {
          mapData[k] = memo.tentativeFees;
        } else if (nk.includes('advance') || nl.includes('advance')) {
          mapData[k] = memo.advance;
        } else if (nk.includes('payment') || nl.includes('payment')) {
          mapData[k] = memo.paymentMode;
        } else if (nk.includes('due') || nl.includes('due')) {
          mapData[k] = dueStr;
        }
      });

      mapData.clientId = memo.clientId;
      mapData.__clientId = memo.clientId;
      mapData._sourceMemoId = memo.id;
      mapData._sourceMemoNo = memo.memoNo;
      mapData._fallback_client_name = clientName;

      await adminMemoService.startFmsFromMemo(
        apiUrl,
        token,
        selectedTemplate.id,
        mapData
      );

      const timeNow = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const dateNow = new Date().toLocaleDateString();
      const note = `[Transferred to Workflow: ${selectedTemplate.name}] on ${dateNow} at ${timeNow}`;
      const updatedNotes = memo.systemNotes
        ? `${memo.systemNotes}\n${note}`
        : note;

      await adminMemoService.updateMemo(apiUrl, token, memo.id, {
        status: 'IN_PROGRESS',
        systemNotes: updatedNotes,
      });

      hapticFeedback.success();
      onTransferred();
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Transfer Failed',
        err?.message || 'Unable to start workflow for this memo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!memo) return null;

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
                Transfer Memo to FMS
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                #{memo.memoNo} • {getMemoClientDisplay(memo)}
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

          <View style={styles.searchWrap}>
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Feather
                name="search"
                size={14}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search workflow templates..."
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                style={[
                  styles.searchInput,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              />
            </View>
          </View>

          <FlatList
            data={filteredTemplates}
            keyExtractor={(it) => it.id}
            contentContainerStyle={styles.listPad}
            renderItem={({ item }) => {
              const selected = selectedId === item.id;
              return (
                <TouchableOpacity
                  style={[
                    styles.wfRow,
                    {
                      backgroundColor: selected
                        ? isDark
                          ? primaryAlpha(0.14)
                          : Brand.orangeBg
                        : isDark
                          ? '#141414'
                          : '#f8fafc',
                      borderColor: selected
                        ? Brand.orange
                        : isDark
                          ? '#262626'
                          : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setSelectedId(item.id);
                  }}
                >
                  <Feather
                    name="layers"
                    size={15}
                    color={selected ? Brand.orange : '#6366f1'}
                  />
                  <View style={styles.wfTextCol}>
                    <Text
                      style={[
                        styles.wfName,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {item.name}
                    </Text>
                    {item.groupId ? (
                      <Text style={styles.wfSub}>
                        {item.groupId} • v{item.version || 1}
                      </Text>
                    ) : null}
                  </View>
                  {selected ? (
                    <Feather name="check" size={16} color={Brand.orange} />
                  ) : null}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={{ color: '#64748b', fontSize: 13 }}>
                  No active FMS workflow templates found.
                </Text>
              </View>
            }
          />

          <View
            style={[
              styles.footer,
              {
                backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
              onPress={closeWithAnimation}
              disabled={submitting}
            >
              <Text
                style={[
                  styles.cancelText,
                  { color: isDark ? '#e5e5e5' : '#475569' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.confirmBtn,
                (!selectedTemplate || submitting) && { opacity: 0.55 },
              ]}
              disabled={!selectedTemplate || submitting}
              onPress={handleConfirmTransfer}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="play" size={15} color="#ffffff" />
              )}
              <Text style={styles.confirmText}>
                {submitting ? 'Starting...' : 'Start Workflow'}
              </Text>
            </TouchableOpacity>
          </View>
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
    maxHeight: '84%',
    height: '76%',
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
  searchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 11,
    borderWidth: 1,
    height: 42,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
  },
  listPad: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
  },
  wfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  wfTextCol: {
    flex: 1,
  },
  wfName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  wfSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  emptyBox: {
    padding: 28,
    alignItems: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
  },
  confirmBtn: {
    flex: 2,
    height: 46,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  confirmText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
});

