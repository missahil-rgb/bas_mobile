// Breadcrumb: bas_mobile/src/components/staff/clientDelegation/VerifyClientTaskModal.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  ConsumerDelegation,
  consumerDelegationService,
} from '../../../services/consumerDelegationService';
import { buildFileUrl } from '../../../utils/fileHelper';

interface VerifyClientTaskModalProps {
  visible: boolean;
  task: ConsumerDelegation | null;
  apiUrl: string;
  token: string;
  onClose: () => void;
  onVerifySuccess: () => void;
}

export const VerifyClientTaskModal: React.FC<VerifyClientTaskModalProps> = ({
  visible,
  task,
  apiUrl,
  token,
  onClose,
  onVerifySuccess,
}) => {
  const { theme, isDark } = useTheme();

  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => {
    if (visible && task) {
      setFeedback('');
      // Fetch activity logs
      setLoadingLogs(true);
      consumerDelegationService
        .getDelegationLogs(apiUrl, token, task.id)
        .then((l) => setLogs(l || []))
        .catch(() => setLogs([]))
        .finally(() => setLoadingLogs(false));
    }
  }, [visible, task, apiUrl, token]);

  if (!task) return null;

  const isSubmitted = task.status === 'SUBMITTED';

  const handleVerify = async (approved: boolean) => {
    if (!approved && !feedback.trim()) {
      Alert.alert('Feedback Required', 'Please provide a reason or instructions when returning this task to the client.');
      return;
    }

    setSubmitting(true);
    try {
      await consumerDelegationService.verifyDelegation(
        apiUrl,
        token,
        task.id,
        approved,
        feedback.trim() || undefined
      );

      Alert.alert(
        'Success',
        approved
          ? 'Task approved and marked as COMPLETED.'
          : 'Task returned to the client for revision.'
      );
      onVerifySuccess();
      onClose();
    } catch (e: any) {
      Alert.alert('Action Failed', e.message || 'Could not verify task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenFile = async (filePath: string) => {
    const url = buildFileUrl(filePath, apiUrl);
    if (!url) {
      Alert.alert('Error', 'Attachment URL is not available.');
      return;
    }
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      Alert.alert('Error', 'Could not open document in browser.');
    }
  };

  const clientName =
    task.assignee?.companyName ||
    [task.assignee?.firstName, task.assignee?.lastName].filter(Boolean).join(' ') ||
    task.assignee?.email ||
    'Client';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!submitting) onClose();
      }}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => {
            if (!submitting) onClose();
          }}
        >
          <View style={styles.backdropBg} />
        </TouchableOpacity>

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          {/* Sheet Handle */}
          <View style={styles.handleWrapper}>
            <View
              style={[
                styles.handle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerIconBox,
                  { backgroundColor: isSubmitted ? 'rgba(14,165,233,0.15)' : 'rgba(249,115,22,0.15)' },
                ]}
              >
                <Feather
                  name={isSubmitted ? 'check-square' : 'file-text'}
                  size={18}
                  color={isSubmitted ? '#0284c7' : Brand.orange}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
                  {isSubmitted ? 'Review Submission' : 'Task Details'}
                </Text>
                <Text style={[styles.headerSub, { color: theme.textMuted }]}>
                  ID: #{task.id.slice(-6).toUpperCase()}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              disabled={submitting}
            >
              <Feather name="x" size={20} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Title & Status Banner */}
            <View style={[styles.titleBanner, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
              <Text style={[styles.taskTitle, { color: theme.text }]}>{task.title}</Text>
              <View style={styles.badgesRow}>
                <View
                  style={[
                    styles.tagBadge,
                    {
                      backgroundColor:
                        task.priority === 'CRITICAL' || task.priority === 'HIGH'
                          ? isDark ? 'rgba(249,115,22,0.15)' : '#fff7ed'
                          : isDark ? 'rgba(59,130,246,0.15)' : '#eff6ff',
                      borderColor:
                        task.priority === 'CRITICAL' || task.priority === 'HIGH'
                          ? Brand.orange
                          : '#3b82f6',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tagBadgeText,
                      {
                        color:
                          task.priority === 'CRITICAL' || task.priority === 'HIGH'
                            ? Brand.orange
                            : '#3b82f6',
                      },
                    ]}
                  >
                    {task.priority} Priority
                  </Text>
                </View>

                <View
                  style={[
                    styles.tagBadge,
                    {
                      backgroundColor:
                        task.status === 'COMPLETED'
                          ? isDark ? 'rgba(16,185,129,0.15)' : '#ecfdf5'
                          : task.status === 'SUBMITTED'
                            ? isDark ? 'rgba(14,165,233,0.15)' : '#e0f2fe'
                            : isDark ? 'rgba(249,115,22,0.15)' : '#fff7ed',
                      borderColor:
                        task.status === 'COMPLETED'
                          ? '#10b981'
                          : task.status === 'SUBMITTED'
                            ? '#0284c7'
                            : Brand.orange,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tagBadgeText,
                      {
                        color:
                          task.status === 'COMPLETED'
                            ? '#10b981'
                            : task.status === 'SUBMITTED'
                              ? '#0284c7'
                              : Brand.orange,
                      },
                    ]}
                  >
                    {task.status}
                  </Text>
                </View>
              </View>
            </View>

            {/* Task Info Tiles */}
            <View style={styles.gridInfoBox}>
              <View style={styles.gridRow}>
                <View style={styles.gridCol}>
                  <Text style={[styles.gridLabel, { color: theme.textMuted }]}>CLIENT / ASSIGNEE</Text>
                  <Text style={[styles.gridVal, { color: theme.text }]} numberOfLines={1}>
                    {clientName}
                  </Text>
                </View>
                <View style={styles.gridCol}>
                  <Text style={[styles.gridLabel, { color: theme.textMuted }]}>ASSIGNOR</Text>
                  <Text style={[styles.gridVal, { color: theme.text }]} numberOfLines={1}>
                    {task.assignor?.firstName || task.assignor?.email || 'System'}
                  </Text>
                </View>
              </View>

              <View style={[styles.gridRow, { marginTop: 12 }]}>
                <View style={styles.gridCol}>
                  <Text style={[styles.gridLabel, { color: theme.textMuted }]}>DUE DATE</Text>
                  <Text style={[styles.gridVal, { color: theme.text }]}>
                    {task.dueDate
                      ? new Date(task.dueDate).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'N/A'}
                  </Text>
                </View>
                <View style={styles.gridCol}>
                  <Text style={[styles.gridLabel, { color: theme.textMuted }]}>TEMPLATE SHEET</Text>
                  <Text style={[styles.gridVal, { color: theme.text }]} numberOfLines={1}>
                    {task.sheet?.name || 'Free Task'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Description */}
            {task.description ? (
              <View style={styles.sectionWrap}>
                <Text style={[styles.sectionHeading, { color: theme.textMuted }]}>INSTRUCTIONS & SCOPE</Text>
                <Text style={[styles.bodyText, { color: theme.textSecondary }]}>{task.description}</Text>
              </View>
            ) : null}

            {/* Submitted Client Data */}
            <View style={styles.sectionWrap}>
              <Text style={[styles.sectionHeading, { color: theme.textMuted }]}>SUBMITTED CLIENT DATA</Text>
              {task.customData && Object.keys(task.customData).length > 0 ? (
                <View style={[styles.customDataBox, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                  {Object.entries(task.customData).map(([key, val]) => {
                    const isFile =
                      typeof val === 'string' &&
                      (val.startsWith('/uploads/') ||
                        val.startsWith('http') ||
                        /\.(pdf|png|jpg|jpeg|docx|xlsx)$/i.test(val));

                    return (
                      <View key={key} style={styles.customDataRow}>
                        <Text style={[styles.customDataKey, { color: theme.textMuted }]}>
                          {key.replace(/_/g, ' ').toUpperCase()}:
                        </Text>

                        {isFile ? (
                          <TouchableOpacity
                            style={styles.docCardBtn}
                            onPress={() => handleOpenFile(String(val))}
                          >
                            <Feather name="file-text" size={14} color={Brand.orange} />
                            <Text style={styles.docCardText} numberOfLines={1}>
                              View Attachment
                            </Text>
                            <Feather name="external-link" size={12} color={Brand.orange} />
                          </TouchableOpacity>
                        ) : (
                          <Text style={[styles.customDataVal, { color: theme.text }]}>
                            {typeof val === 'boolean' ? (val ? 'Yes' : 'No') : String(val || 'N/A')}
                          </Text>
                        )}
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={[styles.emptyBox, { borderColor: theme.border }]}>
                  <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                    No custom form data submitted yet.
                  </Text>
                </View>
              )}
            </View>

            {/* Activity History Logs */}
            <View style={styles.sectionWrap}>
              <Text style={[styles.sectionHeading, { color: theme.textMuted }]}>AUDIT TRAIL</Text>
              {loadingLogs ? (
                <ActivityIndicator size="small" color={Brand.orange} style={{ marginVertical: 8 }} />
              ) : logs.length > 0 ? (
                <View style={styles.logsList}>
                  {logs.map((log, idx) => (
                    <View key={log.id || idx} style={styles.logItem}>
                      <View style={styles.logDot} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.logAction, { color: theme.text }]}>
                          {log.action} {log.details ? `• ${log.details}` : ''}
                        </Text>
                        <Text style={[styles.logTime, { color: theme.textMuted }]}>
                          {log.createdAt
                            ? new Date(log.createdAt).toLocaleString('en-GB', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : ''}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={[styles.emptyText, { color: theme.textMuted }]}>No audit entries logged.</Text>
              )}
            </View>

            {/* Verification Action Section (When Status is SUBMITTED) */}
            {isSubmitted && (
              <View style={[styles.verifyBox, { backgroundColor: isDark ? 'rgba(249,115,22,0.08)' : '#fff7ed' }]}>
                <Text style={[styles.verifyBoxTitle, { color: theme.text }]}>Verification Decision</Text>
                <Text style={[styles.verifyBoxSub, { color: theme.textSecondary }]}>
                  Review the client's submitted work. You can approve it as complete or return it with feedback.
                </Text>

                <TextInput
                  style={[
                    styles.feedbackInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      color: theme.text,
                      borderColor: theme.border,
                    },
                  ]}
                  placeholder="Review comments or revision requirements..."
                  placeholderTextColor={theme.textMuted}
                  multiline
                  numberOfLines={3}
                  value={feedback}
                  onChangeText={setFeedback}
                />

                <View style={styles.decisionBtnRow}>
                  <TouchableOpacity
                    style={[styles.returnBtn, { opacity: submitting ? 0.6 : 1 }]}
                    disabled={submitting}
                    onPress={() => handleVerify(false)}
                  >
                    <Feather name="rotate-ccw" size={14} color="#dc2626" style={{ marginRight: 6 }} />
                    <Text style={styles.returnBtnText}>Return for Revision</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.approveBtn, { opacity: submitting ? 0.6 : 1 }]}
                    disabled={submitting}
                    onPress={() => handleVerify(true)}
                  >
                    <Feather name="check-circle" size={14} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={styles.approveBtnText}>Approve & Complete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Bottom Close Button (if not submitted) */}
          {!isSubmitted && (
            <View style={styles.bottomBar}>
              <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                <Text style={styles.closeBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '92%',
    minHeight: 460,
    overflow: 'hidden',
  },
  handleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150,150,150,0.2)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 12,
  },
  headerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSub: {
    fontSize: 12,
    marginTop: 2,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  titleBanner: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  taskTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 10,
    lineHeight: 22,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagBadge: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  gridInfoBox: {
    marginBottom: 16,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  gridCol: {
    flex: 1,
  },
  gridLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  gridVal: {
    fontSize: 13,
    fontWeight: '600',
  },
  sectionWrap: {
    marginBottom: 16,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 20,
  },
  customDataBox: {
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  customDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  customDataKey: {
    fontSize: 12,
    fontWeight: '600',
  },
  customDataVal: {
    fontSize: 13,
    fontWeight: '500',
    maxWidth: '65%',
    textAlign: 'right',
  },
  docCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(249,115,22,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  docCardText: {
    fontSize: 12,
    color: Brand.orange,
    fontWeight: '700',
  },
  emptyBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  logsList: {
    gap: 10,
  },
  logItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  logDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Brand.orange,
    marginTop: 6,
  },
  logAction: {
    fontSize: 12,
    fontWeight: '600',
  },
  logTime: {
    fontSize: 11,
    marginTop: 2,
  },
  verifyBox: {
    borderRadius: 14,
    padding: 16,
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(249,115,22,0.25)',
  },
  verifyBoxTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  verifyBoxSub: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  feedbackInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    minHeight: 70,
    textAlignVertical: 'top',
    marginBottom: 14,
  },
  decisionBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  returnBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.06)',
  },
  returnBtnText: {
    color: '#dc2626',
    fontSize: 12,
    fontWeight: '700',
  },
  approveBtn: {
    flex: 1.2,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#16a34a',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  bottomBar: {
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(150,150,150,0.2)',
  },
  closeBtn: {
    height: 42,
    borderRadius: 10,
    backgroundColor: 'rgba(150,150,150,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

