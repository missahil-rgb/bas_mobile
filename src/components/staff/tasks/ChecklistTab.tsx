import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Animated,
  PanResponder,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { SkeletonLoader } from '../../common';
import {
  ChecklistTask,
  ChecklistDataField,
  taskTabService,
} from './taskTabService';
import { uploadMultipart, FileAttachment } from '../../../utils/uploadHelper';
import { buildFileUrl } from '../../../utils/fileHelper';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useTabBarScroll } from '../../../context/TabBarScrollContext';

interface ChecklistTabProps {
  search: string;
  apiUrl: string;
  token: string | null;
  onCountsChange?: (counts: {
    total: number;
    pending: number;
    review: number;
    inProgress: number;
    completed: number;
  }) => void;
}

type ChecklistFilter = 'ALL' | 'PENDING' | 'PENDING_REVIEW' | 'MISSED' | 'COMPLETED';

export const ChecklistTab: React.FC<ChecklistTabProps> = ({
  search,
  apiUrl,
  token,
  onCountsChange,
}) => {
  const { theme, isDark } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const [tasks, setTasks] = useState<ChecklistTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ChecklistFilter>('ALL');

  // Modal Sheet for viewing & completing checklist task
  const [selectedTask, setSelectedTask] = useState<ChecklistTask | null>(null);
  const [remarks, setRemarks] = useState('');
  const [dynamicData, setDynamicData] = useState<Record<string, any>>({});
  const [proofFile, setProofFile] = useState<FileAttachment | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [scrollViewHeight, setScrollViewHeight] = useState(0);
  const [remarksY, setRemarksY] = useState(0);
  const [remarksHeight, setRemarksHeight] = useState(0);
  const [dataFieldsSectionY, setDataFieldsSectionY] = useState(0);

  const scrollRef = useRef<any>(null);
  const fieldLayouts = useRef<Record<string, { y: number; height: number }>>({});

  // Professional Orange Accent Tokens
  const orangeIconColor = isDark ? Brand.lightOrange : Brand.darkOrange;
  const pillBg = isDark ? primaryAlpha(0.10) : Brand.orangeBg;
  const pillBorder = isDark ? primaryAlpha(0.22) : Brand.orangeBorder;

  // Smooth scroll positioning helper: places focused input comfortably right above keyboard
  const scrollToRemarks = () => {
    setTimeout(() => {
      const visibleH = Platform.OS === 'ios'
        ? (scrollViewHeight > 0 ? scrollViewHeight : 300)
        : (keyboardHeight > 0 ? Math.max(160, scrollViewHeight - keyboardHeight) : scrollViewHeight || 300);

      // Target scroll position: bottom of remarks input sits 16px above keyboard edge
      const targetScrollY = Math.max(0, (remarksY + (remarksHeight || 105) + 16) - visibleH);

      scrollRef.current?.scrollTo({
        y: targetScrollY,
        animated: true,
      });
    }, 120);
  };

  const scrollToField = (fieldLabel: string) => {
    setTimeout(() => {
      const layout = fieldLayouts.current[fieldLabel];
      if (!layout) return;
      const fieldAbsoluteY = dataFieldsSectionY + layout.y;
      const visibleH = Platform.OS === 'ios'
        ? (scrollViewHeight > 0 ? scrollViewHeight : 300)
        : (keyboardHeight > 0 ? Math.max(160, scrollViewHeight - keyboardHeight) : scrollViewHeight || 300);

      const targetScrollY = Math.max(0, (fieldAbsoluteY + (layout.height || 60) + 16) - visibleH);
      scrollRef.current?.scrollTo({
        y: targetScrollY,
        animated: true,
      });
    }, 120);
  };

  // Listen to keyboard show/hide to dynamically lift modal content
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const fetchTasks = useCallback(async (isRefresh = false) => {
    if (!token || !apiUrl) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const data = await taskTabService.getChecklistTasks(apiUrl, token, 'ALL');
      setTasks(data);
    } catch (e) {
      console.warn('Error fetching checklist tasks:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiUrl, token]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Active tasks only: exclude COMPLETED and CANCELLED
  const activeTasks = useMemo(() => {
    return tasks.filter((t) => {
      const s = (t.status || '').toUpperCase();
      return s !== 'COMPLETED' && s !== 'CANCELLED';
    });
  }, [tasks]);

  // Update parent summary counts
  useEffect(() => {
    if (onCountsChange) {
      const total = activeTasks.length;
      const pending = activeTasks.filter((t) => t.status === 'PENDING').length;
      const review = activeTasks.filter((t) => t.status === 'PENDING_REVIEW').length;
      const completed = tasks.filter((t) => (t.status || '').toUpperCase() === 'COMPLETED').length;
      onCountsChange({ total, pending, review, inProgress: 0, completed });
    }
  }, [activeTasks, tasks, onCountsChange]);

  const onRefresh = useCallback(() => {
    fetchTasks(true);
  }, [fetchTasks]);

  // Helper to safely parse dataFields (array or JSON string)
  const parseDataFields = useCallback((raw: any): ChecklistDataField[] => {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return [];
  }, []);

  // Open Task in completion / view modal
  const handleOpenTask = (task: ChecklistTask) => {
    setSelectedTask(task);
    setRemarks(task.remarks || '');
    setProofFile(null);

    let initialDynamic: Record<string, any> = {};
    if (task.submittedData && typeof task.submittedData === 'object') {
      initialDynamic = { ...task.submittedData };
    }
    setDynamicData(initialDynamic);
  };

  const handleCloseModal = () => {
    Keyboard.dismiss();
    setSelectedTask(null);
    setRemarks('');
    setProofFile(null);
    setDynamicData({});
    setKeyboardHeight(0);
    setRemarksY(0);
    setRemarksHeight(0);
  };

  // Bottom Sheet Dismiss & Pull-Down Gestures
  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
    backdropOpacity,
  } = useBottomSheetDismiss({
    visible: !!selectedTask,
    onClose: handleCloseModal,
    dismissThreshold: 60,
    velocityThreshold: 0.35,
    scrollDismissThreshold: -25,
  });

  // Dedicated PanResponder for the top slide button handle: responsive downward slide/drag to dismiss
  const handlePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return gestureState.dy > 4 && gestureState.dy > Math.abs(gestureState.dx);
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return gestureState.dy > 4 && gestureState.dy > Math.abs(gestureState.dx);
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dy > 60 || gestureState.vy > 0.35) {
            closeWithAnimation();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              bounciness: 3,
              speed: 16,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateY, {
            toValue: 0,
            bounciness: 3,
            speed: 16,
            useNativeDriver: true,
          }).start();
        },
      }),
    [translateY, closeWithAnimation]
  );

  // Permission checks
  const ensureMediaLibraryPermission = async () => {
    try {
      const current = await ImagePicker.getMediaLibraryPermissionsAsync();
      if (current.granted) return true;
      const requested = await ImagePicker.requestMediaLibraryPermissionsAsync();
      return requested.granted;
    } catch {
      return false;
    }
  };

  const ensureCameraPermission = async () => {
    try {
      const current = await ImagePicker.getCameraPermissionsAsync();
      if (current.granted) return true;
      const requested = await ImagePicker.requestCameraPermissionsAsync();
      return requested.granted;
    } catch {
      return false;
    }
  };

  // Proof pickers
  const handleTakePhoto = async () => {
    const hasPerm = await ensureCameraPermission();
    if (!hasPerm) {
      Alert.alert('Permission Denied', 'Camera permission is required to capture proof photos.');
      return;
    }
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setProofFile({
          uri: asset.uri,
          name: asset.fileName || `proof_${Date.now()}.jpg`,
          type: asset.mimeType || 'image/jpeg',
          size: asset.fileSize,
        });
      }
    } catch (err: any) {
      Alert.alert('Camera Error', err.message || 'Failed to capture photo');
    }
  };

  const handlePickGallery = async () => {
    const hasPerm = await ensureMediaLibraryPermission();
    if (!hasPerm) {
      Alert.alert('Permission Denied', 'Photo library permission is required to select proof.');
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setProofFile({
          uri: asset.uri,
          name: asset.fileName || `proof_${Date.now()}.jpg`,
          type: asset.mimeType || 'image/jpeg',
          size: asset.fileSize,
        });
      }
    } catch (err: any) {
      Alert.alert('Gallery Error', err.message || 'Failed to select photo');
    }
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['*/*'],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setProofFile({
          uri: asset.uri,
          name: asset.name || `proof_${Date.now()}.pdf`,
          type: asset.mimeType || 'application/octet-stream',
          size: asset.size,
        });
      }
    } catch (err: any) {
      Alert.alert('Document Error', err.message || 'Failed to select document');
    }
  };

  const handleSelectProofSource = () => {
    Alert.alert(
      'Attach Required Proof',
      'Choose how you want to provide proof for this checklist task:',
      [
        { text: 'Take Photo', onPress: handleTakePhoto },
        { text: 'Choose from Gallery', onPress: handlePickGallery },
        { text: 'Browse Document', onPress: handlePickDocument },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  // Direct complete from row button
  const handleDirectComplete = async (task: ChecklistTask) => {
    if (task.status === 'COMPLETED' || task.status === 'PENDING_REVIEW' || completingTaskId === task.id) return;

    const fields = parseDataFields(task.master?.dataFields);
    const needsProof = !!task.master?.requiresProof;
    const needsData = fields.length > 0;

    // If proof or custom data fields are required, open modal instead of blindly failing
    if (needsProof || needsData) {
      handleOpenTask(task);
      return;
    }

    setCompletingTaskId(task.id);
    try {
      let updatedStatus: ChecklistTask['status'] = task.master?.requiresApproval ? 'PENDING_REVIEW' : 'COMPLETED';
      if (token && apiUrl) {
        const res = await taskTabService.completeChecklistTask(
          apiUrl,
          token,
          task.id,
          'Completed via BAS Mobile'
        );
        if (res?.data?.status) {
          updatedStatus = res.data.status;
        }
      }
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? {
                ...t,
                status: updatedStatus,
                completedAt: new Date().toISOString(),
                remarks: t.remarks || 'Completed via BAS Mobile',
              }
            : t
        )
      );
      if (updatedStatus === 'PENDING_REVIEW') {
        Alert.alert('Submitted for Review', 'This task requires approval and has been submitted to your manager.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to complete task');
    } finally {
      setCompletingTaskId(null);
    }
  };

  // Modal Submit (handles Proof Upload + Data Fields + Remarks)
  const handleConfirmComplete = async () => {
    if (!selectedTask) return;

    // 1. Mandatory Proof Check
    if (selectedTask.master?.requiresProof && !proofFile && !selectedTask.proofUrl) {
      Alert.alert(
        'Proof Required',
        'Photo or document proof is mandatory for this task. Please capture or attach proof before completing.'
      );
      return;
    }

    // 2. Mandatory Data Fields Check
    const fields = parseDataFields(selectedTask.master?.dataFields);
    for (const f of fields) {
      if (f.required) {
        const val = dynamicData[f.label];
        if (val === undefined || val === null || String(val).trim() === '') {
          Alert.alert('Required Field Missing', `Please enter a value for "${f.label}".`);
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      let finalProofUrl = selectedTask.proofUrl || '';

      // 3. Upload file if newly selected
      if (proofFile && token && apiUrl) {
        setUploadingProof(true);
        try {
          const uploadRes = await uploadMultipart<{
            data?: { fileUrl?: string };
            fileUrl?: string;
            url?: string;
          }>({
            url: `${apiUrl}/documents`,
            token,
            file: proofFile,
            fields: {
              documentType: 'CHECKLIST_PROOF',
            },
          });
          finalProofUrl = uploadRes?.data?.fileUrl || uploadRes?.fileUrl || uploadRes?.url || '';
          if (!finalProofUrl) {
            throw new Error('File uploaded successfully but no URL was returned by server.');
          }
        } catch (uploadErr: any) {
          Alert.alert('Upload Failed', uploadErr.message || 'Failed to upload proof. Please try again.');
          setSubmitting(false);
          setUploadingProof(false);
          return;
        } finally {
          setUploadingProof(false);
        }
      }

      let updatedStatus: ChecklistTask['status'] = selectedTask.master?.requiresApproval ? 'PENDING_REVIEW' : 'COMPLETED';
      if (token && apiUrl) {
        const res = await taskTabService.completeChecklistTask(
          apiUrl,
          token,
          selectedTask.id,
          remarks,
          finalProofUrl,
          dynamicData
        );
        if (res?.data?.status) {
          updatedStatus = res.data.status;
        }
      }

      // Update task list
      setTasks((prev) =>
        prev.map((t) =>
          t.id === selectedTask.id
            ? {
                ...t,
                status: updatedStatus,
                completedAt: new Date().toISOString(),
                remarks: remarks || t.remarks,
                proofUrl: finalProofUrl || t.proofUrl,
                submittedData: Object.keys(dynamicData).length > 0 ? dynamicData : t.submittedData,
              }
            : t
        )
      );

      closeWithAnimation();

      if (updatedStatus === 'PENDING_REVIEW') {
        Alert.alert('Submitted for Review', 'This task requires approval and has been submitted to your manager.');
      } else {
        Alert.alert('Task Completed', 'Checklist task has been marked as completed successfully.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to complete task');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter & Search
  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sourceTasks = activeFilter === 'COMPLETED' ? tasks : activeTasks;
    return sourceTasks.filter((t) => {
      const taskName = t.master?.taskName?.toLowerCase() || '';
      const desc = t.master?.description?.toLowerCase() || '';
      const groupName = t.master?.group?.name?.toLowerCase() || '';
      const matchesSearch = !q || taskName.includes(q) || desc.includes(q) || groupName.includes(q);

      if (!matchesSearch) return false;
      if (activeFilter === 'ALL') return true;
      return (t.status || '').toUpperCase() === activeFilter;
    });
  }, [tasks, activeTasks, search, activeFilter]);

  // Count per active filter chip
  const filterCounts = useMemo(() => {
    return {
      ALL: activeTasks.length,
      PENDING: activeTasks.filter((t) => (t.status || '').toUpperCase() === 'PENDING').length,
      PENDING_REVIEW: activeTasks.filter((t) => (t.status || '').toUpperCase() === 'PENDING_REVIEW').length,
      MISSED: activeTasks.filter((t) => (t.status || '').toUpperCase() === 'MISSED').length,
      COMPLETED: tasks.filter((t) => (t.status || '').toUpperCase() === 'COMPLETED').length,
    };
  }, [activeTasks, tasks]);

  const renderStatusBadge = (status: ChecklistTask['status']) => {
    let bg = isDark ? '#262626' : '#f1f5f9';
    let color = theme.textSecondary;
    let label: string = status;

    if (status === 'COMPLETED') {
      bg = isDark ? 'rgba(34, 197, 94, 0.15)' : '#dcfce7';
      color = isDark ? '#4ade80' : '#15803d';
      label = 'Completed';
    } else if (status === 'PENDING_REVIEW') {
      bg = isDark ? 'rgba(168, 85, 247, 0.15)' : '#f3e8ff';
      color = isDark ? '#c084fc' : '#7e22ce';
      label = 'Review';
    } else if (status === 'PENDING') {
      bg = isDark ? primaryAlpha(0.12) : Brand.orangeBg;
      color = isDark ? Brand.lightOrange : Brand.deepOrange;
      label = 'Pending';
    } else if (status === 'MISSED') {
      bg = isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2';
      color = isDark ? '#f87171' : '#b91c1c';
      label = 'Missed';
    } else if (status === 'IN_PROGRESS') {
      bg = isDark ? 'rgba(59, 130, 246, 0.15)' : '#dbeafe';
      color = isDark ? '#60a5fa' : '#1d4ed8';
      label = 'In Progress';
    }

    return (
      <View style={[styles.statusBadge, { backgroundColor: bg }]}>
        <Text style={[styles.statusBadgeText, { color }]}>{label}</Text>
      </View>
    );
  };

  const selectedDataFields = useMemo(() => {
    return parseDataFields(selectedTask?.master?.dataFields);
  }, [selectedTask, parseDataFields]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Filter Chips Bar */}
      <View style={[styles.filterBar, { borderBottomColor: theme.border }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {(
            [
              { id: 'ALL', label: 'All Active' },
              { id: 'PENDING', label: 'Pending' },
              { id: 'PENDING_REVIEW', label: 'Review' },
              { id: 'MISSED', label: 'Missed' },
              { id: 'COMPLETED', label: 'Completed' },
            ] as const
          ).map((tab) => {
            const isActive = activeFilter === tab.id;
            const count = filterCounts[tab.id];
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveFilter(tab.id)}
                activeOpacity={0.7}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isActive ? pillBg : isDark ? '#141414' : '#ffffff',
                    borderColor: isActive ? Brand.orange : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: isActive ? Brand.orange : theme.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
                <View
                  style={[
                    styles.countPill,
                    {
                      backgroundColor: isActive
                        ? Brand.orange
                        : isDark
                          ? '#262626'
                          : '#f1f5f9',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countPillText,
                      { color: isActive ? '#ffffff' : theme.textMuted },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Checklist Items List */}
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        {loading && !refreshing ? (
          <SkeletonLoader type="list" count={4} />
        ) : filteredTasks.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIconBox, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
              <Feather name="check-square" size={28} color={theme.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No tasks found</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              {search
                ? `No checklist tasks match "${search}"`
                : 'No checklist tasks available for this filter.'}
            </Text>
          </View>
        ) : (
          <View style={[styles.cardGroup, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}>
            {filteredTasks.map((task, index) => {
              const isDone = task.status === 'COMPLETED';
              const isReview = task.status === 'PENDING_REVIEW';
              const isLast = index === filteredTasks.length - 1;
              const taskFields = parseDataFields(task.master?.dataFields);
              const requiresProof = !!task.master?.requiresProof;
              const hasDataFields = taskFields.length > 0;

              return (
                <TouchableOpacity
                  key={task.id}
                  style={[
                    styles.itemRow,
                    !isLast && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
                  ]}
                  activeOpacity={0.65}
                  onPress={() => handleOpenTask(task)}
                >
                  {/* Middle Details */}
                  <View style={styles.itemContent}>
                    <View style={styles.itemHeaderRow}>
                      <Text
                        style={[
                          styles.taskTitle,
                          { color: isDone ? (isDark ? '#9ca3af' : '#64748b') : theme.text },
                        ]}
                        numberOfLines={3}
                      >
                        {task.master?.taskName || 'Unnamed Task'}
                      </Text>
                    </View>

                    {task.master?.description ? (
                      <Text
                        style={[styles.taskDesc, { color: theme.textSecondary }]}
                        numberOfLines={2}
                      >
                        {task.master.description}
                      </Text>
                    ) : null}

                    {/* Metadata chips */}
                    <View style={styles.metaRow}>
                      {task.master?.group?.name ? (
                        <View style={[styles.metaChip, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                          <Feather name="folder" size={11} color={orangeIconColor} />
                          <Text style={[styles.metaChipText, { color: theme.textSecondary }]} numberOfLines={1}>
                            {task.master.group.name}
                          </Text>
                        </View>
                      ) : null}

                      {task.master?.plannedTime ? (
                        <View style={[styles.metaChip, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                          <Feather name="clock" size={11} color={theme.textMuted} />
                          <Text style={[styles.metaChipText, { color: theme.textSecondary }]}>
                            {task.master.plannedTime}
                          </Text>
                        </View>
                      ) : null}

                      {/* Required Proof Badge */}
                      {requiresProof && (
                        <View style={[styles.metaChip, { backgroundColor: isDark ? primaryAlpha(0.12) : Brand.orangeBg }]}>
                          <Feather name="camera" size={11} color={Brand.orange} />
                          <Text style={[styles.metaChipText, { color: Brand.orange, fontWeight: '600' }]}>
                            Proof Req
                          </Text>
                        </View>
                      )}

                      {/* Data Fields Badge */}
                      {hasDataFields && (
                        <View style={[styles.metaChip, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.12)' : '#eff6ff' }]}>
                          <Feather name="edit-3" size={11} color={isDark ? '#60a5fa' : '#2563eb'} />
                          <Text style={[styles.metaChipText, { color: isDark ? '#60a5fa' : '#2563eb', fontWeight: '600' }]}>
                            {taskFields.length} {taskFields.length === 1 ? 'Field' : 'Fields'}
                          </Text>
                        </View>
                      )}

                      {task.master?.frequency ? (
                        <View style={[styles.metaChip, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                          <Text style={[styles.metaChipText, { color: theme.textSecondary, textTransform: 'uppercase' }]}>
                            {task.master.frequency}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  {/* Right: Status Badge & Complete Button */}
                  <View style={styles.itemRight}>
                    {isDone || isReview ? (
                      <View style={styles.doneRow}>
                        {renderStatusBadge(task.status)}
                        <Feather name="chevron-right" size={15} color={theme.textMuted} />
                      </View>
                    ) : (
                      <>
                        {renderStatusBadge(task.status)}
                        <TouchableOpacity
                          style={[
                            styles.completeBtn,
                            { backgroundColor: Brand.orange },
                          ]}
                          activeOpacity={0.75}
                          disabled={completingTaskId === task.id}
                          onPress={() => handleDirectComplete(task)}
                        >
                          {completingTaskId === task.id ? (
                            <ActivityIndicator size="small" color="#ffffff" style={{ transform: [{ scale: 0.7 }] }} />
                          ) : (
                            <>
                              <Feather name={requiresProof || hasDataFields ? 'edit-2' : 'check'} size={12} color="#ffffff" />
                              <Text style={styles.completeBtnText}>
                                {requiresProof || hasDataFields ? 'Fill & Done' : 'Complete'}
                              </Text>
                            </>
                          )}
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Clean Bottom Action / Detail Modal Sheet with Keyboard Avoidance & Swipe Dismiss */}
      <Modal
        visible={!!selectedTask}
        animationType="none"
        transparent
        onRequestClose={closeWithAnimation}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Animated Fading Backdrop */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: 'rgba(0, 0, 0, 0.55)',
                opacity: backdropOpacity,
              },
            ]}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={handleBackdropPress}
            />
          </Animated.View>

          <Animated.View
            style={[
              styles.modalSheet,
              {
                backgroundColor: isDark ? '#121212' : '#ffffff',
                borderColor: theme.border,
                transform: [{ translateY }],
                maxHeight: keyboardHeight > 0 ? '94%' : '88%',
              },
            ]}
            {...panResponder.panHandlers}
          >
            {/* Sheet Handle / Interactive Slide Button */}
            <View style={styles.sheetHandleContainer} {...handlePanResponder.panHandlers}>
              <TouchableOpacity
                style={styles.sheetHandleTouchArea}
                activeOpacity={0.6}
                onPress={closeWithAnimation}
                hitSlop={{ top: 12, bottom: 12, left: 30, right: 30 }}
                accessibilityRole="button"
                accessibilityLabel="Close checklist details"
              >
                <View
                  style={[
                    styles.sheetHandle,
                    { backgroundColor: isDark ? '#525252' : '#cbd5e1' },
                  ]}
                />
              </TouchableOpacity>
            </View>

            {/* Sheet Header */}
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderTitleBox}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>Checklist Details</Text>
                <Text style={[styles.sheetSubtitle, { color: theme.textSecondary }]}>
                  Review task info & submit completion
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[styles.closeIconBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
              >
                <Feather name="x" size={16} color={theme.text} />
              </TouchableOpacity>
            </View>

            {selectedTask && (
              <ScrollView
                ref={scrollRef}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={styles.modalBody}
                scrollEventThrottle={16}
                onScroll={handleScroll}
                onScrollEndDrag={handleScrollEndDrag}
                bounces={true}
                overScrollMode="always"
                onLayout={(e) => {
                  setScrollViewHeight(e.nativeEvent.layout.height);
                }}
                contentContainerStyle={[
                  styles.modalScrollContent,
                  { paddingBottom: keyboardHeight > 0 ? (Platform.OS === 'ios' ? 24 : Math.min(keyboardHeight, 200)) : 24 },
                ]}
              >
                {/* Task Name */}
                <Text style={[styles.modalTaskName, { color: theme.text }]}>
                  {selectedTask.master?.taskName}
                </Text>

                {selectedTask.master?.description ? (
                  <Text style={[styles.modalTaskDesc, { color: theme.textSecondary }]}>
                    {selectedTask.master.description}
                  </Text>
                ) : null}

                {/* Key-Value Info List */}
                <View style={[styles.infoList, { borderColor: theme.border }]}>
                  <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                    <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Status</Text>
                    {renderStatusBadge(selectedTask.status)}
                  </View>

                  {selectedTask.master?.group?.name ? (
                    <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Group</Text>
                      <Text style={[styles.infoValue, { color: theme.text }]}>
                        {selectedTask.master.group.name}
                      </Text>
                    </View>
                  ) : null}

                  {selectedTask.master?.plannedTime ? (
                    <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Planned Time</Text>
                      <Text style={[styles.infoValue, { color: theme.text }]}>
                        {selectedTask.master.plannedTime}
                      </Text>
                    </View>
                  ) : null}

                  {selectedTask.master?.frequency ? (
                    <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Frequency</Text>
                      <Text style={[styles.infoValue, { color: theme.text }]}>
                        {selectedTask.master.frequency}
                      </Text>
                    </View>
                  ) : null}

                  <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                    <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Proof Policy</Text>
                    <Text style={[styles.infoValue, { color: selectedTask.master?.requiresProof ? Brand.orange : theme.text }]}>
                      {selectedTask.master?.requiresProof ? 'Mandatory (Photo / File)' : 'Not Required'}
                    </Text>
                  </View>

                  {selectedTask.master?.requiresApproval ? (
                    <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Approval</Text>
                      <Text style={[styles.infoValue, { color: isDark ? '#c084fc' : '#7e22ce' }]}>
                        Requires Manager Review
                      </Text>
                    </View>
                  ) : null}

                  {selectedTask.completedAt ? (
                    <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Completed On</Text>
                      <Text style={[styles.infoValue, { color: '#22c55e' }]}>
                        {new Date(selectedTask.completedAt).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                  ) : null}

                  {/* Attached Proof if already uploaded or completed */}
                  {selectedTask.proofUrl ? (
                    <View style={[styles.infoRow, selectedTask.remarks ? { borderBottomColor: theme.border } : null]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Attached Proof</Text>
                      <TouchableOpacity
                        style={styles.viewProofBtn}
                        onPress={() => {
                          const fullUrl = buildFileUrl(selectedTask.proofUrl, apiUrl);
                          if (fullUrl) {
                            Linking.openURL(fullUrl).catch(() => {
                              Alert.alert('Unable to Open', 'Could not open proof attachment link.');
                            });
                          }
                        }}
                      >
                        <Feather name="external-link" size={13} color={Brand.orange} />
                        <Text style={[styles.viewProofText, { color: Brand.orange }]}>View Proof File</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}

                  {selectedTask.remarks ? (
                    <View style={styles.infoRow}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Remarks</Text>
                      <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={2}>
                        {selectedTask.remarks}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Submitted Data Preview if task already has submitted dynamic data */}
                {selectedTask.submittedData &&
                  typeof selectedTask.submittedData === 'object' &&
                  Object.keys(selectedTask.submittedData).length > 0 && (
                    <View style={styles.submittedDataSection}>
                      <Text style={[styles.inputLabel, { color: theme.text }]}>Submitted Data Fields</Text>
                      <View style={[styles.infoList, { borderColor: theme.border, marginTop: 4 }]}>
                        {Object.entries(selectedTask.submittedData).map(([key, val], idx, arr) => (
                          <View
                            key={key}
                            style={[
                              styles.infoRow,
                              idx < arr.length - 1 && { borderBottomColor: theme.border },
                            ]}
                          >
                            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>{key}</Text>
                            <Text style={[styles.infoValue, { color: theme.text }]}>{String(val)}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}

                {/* --- INPUT SECTIONS (Active Tasks Only) --- */}
                {selectedTask.status !== 'COMPLETED' && selectedTask.status !== 'PENDING_REVIEW' && (
                  <>
                    {/* 1. Dynamic Data Fields Input Section */}
                    {selectedDataFields.length > 0 && (
                      <View
                        style={styles.inputSection}
                        onLayout={(e) => {
                          setDataFieldsSectionY(e.nativeEvent.layout.y);
                        }}
                      >
                        <View style={styles.sectionHeaderRow}>
                          <Feather name="file-text" size={14} color={Brand.orange} />
                          <Text style={[styles.inputLabel, { color: theme.text, marginBottom: 0 }]}>
                            Required Data Fields
                          </Text>
                        </View>
                        <View style={styles.dataFieldsContainer}>
                          {selectedDataFields.map((field, idx) => {
                            const isNum = field.type === 'NUMBER';
                            const val = dynamicData[field.label] !== undefined ? String(dynamicData[field.label]) : '';
                            return (
                              <View
                                key={field.id || `${field.label}_${idx}`}
                                style={styles.dataFieldItem}
                                onLayout={(e) => {
                                  fieldLayouts.current[field.label] = {
                                    y: e.nativeEvent.layout.y,
                                    height: e.nativeEvent.layout.height,
                                  };
                                }}
                              >
                                <View style={styles.dataFieldLabelRow}>
                                  <Text style={[styles.dataFieldLabel, { color: theme.text }]}>
                                    {field.label}
                                  </Text>
                                  {field.required ? (
                                    <Text style={styles.requiredStar}>* Required</Text>
                                  ) : (
                                    <Text style={[styles.optionalTag, { color: theme.textMuted }]}>Optional</Text>
                                  )}
                                </View>
                                <TextInput
                                  style={[
                                    styles.dataFieldInput,
                                    {
                                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                                      borderColor: theme.border,
                                      color: theme.text,
                                    },
                                  ]}
                                  placeholder={isNum ? '0.00' : `Enter ${field.label}...`}
                                  placeholderTextColor={theme.textMuted}
                                  keyboardType={isNum ? 'numeric' : 'default'}
                                  value={val}
                                  onChangeText={(text) => {
                                    setDynamicData((prev) => ({ ...prev, [field.label]: text }));
                                  }}
                                  onFocus={() => scrollToField(field.label)}
                                />
                              </View>
                            );
                          })}
                        </View>
                      </View>
                    )}

                    {/* 2. Photo / Document Proof Upload Section */}
                    {(selectedTask.master?.requiresProof || true) && (
                      <View style={styles.inputSection}>
                        <View style={styles.sectionHeaderRow}>
                          <Feather
                            name="camera"
                            size={14}
                            color={selectedTask.master?.requiresProof ? Brand.orange : theme.textSecondary}
                          />
                          <Text style={[styles.inputLabel, { color: theme.text, marginBottom: 0 }]}>
                            {selectedTask.master?.requiresProof ? 'Upload Photo Proof' : 'Attach Proof (Optional)'}
                          </Text>
                          {selectedTask.master?.requiresProof && (
                            <View style={styles.requiredPill}>
                              <Text style={styles.requiredPillText}>Mandatory *</Text>
                            </View>
                          )}
                        </View>

                        {proofFile ? (
                          <View
                            style={[
                              styles.attachedProofBox,
                              {
                                backgroundColor: isDark ? '#1a1a1a' : '#f0fdf4',
                                borderColor: isDark ? '#166534' : '#bbf7d0',
                              },
                            ]}
                          >
                            <View style={styles.attachedProofLeft}>
                              <Feather
                                name={proofFile.type?.includes('image') ? 'image' : 'file-text'}
                                size={20}
                                color={isDark ? '#4ade80' : '#16a34a'}
                              />
                              <View style={styles.attachedProofInfo}>
                                <Text style={[styles.attachedProofName, { color: theme.text }]} numberOfLines={1}>
                                  {proofFile.name}
                                </Text>
                                <Text style={[styles.attachedProofSize, { color: theme.textSecondary }]}>
                                  {proofFile.size
                                    ? `${(proofFile.size / 1024).toFixed(1)} KB • Attached`
                                    : 'Proof attached'}
                                </Text>
                              </View>
                            </View>
                            <TouchableOpacity
                              style={[styles.removeProofBtn, { backgroundColor: isDark ? '#262626' : '#e2e8f0' }]}
                              onPress={() => setProofFile(null)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <Feather name="x" size={14} color={isDark ? '#f87171' : '#ef4444'} />
                            </TouchableOpacity>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={[
                              styles.uploadProofBox,
                              {
                                backgroundColor: isDark ? '#161616' : '#fafafa',
                                borderColor: selectedTask.master?.requiresProof ? Brand.orange : theme.border,
                              },
                            ]}
                            activeOpacity={0.75}
                            onPress={handleSelectProofSource}
                          >
                            <View
                              style={[
                                styles.uploadIconCircle,
                                { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg },
                              ]}
                            >
                              <Feather name="upload-cloud" size={20} color={Brand.orange} />
                            </View>
                            <Text style={[styles.uploadProofTitle, { color: theme.text }]}>
                              {selectedTask.master?.requiresProof
                                ? 'Tap to Capture or Upload Proof *'
                                : 'Tap to Attach Proof Photo/File'}
                            </Text>
                            <Text style={[styles.uploadProofSubtitle, { color: theme.textMuted }]}>
                              Camera, Gallery, or Document Picker
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    )}

                    {/* 3. Remarks Input */}
                    <View
                      style={styles.inputSection}
                      onLayout={(e) => {
                        setRemarksY(e.nativeEvent.layout.y);
                        setRemarksHeight(e.nativeEvent.layout.height);
                      }}
                    >
                      <View style={styles.sectionHeaderRow}>
                        <Feather name="message-square" size={14} color={theme.textSecondary} />
                        <Text style={[styles.inputLabel, { color: theme.text, marginBottom: 0 }]}>
                          Completion Remarks
                        </Text>
                      </View>
                      <TextInput
                        style={[
                          styles.remarksInput,
                          {
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: theme.border,
                            color: theme.text,
                          },
                        ]}
                        placeholder="Add any verification note or completion remark (optional)..."
                        placeholderTextColor={theme.textMuted}
                        multiline
                        numberOfLines={3}
                        value={remarks}
                        onChangeText={setRemarks}
                        onFocus={scrollToRemarks}
                      />
                    </View>
                  </>
                )}

                {/* Action Buttons */}
                <View style={styles.sheetActions}>
                  {selectedTask.status === 'COMPLETED' ? (
                    <View style={[styles.completedBanner, { backgroundColor: isDark ? 'rgba(34, 197, 94, 0.12)' : '#dcfce7' }]}>
                      <Feather name="check-circle" size={20} color="#22c55e" />
                      <View style={styles.completedBannerTextBox}>
                        <Text style={[styles.completedBannerTitle, { color: isDark ? '#4ade80' : '#15803d' }]}>
                          Task Completed
                        </Text>
                        <Text style={[styles.completedBannerSubtitle, { color: isDark ? '#86efac' : '#166534' }]}>
                          This checklist task is verified and closed.
                        </Text>
                      </View>
                    </View>
                  ) : selectedTask.status === 'PENDING_REVIEW' ? (
                    <View style={[styles.completedBanner, { backgroundColor: isDark ? 'rgba(168, 85, 247, 0.12)' : '#f3e8ff' }]}>
                      <Feather name="clock" size={20} color={isDark ? '#c084fc' : '#7e22ce'} />
                      <View style={styles.completedBannerTextBox}>
                        <Text style={[styles.completedBannerTitle, { color: isDark ? '#c084fc' : '#7e22ce' }]}>
                          Under Review
                        </Text>
                        <Text style={[styles.completedBannerSubtitle, { color: isDark ? '#d8b4fe' : '#6b21a8' }]}>
                          This task has been submitted and is awaiting manager verification.
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.primaryBtn, { backgroundColor: Brand.orange }]}
                      onPress={handleConfirmComplete}
                      disabled={submitting || uploadingProof}
                      activeOpacity={0.8}
                    >
                      {submitting || uploadingProof ? (
                        <View style={styles.submittingRow}>
                          <ActivityIndicator size="small" color="#ffffff" />
                          <Text style={[styles.actionBtnText, { color: '#ffffff' }]}>
                            {uploadingProof ? 'Uploading Proof...' : 'Saving Task...'}
                          </Text>
                        </View>
                      ) : (
                        <>
                          <Feather name="check" size={16} color="#ffffff" />
                          <Text style={[styles.actionBtnText, { color: '#ffffff' }]}>
                            {selectedTask.master?.requiresApproval ? 'Submit for Review' : 'Mark as Done'}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              </ScrollView>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterBar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
  },
  filterScroll: {
    paddingHorizontal: 16,
    paddingRight: 24,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    flexShrink: 0,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    includeFontPadding: false,
  },
  countPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPillText: {
    fontSize: 10,
    fontWeight: '700',
    includeFontPadding: false,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: Platform.OS === 'ios' ? 140 : 120,
  },
  centerBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  cardGroup: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    gap: 12,
  },
  completeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    justifyContent: 'center',
    minWidth: 80,
  },
  completeBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  doneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemContent: {
    flex: 1,
    gap: 4,
  },
  itemHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  taskTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  taskDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  metaChipText: {
    fontSize: 11,
    fontWeight: '500',
  },
  itemRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
    includeFontPadding: false,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  modalDismissArea: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  sheetHandleContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  sheetHandleTouchArea: {
    paddingVertical: 6,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  sheetHeaderTitleBox: {
    flex: 1,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sheetSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    paddingHorizontal: 20,
  },
  modalScrollContent: {
    paddingTop: 4,
  },
  modalTaskName: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 6,
    lineHeight: 22,
  },
  modalTaskDesc: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  infoList: {
    marginTop: 14,
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  viewProofBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  viewProofText: {
    fontSize: 12,
    fontWeight: '700',
  },
  submittedDataSection: {
    marginTop: 16,
  },
  inputSection: {
    marginTop: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  requiredPill: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 'auto',
  },
  requiredPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ef4444',
  },
  dataFieldsContainer: {
    gap: 10,
  },
  dataFieldItem: {
    gap: 4,
  },
  dataFieldLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dataFieldLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  requiredStar: {
    fontSize: 11,
    color: '#ef4444',
    fontWeight: '600',
  },
  optionalTag: {
    fontSize: 11,
  },
  dataFieldInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  uploadProofBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  uploadIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  uploadProofTitle: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  uploadProofSubtitle: {
    fontSize: 11,
    textAlign: 'center',
  },
  attachedProofBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  attachedProofLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  attachedProofInfo: {
    flex: 1,
    gap: 2,
  },
  attachedProofName: {
    fontSize: 13,
    fontWeight: '600',
  },
  attachedProofSize: {
    fontSize: 11,
  },
  removeProofBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  remarksInput: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 13,
    textAlignVertical: 'top',
    minHeight: 70,
  },
  sheetActions: {
    marginTop: 22,
    marginBottom: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
  },
  primaryBtn: {},
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  submittingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
  },
  completedBannerTextBox: {
    flex: 1,
    gap: 2,
  },
  completedBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  completedBannerSubtitle: {
    fontSize: 12,
    lineHeight: 16,
  },
});
