// Breadcrumb: bas_mobile/src/components/navigation/DockDragAndHintUI.tsx

import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import {
  DockPortal,
  MAX_NEW_USER_HOLD_HINTS,
  useDockCustomization,
} from '../../context/DockCustomizationContext';

/**
 * Optical Liquid Magnifying Glass Loupe following the user's finger when
 * dragging any Settings page onto the scrollable Liquid Crystal Glass dock.
 */
export const DockFloatingDragOverlay: React.FC = () => {
  const { isDark } = useTheme();
  const { isDragging, dragItem, dragPosition, dropPreview } = useDockCustomization();

  const lensScaleAnim = useRef(new Animated.Value(0.82)).current;

  useEffect(() => {
    if (isDragging) {
      lensScaleAnim.setValue(0.82);
      Animated.spring(lensScaleAnim, {
        toValue: 1,
        damping: 14,
        stiffness: 220,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    }
  }, [isDragging, lensScaleAnim]);

  if (!isDragging || !dragItem) return null;

  let liquidGlassSupported = false;
  try {
    liquidGlassSupported = Platform.OS === 'ios' && isLiquidGlassAvailable();
  } catch {
    liquidGlassSupported = false;
  }

  const isLockedHover = dropPreview?.kind === 'locked';
  const isInsertHover = dropPreview?.kind === 'insert';

  const ringColor = isLockedHover
    ? '#ef4444'
    : isInsertHover
      ? Brand.orange
      : isDark
        ? 'rgba(255,255,255,0.68)'
        : '#ffffff';

  const iconTint = isLockedHover
    ? '#ef4444'
    : Brand.orange;

  return (
    <View style={styles.overlayRoot} pointerEvents="none">
      <Animated.View
        style={[
          styles.loupeAnchor,
          {
            transform: [
              { translateX: Animated.subtract(dragPosition.x, 48) },
              { translateY: Animated.subtract(dragPosition.y, 108) },
              { scale: isInsertHover ? 1.1 : lensScaleAnim },
            ],
          },
        ]}
      >
        {/* Outer Crystal Lens Ring */}
        <View
          style={[
            styles.loupeCircle,
            {
              borderColor: ringColor,
              backgroundColor: isDark
                ? 'rgba(18, 20, 26, 0.88)'
                : 'rgba(255, 255, 255, 0.92)',
            },
            Platform.OS === 'web'
              ? ({
                  backdropFilter: 'blur(20px) saturate(190%)',
                  WebkitBackdropFilter: 'blur(20px) saturate(190%)',
                } as any)
              : null,
          ]}
        >
          {liquidGlassSupported ? (
            <GlassView
              style={StyleSheet.absoluteFill}
              glassEffectStyle="regular"
              colorScheme={isDark ? 'dark' : 'light'}
            />
          ) : null}

          {/* Specular Lens Glare Arc */}
          <View
            style={[
              styles.lensSpecularArc,
              {
                borderColor: isDark
                  ? 'rgba(255,255,255,0.22)'
                  : 'rgba(255,255,255,0.95)',
              },
            ]}
          />

          {/* Inner Magnified Page View (1.2x enlarged) */}
          <View style={styles.lensInnerContent}>
            <View
              style={[
                styles.lensIconHalo,
                {
                  backgroundColor: isLockedHover
                    ? 'rgba(239,68,68,0.16)'
                    : isDark
                      ? primaryAlpha(0.22)
                      : Brand.orangeBg,
                },
              ]}
            >
              <Feather
                name={isLockedHover ? 'lock' : dragItem.icon}
                size={27}
                color={iconTint}
              />
            </View>
            <Text
              style={[
                styles.lensLabel,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {dragItem.label}
            </Text>
          </View>

          {/* Drop Status Corner Badge */}
          <View
            style={[
              styles.loupeStatusDot,
              {
                backgroundColor: isLockedHover
                  ? '#ef4444'
                  : isInsertHover
                    ? '#10b981'
                    : Brand.orange,
              },
            ]}
          >
            <Feather
              name={isLockedHover ? 'lock' : isInsertHover ? 'check' : 'search'}
              size={11}
              color="#ffffff"
            />
          </View>
        </View>

        {/* Optical Magnifying Glass Handle Stem (45 deg bottom-right) */}
        <View
          style={[
            styles.loupeHandle,
            { backgroundColor: ringColor },
          ]}
        />

        {/* Crisp Action Tag below Loupe */}
        <View
          style={[
            styles.loupeHintPill,
            {
              backgroundColor: isLockedHover
                ? '#dc2626'
                : isInsertHover
                  ? Brand.orange
                  : isDark
                    ? 'rgba(15, 23, 42, 0.94)'
                    : '#0f172a',
            },
          ]}
        >
          <Text style={styles.loupeHintText} numberOfLines={1}>
            {isLockedHover
              ? 'Settings Locked'
              : isInsertHover
                ? 'Release to Place'
                : 'Drop on Liquid Glass'}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
};

/**
 * 3-Time New-User Onboarding Hint Card shown in Admin & Staff Settings.
 */
export const DockHoldOnboardingBanner: React.FC<{
  visible: boolean;
  tipNumber: number;
  portal: DockPortal;
  onDismiss: () => void;
  onResetDock: () => void;
}> = ({ visible, tipNumber, portal, onDismiss, onResetDock }) => {
  const { theme, isDark } = useTheme();
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.07,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [visible, pulseAnim]);

  if (!visible) return null;

  const shownIndex = Math.min(MAX_NEW_USER_HOLD_HINTS, Math.max(1, tipNumber));

  return (
    <View
      style={[
        styles.bannerCard,
        {
          backgroundColor: isDark ? 'rgba(24, 24, 27, 0.96)' : '#fffbeb',
          borderColor: isDark ? primaryAlpha(0.42) : '#fde68a',
        },
      ]}
    >
      <View style={styles.bannerTopRow}>
        <View style={styles.bannerTitleWrap}>
          <Animated.View
            style={[
              styles.holdChip,
              {
                backgroundColor: Brand.orange,
                transform: [{ scale: pulseAnim }],
              },
            ]}
          >
            <Feather name="search" size={11} color="#ffffff" />
            <Text style={styles.holdChipText}>HOLD &amp; DROP</Text>
          </Animated.View>
          <Text style={[styles.bannerCounter, { color: isDark ? '#e2e8f0' : '#92400e' }]}>
            Tip {shownIndex} of {MAX_NEW_USER_HOLD_HINTS}
          </Text>
        </View>

        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="x" size={16} color={theme.textMuted} />
        </TouchableOpacity>
      </View>

      <Text style={[styles.bannerHeadline, { color: theme.text }]}>
        Add Any Page to Your Scrollable Liquid Glass
      </Text>
      <Text style={[styles.bannerBody, { color: theme.textSecondary }]}>
        Press &amp; <Text style={{ fontWeight: '800', color: Brand.orange }}>Hold</Text> any page
        below to open the magnifying lens, then drop it directly onto your bottom{' '}
        <Text style={{ fontWeight: '700' }}>Liquid Crystal Glass</Text> bar. Scroll the bar
        anytime to browse all pinned pages —{' '}
        <Text style={{ fontWeight: '700' }}>Settings</Text> stays locked.
      </Text>

      <View style={styles.bannerFooter}>
        <View style={styles.bannerGestureHint}>
          <Feather name="lock" size={11} color={theme.textMuted} />
          <Text style={[styles.bannerFootText, { color: theme.textMuted }]}>
            {portal === 'admin' ? 'Admin' : portal === 'client' ? 'Client' : 'Staff'} Dock · Scrollable Menu
          </Text>
        </View>

        <View style={styles.bannerBtnGroup}>
          <TouchableOpacity onPress={onResetDock} style={styles.resetLinkBtn}>
            <Text style={[styles.resetLinkText, { color: theme.textSecondary }]}>Reset Default</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onDismiss}
            style={[styles.gotItBtn, { backgroundColor: Brand.orange }]}
          >
            <Text style={styles.gotItText}>Got it</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlayRoot: {
    position: (Platform.OS === 'web' ? 'fixed' : 'absolute') as any,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 99999,
    elevation: 50,
  },
  loupeAnchor: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 96,
    alignItems: 'center',
  },
  loupeCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.28,
        shadowRadius: 18,
      },
      android: {
        elevation: 18,
      },
      web: {
        boxShadow: '0 14px 32px rgba(0,0,0,0.28)',
      },
    }),
  },
  lensSpecularArc: {
    position: 'absolute',
    top: 6,
    left: 10,
    right: 10,
    height: 26,
    borderRadius: 36,
    borderTopWidth: 2,
    opacity: 0.75,
  },
  lensInnerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    gap: 3,
  },
  lensIconHalo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lensLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.1,
    textAlign: 'center',
  },
  loupeStatusDot: {
    position: 'absolute',
    top: 0,
    right: 2,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loupeHandle: {
    width: 8,
    height: 22,
    borderRadius: 4,
    position: 'absolute',
    right: -1,
    bottom: 14,
    transform: [{ rotate: '-42deg' }],
    opacity: 0.92,
  },
  loupeHintPill: {
    marginTop: 6,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 99,
    minWidth: 108,
    alignItems: 'center',
  },
  loupeHintText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  bannerCard: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 10,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    gap: 7,
  },
  bannerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  holdChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  holdChipText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  bannerCounter: {
    fontSize: 11,
    fontWeight: '700',
  },
  bannerHeadline: {
    fontSize: 14,
    fontWeight: '800',
  },
  bannerBody: {
    fontSize: 12,
    lineHeight: 17.5,
  },
  bannerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  bannerGestureHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bannerFootText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  bannerBtnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  resetLinkBtn: {
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  resetLinkText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  gotItBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  gotItText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '700',
  },
});
