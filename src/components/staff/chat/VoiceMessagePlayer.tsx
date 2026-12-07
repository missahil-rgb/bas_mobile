// Breadcrumb: bas_mobile/src/components/staff/chat/VoiceMessagePlayer.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  GestureResponderEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { AudioPlayer, AudioStatus } from 'expo-audio';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { getProductionFileUrl } from '../../../utils/fileHelper';
import { hapticFeedback } from '../../../utils/haptics';
import {
  CHAT_ACCENT_TANGERINE,
  OUTGOING_TIMESTAMP_COLOR,
  INCOMING_TIMESTAMP_COLOR_LIGHT,
} from './ChatVisualPrimitives';
import {
  getExpoAudioModule,
  formatAudioDuration,
  parseVoiceDurationFromName,
} from './voiceAudioHelper';

interface VoiceMessagePlayerProps {
  messageId: string;
  url: string;
  filePath?: string | null;
  fileName?: string | null;
  isMe: boolean;
  isActiveAudio: boolean;
  onRequestPlay: (messageId: string) => void;
  onPlaybackEnd: (messageId: string) => void;
  onLongPress?: () => void;
}

const BAR_COUNT = 26;

function buildDeterministicBars(seedKey: string): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedKey.length; i += 1) {
    hash ^= seedKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < BAR_COUNT; i += 1) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const norm = ((hash >>> 0) % 100) / 100;
    // Slight envelope so ends are softer and middle is fuller
    const env = 0.65 + 0.35 * Math.sin((i / (BAR_COUNT - 1)) * Math.PI);
    const height = Math.round(5 + norm * 16 * env);
    bars.push(Math.max(5, Math.min(22, height)));
  }
  return bars;
}

export const VoiceMessagePlayer: React.FC<VoiceMessagePlayerProps> = ({
  messageId,
  url,
  filePath,
  fileName,
  isMe,
  isActiveAudio,
  onRequestPlay,
  onPlaybackEnd,
  onLongPress,
}) => {
  const { theme, isDark } = useTheme();
  const initialDuration = useMemo(
    () => parseVoiceDurationFromName(fileName, filePath),
    [fileName, filePath]
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(initialDuration);
  const [waveWidth, setWaveWidth] = useState(0);

  const playerRef = useRef<AudioPlayer | null>(null);
  const subscriptionRef = useRef<{ remove: () => void } | null>(null);
  const triedProdFallbackRef = useRef(false);
  const activeUrlRef = useRef(url);

  const bars = useMemo(() => buildDeterministicBars(messageId), [messageId]);

  const cleanupPlayer = useCallback(() => {
    try {
      subscriptionRef.current?.remove();
    } catch {
      // ignore
    }
    subscriptionRef.current = null;
    if (playerRef.current) {
      try {
        playerRef.current.pause();
      } catch {
        // ignore
      }
      try {
        playerRef.current.remove();
      } catch {
        // ignore
      }
      playerRef.current = null;
    }
  }, []);

  useEffect(() => {
    activeUrlRef.current = url;
    triedProdFallbackRef.current = false;
    cleanupPlayer();
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(initialDuration);
  }, [url, initialDuration, cleanupPlayer]);

  useEffect(() => {
    return () => {
      cleanupPlayer();
    };
  }, [cleanupPlayer]);

  // Pause automatically if another voice note becomes active
  useEffect(() => {
    if (!isActiveAudio && playerRef.current) {
      try {
        if (playerRef.current.playing) {
          playerRef.current.pause();
        }
      } catch {
        // ignore
      }
      setIsPlaying(false);
    }
  }, [isActiveAudio]);

  const initAndPlay = useCallback(
    async (targetUrl: string): Promise<AudioPlayer | null> => {
      const audioMod = getExpoAudioModule();
      if (!audioMod) {
        Alert.alert(
          'Audio Unavailable',
          'Voice playback requires the audio module (Expo Go or a rebuilt app binary).'
        );
        return null;
      }

      setIsLoading(true);
      try {
        await audioMod
          .setAudioModeAsync({
            playsInSilentMode: true,
            allowsRecording: false,
          })
          .catch(() => {});

        const player = audioMod.createAudioPlayer(
          { uri: targetUrl },
          { updateInterval: 100 }
        );

        const sub = player.addListener(
          'playbackStatusUpdate',
          (status: AudioStatus) => {
            if (status.error) {
              if (!triedProdFallbackRef.current && filePath) {
                triedProdFallbackRef.current = true;
                const prodUrl = getProductionFileUrl(filePath);
                if (prodUrl && prodUrl !== targetUrl) {
                  cleanupPlayer();
                  initAndPlay(prodUrl);
                  return;
                }
              }
              setIsLoading(false);
              setIsPlaying(false);
              onPlaybackEnd(messageId);
              return;
            }

            if (status.isLoaded) {
              setIsLoading(false);
            }
            if (status.duration && status.duration > 0) {
              setDuration(status.duration);
            }
            setCurrentTime(status.currentTime || 0);
            setIsPlaying(Boolean(status.playing));

            if (status.didJustFinish) {
              setIsPlaying(false);
              setCurrentTime(0);
              try {
                player.pause();
                player.seekTo(0).catch(() => {});
              } catch {
                // ignore
              }
              onPlaybackEnd(messageId);
            }
          }
        );

        playerRef.current = player;
        subscriptionRef.current = sub;
        onRequestPlay(messageId);
        player.play();
        return player;
      } catch {
        setIsLoading(false);
        setIsPlaying(false);
        Alert.alert('Playback Error', 'Unable to play this voice message.');
        return null;
      }
    },
    [cleanupPlayer, filePath, messageId, onPlaybackEnd, onRequestPlay]
  );

  const handleTogglePlay = async () => {
    hapticFeedback.selection();

    if (!playerRef.current) {
      await initAndPlay(activeUrlRef.current);
      return;
    }

    const audioMod = getExpoAudioModule();
    try {
      if (isPlaying) {
        playerRef.current.pause();
        setIsPlaying(false);
      } else {
        if (audioMod) {
          await audioMod
            .setAudioModeAsync({
              playsInSilentMode: true,
              allowsRecording: false,
            })
            .catch(() => {});
        }
        onRequestPlay(messageId);
        if (duration > 0 && currentTime >= duration - 0.15) {
          await playerRef.current.seekTo(0).catch(() => {});
        }
        playerRef.current.play();
        setIsPlaying(true);
      }
    } catch {
      cleanupPlayer();
      await initAndPlay(activeUrlRef.current);
    }
  };

  const handleSeekPress = async (ev: GestureResponderEvent) => {
    if (!waveWidth || duration <= 0) {
      handleTogglePlay();
      return;
    }
    const x = Math.max(0, Math.min(waveWidth, ev.nativeEvent.locationX));
    const ratio = x / waveWidth;
    const targetSec = ratio * duration;

    if (!playerRef.current) {
      const created = await initAndPlay(activeUrlRef.current);
      if (created) {
        created.seekTo(targetSec).catch(() => {});
      }
      return;
    }

    try {
      await playerRef.current.seekTo(targetSec);
      setCurrentTime(targetSec);
    } catch {
      // ignore
    }
  };

  const effectiveDuration = duration > 0 ? duration : initialDuration;
  const progress =
    effectiveDuration > 0
      ? Math.max(0, Math.min(1, currentTime / effectiveDuration))
      : 0;
  const activeBarCount = Math.round(progress * BAR_COUNT);

  const playedColor = isMe ? '#FFFDFB' : CHAT_ACCENT_TANGERINE;
  const unplayedColor = isMe
    ? 'rgba(255, 252, 248, 0.42)'
    : isDark
      ? '#404040'
      : '#cbd5e1';

  const displayedTime =
    isPlaying || currentTime > 0.1
      ? formatAudioDuration(currentTime)
      : formatAudioDuration(effectiveDuration);

  return (
    <TouchableOpacity
      activeOpacity={0.95}
      onLongPress={onLongPress}
      onPress={handleTogglePlay}
      style={styles.container}
    >
      <TouchableOpacity
        onPress={handleTogglePlay}
        onLongPress={onLongPress}
        activeOpacity={0.8}
        style={[
          styles.playBtn,
          {
            backgroundColor: isMe
              ? 'rgba(255,255,255,0.24)'
              : CHAT_ACCENT_TANGERINE || Brand.orange,
          },
        ]}
        accessibilityLabel={isPlaying ? 'Pause voice message' : 'Play voice message'}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={18}
            color="#ffffff"
            style={!isPlaying ? { marginLeft: 2 } : undefined}
          />
        )}
      </TouchableOpacity>

      <View style={styles.waveCol}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleSeekPress}
          onLongPress={onLongPress}
          onLayout={(ev) => setWaveWidth(ev.nativeEvent.layout.width)}
          style={styles.waveformTrack}
        >
          {bars.map((height, idx) => {
            const isPlayed = idx < activeBarCount || (isPlaying && idx === activeBarCount);
            return (
              <View
                key={idx}
                style={[
                  styles.waveBar,
                  {
                    height,
                    backgroundColor: isPlayed ? playedColor : unplayedColor,
                  },
                ]}
              />
            );
          })}
        </TouchableOpacity>

        <View style={styles.durationRow}>
          <Ionicons
            name="mic"
            size={11}
            color={isMe ? OUTGOING_TIMESTAMP_COLOR : isDark ? theme.textMuted : INCOMING_TIMESTAMP_COLOR_LIGHT}
          />
          <Text
            style={[
              styles.durationText,
              {
                color: isMe
                  ? OUTGOING_TIMESTAMP_COLOR
                  : isDark
                    ? theme.textSecondary
                    : INCOMING_TIMESTAMP_COLOR_LIGHT,
              },
            ]}
          >
            {displayedTime}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 214,
    maxWidth: 256,
    gap: 10,
    paddingTop: 2,
    paddingBottom: 2,
  },
  playBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveCol: {
    flex: 1,
    justifyContent: 'center',
  },
  waveformTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 24,
    gap: 2,
  },
  waveBar: {
    width: 3,
    borderRadius: 1.5,
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4,
  },
  durationText: {
    fontSize: 10.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
