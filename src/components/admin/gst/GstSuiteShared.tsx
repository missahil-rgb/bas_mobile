import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { hapticFeedback } from '../../../utils/haptics';
import { TallyBottomSheet } from '../tally-suite';
import { GstSuiteProfile, adminGstSuiteService } from './adminGstSuiteService';

export const GST_YEARS = ['2023-24', '2024-25', '2025-26', '2026-27'];

export const GST_MONTHS = [
  { value: '04', label: 'April (04)' },
  { value: '05', label: 'May (05)' },
  { value: '06', label: 'June (06)' },
  { value: '07', label: 'July (07)' },
  { value: '08', label: 'August (08)' },
  { value: '09', label: 'September (09)' },
  { value: '10', label: 'October (10)' },
  { value: '11', label: 'November (11)' },
  { value: '12', label: 'December (12)' },
  { value: '01', label: 'January (01)' },
  { value: '02', label: 'February (02)' },
  { value: '03', label: 'March (03)' },
];

export const getCalendarYearFromFy = (fy: string, month: string): string => {
  const parts = fy.split('-');
  const startYr = parseInt(parts[0] || '2025', 10);
  const m = parseInt(month, 10);
  if (m >= 1 && m <= 3) return String(startYr + 1);
  return String(startYr);
};

export const getProfileDisplayName = (p?: GstSuiteProfile | null): string => {
  if (!p) return 'Select GSTIN';
  return (
    p.tradeName ||
    p.legalName ||
    p.client?.companyName ||
    [p.client?.firstName, p.client?.lastName].filter(Boolean).join(' ') ||
    p.gstin
  );
};

export interface GstContextBarProps {
  profiles: GstSuiteProfile[];
  selectedProfile: GstSuiteProfile | null;
  onSelectProfile: (p: GstSuiteProfile) => void;
  selectedYear?: string;
  onSelectYear?: (y: string) => void;
  selectedMonth?: string;
  onSelectMonth?: (m: string) => void;
  showMonth?: boolean;
  onRefreshLive?: () => void;
  refreshingLive?: boolean;
  onOpenOtp?: () => void;
}

export interface GstHeaderCardProps {
  title: string;
  subtitle?: string;
  profile: GstSuiteProfile | null;
  badgeText?: string;
}

export const GstHeaderCard: React.FC<GstHeaderCardProps> = ({
  title,
  subtitle,
  profile,
  badgeText = 'GST Portal',
}) => {
  const { isDark } = useTheme();
  const cardBg = isDark ? '#141414' : '#ffffff';
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const sessionActive = Boolean(
    profile?.tokenExpiry && new Date(profile.tokenExpiry).getTime() > Date.now()
  );

  return (
    <View style={[styles.headerCard, { backgroundColor: cardBg, borderColor }]}>
      <View style={styles.headerTopRow}>
        <Text style={[styles.headerMainTitle, { color: isDark ? '#ffffff' : '#0f172a' }]} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.headerHint}>
          <Feather name="shield" size={12} color={Brand.orange} />
          <Text style={styles.headerHintText}>{badgeText}</Text>
        </View>
      </View>

      <View
        style={[
          styles.headerMetaRow,
          {
            borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
          },
        ]}
      >
        <View style={styles.headerMetaCol}>
          <View style={[styles.metaDot, { backgroundColor: '#3b82f6' }]} />
          <Text style={[styles.metaText, { color: isDark ? '#a3a3a3' : '#64748b' }]} numberOfLines={1}>
            {profile?.gstin || 'No GSTIN'}
          </Text>
        </View>
        <View style={styles.headerMetaCol}>
          <View style={[styles.metaDot, { backgroundColor: sessionActive ? '#10b981' : '#f59e0b' }]} />
          <Text
            style={[
              styles.metaText,
              { color: sessionActive ? '#10b981' : '#f59e0b' },
            ]}
          >
            {sessionActive ? 'OTP Active' : 'OTP Needed'}
          </Text>
        </View>
        {subtitle ? (
          <Text style={[styles.metaText, { color: isDark ? '#d4d4d8' : '#334155', flexShrink: 1 }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

export const GstContextBar: React.FC<GstContextBarProps> = ({
  profiles,
  selectedProfile,
  onSelectProfile,
  selectedYear,
  onSelectYear,
  selectedMonth,
  onSelectMonth,
  showMonth = true,
  onRefreshLive,
  refreshingLive,
  onOpenOtp,
}) => {
  const { theme, isDark } = useTheme();
  const [profileSheet, setProfileSheet] = useState(false);
  const [periodSheet, setPeriodSheet] = useState(false);

  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const cardBg = isDark ? '#141414' : '#ffffff';

  const sessionActive = Boolean(
    selectedProfile?.tokenExpiry && new Date(selectedProfile.tokenExpiry).getTime() > Date.now()
  );

  const monthLabel =
    GST_MONTHS.find((m) => m.value === selectedMonth)?.label || selectedMonth || '';

  return (
    <View style={styles.barWrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.barRow}
      >
        {/* Profile / GSTIN Picker */}
        <TouchableOpacity
          activeOpacity={0.78}
          onPress={() => {
            hapticFeedback.selection();
            setProfileSheet(true);
          }}
          style={[styles.pillBtn, { backgroundColor: cardBg, borderColor }]}
        >
          <Feather name="briefcase" size={13} color={Brand.orange} />
          <Text style={[styles.pillText, { color: theme.text }]} numberOfLines={1}>
            {selectedProfile ? selectedProfile.gstin : 'Select GSTIN'}
          </Text>
          <Feather name="chevron-down" size={13} color={theme.textSecondary} />
        </TouchableOpacity>

        {/* FY / Month Picker */}
        {selectedYear && onSelectYear && (
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => {
              hapticFeedback.selection();
              setPeriodSheet(true);
            }}
            style={[styles.pillBtn, { backgroundColor: cardBg, borderColor }]}
          >
            <Feather name="calendar" size={13} color="#6366f1" />
            <Text style={[styles.pillText, { color: theme.text }]} numberOfLines={1}>
              {showMonth && selectedMonth ? `${monthLabel.split(' ')[0]} · FY ${selectedYear}` : `FY ${selectedYear}`}
            </Text>
            <Feather name="chevron-down" size={13} color={theme.textSecondary} />
          </TouchableOpacity>
        )}

        {/* Portal OTP Session Pill */}
        {selectedProfile && onOpenOtp && (
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => {
              hapticFeedback.selection();
              onOpenOtp();
            }}
            style={[
              styles.pillBtn,
              {
                backgroundColor: sessionActive
                  ? isDark
                    ? 'rgba(16,185,129,0.14)'
                    : '#ecfdf5'
                  : isDark
                    ? 'rgba(245,158,11,0.14)'
                    : '#fffbeb',
                borderColor: sessionActive
                  ? isDark
                    ? 'rgba(16,185,129,0.35)'
                    : '#a7f3d0'
                  : isDark
                    ? 'rgba(245,158,11,0.35)'
                    : '#fde68a',
              },
            ]}
          >
            <Feather
              name={sessionActive ? 'check-circle' : 'key'}
              size={13}
              color={sessionActive ? '#10b981' : '#f59e0b'}
            />
            <Text
              style={[
                styles.pillText,
                { color: sessionActive ? '#10b981' : '#f59e0b' },
              ]}
            >
              {sessionActive ? 'OTP Active' : 'Verify OTP'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Live Portal Sync */}
        {onRefreshLive && (
          <TouchableOpacity
            activeOpacity={0.78}
            disabled={refreshingLive}
            onPress={() => {
              hapticFeedback.selection();
              onRefreshLive();
            }}
            style={[
              styles.pillBtn,
              { backgroundColor: primaryAlpha(0.14), borderColor: Brand.orange },
            ]}
          >
            {refreshingLive ? (
              <ActivityIndicator size="small" color={Brand.orange} />
            ) : (
              <Feather name="refresh-cw" size={13} color={Brand.orange} />
            )}
            <Text style={[styles.pillText, { color: Brand.orange }]}>Live Sync</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Profile Picker Sheet */}
      <TallyBottomSheet
        visible={profileSheet}
        onClose={() => setProfileSheet(false)}
        title="Select GSTIN Profile"
      >
        <ScrollView style={{ maxHeight: 360 }}>
          {profiles.map((p) => {
            const active = selectedProfile?.id === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                onPress={() => {
                  hapticFeedback.selection();
                  onSelectProfile(p);
                  setProfileSheet(false);
                }}
                style={[
                  styles.sheetRow,
                  {
                    borderBottomColor: borderColor,
                    backgroundColor: active ? primaryAlpha(0.1) : 'transparent',
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.sheetTitle, { color: active ? Brand.orange : theme.text }]}>
                    {p.gstin}
                  </Text>
                  <Text style={[styles.sheetSub, { color: theme.textSecondary }]} numberOfLines={1}>
                    {getProfileDisplayName(p)}
                  </Text>
                </View>
                {active && <Feather name="check" size={16} color={Brand.orange} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </TallyBottomSheet>

      {/* Period Picker Sheet */}
      <TallyBottomSheet
        visible={periodSheet}
        onClose={() => setPeriodSheet(false)}
        title="Select Financial Year & Period"
      >
        <View style={{ gap: 14, paddingBottom: 16 }}>
          {onSelectYear && (
            <View style={{ gap: 8 }}>
              <Text style={[styles.sheetLabel, { color: theme.textSecondary }]}>
                FINANCIAL YEAR
              </Text>
              <View style={styles.chipWrap}>
                {GST_YEARS.map((yr) => {
                  const active = selectedYear === yr;
                  return (
                    <TouchableOpacity
                      key={yr}
                      onPress={() => {
                        hapticFeedback.selection();
                        onSelectYear(yr);
                        if (!showMonth) setPeriodSheet(false);
                      }}
                      style={[
                        styles.periodChip,
                        {
                          borderColor: active ? Brand.orange : borderColor,
                          backgroundColor: active ? primaryAlpha(0.14) : cardBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.periodChipText,
                          { color: active ? Brand.orange : theme.text },
                        ]}
                      >
                        FY {yr}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {showMonth && onSelectMonth && (
            <View style={{ gap: 8 }}>
              <Text style={[styles.sheetLabel, { color: theme.textSecondary }]}>
                RETURN PERIOD (MONTH)
              </Text>
              <View style={styles.chipWrap}>
                {GST_MONTHS.map((m) => {
                  const active = selectedMonth === m.value;
                  return (
                    <TouchableOpacity
                      key={m.value}
                      onPress={() => {
                        hapticFeedback.selection();
                        onSelectMonth(m.value);
                        setPeriodSheet(false);
                      }}
                      style={[
                        styles.periodChip,
                        {
                          borderColor: active ? Brand.orange : borderColor,
                          backgroundColor: active ? primaryAlpha(0.14) : cardBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.periodChipText,
                          { color: active ? Brand.orange : theme.text },
                        ]}
                      >
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}
        </View>
      </TallyBottomSheet>
    </View>
  );
};

export interface GstOtpModalProps {
  visible: boolean;
  apiUrl: string | null;
  token: string | null;
  profile: GstSuiteProfile | null;
  onClose: () => void;
  onVerified: () => void;
}

export const GstOtpModal: React.FC<GstOtpModalProps> = ({
  visible,
  apiUrl,
  token,
  profile,
  onClose,
  onVerified,
}) => {
  const { theme, isDark } = useTheme();
  const [otp, setOtp] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  if (!profile) return null;

  const handleSendOtp = async () => {
    if (!apiUrl || !token) return;
    setSending(true);
    try {
      await adminGstSuiteService.authenticateSandbox(apiUrl, token);
      await adminGstSuiteService.generateOtp(apiUrl, token, profile.id);
      hapticFeedback.success();
      Alert.alert('OTP Sent', `OTP requested for ${profile.gstin}. Check registered mobile/email.`);
    } catch (e: any) {
      Alert.alert('OTP Error', e?.message || 'Unable to send GST Portal OTP.');
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async () => {
    if (!otp.trim() || !apiUrl || !token) {
      Alert.alert('Enter OTP', 'Please enter the 6-digit OTP.');
      return;
    }
    setVerifying(true);
    try {
      await adminGstSuiteService.verifyOtp(apiUrl, token, profile.id, otp.trim());
      hapticFeedback.success();
      setOtp('');
      onVerified();
      onClose();
    } catch (e: any) {
      Alert.alert('Verification Failed', e?.message || 'Invalid or expired OTP.');
    } finally {
      setVerifying(false);
    }
  };

  const borderColor = isDark ? '#262626' : '#e2e8f0';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.modalCard,
            { backgroundColor: isDark ? '#141414' : '#ffffff', borderColor },
          ]}
        >
          <View style={styles.modalHead}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>GST Portal OTP</Text>
              <Text style={[styles.sheetSub, { color: theme.textSecondary }]}>
                {profile.gstin} • {getProfileDisplayName(profile)}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Feather name="x" size={18} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleSendOtp}
            disabled={sending}
            style={[styles.otpSendBtn, { borderColor: Brand.orange }]}
          >
            {sending ? (
              <ActivityIndicator size="small" color={Brand.orange} />
            ) : (
              <>
                <Feather name="send" size={14} color={Brand.orange} />
                <Text style={styles.otpSendText}>Request / Send OTP</Text>
              </>
            )}
          </TouchableOpacity>

          <TextInput
            value={otp}
            onChangeText={setOtp}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="Enter 6-digit OTP"
            placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
            style={[
              styles.otpInput,
              {
                color: theme.text,
                borderColor,
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
              },
            ]}
          />

          <TouchableOpacity
            onPress={handleVerify}
            disabled={verifying}
            style={styles.otpVerifyBtn}
          >
            {verifying ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.otpVerifyText}>Verify &amp; Activate Session</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  headerCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  headerMainTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerHintText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  headerMetaRow: {
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerMetaCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  metaText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  barWrap: { marginBottom: 4 },
  barRow: { paddingHorizontal: 2, gap: 8, paddingVertical: 4 },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    maxWidth: 210,
  },
  pillText: { fontSize: 12, fontWeight: '700' },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  sheetTitle: { fontSize: 14, fontWeight: '800' },
  sheetSub: { fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  sheetLabel: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  periodChip: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  periodChipText: { fontSize: 12, fontWeight: '700' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  modalHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  otpSendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  otpSendText: { color: Brand.orange, fontSize: 13, fontWeight: '700' },
  otpInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 4,
  },
  otpVerifyBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpVerifyText: { color: '#ffffff', fontSize: 13.5, fontWeight: '800' },
});
