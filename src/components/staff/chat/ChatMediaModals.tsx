// Breadcrumb: bas_mobile/src/components/staff/chat/ChatMediaModals.tsx

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  ScrollView,
  Platform,
  ActivityIndicator,
  Alert,
  Share,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import { useTheme } from '../../../hooks/useTheme';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { getProductionFileUrl } from '../../../utils/fileHelper';

export type AttachmentKind = 'image' | 'video' | 'audio' | 'document';

export interface DocumentBadgeMeta {
  ext: string;
  color: string;
  bgColor: string;
}

const IMAGE_EXT_RE = /\.(jpg|jpeg|png|gif|webp|bmp|heic|svg)$/i;
const VIDEO_EXT_RE = /\.(mp4|mov|webm|m4v|avi|mkv|3gp)$/i;
const AUDIO_EXT_RE = /\.(mp3|wav|m4a|aac|ogg|opus|flac)$/i;
const VOICE_NAME_RE = /^(voice|audio)[_-]/i;

export function classifyChatAttachment(
  filePath?: string | null,
  fileType?: string | null,
  fileName?: string | null
): AttachmentKind {
  const mime = String(fileType || '').toLowerCase();
  const target = `${fileName || ''} ${filePath || ''}`.split('?')[0];
  const baseName =
    (fileName || filePath || '').split('?')[0].split('/').pop() || '';

  if (
    mime.startsWith('audio/') ||
    AUDIO_EXT_RE.test(target) ||
    (VOICE_NAME_RE.test(baseName) && /\.(mp4|webm)$/i.test(target))
  ) {
    return 'audio';
  }
  if (mime.startsWith('image/') || IMAGE_EXT_RE.test(target)) {
    return 'image';
  }
  if (mime.startsWith('video/') || VIDEO_EXT_RE.test(target)) {
    return 'video';
  }
  return 'document';
}

export function resolveAttachmentDisplayName(
  fileName?: string | null,
  filePath?: string | null,
  fallback = 'Document'
): string {
  if (fileName && fileName.trim()) return fileName.trim();
  if (filePath && filePath.trim()) {
    const seg = filePath.split('?')[0].split('/').pop()?.split('\\').pop();
    if (seg) return seg;
  }
  return fallback;
}

export function formatChatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getDocumentBadgeMeta(
  fileName?: string | null,
  filePath?: string | null,
  fileType?: string | null
): DocumentBadgeMeta {
  const name = `${fileName || ''} ${filePath || ''}`.split('?')[0];
  const rawExt = name.includes('.') ? name.split('.').pop()?.toUpperCase() || '' : '';
  const mime = String(fileType || '').toLowerCase();

  let ext = rawExt.slice(0, 5);
  if (!ext) {
    if (mime.includes('pdf')) ext = 'PDF';
    else if (mime.includes('word')) ext = 'DOC';
    else if (mime.includes('sheet') || mime.includes('excel')) ext = 'XLS';
    else if (mime.includes('presentation') || mime.includes('powerpoint')) ext = 'PPT';
    else if (mime.includes('zip') || mime.includes('rar')) ext = 'ZIP';
    else if (mime.includes('audio')) ext = 'AUDIO';
    else ext = 'FILE';
  }

  if (ext === 'PDF') {
    return { ext: 'PDF', color: '#ffffff', bgColor: '#ef4444' };
  }
  if (['XLS', 'XLSX', 'CSV'].includes(ext)) {
    return { ext, color: '#ffffff', bgColor: '#16a34a' };
  }
  if (['DOC', 'DOCX'].includes(ext)) {
    return { ext, color: '#ffffff', bgColor: '#2563eb' };
  }
  if (['PPT', 'PPTX'].includes(ext)) {
    return { ext, color: '#ffffff', bgColor: '#ea580c' };
  }
  if (['ZIP', 'RAR', '7Z'].includes(ext)) {
    return { ext, color: '#ffffff', bgColor: '#d97706' };
  }
  if (['TXT', 'MD', 'JSON'].includes(ext)) {
    return { ext, color: '#ffffff', bgColor: '#475569' };
  }
  return { ext: ext || 'FILE', color: '#ffffff', bgColor: '#6366f1' };
}

function extractFileExtension(nameOrUrl?: string | null): string {
  if (!nameOrUrl) return '';
  const clean = nameOrUrl.split('?')[0].split('#')[0];
  const lastSegment = clean.split('/').pop() || '';
  const dotIdx = lastSegment.lastIndexOf('.');
  if (dotIdx > 0 && dotIdx < lastSegment.length - 1) {
    const ext = lastSegment.slice(dotIdx).replace(/[^a-zA-Z0-9.]/g, '');
    if (ext.length >= 2 && ext.length <= 10) return ext;
  }
  return '';
}

async function shareRemoteMedia({
  url,
  filePath,
  fileName,
  token,
  onBeforeShare,
}: {
  url: string;
  filePath?: string | null;
  fileName?: string | null;
  token?: string | null;
  onBeforeShare?: () => void;
}) {
  try {
    const fallbackUrl = filePath ? getProductionFileUrl(filePath) : '';
    const shareTitle =
      fileName || filePath?.split('?')[0].split('/').pop() || 'Shared attachment';

    if (Platform.OS === 'web') {
      await Share.share({
        title: shareTitle,
        url,
        message: url,
      });
      return;
    }

    const baseNameRaw = (
      fileName ||
      filePath?.split('?')[0].split('/').pop() ||
      `media_${Date.now()}`
    ).replace(/[^a-zA-Z0-9._-]/g, '_');

    const ext =
      extractFileExtension(baseNameRaw) ||
      extractFileExtension(filePath) ||
      extractFileExtension(url);

    const safeName =
      ext && !baseNameRaw.toLowerCase().endsWith(ext.toLowerCase())
        ? `${baseNameRaw}${ext}`
        : baseNameRaw;

    const candidates = Array.from(
      new Set(
        [url, fallbackUrl].filter((u): u is string =>
          Boolean(u && /^https?:\/\//i.test(u))
        )
      )
    );

    let resolvedUrl = candidates[0] || url;
    let localUri: string | null = url.startsWith('file://') ? url : null;

    if (!localUri && FileSystem.cacheDirectory && candidates.length > 0) {
      const tempUri = `${FileSystem.cacheDirectory}${Date.now()}_${safeName}`;
      for (const candidate of candidates) {
        try {
          const res = await FileSystem.downloadAsync(candidate, tempUri, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          if (res.status === 200 || res.status === 304) {
            localUri = res.uri;
            resolvedUrl = candidate;
            break;
          }
        } catch {
          // Try fallback candidate or share resolved remote URL directly
        }
      }
    }

    // Dismiss active RN <Modal> before presenting iOS UIActivityViewController
    if (Platform.OS === 'ios' && onBeforeShare) {
      onBeforeShare();
      await new Promise((resolve) => setTimeout(resolve, 360));
    }

    if (Platform.OS === 'ios') {
      await Share.share(
        localUri
          ? { title: shareTitle, url: localUri }
          : { title: shareTitle, url: resolvedUrl, message: resolvedUrl }
      );
    } else {
      await Share.share(
        {
          title: shareTitle,
          message: resolvedUrl,
        },
        { dialogTitle: shareTitle }
      );
    }
  } catch (err: any) {
    if (err?.message && !String(err.message).toLowerCase().includes('cancel')) {
      Alert.alert('Share Failed', err.message || 'Unable to share this file.');
    }
  }
}

export interface ChatImagePreviewData {
  url: string;
  filePath?: string | null;
  fileName?: string | null;
  senderName?: string;
}

interface ChatImagePreviewModalProps {
  visible: boolean;
  data: ChatImagePreviewData | null;
  apiUrl: string;
  token: string;
  onClose: () => void;
}

export const ChatImagePreviewModal: React.FC<ChatImagePreviewModalProps> = ({
  visible,
  data,
  apiUrl,
  token,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const [zoomed, setZoomed] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const panAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const lastTapRef = useRef(0);
  const isZoomedRef = useRef(false);

  useEffect(() => {
    if (visible) {
      setZoomed(false);
      isZoomedRef.current = false;
      scaleAnim.setValue(1);
      panAnim.setValue({ x: 0, y: 0 });
    }
  }, [visible, data?.url, scaleAnim, panAnim]);

  const toggleZoom = () => {
    const nextZoom = !isZoomedRef.current;
    isZoomedRef.current = nextZoom;
    setZoomed(nextZoom);

    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: nextZoom ? 2.4 : 1,
        useNativeDriver: true,
        friction: 7,
      }),
      Animated.spring(panAnim, {
        toValue: { x: 0, y: 0 },
        useNativeDriver: true,
        friction: 7,
      }),
    ]).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => isZoomedRef.current,
      onMoveShouldSetPanResponder: (_, g) =>
        isZoomedRef.current && (Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4),
      onPanResponderMove: (_, g) => {
        if (isZoomedRef.current) {
          panAnim.setValue({ x: g.dx, y: g.dy });
        }
      },
      onPanResponderRelease: (_, g) => {
        if (isZoomedRef.current) {
          const maxOffset = 140;
          const clampedX = Math.max(-maxOffset, Math.min(maxOffset, g.dx));
          const clampedY = Math.max(-maxOffset, Math.min(maxOffset, g.dy));
          Animated.spring(panAnim, {
            toValue: { x: clampedX, y: clampedY },
            useNativeDriver: true,
            friction: 7,
          }).start();
        }
      },
    })
  ).current;

  if (!data) return null;

  const { width, height } = Dimensions.get('window');

  const handleImagePress = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      toggleZoom();
    }
    lastTapRef.current = now;
  };

  const handleShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      await shareRemoteMedia({
        url: data.url,
        filePath: data.filePath,
        fileName: data.fileName,
        token,
        onBeforeShare: onClose,
      });
    } finally {
      setSharing(false);
    }
  };

  const handleDownload = async () => {
    if (!data.filePath && !data.url) return;
    setDownloading(true);
    try {
      await downloadFileToDevice({
        urlOrPath: data.filePath || data.url,
        fileName: data.fileName || undefined,
        apiUrl,
        token,
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.mediaModalContainer}>
        {/* Top Control Bar */}
        <View
          style={[
            styles.mediaModalHeader,
            { paddingTop: Math.max(insets.top, Platform.OS === 'ios' ? 48 : 20) + 6 },
          ]}
        >
          <TouchableOpacity
            style={styles.mediaCircleBtn}
            onPress={onClose}
            accessibilityLabel="Close"
          >
            <Feather name="x" size={22} color="#ffffff" />
          </TouchableOpacity>

          <View style={styles.mediaTitleWrap}>
            <Text style={styles.mediaTitleText} numberOfLines={1}>
              {data.senderName || 'Photo'}
            </Text>
            {data.fileName ? (
              <Text style={styles.mediaSubText} numberOfLines={1}>
                {data.fileName}
              </Text>
            ) : null}
          </View>

          <View style={styles.mediaActionsRight}>
            <TouchableOpacity
              style={styles.mediaCircleBtn}
              onPress={toggleZoom}
              accessibilityLabel="Toggle Zoom"
            >
              <Feather
                name={zoomed ? 'zoom-out' : 'zoom-in'}
                size={19}
                color="#ffffff"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.mediaCircleBtn}
              onPress={handleShare}
              disabled={sharing}
              accessibilityLabel="Share Image"
            >
              {sharing ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="share-2" size={19} color="#ffffff" />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.mediaCircleBtn}
              onPress={handleDownload}
              disabled={downloading}
              accessibilityLabel="Download Image"
            >
              {downloading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="download" size={19} color="#ffffff" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Pinch / Double-Tap Zoom Viewer */}
        {Platform.OS === 'ios' ? (
          <ScrollView
            style={{ flex: 1, width: '100%' }}
            contentContainerStyle={styles.iosZoomContainer}
            maximumZoomScale={4}
            minimumZoomScale={1}
            bouncesZoom
            centerContent
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
          >
            <TouchableOpacity
              activeOpacity={1}
              onPress={handleImagePress}
              style={{ width, height: height * 0.78, justifyContent: 'center', alignItems: 'center' }}
            >
              <Animated.Image
                source={{ uri: data.url }}
                style={[
                  styles.fullscreenImg,
                  {
                    transform: [{ scale: scaleAnim }],
                  },
                ]}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </ScrollView>
        ) : (
          <View style={styles.androidZoomContainer} {...panResponder.panHandlers}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={handleImagePress}
              style={{ width, height: height * 0.78, justifyContent: 'center', alignItems: 'center' }}
            >
              <Animated.Image
                source={{ uri: data.url }}
                style={[
                  styles.fullscreenImg,
                  {
                    transform: [
                      { translateX: panAnim.x },
                      { translateY: panAnim.y },
                      { scale: scaleAnim },
                    ],
                  },
                ]}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
};

export interface ChatVideoPlayerData {
  url: string;
  filePath?: string | null;
  fileName?: string | null;
  senderName?: string;
}

interface ChatVideoPlayerModalProps {
  visible: boolean;
  data: ChatVideoPlayerData | null;
  apiUrl: string;
  token: string;
  onClose: () => void;
}

export const ChatVideoPlayerModal: React.FC<ChatVideoPlayerModalProps> = ({
  visible,
  data,
  apiUrl,
  token,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [activeUrl, setActiveUrl] = useState<string>('');
  const [triedProdFallback, setTriedProdFallback] = useState(false);

  useEffect(() => {
    if (visible && data?.url) {
      setActiveUrl(data.url);
      setLoading(true);
      setTriedProdFallback(false);
    }
  }, [visible, data?.url]);

  if (!data) return null;

  const escapedUrl = (activeUrl || data.url)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;');

  const playerHtml = `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #000; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    video { width: 100%; height: 100%; max-height: 100vh; object-fit: contain; background: #000; outline: none; }
  </style>
</head>
<body>
  <video id="vid" controls autoplay playsinline webkit-playsinline preload="metadata" src="${escapedUrl}"></video>
  <script>
    const v = document.getElementById('vid');
    v.addEventListener('error', function() {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage('VIDEO_ERROR');
      }
    });
  </script>
</body>
</html>`;

  const handleVideoError = () => {
    if (!triedProdFallback && data.filePath) {
      const prodUrl = getProductionFileUrl(data.filePath);
      if (prodUrl && prodUrl !== activeUrl) {
        setTriedProdFallback(true);
        setActiveUrl(prodUrl);
        return;
      }
    }
    setLoading(false);
  };

  const handleShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      await shareRemoteMedia({
        url: activeUrl || data.url,
        filePath: data.filePath,
        fileName: data.fileName,
        token,
        onBeforeShare: onClose,
      });
    } finally {
      setSharing(false);
    }
  };

  const handleDownload = async () => {
    if (!data.filePath && !data.url) return;
    setDownloading(true);
    try {
      await downloadFileToDevice({
        urlOrPath: data.filePath || data.url,
        fileName: data.fileName || undefined,
        apiUrl,
        token,
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.mediaModalContainer}>
        {/* Top Overlay Bar */}
        <View
          style={[
            styles.mediaModalHeader,
            { paddingTop: Math.max(insets.top, Platform.OS === 'ios' ? 48 : 20) + 6 },
          ]}
        >
          <TouchableOpacity
            style={styles.mediaCircleBtn}
            onPress={onClose}
            accessibilityLabel="Close Video"
          >
            <Feather name="x" size={22} color="#ffffff" />
          </TouchableOpacity>

          <View style={styles.mediaTitleWrap}>
            <Text style={styles.mediaTitleText} numberOfLines={1}>
              {data.senderName || 'Video'}
            </Text>
            {data.fileName ? (
              <Text style={styles.mediaSubText} numberOfLines={1}>
                {data.fileName}
              </Text>
            ) : null}
          </View>

          <View style={styles.mediaActionsRight}>
            <TouchableOpacity
              style={styles.mediaCircleBtn}
              onPress={handleShare}
              disabled={sharing}
              accessibilityLabel="Share Video"
            >
              {sharing ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="share-2" size={19} color="#ffffff" />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.mediaCircleBtn}
              onPress={handleDownload}
              disabled={downloading}
              accessibilityLabel="Download Video"
            >
              {downloading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="download" size={19} color="#ffffff" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Full-screen In-App Player */}
        <View style={styles.videoPlayerBody}>
          {Platform.OS === 'web' ? (
            React.createElement('video', {
              src: activeUrl || data.url,
              controls: true,
              autoPlay: true,
              playsInline: true,
              style: {
                width: '100%',
                height: '100%',
                maxHeight: '82vh',
                objectFit: 'contain',
                backgroundColor: '#000',
              },
            })
          ) : (
            <WebView
              key={activeUrl}
              source={{ html: playerHtml }}
              style={styles.videoWebView}
              originWhitelist={['*']}
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              allowsFullscreenVideo
              javaScriptEnabled
              onLoadEnd={() => setLoading(false)}
              onMessage={(ev) => {
                if (ev.nativeEvent.data === 'VIDEO_ERROR') {
                  handleVideoError();
                }
              }}
            />
          )}

          {loading && Platform.OS !== 'web' && (
            <View style={styles.videoLoaderOverlay} pointerEvents="none">
              <ActivityIndicator size="large" color="#ffffff" />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

export const ChatVideoThumbnail: React.FC<{
  url: string;
  filePath?: string | null;
}> = ({ url, filePath }) => {
  const [activeUrl, setActiveUrl] = useState(url);
  const [triedFallback, setTriedFallback] = useState(false);

  useEffect(() => {
    setActiveUrl(url);
    setTriedFallback(false);
  }, [url]);

  const escapedUrl = (activeUrl || url)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;');

  const thumbHtml = `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #0f172a; overflow: hidden; }
    video { width: 100%; height: 100%; object-fit: cover; display: block; background: #0f172a; }
  </style>
</head>
<body>
  <video id="thumb" muted playsinline webkit-playsinline preload="metadata" src="${escapedUrl}#t=0.5"></video>
  <script>
    var v = document.getElementById('thumb');
    v.addEventListener('error', function() {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage('THUMB_ERROR');
      }
    });
  </script>
</body>
</html>`;

  if (Platform.OS === 'web') {
    return React.createElement('video', {
      src: `${activeUrl || url}#t=0.5`,
      muted: true,
      playsInline: true,
      preload: 'metadata',
      style: {
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        backgroundColor: '#0f172a',
        pointerEvents: 'none',
      },
    });
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <WebView
        key={activeUrl}
        source={{ html: thumbHtml }}
        style={styles.videoThumbWebView}
        originWhitelist={['*']}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction
        javaScriptEnabled
        onMessage={(ev) => {
          if (ev.nativeEvent.data === 'THUMB_ERROR' && !triedFallback && filePath) {
            const prodUrl = getProductionFileUrl(filePath);
            if (prodUrl && prodUrl !== activeUrl) {
              setTriedFallback(true);
              setActiveUrl(prodUrl);
            }
          }
        }}
      />
    </View>
  );
};

interface ChatAttachmentSheetModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectCamera: () => void;
  onSelectPhotos: () => void;
  onSelectVideos: () => void;
  onSelectDocuments: () => void;
}

export const ChatAttachmentSheetModal: React.FC<
  ChatAttachmentSheetModalProps
> = ({
  visible,
  onClose,
  onSelectCamera,
  onSelectPhotos,
  onSelectVideos,
  onSelectDocuments,
}) => {
    const { theme, isDark } = useTheme();
    const insets = useSafeAreaInsets();
    const pendingActionRef = useRef<(() => void) | null>(null);
    const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const flushPendingAction = useCallback(() => {
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      const action = pendingActionRef.current;
      pendingActionRef.current = null;
      if (action) {
        action();
      }
    }, []);

    useEffect(() => {
      return () => {
        if (fallbackTimerRef.current) {
          clearTimeout(fallbackTimerRef.current);
        }
      };
    }, []);

    const triggerAfterClose = (action: () => void) => {
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      pendingActionRef.current = action;
      onClose();
      fallbackTimerRef.current = setTimeout(
        flushPendingAction,
        Platform.OS === 'ios' ? 420 : 120
      );
    };

    const options = [
      {
        key: 'camera',
        label: 'Camera',
        icon: 'camera-outline' as const,
        action: onSelectCamera,
      },
      {
        key: 'photos',
        label: 'Photos',
        icon: 'image-outline' as const,
        action: onSelectPhotos,
      },
      {
        key: 'videos',
        label: 'Videos',
        icon: 'videocam-outline' as const,
        action: onSelectVideos,
      },
      {
        key: 'documents',
        label: 'Documents',
        icon: 'document-text-outline' as const,
        action: onSelectDocuments,
      },
    ];

    const rowDividerColor = isDark ? 'rgba(255,255,255,0.1)' : '#e5e7eb';
    const rowIconColor = isDark ? '#38bdf8' : '#007AFF';

    return (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={onClose}
        onDismiss={flushPendingAction}
      >
        <View style={styles.sheetBackdrop}>
          <TouchableOpacity
            style={styles.sheetDismissOverlay}
            activeOpacity={1}
            onPress={onClose}
          />

          <View
            style={[
              styles.sheetCard,
              {
                backgroundColor: isDark ? '#1c1c1e' : '#ffffff',
                borderColor: rowDividerColor,
                paddingBottom: Math.max(insets.bottom, 12) + 6,
              },
            ]}
          >
            <View
              style={[
                styles.sheetGrabber,
                { backgroundColor: isDark ? '#3f3f46' : '#d1d5db' },
              ]}
            />

            <View style={styles.sheetList}>
              {options.map((opt, idx) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.sheetListRow,
                    idx < options.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: rowDividerColor,
                    },
                  ]}
                  activeOpacity={0.65}
                  onPress={() => triggerAfterClose(opt.action)}
                >
                  <Ionicons name={opt.icon} size={23} color={rowIconColor} />
                  <Text style={[styles.sheetRowLabel, { color: theme.text }]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    );
  };

const styles = StyleSheet.create({
  mediaModalContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  mediaModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.65)',
    zIndex: 20,
    gap: 10,
  },
  mediaCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaTitleWrap: {
    flex: 1,
  },
  mediaTitleText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  mediaSubText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11.5,
    marginTop: 1,
  },
  mediaActionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iosZoomContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  androidZoomContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  fullscreenImg: {
    width: '96%',
    height: '100%',
  },
  videoPlayerBody: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
  },
  videoWebView: {
    flex: 1,
    backgroundColor: '#000000',
  },
  videoThumbWebView: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  videoLoaderOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheetDismissOverlay: {
    flex: 1,
  },
  sheetCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  sheetGrabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  sheetList: {
    width: '100%',
  },
  sheetListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
    paddingHorizontal: 22,
    gap: 16,
  },
  sheetRowLabel: {
    fontSize: 17,
    fontWeight: '400',
  },
});
