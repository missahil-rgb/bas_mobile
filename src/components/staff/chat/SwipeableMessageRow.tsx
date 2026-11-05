// Breadcrumb: bas_mobile/src/staff/chat/SwipeableMessageRow.tsx

import React, { useRef } from 'react';
import { View, StyleSheet, Animated, PanResponder } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { triggerVibration } from './chatNotificationHelper';

interface SwipeableMessageRowProps {
  children: React.ReactNode;
  onReply: () => void;
  disabled?: boolean;
}

export const SwipeableMessageRow: React.FC<SwipeableMessageRowProps> = ({
  children,
  onReply,
  disabled = false,
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const hasTriggeredVibration = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        if (disabled) return false;
        // Only capture horizontal swipes dragged rightwards and significantly more horizontal than vertical
        return (
          gestureState.dx > 14 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.8
        );
      },
      onPanResponderMove: (_, gestureState) => {
        if (disabled) return;
        // Clamp rightward drag to max 75px
        const clampedX = Math.max(0, Math.min(75, gestureState.dx));
        translateX.setValue(clampedX);

        if (clampedX >= 48 && !hasTriggeredVibration.current) {
          triggerVibration();
          hasTriggeredVibration.current = true;
        } else if (clampedX < 48) {
          hasTriggeredVibration.current = false;
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (disabled) return;
        if (gestureState.dx >= 48) {
          onReply();
        }

        Animated.spring(translateX, {
          toValue: 0,
          friction: 7,
          tension: 50,
          useNativeDriver: true,
        }).start(() => {
          hasTriggeredVibration.current = false;
        });
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateX, {
          toValue: 0,
          friction: 7,
          tension: 50,
          useNativeDriver: true,
        }).start(() => {
          hasTriggeredVibration.current = false;
        });
      },
    })
  ).current;

  const iconScale = translateX.interpolate({
    inputRange: [0, 20, 50],
    outputRange: [0.3, 0.7, 1],
    extrapolate: 'clamp',
  });

  const iconOpacity = translateX.interpolate({
    inputRange: [0, 15, 45],
    outputRange: [0, 0.5, 1],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.container}>
      {/* Background Reply Icon Indicator */}
      <Animated.View
        style={[
          styles.replyIconBox,
          {
            opacity: iconOpacity,
            transform: [{ scale: iconScale }],
          },
        ]}
      >
        <Feather name="corner-up-left" size={16} color={Brand.orange} />
      </Animated.View>

      {/* Swiping Foreground Content */}
      <Animated.View
        style={[styles.animatedContent, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        {children}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    width: '100%',
    justifyContent: 'center',
  },
  replyIconBox: {
    position: 'absolute',
    left: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(249, 115, 22, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(249, 115, 22, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  animatedContent: {
    width: '100%',
    zIndex: 2,
  },
});

