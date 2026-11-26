// Breadcrumb: bas_mobile/src/components/admin/attendance-controls/AdminLocationModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  Animated,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { getCurrentLocation } from '../../../utils/locationHelper';
import { adminAttendanceControlService } from './adminAttendanceControlService';

export interface AdminLocationModalProps {
  visible: boolean;
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
}

const RADIUS_PRESETS = [50, 100, 200, 500, 1000];

export const AdminLocationModal: React.FC<AdminLocationModalProps> = ({
  visible,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const [name, setName] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [radiusText, setRadiusText] = useState('50');
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const {
    keyboardHeight,
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  useEffect(() => {
    if (visible) {
      setName('');
      setLatitude('');
      setLongitude('');
      setRadiusText('50');
      setError(null);
      setSuccessMsg(null);
    }
  }, [visible]);

  const handleDetectCurrentGps = async () => {
    setError(null);
    setSuccessMsg(null);
    setLocating(true);
    hapticFeedback.selection();
    try {
      const coords = await getCurrentLocation();
      setLatitude(coords.latitude.toFixed(6));
      setLongitude(coords.longitude.toFixed(6));
      setSuccessMsg('Current GPS coordinates detected.');
      hapticFeedback.success();
    } catch (err: any) {
      hapticFeedback.error();
      setError(
        err?.message || 'Unable to retrieve GPS location. Check permissions.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleSave = async () => {
    if (!apiUrl || !token || saving) return;
    setError(null);
    setSuccessMsg(null);

    const parsedRadius = parseInt(radiusText, 10) || 0;
    const validationErr = adminAttendanceControlService.validateLocationInput({
      name,
      latitude,
      longitude,
      radius: parsedRadius,
    });

    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSaving(true);
    try {
      await adminAttendanceControlService.addLocation(apiUrl, token, {
        name,
        latitude: Number(latitude),
        longitude: Number(longitude),
        radius: parsedRadius,
      });
      hapticFeedback.success();
      await onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      setError(err?.message || 'Failed to add office location.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
        style={[
          styles.overlay,
          androidPaddingBottom > 0
            ? { paddingBottom: androidPaddingBottom }
            : null,
        ]}
      >
        <TouchableOpacity
          style={{ flex: 1, minHeight: 24 }}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              maxHeight: keyboardHeight > 0 ? '94%' : '88%',
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View
              style={[
                styles.dragBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
            <View
              style={[
                styles.headerRow,
                { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View style={styles.headerLeft}>
                <View
                  style={[
                    styles.headerIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.14)'
                        : '#fff7ed',
                    },
                  ]}
                >
                  <Feather name="map-pin" size={18} color={Brand.orange} />
                </View>
                <View>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Add Office Geofence
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    REUSABLE GEOFENCING ZONE
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            ref={scrollViewRef}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            style={styles.modalScroll}
            contentContainerStyle={[
              styles.scrollContent,
              keyboardHeight > 0 ? { paddingBottom: 24 } : null,
            ]}
          >
            {error ? (
              <View
                style={[
                  styles.banner,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.14)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.35)'
                      : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-circle" size={14} color="#ef4444" />
                <Text style={[styles.bannerText, { color: '#ef4444' }]}>
                  {error}
                </Text>
              </View>
            ) : null}

            {successMsg ? (
              <View
                style={[
                  styles.banner,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.14)'
                      : '#ecfdf5',
                    borderColor: isDark
                      ? 'rgba(16, 185, 129, 0.35)'
                      : '#a7f3d0',
                  },
                ]}
              >
                <Feather name="check-circle" size={14} color="#10b981" />
                <Text
                  style={[
                    styles.bannerText,
                    { color: isDark ? '#6ee7b7' : '#047857' },
                  ]}
                >
                  {successMsg}
                </Text>
              </View>
            ) : null}

            {/* Top Action Row with GPS Detector */}
            <View
              onLayout={(e) => registerFieldY('name', e.nativeEvent.layout.y)}
            >
              <View style={styles.labelWithGpsRow}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  LOCATION NAME *
                </Text>
                <TouchableOpacity
                  onPress={handleDetectCurrentGps}
                  disabled={locating}
                  style={[
                    styles.detectBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.14)'
                        : '#fff7ed',
                      borderColor: isDark
                        ? 'rgba(249, 115, 22, 0.3)'
                        : '#fed7aa',
                    },
                  ]}
                >
                  {locating ? (
                    <ActivityIndicator size="small" color={Brand.orange} />
                  ) : (
                    <Feather name="crosshair" size={12} color={Brand.orange} />
                  )}
                  <Text style={styles.detectBtnText}>
                    {locating ? 'Detecting...' : 'Detect Current'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="navigation"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. Head Office, Warehouse A"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={name}
                  onChangeText={setName}
                  onFocus={() => handleFieldFocus('name')}
                />
              </View>
            </View>

            {/* Latitude & Longitude Grid */}
            <View
              style={styles.coordsGrid}
              onLayout={(e) => registerFieldY('coords', e.nativeEvent.layout.y)}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  LATITUDE *
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.textInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="00.000000"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={latitude}
                    onChangeText={setLatitude}
                    onFocus={() => handleFieldFocus('coords')}
                    keyboardType="numbers-and-punctuation"
                  />
                </View>
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  LONGITUDE *
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.textInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="00.000000"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={longitude}
                    onChangeText={setLongitude}
                    onFocus={() => handleFieldFocus('coords')}
                    keyboardType="numbers-and-punctuation"
                  />
                </View>
              </View>
            </View>

            {/* Allowed Radius Presets + Input */}
            <View
              onLayout={(e) => registerFieldY('radius', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 16 },
                ]}
              >
                ALLOWED RADIUS (METERS, MIN 10M)
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="target"
                  size={15}
                  color={Brand.orange}
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="50"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={radiusText}
                  onChangeText={(t) => setRadiusText(t.replace(/[^0-9]/g, ''))}
                  onFocus={() => handleFieldFocus('radius')}
                  keyboardType="numeric"
                  maxLength={4}
                />
                <Text
                  style={[
                    styles.unitText,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  meters
                </Text>
              </View>

              <View style={styles.presetsRow}>
                {RADIUS_PRESETS.map((preset) => {
                  const isSelected = radiusText === String(preset);
                  return (
                    <TouchableOpacity
                      key={preset}
                      onPress={() => {
                        hapticFeedback.selection();
                        setRadiusText(String(preset));
                      }}
                      style={[
                        styles.presetChip,
                        {
                          backgroundColor: isSelected
                            ? Brand.orange
                            : isDark
                            ? '#1e1e1e'
                            : '#f1f5f9',
                          borderColor: isSelected
                            ? Brand.orange
                            : isDark
                            ? '#333333'
                            : '#e2e8f0',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.presetChipText,
                          {
                            color: isSelected
                              ? '#ffffff'
                              : isDark
                              ? '#d4d4d4'
                              : '#475569',
                          },
                        ]}
                      >
                        {preset}m
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          <View
            style={[
              styles.footerRow,
              {
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
                backgroundColor: isDark ? '#141414' : '#ffffff',
                paddingBottom:
                  keyboardHeight > 0
                    ? 12
                    : Platform.OS === 'ios'
                    ? 28
                    : 16,
              },
            ]}
          >
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.cancelBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              style={[styles.primaryBtn, { opacity: saving ? 0.6 : 1 }]}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="plus" size={15} color="#ffffff" />
              )}
              <Text style={styles.primaryBtnText}>
                {saving ? 'Saving...' : 'Add Location'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    maxHeight: '88%',
    flexShrink: 1,
    overflow: 'hidden',
  },
  dragArea: {
    paddingTop: 10,
    flexShrink: 0,
  },
  dragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  headerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    flexShrink: 1,
  },
  scrollContent: {
    padding: 18,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  bannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
  labelWithGpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 6,
    marginLeft: 2,
  },
  detectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  detectBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.orange,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  coordsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  unitText: {
    fontSize: 12,
    fontWeight: '700',
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  presetChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
  presetChipText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  footerRow: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});

