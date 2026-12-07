// Breadcrumb: bas_mobile/src/components/staff/chat/TypingIndicatorBubble.tsx

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';

interface TypingIndicatorBubbleProps {
  typingNames: string[];
  isGroup: boolean;
}

export const TypingIndicatorBubble: React.FC<TypingIndicatorBubbleProps> = ({
  typingNames,
  isGroup,
}) => {
  const { theme, isDark } = useTheme();
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const makePulse = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 280,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 280,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.delay(340),
        ])
      );

    const a1 = makePulse(dot1, 0);
    const a2 = makePulse(dot2, 160);
    const a3 = makePulse(dot3, 320);

    a1.start();
    a2.start();
    a3.start();

    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [dot1, dot2, dot3]);

  const dotColor = isDark ? '#a3a3a3' : '#64748b';

  const renderDot = (anim: Animated.Value, idx: number) => (
    <Animated.View
      key={idx}
      style={[
        styles.dot,
        {
          backgroundColor: dotColor,
          opacity: anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.35, 1],
          }),
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -3.5],
              }),
            },
            {
              scale: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.9, 1.15],
              }),
            },
          ],
        },
      ]}
    />
  );

  const label =
    typingNames.length === 1
      ? typingNames[0]
      : typingNames.length > 1
        ? `${typingNames[0]} +${typingNames.length - 1}`
        : '';

  return (
    <View style={styles.row}>
      {isGroup && <View style={styles.avatarSpacer} />}
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#FFFFFF',
            borderColor: isDark ? '#262626' : 'rgba(15, 23, 42, 0.04)',
          },
          !isDark && styles.incomingShadow,
        ]}
      >
        {isGroup && label ? (
          <Text
            style={[styles.senderLabel, { color: theme.textMuted }]}
            numberOfLines={1}
          >
            {label}
          </Text>
        ) : null}
        <View style={styles.dotsRow}>
          {renderDot(dot1, 0)}
          {renderDot(dot2, 1)}
          {renderDot(dot3, 2)}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    marginTop: 2,
    marginBottom: 8,
  },
  avatarSpacer: {
    width: 34,
  },
  bubble: {
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    alignSelf: 'flex-start',
  },
  incomingShadow: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  senderLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 4,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 14,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
});
