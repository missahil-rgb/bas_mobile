import React from 'react';
import {
  Animated,
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../hooks/useBottomSheetDismiss';

export interface ClientBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  header?: React.ReactNode;
  children: React.ReactNode;
  maxHeight?: `${number}%` | number;
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
}

export const ClientBottomSheet: React.FC<ClientBottomSheetProps> = ({
  visible,
  onClose,
  header,
  children,
  maxHeight = '85%',
  keyboardShouldPersistTaps = 'handled',
}) => {
  const { isDark } = useTheme();
  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.dismiss}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              maxHeight,
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.grabber} />
          {header}
          <ScrollView
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps={keyboardShouldPersistTaps}
            contentContainerStyle={styles.body}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  dismiss: { flex: 1 },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 24,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#52525b',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  body: {
    padding: 18,
    gap: 14,
  },
});
