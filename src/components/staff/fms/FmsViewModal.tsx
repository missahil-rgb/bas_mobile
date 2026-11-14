import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  fmsService,
  FmsInstanceDetail,
  FmsTimelineItem,
  parseJsonSafely,
} from '../../../services/fmsService';

interface FmsViewModalProps {
  isOpen: boolean;
  taskId: string | null;
  instanceId?: string | null;
  apiUrl: string;
  token: string | null;
  onClose: () => void;
}

export const FmsViewModal: React.FC<FmsViewModalProps> = ({
  isOpen,
  taskId,
  instanceId,
  apiUrl,
  token,
  onClose,
}) => {
  const { theme, isDark } = useTheme();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [instanceData, setInstanceData] = useState<FmsInstanceDetail | null>(null);
  const [expandedStepIds, setExpandedStepIds] = useState<Set<string>>(new Set());

  // Webview Preview state for attachments or documents
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && (taskId || instanceId) && token && apiUrl) {
      loadInstanceTimeline();
    } else {
      setInstanceData(null);
      setError(null);
      setExpandedStepIds(new Set());
      setPreviewUrl(null);
    }
  }, [isOpen, taskId, instanceId]);

  const loadInstanceTimeline = async () => {
    if (!token || !apiUrl) return;
    setLoading(true);
    setError(null);

    try {
      let targetInstanceId = instanceId;

      // If no instanceId directly passed, fetch task details to get instanceId
      if (!targetInstanceId && taskId) {
        const taskDetails = await fmsService.getTaskDetails(apiUrl, token, taskId);
        targetInstanceId =
          taskDetails?.task?.instanceId || taskDetails?.task?.instance?.id;
      }

      if (!targetInstanceId) {
        throw new Error('Unable to resolve workflow instance ID.');
      }

      const instance = await fmsService.getInstanceDetails(apiUrl, token, targetInstanceId);
      setInstanceData(instance);
    } catch (err: any) {
      console.error('Failed to load instance timeline:', err);
      setError(err?.message || 'Unable to load workflow details.');
    } finally {
      setLoading(false);
    }
  };

  const toggleStepExpansion = (id: string) => {
    setExpandedStepIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (!isOpen) return null;

  const templateName = instanceData?.template?.name || 'Workflow Process';
  const instanceStatus = instanceData?.status || 'IN_PROGRESS';
  const headerData = parseJsonSafely(instanceData?.headerData, {});

  // Steps & Tasks timeline
  const tasksList = Array.isArray(instanceData?.tasks) ? instanceData.tasks : [];
  const templateSteps = Array.isArray(instanceData?.template?.steps)
    ? instanceData.template.steps
    : [];

  return (
    <Modal visible={isOpen} animationType="slide" transparent={false} onRequestClose={onClose}>
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}
        edges={['top', 'bottom']}
      >
        {/* Header */}
        <View
          style={[
            styles.headerBar,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderBottomColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.headerTitleBox}>
            <Text style={[styles.modalTitle, { color: theme.text }]} numberOfLines={1}>
              {templateName}
            </Text>
            <Text style={[styles.modalSub, { color: theme.textMuted }]}>
              Instance Timeline & Audit
            </Text>
          </View>

          <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
            <Feather name="x" size={20} color={theme.text} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={Brand.orange} />
            <Text style={[styles.loadingText, { color: theme.textMuted }]}>
              Loading workflow timeline...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <Feather name="alert-triangle" size={32} color="#ef4444" />
            <Text style={[styles.errorText, { color: theme.text }]}>{error}</Text>
            <TouchableOpacity
              style={[styles.retryBtn, { backgroundColor: Brand.orange }]}
              onPress={loadInstanceTimeline}
            >
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Instance Summary Card */}
            <View
              style={[
                styles.summaryCard,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.summaryTop}>
                <View style={styles.summaryBadge}>
                  <Feather name="layers" size={13} color={Brand.orange} />
                  <Text style={styles.summaryBadgeText}>
                    v{instanceData?.template?.version || 1}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor:
                        instanceStatus === 'COMPLETED'
                          ? isDark
                            ? 'rgba(34, 197, 94, 0.15)'
                            : '#dcfce7'
                          : isDark
                          ? 'rgba(249, 115, 22, 0.15)'
                          : '#fff7ed',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      {
                        color:
                          instanceStatus === 'COMPLETED'
                            ? '#10b981'
                            : Brand.orange,
                      },
                    ]}
                  >
                    {instanceStatus.replace(/_/g, ' ')}
                  </Text>
                </View>
              </View>

              {/* Context Header Fields */}
              {Object.keys(headerData).length > 0 && (
                <View style={styles.headerDataGrid}>
                  {Object.entries(headerData).map(([k, v]) => (
                    <View key={k} style={styles.headerDataRow}>
                      <Text style={[styles.headerDataKey, { color: theme.textMuted }]}>
                        {k.toUpperCase()}:
                      </Text>
                      <Text
                        style={[styles.headerDataVal, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {String(v)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Timeline Title */}
            <Text style={[styles.timelineSectionTitle, { color: theme.text }]}>
              Execution Timeline ({tasksList.length} Steps Logged)
            </Text>

            {/* Timeline Steps List */}
            <View style={styles.timelineList}>
              {tasksList.map((taskItem: any, index: number) => {
                const isCompleted = taskItem.status === 'COMPLETED';
                const isPending = taskItem.status === 'PENDING' || taskItem.status === 'IN_PROGRESS';
                const isExpanded = expandedStepIds.has(taskItem.id);

                const outputData = parseJsonSafely(taskItem.outputData, null);
                const decision = taskItem.decision || taskItem.action || (isCompleted ? 'COMPLETED' : null);

                return (
                  <View key={taskItem.id || index} style={styles.timelineItem}>
                    {/* Timeline Left Line & Node */}
                    <View style={styles.nodeColumn}>
                      <View
                        style={[
                          styles.nodeCircle,
                          {
                            backgroundColor: isCompleted
                              ? '#10b981'
                              : isPending
                              ? Brand.orange
                              : '#94a3b8',
                          },
                        ]}
                      >
                        <Feather
                          name={isCompleted ? 'check' : isPending ? 'clock' : 'circle'}
                          size={11}
                          color="#ffffff"
                        />
                      </View>
                      {index < tasksList.length - 1 && (
                        <View
                          style={[
                            styles.nodeLine,
                            {
                              backgroundColor: isCompleted
                                ? '#10b981'
                                : isDark
                                ? '#262626'
                                : '#e2e8f0',
                            },
                          ]}
                        />
                      )}
                    </View>

                    {/* Step Content Box */}
                    <View
                      style={[
                        styles.stepBox,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <TouchableOpacity
                        style={styles.stepBoxHeader}
                        onPress={() => toggleStepExpansion(taskItem.id)}
                        activeOpacity={0.7}
                      >
                        <View style={{ flex: 1 }}>
                          <View style={styles.stepTitleRow}>
                            <Text style={[styles.stepItemTitle, { color: theme.text }]}>
                              {taskItem.name || `Step #${index + 1}`}
                            </Text>

                            {decision ? (
                              <View style={styles.decisionBadge}>
                                <Text style={styles.decisionText}>
                                  {String(decision).replace(/_/g, ' ')}
                                </Text>
                              </View>
                            ) : null}
                          </View>

                          <View style={styles.stepItemMeta}>
                            {taskItem.assigneeName ? (
                              <View style={styles.metaChip}>
                                <Feather name="user" size={11} color={theme.textMuted} />
                                <Text style={[styles.metaChipText, { color: theme.textSecondary }]}>
                                  {taskItem.assigneeName}
                                </Text>
                              </View>
                            ) : null}

                            {taskItem.actualDate || taskItem.completedAt ? (
                              <View style={styles.metaChip}>
                                <Feather name="calendar" size={11} color={theme.textMuted} />
                                <Text style={[styles.metaChipText, { color: theme.textMuted }]}>
                                  {new Date(
                                    taskItem.actualDate || taskItem.completedAt
                                  ).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        </View>

                        <Feather
                          name={isExpanded ? 'chevron-up' : 'chevron-down'}
                          size={18}
                          color={theme.textMuted}
                        />
                      </TouchableOpacity>

                      {/* Expandable Output Details */}
                      {isExpanded && outputData && (
                        <View
                          style={[
                            styles.outputContainer,
                            {
                              backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                              borderTopColor: isDark ? '#262626' : '#f1f5f9',
                            },
                          ]}
                        >
                          <Text style={[styles.outputHeading, { color: theme.textMuted }]}>
                            SUBMITTED DATA
                          </Text>

                          {Object.entries(outputData).map(([k, v]) => {
                            const isFile =
                              typeof v === 'string' &&
                              (v.startsWith('http') || v.includes('/uploads/'));

                            return (
                              <View key={k} style={styles.outputRow}>
                                <Text style={[styles.outputKey, { color: theme.textSecondary }]}>
                                  {k.replace(/_/g, ' ')}:
                                </Text>

                                {isFile ? (
                                  <TouchableOpacity
                                    style={styles.attachmentBtn}
                                    onPress={() => {
                                      if (String(v).startsWith('http')) {
                                        setPreviewUrl(String(v));
                                      } else {
                                        setPreviewUrl(`${apiUrl}${v}`);
                                      }
                                    }}
                                  >
                                    <Feather name="paperclip" size={12} color={Brand.orange} />
                                    <Text style={styles.attachmentBtnText}>View File</Text>
                                  </TouchableOpacity>
                                ) : (
                                  <Text style={[styles.outputVal, { color: theme.text }]}>
                                    {Array.isArray(v) ? v.join(', ') : String(v)}
                                  </Text>
                                )}
                              </View>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}

              {tasksList.length === 0 && (
                <View style={styles.emptyContainer}>
                  <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                    No execution steps logged yet.
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>
        )}

        {/* Attachment Webview Viewer Modal */}
        {previewUrl && (
          <Modal
            visible={Boolean(previewUrl)}
            animationType="slide"
            onRequestClose={() => setPreviewUrl(null)}
          >
            <SafeAreaView
              style={[styles.safeArea, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}
            >
              <View
                style={[
                  styles.headerBar,
                  {
                    backgroundColor: isDark ? '#121212' : '#ffffff',
                    borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Text style={[styles.modalTitle, { color: theme.text }]}>Attachment Viewer</Text>
                <TouchableOpacity onPress={() => setPreviewUrl(null)} style={styles.closeBtn}>
                  <Feather name="x" size={20} color={theme.text} />
                </TouchableOpacity>
              </View>
              <WebView source={{ uri: previewUrl }} style={{ flex: 1 }} />
            </SafeAreaView>
          </Modal>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerBar: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  headerTitleBox: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  modalSub: {
    fontSize: 11,
    fontWeight: '500',
  },
  closeBtn: {
    padding: 6,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 10,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 30,
  },
  summaryCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 20,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  summaryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  headerDataGrid: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: '#33333315',
    paddingTop: 10,
  },
  headerDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerDataKey: {
    fontSize: 11,
    fontWeight: '700',
    minWidth: 80,
  },
  headerDataVal: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  timelineSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 14,
  },
  timelineList: {
    gap: 0,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  nodeColumn: {
    width: 24,
    alignItems: 'center',
  },
  nodeCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  nodeLine: {
    width: 2,
    flex: 1,
    minHeight: 40,
    marginVertical: 2,
  },
  stepBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    marginLeft: 10,
    marginBottom: 14,
    overflow: 'hidden',
  },
  stepBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  stepItemTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  decisionBadge: {
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  decisionText: {
    color: Brand.orange,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  stepItemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaChipText: {
    fontSize: 11,
    fontWeight: '500',
  },
  outputContainer: {
    padding: 12,
    borderTopWidth: 1,
    gap: 6,
  },
  outputHeading: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  outputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  outputKey: {
    fontSize: 11,
    fontWeight: '600',
  },
  outputVal: {
    fontSize: 12,
    fontWeight: '700',
  },
  attachmentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(249, 115, 22, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  attachmentBtnText: {
    color: Brand.orange,
    fontSize: 11,
    fontWeight: '700',
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
  },
});

