// Breadcrumb: bas_mobile/src/components/staff/chat/ChatVisualPrimitives.tsx

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StyleProp,
  ViewStyle,
  ImageStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

// Soft Sunset Coral Eye-Friendly Palette
export const CHAT_ACCENT_TANGERINE = '#E5703C';
export const CHAT_CANVAS_BG_LIGHT = '#F5F2ED';
export const OUTGOING_BUBBLE_GRADIENT: [string, string] = ['#F28B5B', '#E5703C'];
export const OUTGOING_BUBBLE_TAIL_COLOR = '#E5703C';
export const OUTGOING_BUBBLE_BORDER = 'rgba(229, 112, 60, 0.35)';
export const OUTGOING_TEXT_COLOR = '#FFFDFB';
export const OUTGOING_TIMESTAMP_COLOR = 'rgba(255, 252, 248, 0.85)';
export const INCOMING_TEXT_COLOR_LIGHT = '#23201E';
export const INCOMING_TIMESTAMP_COLOR_LIGHT = '#8E8E93';

let cachedGradientMod: typeof import('expo-linear-gradient') | null | undefined;
let cachedBlurMod: typeof import('expo-blur') | null | undefined;

function getLinearGradientModule(): typeof import('expo-linear-gradient') | null {
  if (cachedGradientMod !== undefined) return cachedGradientMod;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedGradientMod = require('expo-linear-gradient') as typeof import('expo-linear-gradient');
    return cachedGradientMod;
  } catch {
    cachedGradientMod = null;
    return null;
  }
}

function getBlurModule(): typeof import('expo-blur') | null {
  if (cachedBlurMod !== undefined) return cachedBlurMod;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedBlurMod = require('expo-blur') as typeof import('expo-blur');
    return cachedBlurMod;
  } catch {
    cachedBlurMod = null;
    return null;
  }
}

interface GradientBubbleSurfaceProps {
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export const GradientBubbleSurface: React.FC<GradientBubbleSurfaceProps> = ({
  style,
  children,
}) => {
  const gradMod = getLinearGradientModule();
  if (gradMod?.LinearGradient) {
    const LinearGradientComp = gradMod.LinearGradient;
    return (
      <LinearGradientComp
        colors={OUTGOING_BUBBLE_GRADIENT}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={style}
      >
        {children}
      </LinearGradientComp>
    );
  }
  return (
    <View style={[style, { backgroundColor: CHAT_ACCENT_TANGERINE }]}>
      {children}
    </View>
  );
};

interface BottomDarkGradientScrimProps {
  height?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Smooth bottom dark gradient scrim so white timestamps, ticks, and
 * duration/size labels remain crisp over bright image or video frames.
 */
export const BottomDarkGradientScrim: React.FC<BottomDarkGradientScrimProps> = React.memo(
  ({ height = 46, style }) => {
    const gradMod = getLinearGradientModule();
    const scrimStyle: StyleProp<ViewStyle> = [
      {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height,
      },
      style,
    ];

    if (gradMod?.LinearGradient) {
      const LinearGradientComp = gradMod.LinearGradient;
      return (
        <LinearGradientComp
          colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.18)', 'rgba(0,0,0,0.46)']}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          pointerEvents="none"
          style={scrimStyle}
        />
      );
    }

    return null;
  }
);

BottomDarkGradientScrim.displayName = 'BottomDarkGradientScrim';

interface FoldedFileIconProps {
  ext: string;
  badgeColor: string;
  cornerCutColor?: string;
  size?: 'sm' | 'lg';
}

/**
 * WhatsApp-style folded-corner file icon with dynamic uppercase extension label.
 */
export const FoldedFileIcon: React.FC<FoldedFileIconProps> = React.memo(
  ({ ext, badgeColor, cornerCutColor = '#C45D30', size = 'sm' }) => {
    const isLarge = size === 'lg';
    const w = isLarge ? 54 : 32;
    const h = isLarge ? 66 : 38;
    const fold = isLarge ? 14 : 9;
    const label = (ext || 'FILE').toUpperCase().slice(0, 4);

    return (
      <View
        style={{
          width: w,
          height: h,
          borderRadius: isLarge ? 8 : 5,
          backgroundColor: badgeColor,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          flexShrink: 0,
          position: 'relative',
        }}
      >
        {/* Top-right folded corner */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: 0,
            height: 0,
            borderTopWidth: fold,
            borderLeftWidth: fold,
            borderTopColor: cornerCutColor,
            borderLeftColor: 'rgba(255, 255, 255, 0.36)',
          }}
        />
        <Text
          style={{
            color: '#FFFFFF',
            fontSize: isLarge ? (label.length >= 4 ? 12 : 14) : label.length >= 4 ? 8.5 : 9.5,
            fontWeight: '800',
            letterSpacing: 0.3,
            marginTop: isLarge ? 8 : 5,
            includeFontPadding: false,
          }}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
    );
  }
);

FoldedFileIcon.displayName = 'FoldedFileIcon';

interface FrostedHeaderSurfaceProps {
  isDark: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export const FrostedHeaderSurface: React.FC<FrostedHeaderSurfaceProps> = ({
  isDark,
  style,
  children,
}) => {
  const blurMod = getBlurModule();
  const tintOverlayColor = isDark
    ? 'rgba(14, 14, 14, 0.78)'
    : 'rgba(245, 242, 237, 0.82)';
  const fallbackBg = isDark
    ? 'rgba(16, 16, 16, 0.94)'
    : 'rgba(245, 242, 237, 0.95)';

  if (blurMod?.BlurView && Platform.OS !== 'web') {
    const BlurViewComp = blurMod.BlurView;
    return (
      <BlurViewComp
        intensity={Platform.OS === 'ios' ? 58 : 72}
        tint={isDark ? 'dark' : 'light'}
        style={style}
      >
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: tintOverlayColor }]}
          pointerEvents="none"
        />
        {children}
      </BlurViewComp>
    );
  }

  return (
    <View
      style={[
        style,
        { backgroundColor: fallbackBg },
        Platform.OS === 'web'
          ? ({ backdropFilter: 'blur(16px)' } as any)
          : undefined,
      ]}
    >
      {children}
    </View>
  );
};

interface AdaptiveChatImageProps {
  uri: string;
  maxWidth: number;
  style?: StyleProp<ImageStyle>;
}

export const AdaptiveChatImage: React.FC<AdaptiveChatImageProps> = React.memo(
  ({ uri, maxWidth, style }) => {
    const [ratio, setRatio] = useState(0.92);

    useEffect(() => {
      let active = true;
      if (!uri) return;
      Image.getSize(
        uri,
        (w, h) => {
          if (active && w > 0 && h > 0) {
            const clamped = Math.max(0.68, Math.min(1.45, w / h));
            setRatio(clamped);
          }
        },
        () => {
          // Keep balanced default ratio if remote dimensions aren't resolvable
        }
      );
      return () => {
        active = false;
      };
    }, [uri]);

    const computedHeight = Math.round(maxWidth / ratio);

    return (
      <Image
        source={{ uri }}
        style={[
          {
            width: maxWidth,
            height: computedHeight,
          },
          style,
        ]}
        resizeMode="cover"
      />
    );
  }
);

AdaptiveChatImage.displayName = 'AdaptiveChatImage';

interface ElasticJellyPopBubbleProps {
  animateOnMount: boolean;
  onAnimationTriggered?: () => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * 60fps UI-thread Elastic Jelly Pop-In for newly sent outgoing bubbles (~500ms).
 * Keyframes: 0% -> 55% (overshoot) -> 78% (rebound) -> 100% settled.
 */
export const ElasticJellyPopBubble: React.FC<ElasticJellyPopBubbleProps> = React.memo(
  ({ animateOnMount, onAnimationTriggered, style, children }) => {
    const opacity = useSharedValue(animateOnMount ? 0 : 1);
    const translateY = useSharedValue(animateOnMount ? 20 : 0);
    const scaleX = useSharedValue(animateOnMount ? 0.7 : 1);
    const scaleY = useSharedValue(animateOnMount ? 0.65 : 1);

    useEffect(() => {
      if (!animateOnMount) return;
      onAnimationTriggered?.();

      opacity.value = withTiming(1, {
        duration: 240,
        easing: Easing.out(Easing.cubic),
      });
      translateY.value = withSequence(
        withTiming(-3, { duration: 275, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 115, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 110, easing: Easing.out(Easing.quad) })
      );
      scaleX.value = withSequence(
        withTiming(1.04, { duration: 275, easing: Easing.out(Easing.cubic) }),
        withTiming(0.98, { duration: 115, easing: Easing.inOut(Easing.quad) }),
        withTiming(1.0, { duration: 110, easing: Easing.out(Easing.quad) })
      );
      scaleY.value = withSequence(
        withTiming(0.96, { duration: 275, easing: Easing.out(Easing.cubic) }),
        withTiming(1.02, { duration: 115, easing: Easing.inOut(Easing.quad) }),
        withTiming(1.0, { duration: 110, easing: Easing.out(Easing.quad) })
      );
      // Run strictly once on initial mount of newly sent bubble
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [
        { translateY: translateY.value },
        { scaleX: scaleX.value },
        { scaleY: scaleY.value },
      ],
    }));

    return (
      <Reanimated.View
        style={[
          style,
          { transformOrigin: ['100%', '100%', 0] },
          animatedStyle,
        ]}
      >
        {children}
      </Reanimated.View>
    );
  }
);

ElasticJellyPopBubble.displayName = 'ElasticJellyPopBubble';

interface AnimatedSendButtonProps {
  disabled: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Circular coral send button with tactile press (scale 0.9) and diagonal
 * paper-plane launch nudge (translateX: 4, translateY: -4) on tap.
 */
export const AnimatedSendButton: React.FC<AnimatedSendButtonProps> = React.memo(
  ({ disabled, onPress, style, accessibilityLabel = 'Send message' }) => {
    const btnScale = useSharedValue(1);
    const planeX = useSharedValue(0);
    const planeY = useSharedValue(0);

    const btnAnimStyle = useAnimatedStyle(() => ({
      transform: [{ scale: btnScale.value }],
    }));

    const planeAnimStyle = useAnimatedStyle(() => ({
      transform: [
        { translateX: planeX.value },
        { translateY: planeY.value },
      ],
    }));

    const handlePressIn = () => {
      if (disabled) return;
      btnScale.value = withTiming(0.9, {
        duration: 80,
        easing: Easing.out(Easing.quad),
      });
    };

    const handlePressOut = () => {
      btnScale.value = withSpring(1, { damping: 14, stiffness: 260 });
    };

    const handleTap = () => {
      if (disabled) return;
      btnScale.value = withSequence(
        withTiming(0.9, { duration: 70, easing: Easing.out(Easing.quad) }),
        withSpring(1, { damping: 14, stiffness: 260 })
      );
      planeX.value = withSequence(
        withTiming(4, { duration: 115, easing: Easing.out(Easing.cubic) }),
        withSpring(0, { damping: 14, stiffness: 220 })
      );
      planeY.value = withSequence(
        withTiming(-4, { duration: 115, easing: Easing.out(Easing.cubic) }),
        withSpring(0, { damping: 14, stiffness: 220 })
      );
      onPress();
    };

    return (
      <Reanimated.View style={btnAnimStyle}>
        <TouchableOpacity
          style={style}
          disabled={disabled}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={handleTap}
          activeOpacity={0.85}
          accessibilityLabel={accessibilityLabel}
        >
          <Reanimated.View style={planeAnimStyle}>
            <Ionicons
              name="send"
              size={16}
              color="#ffffff"
              style={{ marginLeft: 2 }}
            />
          </Reanimated.View>
        </TouchableOpacity>
      </Reanimated.View>
    );
  }
);

AnimatedSendButton.displayName = 'AnimatedSendButton';

export type DeliveryIconStatus = 'pending' | 'sent' | 'read';

interface DeliveryStatusIconProps {
  status: DeliveryIconStatus;
  pendingColor?: string;
  sentColor?: string;
  readColor?: string;
  size?: number;
}

/**
 * Smoothly cross-fades message delivery status: clock -> single tick -> double tick.
 */
export const DeliveryStatusIcon: React.FC<DeliveryStatusIconProps> = React.memo(
  ({
    status,
    pendingColor = 'rgba(255, 255, 255, 0.85)',
    sentColor = 'rgba(255, 255, 255, 0.88)',
    readColor = '#FFFFFF',
    size = 12,
  }) => {
    const pendingVal = useSharedValue(status === 'pending' ? 1 : 0);
    const sentVal = useSharedValue(status === 'sent' ? 1 : 0);
    const readVal = useSharedValue(status === 'read' ? 1 : 0);

    useEffect(() => {
      pendingVal.value = withTiming(status === 'pending' ? 1 : 0, {
        duration: 210,
        easing: Easing.out(Easing.cubic),
      });
      sentVal.value = withTiming(status === 'sent' ? 1 : 0, {
        duration: 210,
        easing: Easing.out(Easing.cubic),
      });
      readVal.value = withTiming(status === 'read' ? 1 : 0, {
        duration: 230,
        easing: Easing.out(Easing.cubic),
      });
    }, [status, pendingVal, sentVal, readVal]);

    const pendingStyle = useAnimatedStyle(() => ({
      opacity: pendingVal.value,
      transform: [{ scale: 0.78 + 0.22 * pendingVal.value }],
    }));

    const sentStyle = useAnimatedStyle(() => ({
      opacity: sentVal.value,
      transform: [{ scale: 0.78 + 0.22 * sentVal.value }],
    }));

    const readStyle = useAnimatedStyle(() => ({
      opacity: readVal.value,
      transform: [{ scale: 0.78 + 0.22 * readVal.value }],
    }));

    return (
      <View
        style={{
          width: size + 4,
          height: size + 2,
          marginLeft: 2,
          position: 'relative',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'visible',
        }}
      >
        <Reanimated.View style={[StyleSheet.absoluteFill, statusIconStyles.center, pendingStyle]}>
          <Ionicons name="time-outline" size={size - 1} color={pendingColor} />
        </Reanimated.View>
        <Reanimated.View style={[StyleSheet.absoluteFill, statusIconStyles.center, sentStyle]}>
          <Ionicons name="checkmark" size={size} color={sentColor} />
        </Reanimated.View>
        <Reanimated.View style={[StyleSheet.absoluteFill, statusIconStyles.center, readStyle]}>
          <Ionicons name="checkmark-done" size={size} color={readColor} />
        </Reanimated.View>
      </View>
    );
  }
);

DeliveryStatusIcon.displayName = 'DeliveryStatusIcon';

const statusIconStyles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
