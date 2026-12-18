import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { ClientComplaint } from '../../../client';

export interface ClientComplaintDetailModalProps {
  visible: boolean;
  complaint: ClientComplaint | null;
  onClose: () => void;
}

export const ClientComplaintDetailModal: React.FC<ClientComplaintDetailModalProps> = ({
  visible,
  complaint,
  onClose,
}) => {
  const { isDark } = useTheme();
  if (!complaint) return null;

  const bg = isDark ? '#141414' : '#ffffff';
  const border = isDark ? '#262626' : '#e2e8f0';
  const text = isDark ? '#ffffff' : '#0f172a';
  const sub = isDark ? '#94a3b8' : '#64748b';
  const cardBg = isDark ? '#1a1a1a' : '#f8fafc';

  const assignee = complaint.targetEmp
    ? `${complaint.targetEmp.firstName} ${complaint.targetEmp.lastName}`
    : complaint.targetDept?.name || 'Unassigned';

  const loggedDate = (() => {
    const d = new Date(complaint.createdAt);
    if (Number.isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  })();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.dialog, { backgroundColor: bg, borderColor: border }]}>
          <View style={[styles.header, { borderBottomColor: border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: text }]}>Ticket Details</Text>
              <Text style={styles.ticketNo}>
                {complaint.ticketNo || complaint.id.slice(0, 8)} •{' '}
                {(complaint.status || 'OPEN').replace(/_/g, ' ')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { borderColor: border }]}
            >
              <Feather name="x" size={16} color={sub} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.metaGrid}>
              <View style={[styles.metaBox, { backgroundColor: cardBg, borderColor: border }]}>
                <Text style={[styles.metaLabel, { color: sub }]}>LOGGED ON</Text>
                <Text style={[styles.metaVal, { color: text }]}>{loggedDate}</Text>
              </View>
              <View style={[styles.metaBox, { backgroundColor: cardBg, borderColor: border }]}>
                <Text style={[styles.metaLabel, { color: sub }]}>ASSIGNED TO</Text>
                <Text style={[styles.metaVal, { color: text }]} numberOfLines={1}>
                  {assignee}
                </Text>
              </View>
            </View>

            <View style={[styles.descBox, { backgroundColor: cardBg, borderColor: border }]}>
              <Text style={[styles.metaLabel, { color: sub }]}>DESCRIPTION</Text>
              <Text style={[styles.descText, { color: text }]}>
                {complaint.description}
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  dialog: {
    borderRadius: 20,
    borderWidth: 1,
    maxHeight: '80%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 16, fontWeight: '800' },
  ticketNo: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.orange,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: 16, gap: 12 },
  metaGrid: { flexDirection: 'row', gap: 10 },
  metaBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  metaLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  metaVal: { fontSize: 13, fontWeight: '700' },
  descBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  descText: { fontSize: 13.5, lineHeight: 20, fontWeight: '500' },
});
