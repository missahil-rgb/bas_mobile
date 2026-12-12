// Breadcrumb: bas_mobile/src/components/staff/chat/ChatMediaModals.tsx

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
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
  KeyboardAvoidingView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import { useTheme } from '../../../hooks/useTheme';
import { SelectedFile } from '../../../services/chatService';
import {
  downloadFileToDevice,
  openLocalFileWithDevice,
} from '../../../utils/fileDownloadHelper';
import { getProductionFileUrl } from '../../../utils/fileHelper';
import {
  CHAT_ACCENT_TANGERINE,
  FoldedFileIcon,
} from './ChatVisualPrimitives';
import { Brand } from '@/constants/theme';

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
  const mime = String(fileType || '').toLowerCase().trim();
  const target = `${fileName || ''} ${filePath || ''}`.split('?')[0];
  const baseName =
    (fileName || filePath || '').split('?')[0].split('/').pop() || '';

  if (
    mime.startsWith('audio/') ||
    (VOICE_NAME_RE.test(baseName) &&
      /\.(mp3|wav|m4a|aac|ogg|opus|flac|mp4|webm)$/i.test(target))
  ) {
    return 'audio';
  }
  // Any attachment sent with a document MIME (including .jpg/.mp4 chosen via Document picker)
  // must stay a document bubble regardless of filename extension.
  if (
    mime === 'application/octet-stream' ||
    mime.startsWith('application/')
  ) {
    return 'document';
  }
  if (!mime && AUDIO_EXT_RE.test(target)) {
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

const UUID_ONLY_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX32_ONLY_RE = /^[0-9a-f]{24,64}$/i;
const NUMERIC_PREFIX_RE = /^\d{10,14}[_-]+(.+)$/;

const MIME_FRIENDLY_NAMES: Array<{ test: (m: string) => boolean; label: string; ext: string }> = [
  { test: (m) => m.includes('pdf'), label: 'PDF Document', ext: 'pdf' },
  { test: (m) => m.includes('word') || m.includes('msword'), label: 'Word Document', ext: 'docx' },
  { test: (m) => m.includes('sheet') || m.includes('excel'), label: 'Spreadsheet', ext: 'xlsx' },
  { test: (m) => m.includes('csv'), label: 'CSV Spreadsheet', ext: 'csv' },
  { test: (m) => m.includes('presentation') || m.includes('powerpoint'), label: 'Presentation', ext: 'pptx' },
  { test: (m) => m.includes('zip') || m.includes('rar') || m.includes('compressed'), label: 'Archive', ext: 'zip' },
  { test: (m) => m.startsWith('text/'), label: 'Text Document', ext: 'txt' },
];

function cleanRawFilenameCandidate(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  let seg = raw.split('?')[0].split('#')[0].split('/').pop()?.split('\\').pop() || '';
  try {
    seg = decodeURIComponent(seg);
  } catch {
    // keep raw segment if malformed percent encoding
  }
  seg = seg.trim();
  if (!seg) return null;

  // Strip server upload timestamp prefixes like 1733554210000_Report.pdf
  const prefixMatch = seg.match(NUMERIC_PREFIX_RE);
  if (prefixMatch && prefixMatch[1]) {
    seg = prefixMatch[1].trim();
  }

  const lastDot = seg.lastIndexOf('.');
  const stem = lastDot > 0 ? seg.slice(0, lastDot) : seg;
  const ext = lastDot > 0 ? seg.slice(lastDot) : '';
  if (UUID_ONLY_RE.test(stem) || HEX32_ONLY_RE.test(stem)) {
    return null;
  }
  return `${stem}${ext}`;
}

export function resolveAttachmentDisplayName(
  fileName?: string | null,
  filePath?: string | null,
  fallback = 'Document',
  fileType?: string | null
): string {
  const fromName = cleanRawFilenameCandidate(fileName);
  if (fromName) return fromName;

  const fromPath = cleanRawFilenameCandidate(filePath);
  if (fromPath) return fromPath;

  // Build readable fallback when storage used a UUID filename
  const rawExt = extractFileExtension(fileName) || extractFileExtension(filePath);
  const mime = String(fileType || '').toLowerCase();
  const matchedMime = MIME_FRIENDLY_NAMES.find((m) => m.test(mime));
  if (matchedMime) {
    const extLower = (rawExt || `.${matchedMime.ext}`).toLowerCase();
    return `${matchedMime.label}${extLower}`;
  }
  if (rawExt) {
    const upper = rawExt.replace('.', '').toUpperCase();
    return `${upper} ${fallback}${rawExt.toLowerCase()}`;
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
  const rawWithDot =
    extractFileExtension(fileName) || extractFileExtension(filePath);
  const rawExt = rawWithDot.replace(/^\./, '').toUpperCase();
  const mime = String(fileType || '').toLowerCase();

  let ext = rawExt.slice(0, 5);
  if (!ext) {
    if (mime.includes('pdf')) ext = 'PDF';
    else if (mime.includes('word')) ext = 'DOC';
    else if (mime.includes('sheet') || mime.includes('excel')) ext = 'XLS';
    else if (mime.includes('presentation') || mime.includes('powerpoint')) ext = 'PPT';
    else if (mime.includes('zip') || mime.includes('rar')) ext = 'ZIP';
    else if (mime.includes('audio')) ext = 'AUDIO';
    else if (mime.startsWith('image/')) ext = 'IMG';
    else if (mime.startsWith('video/')) ext = 'VID';
    else ext = 'FILE';
  }

  if (ext === 'PDF') {
    return { ext: 'PDF', color: '#ffffff', bgColor: '#ef4444' };
  }
  if (['XLS', 'XLSX', 'CSV', 'ODS'].includes(ext)) {
    return { ext, color: '#ffffff', bgColor: '#16a34a' };
  }
  if (['DOC', 'DOCX', 'RTF', 'ODT'].includes(ext)) {
    return { ext, color: '#ffffff', bgColor: '#2563eb' };
  }
  if (['PPT', 'PPTX', 'ODP'].includes(ext)) {
    return { ext, color: '#ffffff', bgColor: Brand.darkOrange };
  }
  // Neutral grey for images, videos, archives, text & other generic files sent as documents
  return { ext: ext || 'FILE', color: '#ffffff', bgColor: '#6b7280' };
}

export function getDocumentLowerExt(
  fileName?: string | null,
  filePath?: string | null,
  fileType?: string | null
): string {
  const badge = getDocumentBadgeMeta(fileName, filePath, fileType);
  return badge.ext.toLowerCase();
}

export function isPdfDocumentAttachment(
  fileName?: string | null,
  filePath?: string | null,
  fileType?: string | null
): boolean {
  const mime = String(fileType || '').toLowerCase();
  if (mime.includes('pdf')) return true;
  const ext = (extractFileExtension(fileName) || extractFileExtension(filePath))
    .replace(/^\./, '')
    .toLowerCase();
  return ext === 'pdf';
}

const pdfPageCountCache = new Map<string, number | null>();

function decodeBase64ToAsciiChunk(b64: string): string {
  try {
    if (typeof globalThis.atob === 'function') {
      return globalThis.atob(b64);
    }
  } catch {
    // Fallback below
  }
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  let i = 0;
  const clean = b64.replace(/[^A-Za-z0-9+/=]/g, '');
  while (i < clean.length) {
    const e1 = chars.indexOf(clean[i++]);
    const e2 = chars.indexOf(clean[i++]);
    const e3 = chars.indexOf(clean[i++]);
    const e4 = chars.indexOf(clean[i++]);
    if (e1 < 0 || e2 < 0) break;
    const c1 = (e1 << 2) | (e2 >> 4);
    const c2 = ((e2 & 15) << 4) | (e3 >> 2);
    const c3 = ((e3 & 3) << 6) | e4;
    out += String.fromCharCode(c1);
    if (e3 >= 0 && clean[i - 2] !== '=') out += String.fromCharCode(c2);
    if (e4 >= 0 && clean[i - 1] !== '=') out += String.fromCharCode(c3);
  }
  return out;
}

function extractPdfPageCountFromText(text: string): number | null {
  if (!text) return null;
  let maxCount = 0;
  const pagesPattern = /\/Type\s*\/Pages\b[\s\S]{0,280}?\/Count\s+(\d+)/g;
  let match: RegExpExecArray | null;
  while ((match = pagesPattern.exec(text)) !== null) {
    const val = Number(match[1]);
    if (Number.isFinite(val) && val > maxCount && val < 50000) {
      maxCount = val;
    }
  }
  if (maxCount > 0) return maxCount;

  const reversePattern = /\/Count\s+(\d+)[\s\S]{0,280}?\/Type\s*\/Pages\b/g;
  while ((match = reversePattern.exec(text)) !== null) {
    const val = Number(match[1]);
    if (Number.isFinite(val) && val > maxCount && val < 50000) {
      maxCount = val;
    }
  }
  return maxCount > 0 ? maxCount : null;
}

function bytesToLatin1Sample(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  const sampleSize = 65536;
  const decodeSlice = (start: number, end: number) => {
    let out = '';
    for (let i = start; i < end; i++) {
      out += String.fromCharCode(bytes[i]);
    }
    return out;
  };
  if (bytes.length <= sampleSize * 2) {
    return decodeSlice(0, bytes.length);
  }
  return (
    decodeSlice(0, sampleSize) +
    '\n' +
    decodeSlice(bytes.length - sampleSize, bytes.length)
  );
}

export function usePdfPageCount(
  uri?: string | null,
  enabled = true,
  token?: string | null
): number | null {
  const [pageCount, setPageCount] = useState<number | null>(() =>
    uri && enabled ? pdfPageCountCache.get(uri) ?? null : null
  );

  useEffect(() => {
    if (!enabled || !uri) {
      setPageCount(null);
      return;
    }
    if (pdfPageCountCache.has(uri)) {
      setPageCount(pdfPageCountCache.get(uri) ?? null);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        let count: number | null = null;
        if (uri.startsWith('file://')) {
          const info = await FileSystem.getInfoAsync(uri);
          const totalSize =
            info.exists && typeof (info as { size?: number }).size === 'number'
              ? (info as { size: number }).size
              : 0;
          const headB64 = await FileSystem.readAsStringAsync(uri, {
            encoding: FileSystem.EncodingType.Base64,
            position: 0,
            length: 65536,
          });
          let combined = decodeBase64ToAsciiChunk(headB64);
          count = extractPdfPageCountFromText(combined);
          if (!count && totalSize > 65536) {
            const tailPos = Math.max(0, totalSize - 65536);
            const tailB64 = await FileSystem.readAsStringAsync(uri, {
              encoding: FileSystem.EncodingType.Base64,
              position: tailPos,
              length: 65536,
            });
            combined = `${combined}\n${decodeBase64ToAsciiChunk(tailB64)}`;
            count = extractPdfPageCountFromText(combined);
          }
        } else if (uri.startsWith('http://') || uri.startsWith('https://')) {
          const headers: Record<string, string> = {};
          if (token) {
            headers.Authorization = `Bearer ${token}`;
          }
          const res = await fetch(uri, { headers });
          if (res.ok && typeof res.arrayBuffer === 'function') {
            const buf = await res.arrayBuffer();
            const text = bytesToLatin1Sample(buf);
            count = extractPdfPageCountFromText(text);
          }
        }
        pdfPageCountCache.set(uri, count);
        if (!cancelled) {
          setPageCount(count);
        }
      } catch {
        pdfPageCountCache.set(uri, null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [uri, enabled, token]);

  return pageCount;
}

export const ChatPdfFirstPageBanner: React.FC<{
  uri: string;
  token?: string | null;
  height?: number;
}> = React.memo(({ uri, token, height = 110 }) => {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (failed || !uri || Platform.OS === 'android') {
    return null;
  }

  const isLocalFile = uri.startsWith('file://');
  const localDir = isLocalFile
    ? uri.slice(0, uri.lastIndexOf('/') + 1)
    : undefined;

  if (Platform.OS === 'web') {
    return (
      <View
        pointerEvents="none"
        style={[styles.pdfBannerFrame, { height }]}
      >
        {React.createElement('iframe', {
          src: `${uri}#page=1&toolbar=0&navpanes=0&scrollbar=0`,
          title: 'PDF preview',
          style: {
            width: '100%',
            height: '100%',
            border: 'none',
            backgroundColor: '#ffffff',
            pointerEvents: 'none',
          },
        })}
      </View>
    );
  }

  const source: { uri: string; headers?: Record<string, string> } =
    !isLocalFile && token
      ? { uri, headers: { Authorization: `Bearer ${token}` } }
      : { uri };

  return (
    <View
      pointerEvents="none"
      style={[
        styles.pdfBannerFrame,
        { height: loaded ? height : 0, opacity: loaded ? 1 : 0 },
      ]}
    >
      <WebView
        source={source}
        style={styles.pdfBannerWebView}
        originWhitelist={['*']}
        allowingReadAccessToURL={localDir}
        allowFileAccess
        allowFileAccessFromFileURLs
        allowUniversalAccessFromFileURLs
        scalesPageToFit
        scrollEnabled={false}
        bounces={false}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        onLoadEnd={() => setLoaded(true)}
        onError={() => setFailed(true)}
        onHttpError={() => setFailed(true)}
      />
    </View>
  );
});

ChatPdfFirstPageBanner.displayName = 'ChatPdfFirstPageBanner';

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

  const isLocalFile = (activeUrl || data.url).startsWith('file://');
  const localDir = isLocalFile
    ? (activeUrl || data.url).slice(0, (activeUrl || data.url).lastIndexOf('/') + 1)
    : undefined;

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
              source={{ html: playerHtml, baseUrl: localDir }}
              style={styles.videoWebView}
              originWhitelist={['*']}
              allowingReadAccessToURL={localDir}
              allowFileAccess
              allowFileAccessFromFileURLs
              allowUniversalAccessFromFileURLs
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              allowsFullscreenVideo
              mixedContentMode="always"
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

interface CachedVideoThumbMeta {
  thumbUri?: string;
  duration?: number;
}

const videoThumbMetaCache = new Map<string, CachedVideoThumbMeta>();

export const ChatVideoThumbnail: React.FC<{
  url: string;
  filePath?: string | null;
  onDurationLoaded?: (seconds: number) => void;
}> = React.memo(({ url, filePath, onDurationLoaded }) => {
  const initialCached = videoThumbMetaCache.get(url);
  const [activeUrl, setActiveUrl] = useState(url);
  const [triedFallback, setTriedFallback] = useState(false);
  const [thumbUri, setThumbUri] = useState<string | null>(
    initialCached?.thumbUri || null
  );
  const onDurationRef = useRef(onDurationLoaded);
  onDurationRef.current = onDurationLoaded;

  useEffect(() => {
    const cached = videoThumbMetaCache.get(url);
    setActiveUrl(url);
    setTriedFallback(false);
    setThumbUri(cached?.thumbUri || null);
    if (cached?.duration && cached.duration > 0) {
      onDurationRef.current?.(cached.duration);
    }
  }, [url]);

  const effectiveUrl = activeUrl || url;
  const isLocalFile = effectiveUrl.startsWith('file://');
  const localDir = isLocalFile
    ? effectiveUrl.slice(0, effectiveUrl.lastIndexOf('/') + 1)
    : undefined;

  const escapedUrl = effectiveUrl
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;');

  const thumbHtml = `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #111827; overflow: hidden; }
    video { width: 100%; height: 100%; object-fit: cover; display: block; background: #111827; }
  </style>
</head>
<body>
  <video id="thumb" autoplay muted playsinline webkit-playsinline preload="auto" src="${escapedUrl}"></video>
  <script>
    (function() {
      var v = document.getElementById('thumb');
      var postedFrame = false;
      var seekTriggered = false;
      var pausedAfterFrame = false;

      function post(msg) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(msg);
        }
      }

      function captureFrame() {
        if (postedFrame || !v.videoWidth || !v.videoHeight) return;
        try {
          var maxW = 540;
          var scale = Math.min(1, maxW / v.videoWidth);
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(v.videoWidth * scale));
          c.height = Math.max(1, Math.round(v.videoHeight * scale));
          var ctx = c.getContext('2d');
          if (ctx) {
            ctx.drawImage(v, 0, 0, c.width, c.height);
            var dataUrl = c.toDataURL('image/jpeg', 0.78);
            if (dataUrl && dataUrl.length > 64) {
              postedFrame = true;
              post('FRAME:' + dataUrl);
            }
          }
        } catch (e) {
          // Remote video still paints natively in the paused <video> surface below
        }
      }

      function settleFrame() {
        if (pausedAfterFrame) return;
        pausedAfterFrame = true;
        try { v.pause(); } catch (e) {}
        captureFrame();
      }

      v.addEventListener('loadedmetadata', function() {
        if (v.duration && isFinite(v.duration) && v.duration > 0) {
          post('DURATION:' + v.duration);
        }
        if (!seekTriggered) {
          seekTriggered = true;
          try {
            v.currentTime = v.duration && v.duration > 0.2 ? 0.1 : 0;
          } catch (e) {}
        }
      });

      v.addEventListener('playing', function() {
        setTimeout(settleFrame, 50);
      });

      v.addEventListener('loadeddata', function() {
        if (v.readyState >= 2) {
          captureFrame();
          if (v.paused) {
            var p = v.play();
            if (p && p.then) {
              p.then(function() {
                setTimeout(settleFrame, 50);
              }).catch(function() {});
            }
          }
        }
      });

      v.addEventListener('seeked', function() {
        captureFrame();
      });

      v.addEventListener('error', function() {
        post('THUMB_ERROR');
      });
    })();
  </script>
</body>
</html>`;

  if (thumbUri) {
    return (
      <Image
        source={{ uri: thumbUri }}
        style={[StyleSheet.absoluteFill, styles.videoThumbImg]}
        resizeMode="cover"
      />
    );
  }

  if (Platform.OS === 'web') {
    return React.createElement('video', {
      src: `${effectiveUrl}#t=0.15`,
      muted: true,
      playsInline: true,
      preload: 'auto',
      onLoadedMetadata: (ev: any) => {
        const dur = ev?.currentTarget?.duration;
        if (dur && isFinite(dur) && dur > 0) {
          const prev = videoThumbMetaCache.get(url) || {};
          videoThumbMetaCache.set(url, { ...prev, duration: dur });
          onDurationRef.current?.(dur);
        }
      },
      style: {
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        backgroundColor: '#111827',
        pointerEvents: 'none',
      },
    });
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <WebView
        key={effectiveUrl}
        source={{ html: thumbHtml, baseUrl: localDir }}
        style={styles.videoThumbWebView}
        originWhitelist={['*']}
        allowingReadAccessToURL={localDir}
        allowFileAccess
        allowFileAccessFromFileURLs
        allowUniversalAccessFromFileURLs
        mixedContentMode="always"
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        onMessage={(ev) => {
          const payload = ev.nativeEvent.data;
          if (!payload) return;
          if (payload.startsWith('DURATION:')) {
            const dur = Number(payload.slice('DURATION:'.length));
            if (Number.isFinite(dur) && dur > 0) {
              const prev = videoThumbMetaCache.get(url) || {};
              videoThumbMetaCache.set(url, { ...prev, duration: dur });
              onDurationRef.current?.(dur);
            }
            return;
          }
          if (payload.startsWith('FRAME:')) {
            const frameDataUrl = payload.slice('FRAME:'.length);
            if (frameDataUrl) {
              const prev = videoThumbMetaCache.get(url) || {};
              videoThumbMetaCache.set(url, { ...prev, thumbUri: frameDataUrl });
              setThumbUri(frameDataUrl);
            }
            return;
          }
          if (payload === 'THUMB_ERROR' && !triedFallback && filePath) {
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
});

ChatVideoThumbnail.displayName = 'ChatVideoThumbnail';

interface ChatAttachmentPreviewModalProps {
  visible: boolean;
  files: SelectedFile[];
  initialCaption?: string;
  recipientName?: string;
  onClose: () => void;
  onRemoveFile?: (index: number) => void;
  onAddMore?: () => void;
  onAddDocumentFiles?: () => void;
  onAddDocumentMedia?: () => void;
  onSend: (captions: string[]) => void;
}

/**
 * Unified WhatsApp-style full-screen pre-send preview modal for single or multi-selected Images, Videos & Documents.
 */
export const ChatAttachmentPreviewModal: React.FC<
  ChatAttachmentPreviewModalProps
> = ({
  visible,
  files,
  initialCaption = '',
  recipientName,
  onClose,
  onRemoveFile,
  onAddMore,
  onAddDocumentFiles,
  onAddDocumentMedia,
  onSend,
}) => {
  const insets = useSafeAreaInsets();
  const [activeIndex, setActiveIndex] = useState(0);
  const [captionsMap, setCaptionsMap] = useState<Record<string, string>>({});
  const wasVisibleRef = useRef(false);

  const getFileKey = (f: SelectedFile, idx: number) => `${f.uri}::${idx}`;
  const filesLength = files.length;

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      setActiveIndex(0);
      const init: Record<string, string> = {};
      if (files[0] && initialCaption) {
        init[getFileKey(files[0], 0)] = initialCaption;
      }
      setCaptionsMap(init);
    } else if (!visible && wasVisibleRef.current) {
      setCaptionsMap({});
    }
    wasVisibleRef.current = visible;
  }, [visible, initialCaption, filesLength]);

  useEffect(() => {
    if (activeIndex >= files.length && files.length > 0) {
      setActiveIndex(files.length - 1);
    }
  }, [files.length, activeIndex]);

  const file = files[activeIndex] || files[0] || null;
  const activeKind = file
    ? file.sendAsDocument
      ? 'document'
      : classifyChatAttachment(file.uri, file.type, file.name)
    : 'document';
  const isActivePdf = file
    ? activeKind === 'document' &&
      isPdfDocumentAttachment(file.name, file.uri, file.type)
    : false;
  const activePdfPages = usePdfPageCount(file?.uri, visible && isActivePdf);

  if (!file) return null;

  const displayName = resolveAttachmentDisplayName(
    file.name,
    file.uri,
    activeKind === 'video' ? 'Video' : activeKind === 'image' ? 'Photo' : 'Document',
    file.type
  );
  const docBadge = getDocumentBadgeMeta(displayName, file.uri, file.type);
  const lowerExt = getDocumentLowerExt(displayName, file.uri, file.type);
  const sizeText = formatChatFileSize(file.size);
  const docMetaText = [
    isActivePdf && activePdfPages
      ? `${activePdfPages} ${activePdfPages === 1 ? 'page' : 'pages'}`
      : null,
    sizeText || null,
    lowerExt || null,
  ]
    .filter(Boolean)
    .join(' • ');

  const isLocalFile = file.uri.startsWith('file://');
  const localDir = isLocalFile
    ? file.uri.slice(0, file.uri.lastIndexOf('/') + 1)
    : undefined;
  const escapedVideoUri = file.uri.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

  const previewVideoHtml = `<!DOCTYPE html>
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
  <video controls playsinline webkit-playsinline preload="auto" src="${escapedVideoUri}"></video>
</body>
</html>`;

  const topPad = Math.max(insets.top, Platform.OS === 'ios' ? 48 : 20) + 8;
  const bottomPad = Math.max(insets.bottom, 12);
  const activeKey = getFileKey(file, activeIndex);
  const currentCaption = captionsMap[activeKey] ?? '';
  const hasAddControls = Boolean(
    onAddMore || onAddDocumentFiles || onAddDocumentMedia
  );

  const handleChangeCaption = (text: string) => {
    setCaptionsMap((prev) => ({
      ...prev,
      [activeKey]: text,
    }));
  };

  const handleRemoveAt = (idx: number) => {
    setCaptionsMap((prev) => {
      const next: Record<string, string> = {};
      let writeIdx = 0;
      files.forEach((f, i) => {
        if (i !== idx) {
          const oldVal = prev[getFileKey(f, i)];
          if (oldVal) {
            next[`${f.uri}::${writeIdx}`] = oldVal;
          }
          writeIdx++;
        }
      });
      return next;
    });
    onRemoveFile?.(idx);
  };

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.previewModalRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Top Bar with Close (X) button */}
        <View style={[styles.previewHeaderBar, { paddingTop: topPad }]}>
          <TouchableOpacity
            style={styles.mediaCircleBtn}
            onPress={onClose}
            activeOpacity={0.75}
            accessibilityLabel="Close preview"
          >
            <Feather name="x" size={22} color="#ffffff" />
          </TouchableOpacity>

          {recipientName || files.length > 1 ? (
            <View style={styles.previewRecipientPill}>
              <Text style={styles.previewRecipientText} numberOfLines={1}>
                {files.length > 1
                  ? `${activeIndex + 1} of ${files.length}${recipientName ? ` • ${recipientName}` : ''}`
                  : recipientName}
              </Text>
            </View>
          ) : (
            <View />
          )}

          <View style={styles.previewHeaderSpacer} />
        </View>

        {/* Preview Content Area */}
        <View style={styles.previewStage}>
          {activeKind === 'image' ? (
            <Image
              source={{ uri: file.uri }}
              style={styles.previewFullImage}
              resizeMode="contain"
            />
          ) : activeKind === 'video' ? (
            Platform.OS === 'web' ? (
              React.createElement('video', {
                key: file.uri,
                src: file.uri,
                controls: true,
                playsInline: true,
                preload: 'auto',
                style: {
                  width: '100%',
                  height: '100%',
                  maxHeight: '70vh',
                  objectFit: 'contain',
                  backgroundColor: '#000',
                },
              })
            ) : (
              <WebView
                key={file.uri}
                source={{ html: previewVideoHtml, baseUrl: localDir }}
                style={styles.videoWebView}
                originWhitelist={['*']}
                allowingReadAccessToURL={localDir}
                allowFileAccess
                allowFileAccessFromFileURLs
                allowUniversalAccessFromFileURLs
                allowsInlineMediaPlayback
                mediaPlaybackRequiresUserAction={false}
                allowsFullscreenVideo
                mixedContentMode="always"
                javaScriptEnabled
              />
            )
          ) : (
            <View style={styles.previewDocCard}>
              {isActivePdf ? (
                <View style={styles.previewPdfBannerWrap}>
                  <ChatPdfFirstPageBanner uri={file.uri} height={156} />
                </View>
              ) : null}

              <View style={styles.previewDocIconWrap}>
                <FoldedFileIcon
                  ext={docBadge.ext}
                  badgeColor={docBadge.bgColor}
                  cornerCutColor="#161b26"
                  size="lg"
                />
              </View>

              <Text style={styles.previewDocFilename} numberOfLines={3}>
                {displayName}
              </Text>

              <Text style={styles.previewDocMeta} numberOfLines={1}>
                {docMetaText || 'Document'}
              </Text>
            </View>
          )}
        </View>

        {/* Multi-selection thumbnail/chip switcher + "+ Add More" controls */}
        {files.length > 1 || hasAddControls ? (
          <View style={styles.previewMultiBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.previewMultiStrip}
            >
              {files.map((item, idx) => {
                const itemKind = item.sendAsDocument
                  ? 'document'
                  : classifyChatAttachment(item.uri, item.type, item.name);
                const itemBadge = getDocumentBadgeMeta(
                  item.name,
                  item.uri,
                  item.type
                );
                const isSelected = idx === activeIndex;
                return (
                  <View key={`${item.uri}-${idx}`} style={styles.previewThumbWrap}>
                    <TouchableOpacity
                      onPress={() => setActiveIndex(idx)}
                      activeOpacity={0.8}
                      style={[
                        styles.previewThumbTile,
                        isSelected && styles.previewThumbTileActive,
                      ]}
                    >
                      {itemKind === 'image' ? (
                        <Image
                          source={{ uri: item.uri }}
                          style={styles.previewThumbImg}
                          resizeMode="cover"
                        />
                      ) : itemKind === 'video' ? (
                        <View style={styles.previewThumbBadgeTile}>
                          <Ionicons name="videocam" size={20} color="#ffffff" />
                        </View>
                      ) : (
                        <View
                          style={[
                            styles.previewThumbBadgeTile,
                            { backgroundColor: itemBadge.bgColor },
                          ]}
                        >
                          <Text style={styles.previewThumbExtText} numberOfLines={1}>
                            {itemBadge.ext}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                    {onRemoveFile ? (
                      <TouchableOpacity
                        style={styles.previewThumbRemoveBtn}
                        onPress={() => handleRemoveAt(idx)}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <Feather name="x" size={11} color="#ffffff" />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                );
              })}

              {onAddDocumentFiles ? (
                <TouchableOpacity
                  style={styles.previewAddTileBtn}
                  onPress={onAddDocumentFiles}
                  activeOpacity={0.78}
                >
                  <Ionicons name="add" size={20} color={CHAT_ACCENT_TANGERINE} />
                  <Text style={styles.previewAddTileLabel} numberOfLines={1}>
                    Files
                  </Text>
                </TouchableOpacity>
              ) : null}

              {onAddDocumentMedia ? (
                <TouchableOpacity
                  style={styles.previewAddTileBtn}
                  onPress={onAddDocumentMedia}
                  activeOpacity={0.78}
                >
                  <Ionicons name="add" size={20} color={CHAT_ACCENT_TANGERINE} />
                  <Text style={styles.previewAddTileLabel} numberOfLines={1}>
                    Media
                  </Text>
                </TouchableOpacity>
              ) : null}

              {onAddMore && !onAddDocumentFiles && !onAddDocumentMedia ? (
                <TouchableOpacity
                  style={styles.previewAddTileBtn}
                  onPress={onAddMore}
                  activeOpacity={0.78}
                >
                  <Ionicons name="add" size={22} color={CHAT_ACCENT_TANGERINE} />
                  <Text style={styles.previewAddTileLabel} numberOfLines={1}>
                    Add
                  </Text>
                </TouchableOpacity>
              ) : null}
            </ScrollView>
          </View>
        ) : null}

        {/* Bottom Caption Input & Coral Send Button */}
        <View
          style={[
            styles.previewFooterBar,
            { paddingBottom: bottomPad },
          ]}
        >
          <View style={styles.previewCaptionPill}>
            <TextInput
              style={styles.previewCaptionInput}
              placeholder="Add a caption..."
              placeholderTextColor="rgba(255,255,255,0.58)"
              value={currentCaption}
              onChangeText={handleChangeCaption}
              multiline
              maxLength={2000}
            />
          </View>

          <TouchableOpacity
            style={[
              styles.previewSendBtn,
              { backgroundColor: CHAT_ACCENT_TANGERINE },
            ]}
            onPress={() =>
              onSend(
                files.map((f, i) => (captionsMap[getFileKey(f, i)] ?? '').trim())
              )
            }
            activeOpacity={0.82}
            accessibilityLabel="Send attachment"
          >
            <Ionicons
              name="send"
              size={18}
              color="#ffffff"
              style={{ marginLeft: 2 }}
            />
            {files.length > 1 ? (
              <View style={styles.previewSendCountBadge}>
                <Text style={styles.previewSendCountText}>{files.length}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export interface ChatDocumentViewerData {
  url: string;
  filePath?: string | null;
  fileName?: string | null;
  fileType?: string | null;
  fileSize?: number | null;
  messageId?: string | null;
  senderName?: string;
}

interface ChatDocumentViewerModalProps {
  visible: boolean;
  data: ChatDocumentViewerData | null;
  apiUrl: string;
  token: string;
  onClose: () => void;
}

/**
 * In-app document downloader & viewer modal.
 * Caches remote files to a temporary local path (with production & /chat/attachment fallbacks),
 * renders PDFs / Office docs / TXT / CSV / Images / Videos directly on iOS/Web, and opens natively on Android.
 */
export const ChatDocumentViewerModal: React.FC<
  ChatDocumentViewerModalProps
> = ({ visible, data, apiUrl, token, onClose }) => {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [webViewFailed, setWebViewFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const autoOpenedAndroidRef = useRef(false);

  const rawUrl = data?.url || '';
  const displayName = data
    ? resolveAttachmentDisplayName(
        data.fileName,
        data.filePath,
        'Document',
        data.fileType
      )
    : 'Document';
  const docBadge = data
    ? getDocumentBadgeMeta(displayName, data.filePath || rawUrl, data.fileType)
    : { ext: 'FILE', color: '#ffffff', bgColor: '#6b7280' };
  const lowerExt = data
    ? getDocumentLowerExt(displayName, data.filePath || rawUrl, data.fileType)
    : 'file';
  const sizeText = formatChatFileSize(data?.fileSize);

  const extTarget = `${displayName} ${data?.filePath || ''} ${rawUrl}`.split('?')[0];
  const isImageDoc = IMAGE_EXT_RE.test(extTarget);
  const isVideoDoc = VIDEO_EXT_RE.test(extTarget);
  const isAndroidInlineViewable = isImageDoc || isVideoDoc;

  useEffect(() => {
    if (!visible || !data) {
      setLocalUri(null);
      setLoadError(null);
      setWebViewFailed(false);
      setLoading(false);
      autoOpenedAndroidRef.current = false;
      return;
    }

    if (Platform.OS === 'web') {
      setLocalUri(data.url);
      setLoading(false);
      return;
    }

    if (data.url.startsWith('file://') || data.url.startsWith('content://')) {
      setLocalUri(data.url);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setWebViewFailed(false);

    (async () => {
      try {
        const cleanName = displayName.replace(/[^a-zA-Z0-9._-]/g, '_');
        const safeCacheName = cleanName.includes('.')
          ? cleanName
          : `${cleanName}.${lowerExt || 'bin'}`;
        const cacheDir = `${FileSystem.cacheDirectory}chat_doc_preview/`;
        const dirInfo = await FileSystem.getInfoAsync(cacheDir);
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(cacheDir, { intermediates: true });
        }
        const destUri = `${cacheDir}${data.messageId || Date.now()}_${safeCacheName}`;

        const existingInfo = await FileSystem.getInfoAsync(destUri);
        if (
          existingInfo.exists &&
          typeof (existingInfo as { size?: number }).size === 'number' &&
          (existingInfo as { size: number }).size > 0
        ) {
          if (!cancelled) {
            setLocalUri(destUri);
            setLoading(false);
          }
          return;
        }

        const candidates: string[] = [data.url];
        if (
          data.url.includes('/uploads/') &&
          !data.url.includes('/uploads/documents/')
        ) {
          candidates.push(data.url.replace('/uploads/', '/uploads/documents/'));
        }
        if (apiUrl && data.messageId) {
          candidates.push(
            `${apiUrl.replace(/\/+$/, '')}/chat/attachment/${data.messageId}`
          );
        }
        const prodUrl = data.filePath
          ? getProductionFileUrl(data.filePath)
          : null;
        if (prodUrl && !candidates.includes(prodUrl)) {
          candidates.push(prodUrl);
        }

        let downloadedUri: string | null = null;
        let lastStatus = 0;
        for (const candidate of candidates) {
          const res = await FileSystem.downloadAsync(candidate, destUri, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          if (res.status === 200 || res.status === 304) {
            downloadedUri = res.uri;
            break;
          }
          lastStatus = res.status;
        }

        if (!downloadedUri) {
          throw new Error(`Could not download document (HTTP ${lastStatus || 404}).`);
        }

        if (!cancelled) {
          setLocalUri(downloadedUri);
          setLoading(false);
        }
      } catch (err: any) {
        if (!cancelled) {
          setLoadError(err?.message || 'Unable to download document.');
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visible, data?.url, data?.filePath, data?.messageId, apiUrl, token, displayName, lowerExt]);

  useEffect(() => {
    if (
      Platform.OS === 'android' &&
      visible &&
      localUri &&
      !loading &&
      !isAndroidInlineViewable &&
      !autoOpenedAndroidRef.current
    ) {
      autoOpenedAndroidRef.current = true;
      openLocalFileWithDevice(localUri, {
        fileName: displayName,
        fallbackUrl: rawUrl,
      });
    }
  }, [visible, localUri, loading, isAndroidInlineViewable, displayName, rawUrl]);

  if (!data) return null;

  const topPad = Math.max(insets.top, Platform.OS === 'ios' ? 48 : 20) + 8;
  const activeUri = localUri || data.url;
  const isLocalFile = activeUri.startsWith('file://');
  const localDir = isLocalFile
    ? activeUri.slice(0, activeUri.lastIndexOf('/') + 1)
    : undefined;
  const escapedVideoUri = activeUri.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

  const docVideoHtml = `<!DOCTYPE html>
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
  <video controls autoplay playsinline webkit-playsinline preload="auto" src="${escapedVideoUri}"></video>
</body>
</html>`;

  const canRenderIosWebView =
    Platform.OS === 'ios' &&
    !webViewFailed &&
    /^(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv|json|md|html|rtf)$/i.test(lowerExt);

  const handleOpenExternal = async () => {
    await openLocalFileWithDevice(activeUri, {
      fileName: displayName,
      fallbackUrl: data.url,
    });
  };

  const handleSaveToDevice = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await downloadFileToDevice({
        urlOrPath: data.filePath || data.url,
        fileName: displayName,
        apiUrl,
        token,
        mimeType: data.fileType || undefined,
        messageId: data.messageId || undefined,
        showSuccessAlert: true,
        openAfterDownload: false,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.mediaModalContainer}>
        <View style={[styles.mediaModalHeader, { paddingTop: topPad }]}>
          <TouchableOpacity
            style={styles.mediaCircleBtn}
            onPress={onClose}
            activeOpacity={0.75}
            accessibilityLabel="Close document viewer"
          >
            <Feather name="x" size={22} color="#ffffff" />
          </TouchableOpacity>

          <View style={styles.mediaTitleWrap}>
            <Text style={styles.mediaTitleText} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.mediaSubText} numberOfLines={1}>
              {[sizeText || null, lowerExt || null].filter(Boolean).join(' • ') ||
                data.senderName ||
                'Document'}
            </Text>
          </View>

          <View style={styles.mediaActionsRight}>
            {localUri ? (
              <TouchableOpacity
                style={styles.mediaCircleBtn}
                onPress={handleOpenExternal}
                activeOpacity={0.75}
                accessibilityLabel="Open or share document"
              >
                <Ionicons
                  name={Platform.OS === 'ios' ? 'share-outline' : 'open-outline'}
                  size={20}
                  color="#ffffff"
                />
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={styles.mediaCircleBtn}
              onPress={handleSaveToDevice}
              activeOpacity={0.75}
              accessibilityLabel="Save document"
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="download" size={20} color="#ffffff" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.docViewerBody}>
          {loading ? (
            <View style={styles.docViewerCenterCard}>
              <ActivityIndicator size="large" color={CHAT_ACCENT_TANGERINE} />
              <Text style={styles.docViewerStatusText}>
                Opening document...
              </Text>
            </View>
          ) : loadError ? (
            <View style={styles.docViewerCenterCard}>
              <FoldedFileIcon
                ext={docBadge.ext}
                badgeColor={docBadge.bgColor}
                cornerCutColor="#111827"
                size="lg"
              />
              <Text style={styles.previewDocFilename} numberOfLines={2}>
                {displayName}
              </Text>
              <Text style={styles.docViewerErrorText}>{loadError}</Text>
              <TouchableOpacity
                style={[
                  styles.docViewerPrimaryBtn,
                  { backgroundColor: CHAT_ACCENT_TANGERINE },
                ]}
                onPress={handleSaveToDevice}
                activeOpacity={0.8}
              >
                <Feather name="download" size={16} color="#ffffff" />
                <Text style={styles.docViewerPrimaryBtnText}>
                  Download File
                </Text>
              </TouchableOpacity>
            </View>
          ) : isImageDoc && localUri ? (
            <Image
              source={{ uri: localUri }}
              style={styles.previewFullImage}
              resizeMode="contain"
            />
          ) : isVideoDoc && localUri ? (
            Platform.OS === 'web' ? (
              React.createElement('video', {
                src: activeUri,
                controls: true,
                autoPlay: true,
                playsInline: true,
                style: {
                  width: '100%',
                  height: '100%',
                  maxHeight: '100vh',
                  objectFit: 'contain',
                  backgroundColor: '#000',
                },
              })
            ) : (
              <WebView
                key={activeUri}
                source={{ html: docVideoHtml, baseUrl: localDir }}
                style={styles.videoWebView}
                originWhitelist={['*']}
                allowingReadAccessToURL={localDir}
                allowFileAccess
                allowFileAccessFromFileURLs
                allowUniversalAccessFromFileURLs
                allowsInlineMediaPlayback
                mediaPlaybackRequiresUserAction={false}
                allowsFullscreenVideo
                mixedContentMode="always"
                javaScriptEnabled
              />
            )
          ) : Platform.OS === 'web' ? (
            React.createElement('iframe', {
              src: activeUri,
              title: displayName,
              style: {
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: '#ffffff',
              },
            })
          ) : canRenderIosWebView && localUri ? (
            <WebView
              key={localUri}
              source={{ uri: localUri }}
              style={styles.docViewerWebView}
              originWhitelist={['*']}
              allowingReadAccessToURL={localDir}
              allowFileAccess
              allowFileAccessFromFileURLs
              allowUniversalAccessFromFileURLs
              scalesPageToFit
              javaScriptEnabled
              onError={() => setWebViewFailed(true)}
            />
          ) : (
            <View style={styles.docViewerCenterCard}>
              <FoldedFileIcon
                ext={docBadge.ext}
                badgeColor={docBadge.bgColor}
                cornerCutColor="#161b26"
                size="lg"
              />
              <Text style={styles.previewDocFilename} numberOfLines={3}>
                {displayName}
              </Text>
              <Text style={styles.previewDocMeta} numberOfLines={1}>
                {[sizeText || null, lowerExt || null]
                  .filter(Boolean)
                  .join(' • ') || 'Document'}
              </Text>
              <TouchableOpacity
                style={[
                  styles.docViewerPrimaryBtn,
                  { backgroundColor: CHAT_ACCENT_TANGERINE },
                ]}
                onPress={handleOpenExternal}
                activeOpacity={0.82}
              >
                <Ionicons
                  name={Platform.OS === 'ios' ? 'share-outline' : 'open-outline'}
                  size={17}
                  color="#ffffff"
                />
                <Text style={styles.docViewerPrimaryBtnText}>
                  {Platform.OS === 'ios' ? 'Open / Preview Document' : 'Open Document'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

interface ChatAttachmentSheetModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectCamera: () => void;
  onSelectPhotos: () => void;
  onSelectVideos: () => void;
  onSelectDocumentFiles: () => void;
  onSelectDocumentMedia: () => void;
}

export const ChatAttachmentSheetModal: React.FC<
  ChatAttachmentSheetModalProps
> = ({
  visible,
  onClose,
  onSelectCamera,
  onSelectPhotos,
  onSelectVideos,
  onSelectDocumentFiles,
  onSelectDocumentMedia,
}) => {
    const { theme, isDark } = useTheme();
    const insets = useSafeAreaInsets();
    const [menuLevel, setMenuLevel] = useState<'main' | 'documents'>('main');
    const pendingActionRef = useRef<(() => void) | null>(null);
    const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
      if (visible) {
        setMenuLevel('main');
      }
    }, [visible]);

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

    const mainOptions = [
      {
        key: 'camera',
        label: 'Camera',
        icon: 'camera-outline' as const,
        action: () => triggerAfterClose(onSelectCamera),
      },
      {
        key: 'photos',
        label: 'Photos',
        icon: 'image-outline' as const,
        action: () => triggerAfterClose(onSelectPhotos),
      },
      {
        key: 'videos',
        label: 'Videos',
        icon: 'videocam-outline' as const,
        action: () => triggerAfterClose(onSelectVideos),
      },
      {
        key: 'documents',
        label: 'Documents',
        icon: 'document-text-outline' as const,
        action: () => setMenuLevel('documents'),
      },
    ];

    const documentOptions = [
      {
        key: 'doc-files',
        label: 'Documents from Files',
        icon: 'folder-open-outline' as const,
        action: () => triggerAfterClose(onSelectDocumentFiles),
      },
      {
        key: 'doc-media',
        label: 'Documents from Photos or Video',
        icon: 'images-outline' as const,
        action: () => triggerAfterClose(onSelectDocumentMedia),
      },
    ];

    const activeOptions = menuLevel === 'documents' ? documentOptions : mainOptions;
    const rowDividerColor = isDark ? 'rgba(255,255,255,0.1)' : '#e5e7eb';
    const rowIconColor = isDark ? '#38bdf8' : '#007AFF';

    return (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (menuLevel === 'documents') {
            setMenuLevel('main');
          } else {
            onClose();
          }
        }}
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

            {menuLevel === 'documents' ? (
              <TouchableOpacity
                style={[
                  styles.sheetSubHeader,
                  {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: rowDividerColor,
                  },
                ]}
                activeOpacity={0.7}
                onPress={() => setMenuLevel('main')}
              >
                <Ionicons name="chevron-back" size={20} color={rowIconColor} />
                <Text style={[styles.sheetSubTitle, { color: theme.text }]}>
                  Documents
                </Text>
              </TouchableOpacity>
            ) : null}

            <View style={styles.sheetList}>
              {activeOptions.map((opt, idx) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.sheetListRow,
                    idx < activeOptions.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: rowDividerColor,
                    },
                  ]}
                  activeOpacity={0.65}
                  onPress={opt.action}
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
    backgroundColor: '#111827',
  },
  videoThumbImg: {
    width: '100%',
    height: '100%',
  },
  previewModalRoot: {
    flex: 1,
    backgroundColor: '#0b0e14',
  },
  previewHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  previewRecipientPill: {
    maxWidth: '62%',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  previewRecipientText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  previewHeaderSpacer: {
    width: 38,
    height: 38,
  },
  previewStage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  previewFullImage: {
    width: '100%',
    height: '100%',
  },
  previewDocCard: {
    width: '86%',
    maxWidth: 340,
    borderRadius: 20,
    backgroundColor: '#161b26',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: 'center',
  },
  previewDocIconBox: {
    width: 72,
    height: 84,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    gap: 4,
  },
  previewDocIconWrap: {
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewPdfBannerWrap: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  pdfBannerFrame: {
    width: '100%',
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  pdfBannerWebView: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  previewDocExtLabel: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  previewDocFilename: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 6,
  },
  previewDocMeta: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  previewMultiBar: {
    backgroundColor: 'rgba(11,14,20,0.92)',
    paddingTop: 8,
    paddingBottom: 2,
  },
  previewMultiStrip: {
    paddingHorizontal: 14,
    gap: 10,
    alignItems: 'center',
  },
  previewThumbWrap: {
    position: 'relative',
  },
  previewThumbTile: {
    width: 52,
    height: 52,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: '#1e2430',
  },
  previewThumbTileActive: {
    borderColor: CHAT_ACCENT_TANGERINE,
  },
  previewThumbImg: {
    width: '100%',
    height: '100%',
  },
  previewThumbBadgeTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#374151',
    paddingHorizontal: 4,
  },
  previewThumbExtText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  previewThumbRemoveBtn: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(0,0,0,0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewSendCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#0f172a',
    borderWidth: 1.5,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewSendCountText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  previewAddTileBtn: {
    width: 52,
    height: 52,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: CHAT_ACCENT_TANGERINE,
    backgroundColor: 'rgba(229, 112, 60, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  previewAddTileLabel: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '700',
    marginTop: 1,
  },
  docViewerBody: {
    flex: 1,
    backgroundColor: '#0b0e14',
    justifyContent: 'center',
  },
  docViewerWebView: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  docViewerCenterCard: {
    marginHorizontal: 24,
    borderRadius: 20,
    backgroundColor: '#161b26',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 24,
    paddingVertical: 30,
    alignItems: 'center',
    gap: 12,
  },
  docViewerStatusText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '600',
  },
  docViewerErrorText: {
    color: '#fca5a5',
    fontSize: 13,
    textAlign: 'center',
  },
  docViewerPrimaryBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    gap: 8,
  },
  docViewerPrimaryBtnText: {
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '700',
  },
  sheetSubHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 6,
  },
  sheetSubTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  previewFooterBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 10,
    gap: 10,
    backgroundColor: 'rgba(11,14,20,0.92)',
  },
  previewCaptionPill: {
    flex: 1,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 9 : 5,
    minHeight: 44,
    maxHeight: 112,
    justifyContent: 'center',
  },
  previewCaptionInput: {
    color: '#ffffff',
    fontSize: 15,
    lineHeight: 20,
    paddingTop: 0,
    paddingBottom: 0,
    maxHeight: 92,
  },
  previewSendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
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
