// Breadcrumb: bas_mobile/src/components/common/AnimatedSplashScreen.tsx

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Image,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  BackHandler,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Brand, primaryAlpha } from '@/constants/theme';

interface AnimatedSplashScreenProps {
  onFinish: () => void;
  minDuration?: number;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const AnimatedSplashScreen: React.FC<AnimatedSplashScreenProps> = ({
  onFinish,
  minDuration = 2300,
}) => {
  // 1. Logo Mark Animation Values
  const markOpacity = useRef(new Animated.Value(0)).current;
  const markScale = useRef(new Animated.Value(0.76)).current;
  const markTranslateY = useRef(new Animated.Value(20)).current;

  // 2. Typography Text Animation Values
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(24)).current;
  const textScale = useRef(new Animated.Value(0.92)).current;
  const accentLineScale = useRef(new Animated.Value(0)).current;
  const accentLineOpacity = useRef(new Animated.Value(0)).current;

  // 3. Overall Container Exit Values
  const containerOpacity = useRef(new Animated.Value(1)).current;
  const containerScale = useRef(new Animated.Value(1)).current;

  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    // Intercept hardware back button so the splash sequence finishes gracefully
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => true);

    // Sequence: First Logo Mark, Then Typography Text
    Animated.parallel([
      // Step 1: Logo Mark entrance (instant start)
      Animated.timing(markOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(markScale, {
        toValue: 1,
        friction: 6.5,
        tension: 38,
        useNativeDriver: true,
      }),
      Animated.timing(markTranslateY, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),

      // Step 2: Typography Text entrance (starts at 420ms after logo mark settles)
      Animated.sequence([
        Animated.delay(420),
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 550,
            useNativeDriver: true,
          }),
          Animated.spring(textScale, {
            toValue: 1,
            friction: 7,
            tension: 40,
            useNativeDriver: true,
          }),
          Animated.timing(textTranslateY, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
          // Sleek accent tracking line expands beneath typography
          Animated.sequence([
            Animated.delay(120),
            Animated.parallel([
              Animated.timing(accentLineOpacity, {
                toValue: 1,
                duration: 350,
                useNativeDriver: true,
              }),
              Animated.timing(accentLineScale, {
                toValue: 1,
                duration: 550,
                useNativeDriver: true,
              }),
            ]),
          ]),
        ]),
      ]),
    ]).start();

    // Step 3: Exit transition after brand presentation
    const exitTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(containerOpacity, {
          toValue: 0,
          duration: 420,
          useNativeDriver: true,
        }),
        Animated.timing(containerScale, {
          toValue: 1.05,
          duration: 420,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIsDone(true);
        onFinish();
      });
    }, minDuration);

    // Fail-safe timeout
    const safetyTimer = setTimeout(() => {
      setIsDone(true);
      onFinish();
    }, minDuration + 1500);

    return () => {
      backHandler.remove();
      clearTimeout(exitTimer);
      clearTimeout(safetyTimer);
    };
  }, [minDuration, onFinish]);

  if (isDone) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity: containerOpacity,
          transform: [{ scale: containerScale }],
        },
      ]}
      pointerEvents="auto"
    >
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerStage}>
          {/* 1. Firstly: Animated Logo Mark */}
          <Animated.View
            style={[
              styles.markContainer,
              {
                opacity: markOpacity,
                transform: [
                  { translateY: markTranslateY },
                  { scale: markScale },
                ],
              },
            ]}
          >
            <Image
              source={require('../../../assets/images/bizzomation-mark.png')}
              style={styles.markImage}
              resizeMode="contain"
            />
          </Animated.View>

          {/* 2. Then: Animated Brand Typography */}
          <Animated.View
            style={[
              styles.textContainer,
              {
                opacity: textOpacity,
                transform: [
                  { translateY: textTranslateY },
                  { scale: textScale },
                ],
              },
            ]}
          >
            <Image
              source={require('../../../assets/images/bizzomation-text.png')}
              style={styles.textImage}
              resizeMode="contain"
            />

            {/* Modern Accent Line Underneath Typography */}
            <Animated.View
              style={[
                styles.accentLine,
                {
                  opacity: accentLineOpacity,
                  transform: [{ scaleX: accentLineScale }],
                },
              ]}
            />
          </Animated.View>
        </View>
      </SafeAreaView>
    </Animated.View>
  );
};

// Responsive sizing based on viewport
const MARK_WIDTH = Math.min(SCREEN_WIDTH * 0.44, 180);
const MARK_HEIGHT = MARK_WIDTH * (654 / 800);

const TEXT_WIDTH = Math.min(SCREEN_WIDTH * 0.72, 300);
const TEXT_HEIGHT = TEXT_WIDTH * (250 / 1200);

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#ffffff',
    zIndex: 999999,
    elevation: 999999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 20,
  },
  /* Logo Mark Styling */
  markContainer: {
    width: MARK_WIDTH,
    height: MARK_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.14,
        shadowRadius: 14,
      },
      android: {
        elevation: 4,
      },
      web: {
        filter: `drop-shadow(0 6px 14px ${primaryAlpha(0.12)})`,
      },
    }),
  },
  markImage: {
    width: '100%',
    height: '100%',
  },
  /* Typography Text Styling */
  textContainer: {
    width: TEXT_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textImage: {
    width: TEXT_WIDTH,
    height: TEXT_HEIGHT,
  },
  accentLine: {
    width: TEXT_WIDTH * 0.4,
    height: 2.5,
    borderRadius: 1.5,
    backgroundColor: Brand.orange,
    marginTop: 14,
  },
});
