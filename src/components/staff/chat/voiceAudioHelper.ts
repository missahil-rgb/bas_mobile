// Breadcrumb: bas_mobile/src/components/staff/chat/voiceAudioHelper.ts

import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import type * as ExpoAudioType from 'expo-audio';

let cachedAudioModule: typeof ExpoAudioType | null | undefined;

/**
 * Safely load expo-audio only when the ExpoAudio native module is present (or on Web).
 * Prevents runtime crashes on older pre-built dev clients while working natively in Expo Go & EAS builds.
 */
export function getExpoAudioModule(): typeof ExpoAudioType | null {
  if (cachedAudioModule !== undefined) {
    return cachedAudioModule;
  }

  try {
    if (Platform.OS !== 'web') {
      const nativeMod = requireOptionalNativeModule('ExpoAudio');
      if (!nativeMod) {
        cachedAudioModule = null;
        return null;
      }
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedAudioModule = require('expo-audio') as typeof ExpoAudioType;
    return cachedAudioModule;
  } catch {
    cachedAudioModule = null;
    return null;
  }
}

/**
 * Build cross-platform recording options whose file extension matches backend multer allowlist
 * (wav on iOS Linear PCM, mp4 AAC on Android MediaRecorder, webm on Web).
 */
export function buildVoiceRecordingOptions(): ExpoAudioType.RecordingOptions {
  const isIOS = Platform.OS === 'ios';
  const isWeb = Platform.OS === 'web';

  return {
    extension: isIOS ? '.wav' : isWeb ? '.webm' : '.mp4',
    sampleRate: isIOS ? 22050 : 44100,
    numberOfChannels: 1,
    bitRate: isIOS ? 352800 : 64000,
    isMeteringEnabled: true,
    ios: {
      extension: '.wav',
      outputFormat: 'lpcm',
      audioQuality: 64,
      sampleRate: 22050,
      linearPCMBitDepth: 16,
      linearPCMIsBigEndian: false,
      linearPCMIsFloat: false,
    },
    android: {
      extension: '.mp4',
      outputFormat: 'mpeg4',
      audioEncoder: 'aac',
      sampleRate: 44100,
    },
    web: {
      mimeType: 'audio/webm',
      bitsPerSecond: 64000,
    },
  };
}

export function getVoiceUploadMeta(durationSeconds: number): {
  extension: string;
  mimeType: string;
  fileName: string;
} {
  const safeSecs = Math.max(1, Math.round(durationSeconds || 1));
  const extension =
    Platform.OS === 'ios' ? '.wav' : Platform.OS === 'web' ? '.webm' : '.mp4';
  const mimeType =
    Platform.OS === 'ios'
      ? 'audio/wav'
      : Platform.OS === 'web'
        ? 'audio/webm'
        : 'audio/mp4';

  return {
    extension,
    mimeType,
    fileName: `voice_${safeSecs}s_${Date.now()}${extension}`,
  };
}

export function formatAudioDuration(seconds?: number | null): string {
  if (!seconds || !Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function parseVoiceDurationFromName(
  fileName?: string | null,
  filePath?: string | null
): number {
  const target = `${fileName || ''} ${filePath || ''}`;
  const match = target.match(/voice_(\d+)s_/i);
  if (match && match[1]) {
    const parsed = parseInt(match[1], 10);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  return 0;
}
