import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { ClientBottomSheet } from '../ClientBottomSheet';
import {
  ClientCalendarLayers,
  COLOR_GUIDE_ITEMS,
} from './clientCalendarHelpers';

export interface ClientCalendarLayersModalProps {
  visible: boolean;
  onClose: () => void;
  layers: ClientCalendarLayers;
  onToggleLayer: (key: keyof ClientCalendarLayers) => void;
}

const LAYER_ROWS: Array<{
  key: keyof ClientCalendarLayers;
  label: string;
  color: string;
}> = [
  { key: 'appointments', label: 'Appointments', color: '#8b5cf6' },
  { key: 'holidays', label: 'Holidays & Offs', color: '#10b981' },
  { key: 'fms', label: 'Projects / FMS', color: '#6366f1' },
  { key: 'tasks', label: 'Tasks', color: Brand.orange },
];

export const ClientCalendarLayersModal: React.FC<ClientCalendarLayersModalProps> = ({
  visible,
  onClose,
  layers,
  onToggleLayer,
}) => {
  const { isDark } = useTheme();

  return (
    <ClientBottomSheet
      visible={visible}
      onClose={onClose}
      maxHeight="80%"
      header={
        <View
          style={[
            styles.header,
            { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
          ]}
        >
          <View>
            <Text style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}>
              Calendar Control Panel
            </Text>
            <Text style={[styles.sub, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Active layers & color guide
            </Text>
          </View>
          <TouchableOpacity onPress={onClose}>
            <Feather name="x" size={20} color={isDark ? '#a3a3a3' : '#64748b'} />
          </TouchableOpacity>
        </View>
      }
    >
      <Text style={[styles.sectionLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
        ACTIVE LAYERS
      </Text>
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? '#1c1c1e' : '#f8fafc',
            borderColor: isDark ? '#2a2a2d' : '#e2e8f0',
          },
        ]}
      >
        {LAYER_ROWS.map((row, idx) => (
          <View
            key={row.key}
            style={[
              styles.layerRow,
              idx < LAYER_ROWS.length - 1 && {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: isDark ? '#2a2a2d' : '#e2e8f0',
              },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: row.color }]} />
            <Text style={[styles.layerLabel, { color: isDark ? '#ffffff' : '#0f172a' }]}>
              {row.label}
            </Text>
            <Switch
              value={layers[row.key]}
              onValueChange={() => {
                hapticFeedback.selection();
                onToggleLayer(row.key);
              }}
              trackColor={{ false: '#3f3f46', true: row.color }}
              thumbColor="#ffffff"
            />
          </View>
        ))}
      </View>

      <Text style={[styles.sectionLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
        COLOR GUIDE
      </Text>
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? '#1c1c1e' : '#f8fafc',
            borderColor: isDark ? '#2a2a2d' : '#e2e8f0',
            padding: 10,
            gap: 8,
          },
        ]}
      >
        {COLOR_GUIDE_ITEMS.map((item) => (
          <View
            key={item.label}
            style={[
              styles.guidePill,
              {
                backgroundColor: isDark ? '#26262a' : '#ffffff',
                borderColor: isDark ? '#323236' : '#e2e8f0',
              },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: item.color }]} />
            <Text style={[styles.guideText, { color: item.color }]}>{item.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.syncRow}>
        <Feather name="activity" size={14} color="#10b981" />
        <Text style={[styles.syncText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
          Live Sync Active
        </Text>
      </View>
    </ClientBottomSheet>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 17, fontWeight: '800' },
  sub: { fontSize: 12, marginTop: 2 },
  sectionLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  layerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  layerLabel: { flex: 1, fontSize: 14, fontWeight: '600' },
  guidePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  guideText: { fontSize: 13, fontWeight: '700' },
  syncRow: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingTop: 4 },
  syncText: { fontSize: 12, fontWeight: '600' },
});
