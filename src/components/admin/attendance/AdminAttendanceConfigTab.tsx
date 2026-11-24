// Breadcrumb: bas_mobile/src/components/admin/attendance/AdminAttendanceConfigTab.tsx

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  AttendancePolicyData,
  adminAttendanceService,
} from './adminAttendanceService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminAttendanceConfigTabProps {
  apiUrl: string;
  token: string;
}

export const AdminAttendanceConfigTab: React.FC<AdminAttendanceConfigTabProps> = ({
  apiUrl,
  token,
}) => {
  const { isDark } = useTheme();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [policy, setPolicy] = useState<AttendancePolicyData>({
    lateMarkTime: '10:15',
    earlyLeaveTime: '17:00',
    halfDayTime: '12:00',
    defaultAllowedRadius: 50,
    defaultFaceThreshold: 0.5,
  });

  const [standardStartTime, setStandardStartTime] = useState('10:00');
  const [standardEndTime, setStandardEndTime] = useState('18:00');

  useEffect(() => {
    const loadPolicy = async () => {
      setLoading(true);
      try {
        const data = await adminAttendanceService.getPolicy(apiUrl, token);
        setPolicy(data);
      } catch (err: any) {
        console.error('Failed to load policy:', err);
      } finally {
        setLoading(false);
      }
    };

    loadPolicy();
  }, [apiUrl, token]);

  const handleSave = async () => {
    setSaving(true);
    hapticFeedback.selection();

    try {
      await adminAttendanceService.updatePolicy(apiUrl, token, {
        lateMarkTime: policy.lateMarkTime,
        earlyLeaveTime: policy.earlyLeaveTime,
        halfDayTime: policy.halfDayTime,
        defaultAllowedRadius: Number(policy.defaultAllowedRadius) || 50,
        defaultFaceThreshold: Number(policy.defaultFaceThreshold) || 0.5,
      });

      hapticFeedback.success();
      Alert.alert(
        'Policy Saved',
        'Attendance policy & punctuality thresholds have been updated successfully.'
      );
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Error',
        err.message || 'Failed to update attendance policy.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loaderBox}>
        <ActivityIndicator size="large" color={Brand.orange} />
        <Text
          style={[
            styles.loaderText,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
        >
          Loading attendance policy settings...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Header Banner */}
      <View
        style={[
          styles.headerCard,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.headerTagRow}>
          <View
            style={[
              styles.tagPill,
              {
                backgroundColor: isDark
                  ? 'rgba(99, 102, 241, 0.12)'
                  : '#eef2ff',
                borderColor: isDark
                  ? 'rgba(99, 102, 241, 0.3)'
                  : '#c7d2fe',
              },
            ]}
          >
            <Feather name="shield" size={11} color="#6366f1" />
            <Text style={styles.tagText}>ATTENDANCE CONFIGURATION</Text>
          </View>
        </View>

        <Text
          style={[
            styles.headerTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          Company Attendance Rules
        </Text>
        <Text
          style={[
            styles.headerSubtitle,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
        >
          Configure company work hours, punctuality thresholds, and geofence security.
        </Text>
      </View>

      {/* Section 1: Standard Shift Timings */}
      <View
        style={[
          styles.sectionBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.sectionHeaderRow}>
          <Feather name="clock" size={16} color={Brand.orange} />
          <Text
            style={[
              styles.sectionTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Standard Shift Hours
          </Text>
        </View>

        <View style={styles.inputsRow}>
          <View style={styles.inputCol}>
            <Text
              style={[
                styles.inputLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              SHIFT START TIME
            </Text>
            <TextInput
              value={standardStartTime}
              onChangeText={setStandardStartTime}
              placeholder="10:00"
              placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
              style={[
                styles.textInput,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                  color: isDark ? '#ffffff' : '#0f172a',
                },
              ]}
            />
          </View>

          <View style={styles.inputCol}>
            <Text
              style={[
                styles.inputLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              SHIFT END TIME
            </Text>
            <TextInput
              value={standardEndTime}
              onChangeText={setStandardEndTime}
              placeholder="18:00"
              placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
              style={[
                styles.textInput,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                  color: isDark ? '#ffffff' : '#0f172a',
                },
              ]}
            />
          </View>
        </View>
      </View>

      {/* Section 2: Punctuality Thresholds */}
      <View
        style={[
          styles.sectionBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.sectionHeaderRow}>
          <Feather name="alert-circle" size={16} color="#f59e0b" />
          <Text
            style={[
              styles.sectionTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Punctuality Cutoffs
          </Text>
        </View>

        {/* Late Mark */}
        <View style={styles.formItem}>
          <View style={styles.labelCol}>
            <Text
              style={[
                styles.itemTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Late Mark Cutoff
            </Text>
            <Text
              style={[
                styles.itemDesc,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Check-ins past this time are flagged as Late
            </Text>
          </View>
          <TextInput
            value={policy.lateMarkTime}
            onChangeText={(v) => setPolicy((p) => ({ ...p, lateMarkTime: v }))}
            placeholder="10:15"
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            style={[
              styles.miniInput,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                color: isDark ? '#ffffff' : '#0f172a',
              },
            ]}
          />
        </View>

        <View
          style={[
            styles.divider,
            { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
          ]}
        />

        {/* Half Day */}
        <View style={styles.formItem}>
          <View style={styles.labelCol}>
            <Text
              style={[
                styles.itemTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Half Day Threshold
            </Text>
            <Text
              style={[
                styles.itemDesc,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Check-ins after this time qualify as Half Day
            </Text>
          </View>
          <TextInput
            value={policy.halfDayTime}
            onChangeText={(v) => setPolicy((p) => ({ ...p, halfDayTime: v }))}
            placeholder="12:00"
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            style={[
              styles.miniInput,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                color: isDark ? '#ffffff' : '#0f172a',
              },
            ]}
          />
        </View>

        <View
          style={[
            styles.divider,
            { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
          ]}
        />

        {/* Early Leave */}
        <View style={styles.formItem}>
          <View style={styles.labelCol}>
            <Text
              style={[
                styles.itemTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Early Leave Threshold
            </Text>
            <Text
              style={[
                styles.itemDesc,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Departures before this time qualify as Early Leave
            </Text>
          </View>
          <TextInput
            value={policy.earlyLeaveTime}
            onChangeText={(v) =>
              setPolicy((p) => ({ ...p, earlyLeaveTime: v }))
            }
            placeholder="17:00"
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            style={[
              styles.miniInput,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                color: isDark ? '#ffffff' : '#0f172a',
              },
            ]}
          />
        </View>
      </View>

      {/* Section 3: Geofence & Device Rules */}
      <View
        style={[
          styles.sectionBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.sectionHeaderRow}>
          <Feather name="map-pin" size={16} color="#10b981" />
          <Text
            style={[
              styles.sectionTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Geofence & Validation
          </Text>
        </View>

        {/* Allowed Radius */}
        <View style={styles.formItem}>
          <View style={styles.labelCol}>
            <Text
              style={[
                styles.itemTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Default Allowed Radius (m)
            </Text>
            <Text
              style={[
                styles.itemDesc,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Maximum allowable distance from office in meters
            </Text>
          </View>
          <TextInput
            value={String(policy.defaultAllowedRadius || 50)}
            onChangeText={(v) =>
              setPolicy((p) => ({
                ...p,
                defaultAllowedRadius: Number(v) || 0,
              }))
            }
            placeholder="50"
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            keyboardType="number-pad"
            style={[
              styles.miniInput,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                color: isDark ? '#ffffff' : '#0f172a',
              },
            ]}
          />
        </View>

        <View
          style={[
            styles.divider,
            { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
          ]}
        />

        {/* Face Match Threshold */}
        <View style={styles.formItem}>
          <View style={styles.labelCol}>
            <Text
              style={[
                styles.itemTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Face Match Score Threshold
            </Text>
            <Text
              style={[
                styles.itemDesc,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Minimum AI match confidence score (0.0 - 1.0)
            </Text>
          </View>
          <TextInput
            value={String(policy.defaultFaceThreshold || 0.5)}
            onChangeText={(v) =>
              setPolicy((p) => ({
                ...p,
                defaultFaceThreshold: Number(v) || 0,
              }))
            }
            placeholder="0.5"
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            keyboardType="decimal-pad"
            style={[
              styles.miniInput,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                color: isDark ? '#ffffff' : '#0f172a',
              },
            ]}
          />
        </View>
      </View>

      {/* Section 4: Active Locations Summary */}
      {policy.locations && policy.locations.length > 0 && (
        <View
          style={[
            styles.sectionBox,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.sectionHeaderRow}>
            <Feather name="navigation" size={16} color="#6366f1" />
            <Text
              style={[
                styles.sectionTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Configured Office Geofences ({policy.locations.length})
            </Text>
          </View>

          {policy.locations.map((loc) => (
            <View
              key={loc.id}
              style={[
                styles.locCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.locLeft}>
                <Text
                  style={[
                    styles.locName,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {loc.name}
                </Text>
                <Text
                  style={[
                    styles.locAddress,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {loc.address || `${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}`}
                </Text>
              </View>
              <View
                style={[
                  styles.radiusPill,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.15)'
                      : '#ecfdf5',
                  },
                ]}
              >
                <Text style={styles.radiusPillText}>{loc.radius}m</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Save Button */}
      <TouchableOpacity
        onPress={handleSave}
        disabled={saving}
        style={[
          styles.saveBtn,
          { backgroundColor: Brand.orange, opacity: saving ? 0.7 : 1 },
        ]}
        activeOpacity={0.8}
      >
        {saving ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <>
            <Feather name="check" size={16} color="#ffffff" />
            <Text style={styles.saveBtnText}>Save Policy Changes</Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 90,
  },
  loaderBox: {
    paddingVertical: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderText: {
    fontSize: 13,
    marginTop: 12,
  },
  headerCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  headerTagRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6366f1',
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 12,
    lineHeight: 17,
  },
  sectionBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  inputsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  textInput: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
    fontWeight: '600',
  },
  formItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  labelCol: {
    flex: 1,
    marginRight: 12,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  itemDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  miniInput: {
    width: 78,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  locCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  locLeft: {
    flex: 1,
    marginRight: 10,
  },
  locName: {
    fontSize: 13,
    fontWeight: '700',
  },
  locAddress: {
    fontSize: 11,
    marginTop: 2,
  },
  radiusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  radiusPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10b981',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 12,
    marginTop: 8,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
