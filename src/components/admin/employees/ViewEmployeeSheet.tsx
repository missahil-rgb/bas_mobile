// Breadcrumb: bas_mobile/src/components/admin/employees/ViewEmployeeSheet.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Platform,
  Linking,
  ActivityIndicator,
  Image,
  Alert,
  RefreshControl,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  AdminEmployee,
  EmployeeDocumentItem,
  adminEmployeeService,
} from '../../../services/adminEmployeeService';
import { buildFileUrl } from '../../../utils/fileHelper';

const COVER_IMAGE = require('../../../../assets/images/mobile-cover-image.png');

interface ViewEmployeeSheetProps {
  visible: boolean;
  onClose: () => void;
  employee: AdminEmployee | null;
  apiUrl: string;
  token: string;
  onEdit: (employee: AdminEmployee) => void;
  onToggleStatus: (employee: AdminEmployee) => void;
}

export const ViewEmployeeSheet: React.FC<ViewEmployeeSheetProps> = ({
  visible,
  onClose,
  employee,
  apiUrl,
  token,
  onEdit,
  onToggleStatus,
}) => {
  const { theme, isDark } = useTheme();
  const [documents, setDocuments] = useState<EmployeeDocumentItem[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  // Bottom Sheet gesture and dismiss logic matching LeaveApplyModal
  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
    backdropOpacity,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  // Cache last active employee so modal animates out gracefully without vanishing
  const [cachedEmployee, setCachedEmployee] = useState<AdminEmployee | null>(employee);
  useEffect(() => {
    if (employee) {
      setCachedEmployee(employee);
    }
  }, [employee]);

  const activeEmp = employee || cachedEmployee;

  // Fetch documents for the employee
  const fetchDocuments = useCallback(
    async (isRefresh = false) => {
      const empId = activeEmp?.id;
      if (!empId || !apiUrl || !token) return;
      if (isRefresh) setRefreshing(true);
      else setLoadingDocs(true);

      try {
        const docs = await adminEmployeeService.getEmployeeDocuments(apiUrl, token, empId);
        setDocuments(docs);
      } catch {
        setDocuments([]);
      } finally {
        setLoadingDocs(false);
        setRefreshing(false);
      }
    },
    [activeEmp?.id, apiUrl, token]
  );

  useEffect(() => {
    if (visible && activeEmp?.id) {
      setAvatarError(false);
      fetchDocuments();
    }
  }, [visible, activeEmp?.id, fetchDocuments]);

  if (!activeEmp) return null;

  // Design Tokens referencing Staff Profile (src/app/staff/profile.tsx)
  const bg = isDark ? '#000000' : '#ffffff';
  const cardBg = isDark ? '#121212' : '#ffffff';
  const dividerColor = isDark ? '#1f1f1f' : '#f1f5f9';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const textMutedColor = isDark ? '#94a3b8' : '#64748b';

  const orangeAccent = Brand.orange; // #F97316
  const orangeIconColor = isDark ? '#fb923c' : '#ea580c';
  const avatarBorderColor = isDark ? 'rgba(249, 115, 22, 0.45)' : '#fed7aa';
  const avatarFallbackBg = isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed';
  const pillBg = isDark ? 'rgba(249, 115, 22, 0.10)' : '#fff7ed';
  const pillBorder = isDark ? 'rgba(249, 115, 22, 0.22)' : '#ffedd5';
  const pillText = isDark ? '#fb923c' : '#c2410c';

  const fullName =
    `${activeEmp.firstName || ''} ${activeEmp.lastName || ''}`.trim() || activeEmp.name || 'Employee';
  const deptName =
    typeof activeEmp.department === 'object'
      ? activeEmp.department?.name
      : activeEmp.department || 'General';
  const email = activeEmp.email || activeEmp.user?.email || '';
  const phone = activeEmp.phoneNumber || '';
  const username =
    activeEmp.user?.username || (activeEmp.email ? activeEmp.email.split('@')[0] : 'employee');
  const isActive = activeEmp.status === 'ACTIVE';
  const empId = activeEmp.id ? activeEmp.id.substring(0, 8).toUpperCase() : 'EMP';

  const initials = (
    (activeEmp.firstName?.[0] || activeEmp.name?.[0] || 'E') +
    (activeEmp.lastName?.[0] || '')
  ).toUpperCase();

  const avatarUri = useMemo(() => {
    if (!activeEmp.profilePicture || avatarError) return null;
    return buildFileUrl(activeEmp.profilePicture, apiUrl);
  }, [activeEmp.profilePicture, apiUrl, avatarError]);

  const handleCall = () => {
    if (!phone) {
      Alert.alert('No Phone', 'This employee has no phone number registered.');
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert('Error', 'Unable to dial phone number.');
    });
  };

  const handleEmail = () => {
    if (!email) {
      Alert.alert('No Email', 'This employee has no email address registered.');
      return;
    }
    Linking.openURL(`mailto:${email}`).catch(() => {
      Alert.alert('Error', 'Unable to open email client.');
    });
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const getDocFileIcon = (fileUrl?: string) => {
    const ext = (fileUrl || '').split('.').pop()?.toLowerCase();
    if (ext === 'pdf') {
      return {
        icon: 'file-text' as const,
        color: '#ef4444',
        bg: isDark ? 'rgba(239,68,68,0.15)' : '#fee2e2',
      };
    }
    if (ext === 'jpg' || ext === 'jpeg' || ext === 'png' || ext === 'webp') {
      return {
        icon: 'image' as const,
        color: '#3b82f6',
        bg: isDark ? 'rgba(59,130,246,0.15)' : '#dbeafe',
      };
    }
    return {
      icon: 'file' as const,
      color: '#8b5cf6',
      bg: isDark ? 'rgba(139,92,246,0.15)' : '#ede9fe',
    };
  };

  const getDocStatusConfig = (status?: string) => {
    switch (status) {
      case 'VALID':
        return {
          label: 'Verified',
          color: '#16a34a',
          bg: isDark ? 'rgba(22,163,74,0.18)' : '#dcfce7',
          icon: 'check-circle' as const,
        };
      case 'UNDER_REVIEW':
        return {
          label: 'Reviewing',
          color: '#d97706',
          bg: isDark ? 'rgba(217,119,6,0.18)' : '#fef3c7',
          icon: 'clock' as const,
        };
      case 'REJECTED':
        return {
          label: 'Rejected',
          color: '#dc2626',
          bg: isDark ? 'rgba(220,38,38,0.18)' : '#fee2e2',
          icon: 'x-circle' as const,
        };
      case 'EXPIRED':
        return {
          label: 'Expired',
          color: '#f43f5e',
          bg: isDark ? 'rgba(244,63,94,0.18)' : '#ffe4e6',
          icon: 'alert-triangle' as const,
        };
      default:
        return {
          label: status || 'Uploaded',
          color: '#94a3b8',
          bg: isDark ? 'rgba(148,163,184,0.18)' : '#f1f5f9',
          icon: 'file' as const,
        };
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: 'rgba(0, 0, 0, 0.65)', opacity: backdropOpacity },
          ]}
        />
        <TouchableOpacity
          style={styles.touchOutside}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.modalSheet,
            {
              backgroundColor: cardBg,
              borderTopColor: dividerColor,
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Drag Handle (Image 2 style) */}
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#4b5563' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header Bar matching LeaveApplyModal (Image 2) */}
          <View style={styles.modalHeader}>
            <View style={styles.headerTitleWrap}>
              <View style={[styles.headerIcon, { backgroundColor: Brand.orange }]}>
                <Feather name="user" size={16} color="#ffffff" />
              </View>
              <View style={styles.headerTextWrap}>
                <Text style={[styles.modalTitle, { color: textColor }]}>Employee Details</Text>
                <Text style={[styles.modalSub, { color: textMutedColor }]}>
                  {fullName} • {deptName}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {/* Status Header Badge */}
              <View
                style={[
                  styles.statusHeaderBadge,
                  {
                    backgroundColor: isActive
                      ? isDark
                        ? 'rgba(16,185,129,0.15)'
                        : '#ecfdf5'
                      : isDark
                        ? 'rgba(239,68,68,0.15)'
                        : '#fef2f2',
                    borderColor: isActive ? '#10b981' : '#ef4444',
                  },
                ]}
              >
                <View
                  style={[
                    styles.statusHeaderDot,
                    { backgroundColor: isActive ? '#10b981' : '#ef4444' },
                  ]}
                />
                <Text
                  style={[
                    styles.statusHeaderBadgeText,
                    { color: isActive ? '#10b981' : '#ef4444' },
                  ]}
                >
                  {isActive ? 'ACTIVE' : 'INACTIVE'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
                  },
                ]}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Feather name="x" size={18} color={textColor} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Scrollable Profile Content with RefreshControl */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            style={[styles.scrollContainer, { backgroundColor: bg }]}
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchDocuments(true)}
                tintColor={Brand.orange}
                colors={[Brand.orange]}
              />
            }
          >
          {/* Cover Banner (Reference: staff/profile.tsx) */}
          <View style={[styles.coverBannerWrap, { backgroundColor: isDark ? '#0f172a' : '#f8fafc' }]}>
            <Image source={COVER_IMAGE} style={styles.coverBannerImg} resizeMode="cover" />
            <View
              style={[
                styles.coverBannerOverlay,
                {
                  backgroundColor: isDark
                    ? 'rgba(0, 0, 0, 0.40)'
                    : 'rgba(15, 23, 42, 0.05)',
                },
              ]}
            />

            {/* Enterprise Tag Badge */}
            <View style={styles.coverBrandBadge}>
              <Feather name="shield" size={11} color="#f97316" />
              <Text style={styles.coverBrandText}>ENTERPRISE VERIFIED</Text>
            </View>
          </View>

          {/* Hero Section Container */}
          <View style={styles.heroSection}>
            {/* Avatar Circle */}
            <View
              style={[
                styles.avatarRing,
                {
                  borderColor: avatarBorderColor,
                  backgroundColor: isDark ? '#000000' : '#ffffff',
                },
              ]}
            >
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={styles.avatarImg}
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <View
                  style={[
                    styles.avatarFallback,
                    {
                      backgroundColor: avatarFallbackBg,
                      borderColor: isDark ? '#141414' : '#ffffff',
                    },
                  ]}
                >
                  <Text style={[styles.avatarInitials, { color: orangeIconColor }]}>
                    {initials}
                  </Text>
                </View>
              )}
            </View>

            {/* Name without tick sign */}
            <View style={styles.heroNameRow}>
              <Text style={[styles.heroName, { color: textColor }]}>{fullName}</Text>
            </View>

            <Text style={[styles.heroUsername, { color: textMutedColor }]}>
              @{username}
            </Text>

            {/* Department, Role, and Joined Date Tag Pills */}
            <View style={styles.tagRow}>
              <View style={[styles.tagPill, { backgroundColor: pillBg, borderColor: pillBorder }]}>
                <Text style={[styles.tagText, { color: pillText }]}>
                  ID: #{empId}
                </Text>
              </View>

              <View style={[styles.tagPill, { backgroundColor: pillBg, borderColor: pillBorder }]}>
                <Text style={[styles.tagText, { color: pillText }]}>
                  {deptName} • {activeEmp.designation || 'Staff'}
                </Text>
              </View>

              {(activeEmp.dateOfJoining || activeEmp.createdAt) && (
                <View style={[styles.tagPill, { backgroundColor: pillBg, borderColor: pillBorder }]}>
                  <Feather name="calendar" size={11} color={pillText} style={{ marginRight: 4 }} />
                  <Text style={[styles.tagText, { color: pillText }]}>
                    Joined {formatDate(activeEmp.dateOfJoining || activeEmp.createdAt)}
                  </Text>
                </View>
              )}
            </View>

            {/* Action Buttons Row */}
            <View style={styles.actionsRow}>
              {/* Primary Action Button: Edit Profile */}
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => {
                  closeWithAnimation();
                  setTimeout(() => {
                    onEdit(activeEmp);
                  }, 200);
                }}
                style={[styles.primaryActionBtn, { backgroundColor: orangeAccent }]}
              >
                <Feather name="edit-2" size={14} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.primaryActionBtnText}>Edit Record</Text>
              </TouchableOpacity>

              {/* Quick Phone Call Button */}
              {phone ? (
                <TouchableOpacity
                  style={[
                    styles.quickIconBtn,
                    { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9', borderColor: dividerColor },
                  ]}
                  onPress={handleCall}
                  activeOpacity={0.7}
                  accessibilityLabel="Call Employee"
                >
                  <Feather name="phone" size={15} color="#10b981" />
                </TouchableOpacity>
              ) : null}

              {/* Quick Email Button */}
              {email ? (
                <TouchableOpacity
                  style={[
                    styles.quickIconBtn,
                    { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9', borderColor: dividerColor },
                  ]}
                  onPress={handleEmail}
                  activeOpacity={0.7}
                  accessibilityLabel="Email Employee"
                >
                  <Feather name="mail" size={15} color="#3b82f6" />
                </TouchableOpacity>
              ) : null}

              {/* Secondary Action Button: Toggle Active/Inactive */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  closeWithAnimation();
                  setTimeout(() => {
                    onToggleStatus(activeEmp);
                  }, 200);
                }}
                style={[
                  styles.secondaryActionBtn,
                  {
                    backgroundColor: isActive
                      ? isDark
                        ? 'rgba(239,68,68,0.1)'
                        : '#fef2f2'
                      : isDark
                        ? 'rgba(16,185,129,0.1)'
                        : '#ecfdf5',
                    borderColor: isActive ? '#ef4444' : '#10b981',
                  },
                ]}
              >
                <Feather
                  name={isActive ? 'user-x' : 'user-check'}
                  size={14}
                  color={isActive ? '#ef4444' : '#10b981'}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.secondaryActionBtnText,
                    { color: isActive ? '#ef4444' : '#10b981' },
                  ]}
                >
                  {isActive ? 'Deactivate' : 'Activate'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Separation Line */}
          <View style={[styles.dividerLine, { backgroundColor: dividerColor }]} />

          {/* SECTION 1: Personal Details (Reference: staff/profile.tsx) */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.headingAccentBar} />
              <Text style={[styles.sectionHeading, { color: textMutedColor }]}>
                Personal details
              </Text>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="mail" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Email</Text>
              </View>
              {email ? (
                <TouchableOpacity onPress={handleEmail} style={{ flex: 1, alignItems: 'flex-end' }}>
                  <Text
                    style={[styles.infoValue, { color: '#3b82f6', textDecorationLine: 'underline' }]}
                    numberOfLines={1}
                  >
                    {email}
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={[styles.infoValue, { color: textMutedColor }]}>—</Text>
              )}
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="phone" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Phone</Text>
              </View>
              {phone ? (
                <TouchableOpacity onPress={handleCall}>
                  <Text
                    style={[styles.infoValue, { color: '#10b981', textDecorationLine: 'underline' }]}
                  >
                    {phone}
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={[styles.infoValue, { color: textMutedColor }]}>—</Text>
              )}
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="user" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Gender</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>
                {activeEmp.gender || '—'}
              </Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="calendar" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Date of birth</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>
                {formatDate(activeEmp.dateOfBirth)}
              </Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="map-pin" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Address</Text>
              </View>
              <Text
                style={[styles.infoValue, { color: textColor, flex: 1, textAlign: 'right' }]}
              >
                {activeEmp.address || '—'}
              </Text>
            </View>
          </View>

          {/* Separation Line */}
          <View style={[styles.dividerLine, { backgroundColor: dividerColor }]} />

          {/* SECTION 2: Work & Role (Reference: staff/profile.tsx) */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.headingAccentBar} />
              <Text style={[styles.sectionHeading, { color: textMutedColor }]}>
                Work & Employment
              </Text>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="hash" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Employee ID</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>#{empId}</Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="layers" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Department</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>{deptName}</Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="briefcase" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Designation</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>
                {activeEmp.designation || 'Staff'}
              </Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="shield" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Account Status</Text>
              </View>
              <Text
                style={[
                  styles.infoValue,
                  { color: isActive ? '#10b981' : '#ef4444', fontWeight: '800' },
                ]}
              >
                {isActive ? 'Active Employee' : 'Deactivated'}
              </Text>
            </View>
            <View style={[styles.rowDivider, { backgroundColor: dividerColor }]} />

            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Feather name="clock" size={15} color={orangeIconColor} style={styles.infoIcon} />
                <Text style={[styles.infoLabel, { color: textMutedColor }]}>Date joined</Text>
              </View>
              <Text style={[styles.infoValue, { color: textColor }]}>
                {formatDate(activeEmp.dateOfJoining || activeEmp.createdAt)}
              </Text>
            </View>
          </View>

          {/* Separation Line */}
          <View style={[styles.dividerLine, { backgroundColor: dividerColor }]} />

          {/* SECTION 3: Employment & Verified Documents */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeadingRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <View style={styles.headingAccentBar} />
                <Text style={[styles.sectionHeading, { color: textMutedColor }]}>
                  EMPLOYMENT & VERIFIED DOCUMENTS
                </Text>
                {documents.length > 0 && (
                  <View
                    style={[
                      styles.docCountBadge,
                      { backgroundColor: isDark ? 'rgba(249,115,22,0.18)' : '#fff7ed' },
                    ]}
                  >
                    <Text style={[styles.docCountText, { color: Brand.orange }]}>
                      {documents.length}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {loadingDocs ? (
              <View style={styles.docsLoadingBox}>
                <ActivityIndicator size="small" color={orangeAccent} />
                <Text style={[styles.docsLoadingText, { color: textMutedColor }]}>
                  Loading verified documents...
                </Text>
              </View>
            ) : documents.length === 0 ? (
              <View style={[styles.emptyDocsBox, { borderColor: dividerColor }]}>
                <Feather name="folder" size={24} color={textMutedColor} />
                <Text style={[styles.emptyDocsTitle, { color: textColor }]}>
                  No Documents Uploaded
                </Text>
                <Text style={[styles.emptyDocsSub, { color: textMutedColor }]}>
                  KYC, offer letters, and ID proofs for this employee will appear here.
                </Text>
              </View>
            ) : (
              <View style={styles.docsList}>
                {documents.map((doc) => {
                  const cfg = getDocStatusConfig(doc.status);
                  const fileCfg = getDocFileIcon(doc.fileUrl || doc.filePath);
                  const fileUrl = buildFileUrl(doc.fileUrl || doc.filePath, apiUrl);

                  return (
                    <TouchableOpacity
                      key={doc.id}
                      style={[
                        styles.docCard,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: dividerColor,
                        },
                      ]}
                      activeOpacity={0.7}
                      onPress={() => {
                        if (fileUrl) {
                          Linking.openURL(fileUrl).catch(() => {
                            Alert.alert('Error', 'Unable to open document file.');
                          });
                        }
                      }}
                    >
                      <View style={styles.docCardLeft}>
                        <View style={[styles.docFileIconWrap, { backgroundColor: fileCfg.bg }]}>
                          <Feather name={fileCfg.icon} size={16} color={fileCfg.color} />
                        </View>
                        <View style={styles.docCardTextWrap}>
                          <Text style={[styles.docCardName, { color: textColor }]} numberOfLines={1}>
                            {doc.fileName || doc.documentType}
                          </Text>
                          <Text style={[styles.docCardMeta, { color: textMutedColor }]}>
                            {doc.documentType} • {formatDate(doc.createdAt)}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.docCardRight}>
                        <View style={[styles.docStatusBadge, { backgroundColor: cfg.bg }]}>
                          <Text style={[styles.docStatusText, { color: cfg.color }]}>
                            {cfg.label}
                          </Text>
                        </View>
                        <Feather name="external-link" size={13} color={textMutedColor} />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      </Animated.View>
    </View>
  </Modal>
);
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  touchOutside: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    maxHeight: '88%',
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 6,
    width: '100%',
  },
  dragHandle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.1)',
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusHeaderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusHeaderDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusHeaderBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Platform.OS === 'ios' ? 44 : 36,
  },
  coverBannerWrap: {
    width: '100%',
    height: 125,
    position: 'relative',
    overflow: 'hidden',
  },
  coverBannerImg: {
    width: '100%',
    height: '100%',
  },
  coverBannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  coverBrandBadge: {
    position: 'absolute',
    top: 12,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  coverBrandText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  heroSection: {
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: -42,
    marginBottom: 8,
  },
  avatarRing: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 3,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 26,
    fontWeight: '900',
  },
  heroNameRow: {
    marginTop: 10,
    alignItems: 'center',
  },
  heroName: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  heroUsername: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 3,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 18,
    width: '100%',
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 16,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryActionBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
  secondaryActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  quickIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerLine: {
    height: 1,
    marginVertical: 14,
    marginHorizontal: 16,
  },
  sectionBlock: {
    paddingHorizontal: 20,
    paddingVertical: 6,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  headingAccentBar: {
    width: 3,
    height: 14,
    borderRadius: 2,
    backgroundColor: Brand.orange,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  docCountBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 6,
  },
  docCountText: {
    fontSize: 10,
    fontWeight: '800',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  infoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoIcon: {
    width: 18,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  docsLoadingBox: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 8,
  },
  docsLoadingText: {
    fontSize: 12,
    fontWeight: '500',
  },
  emptyDocsBox: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 6,
  },
  emptyDocsTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  emptyDocsSub: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
    maxWidth: 240,
  },
  docsList: {
    gap: 8,
    marginTop: 6,
  },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  docCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  docFileIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docCardTextWrap: {
    flex: 1,
  },
  docCardName: {
    fontSize: 13,
    fontWeight: '700',
  },
  docCardMeta: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 2,
  },
  docCardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  docStatusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  docStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },
});
