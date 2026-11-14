// Breadcrumb: bas_mobile/src/components/staff/chat/ProfilePhotoPreviewModal.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Dimensions,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PHOTO_SIZE = Math.min(SCREEN_WIDTH * 0.78, 300);

export interface ProfilePhotoPreviewData {
  conversationId: string;
  name: string;
  avatarUrl: string | null;
  initial: string;
  isGroup: boolean;
  statusText?: string;
  userId?: string;
}

interface ProfilePhotoPreviewModalProps {
  visible: boolean;
  data: ProfilePhotoPreviewData | null;
  onClose: () => void;
  onOpenChat: (conversationId: string) => void;
  onOpenInfo?: (data: ProfilePhotoPreviewData) => void;
}

export const ProfilePhotoPreviewModal: React.FC<ProfilePhotoPreviewModalProps> = ({
  visible,
  data,
  onClose,
  onOpenChat,
  onOpenInfo,
}) => {
  const { theme, isDark } = useTheme();
  const [imgError, setImgError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  if (!data) return null;

  const hasPhoto = Boolean(data.avatarUrl) && !imgError;

  const handleOpenChat = () => {
    onClose();
    if (data.conversationId) {
      onOpenChat(data.conversationId);
    }
  };

  const handleInfoPress = () => {
    onClose();
    if (onOpenInfo) {
      onOpenInfo(data);
    } else {
      handleOpenChat();
    }
  };

  // Fullscreen photo modal
  if (isFullscreen && hasPhoto && data.avatarUrl) {
    return (
      <Modal
        visible={true}
        transparent={false}
        animationType="fade"
        onRequestClose={() => setIsFullscreen(false)}
      >
        <View style={styles.fullscreenContainer}>
          <TouchableOpacity
            style={styles.fullscreenCloseBtn}
            onPress={() => setIsFullscreen(false)}
            activeOpacity={0.7}
          >
            <Feather name="x" size={24} color="#ffffff" />
          </TouchableOpacity>

          <Text style={styles.fullscreenTitle} numberOfLines={1}>
            {data.name}
          </Text>

          <Image
            source={{ uri: data.avatarUrl }}
            style={styles.fullscreenImage}
            resizeMode="contain"
          />
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  shadowColor: '#000000',
                },
              ]}
            >
              {/* Photo Area with Top Name Overlay (WhatsApp Style) */}
              <TouchableOpacity
                activeOpacity={hasPhoto ? 0.9 : 1}
                onPress={() => {
                  if (hasPhoto) setIsFullscreen(true);
                }}
                style={styles.photoContainer}
              >
                {hasPhoto && data.avatarUrl ? (
                  <Image
                    source={{ uri: data.avatarUrl }}
                    style={styles.photoImage}
                    resizeMode="cover"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <View
                    style={[
                      styles.avatarFallback,
                      {
                        backgroundColor: data.isGroup
                          ? isDark
                            ? '#1e293b'
                            : '#e2e8f0'
                          : Brand.orange,
                      },
                    ]}
                  >
                    {data.isGroup ? (
                      <Feather
                        name="users"
                        size={64}
                        color={isDark ? '#94a3b8' : '#475569'}
                      />
                    ) : (
                      <Text style={styles.avatarFallbackText}>
                        {data.initial || 'U'}
                      </Text>
                    )}
                  </View>
                )}

                {/* Floating Top Header Banner */}
                <View style={styles.topNameOverlay}>
                  <Text style={styles.topNameText} numberOfLines={1}>
                    {data.name}
                  </Text>
                  {data.statusText ? (
                    <Text style={styles.topStatusText} numberOfLines={1}>
                      {data.statusText}
                    </Text>
                  ) : null}
                </View>

                {/* Maximize hint icon on image */}
                {hasPhoto && (
                  <View style={styles.expandPill}>
                    <Feather name="maximize-2" size={13} color="#ffffff" />
                  </View>
                )}
              </TouchableOpacity>

              {/* Bottom Quick Actions Strip (WhatsApp style) */}
              <View
                style={[
                  styles.actionsBar,
                  {
                    backgroundColor: theme.card,
                    borderTopColor: theme.cardBorder,
                  },
                ]}
              >
                {/* 1. Chat Message Action */}
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={handleOpenChat}
                  activeOpacity={0.65}
                >
                  <View style={styles.actionIconWrap}>
                    <Feather name="message-square" size={20} color={Brand.orange} />
                  </View>
                  <Text style={[styles.actionLabel, { color: theme.textSecondary }]}>
                    Message
                  </Text>
                </TouchableOpacity>

                {/* 2. Info / Details Action */}
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={handleInfoPress}
                  activeOpacity={0.65}
                >
                  <View style={styles.actionIconWrap}>
                    <Feather name="info" size={20} color={Brand.orange} />
                  </View>
                  <Text style={[styles.actionLabel, { color: theme.textSecondary }]}>
                    Info
                  </Text>
                </TouchableOpacity>

                {/* 3. Dismiss Action */}
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={onClose}
                  activeOpacity={0.65}
                >
                  <View style={styles.actionIconWrap}>
                    <Feather name="x" size={20} color={theme.textMuted} />
                  </View>
                  <Text style={[styles.actionLabel, { color: theme.textMuted }]}>
                    Close
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: PHOTO_SIZE,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
      },
      android: {
        elevation: 16,
      },
      web: {
        boxShadow: '0 16px 36px rgba(0, 0, 0, 0.45)',
      },
    }),
  },
  photoContainer: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    position: 'relative',
    backgroundColor: '#0f172a',
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: {
    fontSize: 72,
    fontWeight: '800',
    color: '#ffffff',
  },
  topNameOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  topNameText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  topStatusText: {
    color: '#e2e8f0',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  expandPill: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    padding: 6,
    borderRadius: 14,
  },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  actionIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  fullscreenContainer: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullscreenCloseBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 52 : 36,
    right: 20,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenTitle: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 44,
    left: 20,
    right: 70,
    zIndex: 10,
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  fullscreenImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 1.2,
  },
});

