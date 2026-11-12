// Breadcrumb: bas_mobile/src/components/workspace/WorkspaceSetupModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  ScrollView,
  Platform,
  Alert,
  Image,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { QrImageDecoder } from './QrImageDecoder';
import { AppWorkspaceConfig, storage } from '../../utils/storage';
import { extractHostname, isLocalNetworkUrl } from '../../config/api';

interface WorkspaceSetupModalProps {
  visible: boolean;
  onClose?: () => void;
  canDismiss?: boolean;
}

export const WorkspaceSetupModal: React.FC<WorkspaceSetupModalProps> = ({
  visible,
  onClose,
  canDismiss = true,
}) => {
  const { apiUrl, updateApiUrl } = useAuth();
  const { theme, isDark } = useTheme();

  const [pendingBase64, setPendingBase64] = useState<string | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Manual configuration accordion
  const [showManual, setShowManual] = useState(false);
  const [manualInput, setManualInput] = useState(apiUrl || '');

  // 1. Pick QR Image from Gallery
  const handlePickImage = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please grant access to your photo gallery to upload the configuration QR code.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        base64: true,
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets[0]?.base64) {
        setIsDecoding(true);
        setPendingBase64(result.assets[0].base64);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to select image from gallery');
      setIsDecoding(false);
    }
  };

  // 2. Take Photo with Camera
  const handleTakePhoto = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please grant camera permissions to capture the configuration QR code.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        base64: true,
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets[0]?.base64) {
        setIsDecoding(true);
        setPendingBase64(result.assets[0].base64);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to capture photo with camera');
      setIsDecoding(false);
    }
  };

  // Apply parsed configuration into local storage and auth context
  const applyConfig = async (
    targetUrl: string,
    metadata?: Partial<AppWorkspaceConfig>,
    source: AppWorkspaceConfig['source'] = 'manual'
  ) => {
    let cleanUrl = targetUrl.trim().replace(/\/+$/, '');
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
      cleanUrl = `https://${cleanUrl}`;
    }

    // Auto-append /api if user gave raw host
    if (!cleanUrl.endsWith('/api')) {
      cleanUrl = `${cleanUrl}/api`;
    }

    const config: AppWorkspaceConfig = {
      apiUrl: cleanUrl,
      apiBaseUrl: metadata?.apiBaseUrl || cleanUrl.replace(/\/api$/, ''),
      appName: metadata?.appName || 'Bizzomation',
      companyName: metadata?.companyName || 'Finwell',
      companyFullName: metadata?.companyFullName,
      supportEmail: metadata?.supportEmail,
      supportPhone: metadata?.supportPhone,
      enableTurnstile: metadata?.enableTurnstile ?? !isLocalNetworkUrl(cleanUrl),
      configuredAt: new Date().toISOString(),
      source,
    };

    await storage.setWorkspaceConfig(config);
    await updateApiUrl(cleanUrl);

    setSuccessMsg(`Successfully connected to ${config.companyName || extractHostname(cleanUrl)}!`);
    setIsDecoding(false);
    setPendingBase64(null);

    setTimeout(() => {
      onClose?.();
    }, 1200);
  };

  // Handler when QR decoder finds payload
  const handleDecoded = (decodedText: string) => {
    setIsDecoding(false);
    setPendingBase64(null);

    try {
      // Check if it's a JSON payload
      if (decodedText.trim().startsWith('{') && decodedText.trim().endsWith('}')) {
        const parsed = JSON.parse(decodedText);
        if (parsed.apiUrl) {
          applyConfig(parsed.apiUrl, parsed, 'qr_upload');
          return;
        }
      }

      // Check if it's a raw URL string
      if (decodedText.includes('http://') || decodedText.includes('https://')) {
        applyConfig(decodedText, {}, 'qr_upload');
        return;
      }

      setErrorMsg('QR code does not contain a valid server URL or configuration JSON');
    } catch (e: any) {
      setErrorMsg(`Failed to parse QR code content: ${e.message}`);
    }
  };

  const handleDecodeError = (errMsg: string) => {
    setIsDecoding(false);
    setPendingBase64(null);
    setErrorMsg(errMsg);
  };

  // 3. Quick Connect to Cloud Server (HTTPS port 443 via Nginx)
  const handleQuickConnectCloud = () => {
    applyConfig('https://finwellgrowth.cloud/api', {
      apiBaseUrl: 'https://finwellgrowth.cloud',
      companyName: 'Finwell',
      companyFullName: 'Finwell Growth Solutions Pvt. Ltd',
      enableTurnstile: true,
    }, 'preset');
  };

  // 4. Quick Connect to Hostinger VPS Direct IP (Port 8000 HTTP)
  const handleQuickConnectVps = () => {
    applyConfig('http://72.61.242.10:8000/api', {
      apiBaseUrl: 'http://72.61.242.10:8000',
      companyName: 'Finwell (VPS)',
      companyFullName: 'Finwell Growth Solutions Pvt. Ltd',
      enableTurnstile: true,
    }, 'preset');
  };

  // 5. Submit Manual Input
  const handleManualSubmit = () => {
    if (!manualInput.trim()) {
      setErrorMsg('Please enter a server endpoint URL or paste config JSON');
      return;
    }

    const trimmed = manualInput.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed.apiUrl) {
          applyConfig(parsed.apiUrl, parsed, 'manual');
          return;
        }
      } catch {
        // Fallback to URL treatment
      }
    }

    applyConfig(trimmed, {}, 'manual');
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={canDismiss ? onClose : () => {}}
    >
      <View style={styles.modalBackdrop}>
        {/* Hidden Decoder Component */}
        <QrImageDecoder
          imageBase64={pendingBase64}
          onDecoded={handleDecoded}
          onError={handleDecodeError}
        />

        <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {/* Header Bar */}
          <View style={styles.headerBar}>
            <View style={styles.brandRow}>
              <View style={styles.brandIconWrapper}>
                <Image
                  source={require('../../../assets/images/bizzomation-mark.png')}
                  style={styles.brandLogo}
                  resizeMode="contain"
                />
              </View>
              <View>
                <Text style={[styles.headerTitle, { color: theme.text }]}>Workspace Setup</Text>
                <Text style={[styles.headerSubtitle, { color: theme.textSecondary }]}>
                  Connect to Company Server
                </Text>
              </View>
            </View>

            {canDismiss && onClose && (
              <TouchableOpacity
                onPress={onClose}
                style={[styles.closeBtn, { backgroundColor: theme.cardAlt }]}
                activeOpacity={0.7}
              >
                <Feather name="x" size={20} color={theme.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Description Info */}
            <Text style={[styles.bodyText, { color: theme.textSecondary }]}>
              To connect your mobile app to your company server, upload or scan the configuration QR code generated in your Admin Portal under <Text style={{ fontWeight: '700', color: Brand.orange }}>System &rarr; Mobile App QR Config</Text>.
            </Text>

            {/* Success Banner */}
            {successMsg && (
              <View style={styles.successBanner}>
                <Feather name="check-circle" size={18} color="#10b981" />
                <Text style={styles.successText}>{successMsg}</Text>
              </View>
            )}

            {/* Error Banner */}
            {errorMsg && (
              <View style={styles.errorBanner}>
                <Feather name="alert-circle" size={18} color="#ef4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            {/* Loading Indicator during decode */}
            {isDecoding && (
              <View style={styles.decodingBox}>
                <ActivityIndicator size="small" color={Brand.orange} />
                <Text style={[styles.decodingText, { color: theme.textSecondary }]}>
                  Analyzing and decoding QR configuration...
                </Text>
              </View>
            )}

            {/* Primary Action Buttons */}
            <View style={styles.actionGroup}>
              {/* Option 1: Upload QR Image */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handlePickImage}
                disabled={isDecoding}
                style={styles.primaryUploadBtn}
              >
                <View style={styles.btnIconWrap}>
                  <Feather name="image" size={22} color="#ffffff" />
                </View>
                <View style={styles.btnContent}>
                  <Text style={styles.primaryBtnTitle}>Upload QR Code Image</Text>
                  <Text style={styles.primaryBtnSub}>Select from photo gallery or downloads</Text>
                </View>
                <Feather name="chevron-right" size={20} color="#ffffff" />
              </TouchableOpacity>

              {/* Option 2: Scan with Camera */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleTakePhoto}
                disabled={isDecoding}
                style={[styles.secondaryScanBtn, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}
              >
                <View style={[styles.btnIconWrap, { backgroundColor: isDark ? '#334155' : '#f1f5f9' }]}>
                  <Feather name="camera" size={20} color={Brand.orange} />
                </View>
                <View style={styles.btnContent}>
                  <Text style={[styles.secondaryBtnTitle, { color: theme.text }]}>Scan with Camera</Text>
                  <Text style={[styles.secondaryBtnSub, { color: theme.textSecondary }]}>Take a photo of the QR code</Text>
                </View>
                <Feather name="chevron-right" size={18} color={theme.textSecondary} />
              </TouchableOpacity>

              {/* Option 3: Quick Connect to Live Cloud Domain */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleQuickConnectCloud}
                disabled={isDecoding}
                style={[styles.cloudPresetBtn, { backgroundColor: isDark ? '#1e293b' : '#f8fafc', borderColor: theme.border }]}
              >
                <Feather name="globe" size={18} color="#10b981" />
                <View style={styles.btnContent}>
                  <Text style={[styles.presetTitle, { color: theme.text }]}>
                    Connect to Live Cloud (HTTPS)
                  </Text>
                  <Text style={[styles.presetSub, { color: theme.textSecondary }]} numberOfLines={1}>
                    https://finwellgrowth.cloud/api
                  </Text>
                </View>
                <Feather name="arrow-right" size={16} color="#10b981" />
              </TouchableOpacity>

              {/* Option 4: Quick Connect to Hostinger VPS Direct IP */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleQuickConnectVps}
                disabled={isDecoding}
                style={[styles.cloudPresetBtn, { backgroundColor: isDark ? '#1e293b' : '#f8fafc', borderColor: theme.border }]}
              >
                <Feather name="server" size={18} color="#0284c7" />
                <View style={styles.btnContent}>
                  <Text style={[styles.presetTitle, { color: theme.text }]}>
                    Connect to Hostinger VPS IP
                  </Text>
                  <Text style={[styles.presetSub, { color: theme.textSecondary }]} numberOfLines={1}>
                    http://72.61.242.10:8000/api
                  </Text>
                </View>
                <Feather name="arrow-right" size={16} color="#0284c7" />
              </TouchableOpacity>
            </View>

            {/* Advanced / Manual URL Accordion */}
            <View style={styles.manualSection}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setShowManual(!showManual)}
                style={styles.manualToggle}
              >
                <Feather name="sliders" size={14} color={theme.textSecondary} />
                <Text style={[styles.manualToggleText, { color: theme.textSecondary }]}>
                  {showManual ? 'Hide Manual Endpoint Input' : 'Manual Endpoint / Custom Client Host'}
                </Text>
                <Feather name={showManual ? 'chevron-up' : 'chevron-down'} size={14} color={theme.textSecondary} />
              </TouchableOpacity>

              {showManual && (
                <View style={[styles.manualBox, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
                  <Text style={[styles.manualInputLabel, { color: theme.text }]}>
                    Server API Endpoint or Raw Config JSON:
                  </Text>
                  <TextInput
                    value={manualInput}
                    onChangeText={setManualInput}
                    placeholder="https://finwellgrowth.cloud/api"
                    placeholderTextColor={theme.textSecondary}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[styles.manualInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
                  />
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleManualSubmit}
                    style={styles.manualSubmitBtn}
                  >
                    <Text style={styles.manualSubmitText}>Save & Connect</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '88%',
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150, 150, 150, 0.2)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  brandLogo: {
    width: '100%',
    height: '100%',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 20,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#10b981',
  },
  successText: {
    color: '#065f46',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
    lineHeight: 17,
  },
  decodingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fff7ed',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  decodingText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  actionGroup: {
    gap: 12,
    marginBottom: 20,
  },
  primaryUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    padding: 15,
    borderRadius: 16,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  btnIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnContent: {
    flex: 1,
  },
  primaryBtnTitle: {
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '800',
  },
  primaryBtnSub: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 11.5,
    marginTop: 2,
  },
  secondaryScanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  secondaryBtnTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryBtnSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  cloudPresetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  presetTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  presetSub: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    marginTop: 1,
  },
  manualSection: {
    marginTop: 4,
  },
  manualToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  manualToggleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  manualBox: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 10,
  },
  manualInputLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  manualInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    marginBottom: 10,
  },
  manualSubmitBtn: {
    backgroundColor: Brand.orange,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  manualSubmitText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

