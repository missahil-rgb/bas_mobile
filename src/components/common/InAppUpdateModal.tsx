// Breadcrumb: bas_mobile/src/components/common/InAppUpdateModal.tsx

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Updates from 'expo-updates';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';

export const InAppUpdateModal: React.FC = () => {
  const { theme, isDark } = useTheme();
  const [visible, setVisible] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const checkingRef = useRef(false);
  const dismissedThisSessionRef = useRef(false);

  const checkForUpdate = useCallback(async () => {
    if (Platform.OS === 'web' || __DEV__ || !Updates.isEnabled) return;
    if (checkingRef.current || dismissedThisSessionRef.current) return;

    checkingRef.current = true;
    try {
      const result = await Updates.checkForUpdateAsync();
      if (result.isAvailable) {
        setErrorMsg(null);
        setVisible(true);
      }
    } catch {
      // Silent on offline / transient network errors
    } finally {
      checkingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(checkForUpdate, 1200);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        checkForUpdate();
      }
    });
    return () => {
      clearTimeout(t);
      sub.remove();
    };
  }, [checkForUpdate]);

  const handleUpdateNow = async () => {
    if (updating) return;
    setUpdating(true);
    setErrorMsg(null);
    try {
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to download update. Please try again.');
      setUpdating(false);
    }
  };

  const handleLater = () => {
    if (updating) return;
    dismissedThisSessionRef.current = true;
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={handleLater}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: isDark ? primaryAlpha(0.18) : Brand.orangeBg,
                borderColor: isDark ? primaryAlpha(0.35) : Brand.orangeBorder,
              },
            ]}
          >
            <Feather name="download-cloud" size={26} color={Brand.orange} />
          </View>

          <Text style={[styles.title, { color: theme.text }]}>Update Available</Text>
          <Text style={[styles.desc, { color: theme.textSecondary }]}>
            A new version of Bizzomation is ready with the latest features and improvements.
          </Text>

          {errorMsg ? (
            <Text style={styles.errorText}>{errorMsg}</Text>
          ) : null}

          <View style={styles.actions}>
            <TouchableOpacity
              disabled={updating}
              onPress={handleUpdateNow}
              style={[
                styles.updateBtn,
                { backgroundColor: Brand.orange, opacity: updating ? 0.75 : 1 },
              ]}
            >
              {updating ? (
                <>
                  <ActivityIndicator size="small" color="#ffffff" />
                  <Text style={styles.updateBtnText}>Updating...</Text>
                </>
              ) : (
                <>
                  <Feather name="refresh-cw" size={15} color="#ffffff" />
                  <Text style={styles.updateBtnText}>Update Now</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              disabled={updating}
              onPress={handleLater}
              style={[styles.laterBtn, { borderColor: theme.border }]}
            >
              <Text style={[styles.laterBtnText, { color: theme.textSecondary }]}>Later</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 330,
    borderRadius: 20,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  desc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    gap: 8,
    marginTop: 6,
  },
  updateBtn: {
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  updateBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  laterBtn: {
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laterBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
