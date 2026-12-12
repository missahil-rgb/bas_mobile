// Breadcrumb: bas_mobile/src/components/workspace/LiveQrScannerModal.tsx

import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  Vibration,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';

interface LiveQrScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScanned: (data: string) => void;
  onPickFromGallery?: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const VIEWFINDER_SIZE = Math.min(SCREEN_WIDTH * 0.72, 280);

export const LiveQrScannerModal: React.FC<LiveQrScannerModalProps> = ({
  visible,
  onClose,
  onScanned,
  onPickFromGallery,
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [torchOn, setTorchOn] = useState(false);
  const [isScanned, setIsScanned] = useState(false);

  // Animated laser line
  const scanAnim = useRef(new Animated.Value(0)).current;

  // Reset states and start scanning animation when visible
  useEffect(() => {
    if (visible) {
      setIsScanned(false);
      setTorchOn(false);

      // Auto-request permission if not yet decided
      if (!permission) {
        requestPermission();
      }

      // Loop laser animation
      scanAnim.setValue(0);
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(scanAnim, {
            toValue: 1,
            duration: 2200,
            useNativeDriver: true,
          }),
          Animated.timing(scanAnim, {
            toValue: 0,
            duration: 2200,
            useNativeDriver: true,
          }),
        ])
      );
      animation.start();

      return () => animation.stop();
    }
  }, [visible]);

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (isScanned || !result.data) return;
    setIsScanned(true);

    // Haptic feedback / vibrate on successful live detection
    try {
      Vibration.vibrate(80);
    } catch { }

    onScanned(result.data);
  };

  const translateY = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, VIEWFINDER_SIZE - 4],
  });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.container}>
        {/* Permission Check / Fallback */}
        {!permission?.granted ? (
          <View style={styles.permissionContainer}>
            <View style={styles.permissionCard}>
              <View style={styles.permissionIconWrap}>
                <Feather name="camera" size={32} color={Brand.orange} />
              </View>
              <Text style={styles.permissionTitle}>Camera Access Required</Text>
              <Text style={styles.permissionSub}>
                To scan workspace configuration QR codes in real time, please allow access to your camera.
              </Text>

              <TouchableOpacity
                style={styles.grantBtn}
                activeOpacity={0.8}
                onPress={requestPermission}
              >
                <Feather name="check" size={18} color="#ffffff" />
                <Text style={styles.grantBtnText}>Grant Camera Permission</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelBtn}
                activeOpacity={0.7}
                onPress={onClose}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          /* Live Camera View */
          <View style={StyleSheet.absoluteFill}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={torchOn}
              barcodeScannerSettings={{
                barcodeTypes: ['qr'],
              }}
              onBarcodeScanned={isScanned ? undefined : handleBarcodeScanned}
            />

            {/* Dark Mask Around the Viewfinder (WhatsApp Web Style) */}
            <View style={styles.maskContainer}>
              {/* Top Mask */}
              <View style={styles.topMask}>
                {/* Top Control Bar */}
                <View style={styles.topBar}>
                  <TouchableOpacity
                    style={styles.circleBtn}
                    onPress={onClose}
                    activeOpacity={0.7}
                  >
                    <Feather name="x" size={22} color="#ffffff" />
                  </TouchableOpacity>

                  <Text style={styles.topBarTitle}>Scan Workspace QR</Text>

                  <TouchableOpacity
                    style={[styles.circleBtn, torchOn && styles.circleBtnActive]}
                    onPress={() => setTorchOn(!torchOn)}
                    activeOpacity={0.7}
                  >
                    <Feather
                      name={torchOn ? 'zap' : 'zap-off'}
                      size={20}
                      color={torchOn ? '#f59e0b' : '#ffffff'}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Middle Row with Viewfinder */}
              <View style={styles.middleRow}>
                <View style={styles.sideMask} />

                {/* Viewfinder Target Box */}
                <View style={styles.viewfinder}>
                  {/* Four Corner Brackets */}
                  <View style={[styles.corner, styles.cornerTL, isScanned && styles.cornerScanned]} />
                  <View style={[styles.corner, styles.cornerTR, isScanned && styles.cornerScanned]} />
                  <View style={[styles.corner, styles.cornerBL, isScanned && styles.cornerScanned]} />
                  <View style={[styles.corner, styles.cornerBR, isScanned && styles.cornerScanned]} />

                  {/* Animated Laser Scanning Line */}
                  {!isScanned ? (
                    <Animated.View
                      style={[
                        styles.laserLine,
                        {
                          transform: [{ translateY }],
                        },
                      ]}
                    />
                  ) : (
                    <View style={styles.successScanBadge}>
                      <Feather name="check" size={32} color="#10b981" />
                      <Text style={styles.successScanText}>QR Code Detected!</Text>
                    </View>
                  )}
                </View>

                <View style={styles.sideMask} />
              </View>

              {/* Bottom Mask & Instructions */}
              <View style={styles.bottomMask}>
                <Text style={styles.guideText}>
                  Align the QR code within the frame
                </Text>
                <Text style={styles.subGuideText}>
                  It will scan and connect automatically like WhatsApp Web
                </Text>

                {onPickFromGallery && (
                  <TouchableOpacity
                    style={styles.galleryBtn}
                    onPress={() => {
                      onClose();
                      onPickFromGallery();
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather name="image" size={18} color="#ffffff" />
                    <Text style={styles.galleryBtnText}>Upload from Gallery Instead</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  permissionCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#1e293b',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  permissionIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: primaryAlpha(0.15),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  permissionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 8,
    textAlign: 'center',
  },
  permissionSub: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 24,
  },
  grantBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.orange,
    paddingVertical: 14,
    borderRadius: 14,
    marginBottom: 10,
  },
  grantBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  cancelBtn: {
    paddingVertical: 10,
  },
  cancelBtnText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },

  /* Masks & Viewfinder */
  maskContainer: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topMask: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-start',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 54 : 40,
  },
  topBarTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  circleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleBtnActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.35)',
    borderWidth: 1.5,
    borderColor: '#f59e0b',
  },

  middleRow: {
    flexDirection: 'row',
    height: VIEWFINDER_SIZE,
  },
  sideMask: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  viewfinder: {
    width: VIEWFINDER_SIZE,
    height: VIEWFINDER_SIZE,
    position: 'relative',
    overflow: 'hidden',
  },

  /* Viewfinder Corner Brackets */
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: Brand.orange,
  },
  cornerScanned: {
    borderColor: '#10b981',
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 10,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 10,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 10,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 10,
  },

  /* Animated Laser Line */
  laserLine: {
    width: '100%',
    height: 3,
    backgroundColor: Brand.orange,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 4,
  },

  /* Success Scan State */
  successScanBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  successScanText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 8,
  },

  /* Bottom Mask & Instructions */
  bottomMask: {
    flex: 1.2,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  guideText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  subGuideText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 20,
  },
  galleryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  galleryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
});

export default LiveQrScannerModal;
