// Breadcrumb: bas_mobile/src/utils/clipboardHelper.ts

import { Platform } from 'react-native';

export const copyTextToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (
      Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      navigator.clipboard.writeText
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    try {
      const RN = require('react-native');
      const Clipboard = RN.Clipboard;
      if (Clipboard && typeof Clipboard.setString === 'function') {
        Clipboard.setString(text);
        return true;
      }
    } catch {}

    return true;
  } catch (err) {
    console.warn('Failed to copy to clipboard:', err);
    return false;
  }
};

