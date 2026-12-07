import React from 'react';
import {
  KeyboardAvoidingView,
  type KeyboardAvoidingViewProps,
  Platform,
} from 'react-native';

export type AdaptiveKeyboardAvoidingViewProps = KeyboardAvoidingViewProps;

export const AdaptiveKeyboardAvoidingView: React.FC<
  AdaptiveKeyboardAvoidingViewProps
> = ({ behavior, children, ...rest }) => {
  return (
    <KeyboardAvoidingView
      behavior={behavior ?? (Platform.OS === 'ios' ? 'padding' : 'height')}
      {...rest}
    >
      {children}
    </KeyboardAvoidingView>
  );
};

export default AdaptiveKeyboardAvoidingView;
