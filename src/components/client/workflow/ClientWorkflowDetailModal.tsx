import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  ClientFmsInstance,
  ClientFmsTask,
  clientPortalService,
} from '../../../client';
import { ClientBottomSheet } from '../ClientBottomSheet';

export interface ClientWorkflowDetailModalProps {
  instance: ClientFmsInstance | null;
  apiUrl: string;
  token?: string | null;
  onClose: () => void;
}

const formatDate = (dateStr?: string) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const getStepColor = (status: string) => {
  const s = (status || '').toUpperCase();
  if (s === 'COMPLETED') return '#10b981';
  if (s === 'IN_PROGRESS') return Brand.orange;
  if (s === 'REJECTED' || s === 'CANCELLED') return '#ef4444';
  return '#64748b';
};

export const ClientWorkflowDetailModal: React.FC<ClientWorkflowDetailModalProps> = ({
  instance,
  apiUrl,
  token,
  onClose,
}) => {
  const { isDark } = useTheme();
  const [tasks, setTasks] = useState<ClientFmsTask[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!instance || !apiUrl) {
      setTasks([]);
      return;
    }
    let active = true;
    setLoading(true);
    clientPortalService
      .getWorkflowTasks(apiUrl, instance.id, token)
      .then((res) => {
        if (active) setTasks(res);
      })
      .catch(() => {
        if (active) setTasks(instance.tasks || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [instance, apiUrl, token]);

  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const mutedColor = isDark ? '#a3a3a3' : '#64748b';

  return (
    <ClientBottomSheet
      visible={!!instance}
      onClose={onClose}
      maxHeight="85%"
      header={
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={[styles.tag, { color: Brand.orange }]}>WORKFLOW TRACKER</Text>
            <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
              {instance?.template?.name || 'Workflow'}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose}>
            <Feather name="x" size={20} color={mutedColor} />
          </TouchableOpacity>
        </View>
      }
    >
      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator color={Brand.orange} />
        </View>
      ) : tasks.length === 0 ? (
        <Text style={[styles.emptyText, { color: mutedColor }]}>
          No workflow steps recorded yet.
        </Text>
      ) : (
        <View style={{ gap: 10 }}>
          {tasks.map((t, idx) => {
            const color = getStepColor(t.status);
            return (
              <View
                key={t.id || idx}
                style={[
                  styles.stepCard,
                  {
                    backgroundColor: isDark ? '#1c1c1e' : '#f8fafc',
                    borderColor,
                    borderLeftColor: color,
                  },
                ]}
              >
                <View style={styles.stepTop}>
                  <Text style={[styles.stepName, { color: textColor }]} numberOfLines={1}>
                    {idx + 1}. {t.name}
                  </Text>
                  <View style={[styles.badge, { backgroundColor: `${color}20` }]}>
                    <Text style={[styles.badgeText, { color }]}>
                      {(t.status || 'PENDING').replace(/_/g, ' ')}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.stepMeta, { color: mutedColor }]}>
                  {t.assigneeName ? `Assignee: ${t.assigneeName} • ` : ''}
                  {t.completedAt
                    ? `Done ${formatDate(t.completedAt)}`
                    : `Planned ${formatDate(t.plannedDate)}`}
                </Text>
              </View>
            );
          })}
        </View>
      )}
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
  tag: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7 },
  title: { fontSize: 18, fontWeight: '800', marginTop: 2 },
  loaderWrap: { paddingVertical: 28, alignItems: 'center' },
  emptyText: { fontSize: 13.5, textAlign: 'center', paddingVertical: 20 },
  stepCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 12,
    gap: 5,
  },
  stepTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepName: { fontSize: 14, fontWeight: '700', flex: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7 },
  badgeText: { fontSize: 9.5, fontWeight: '800' },
  stepMeta: { fontSize: 12 },
});
