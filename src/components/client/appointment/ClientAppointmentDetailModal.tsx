import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  ClientAppointmentRequest,
  ClientConfirmedAppointment,
  clientPortalService,
} from '../../../client';
import { ClientBottomSheet } from '../ClientBottomSheet';

export interface ClientAppointmentDetailModalProps {
  item: ClientAppointmentRequest | ClientConfirmedAppointment | null;
  kind: 'REQUEST' | 'SCHEDULED';
  apiUrl: string;
  onClose: () => void;
  onCancelled: () => void;
}

const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const ClientAppointmentDetailModal: React.FC<ClientAppointmentDetailModalProps> = ({
  item,
  kind,
  apiUrl,
  onClose,
  onCancelled,
}) => {
  const { isDark } = useTheme();
  const [cancelling, setCancelling] = useState(false);

  const isRequest = kind === 'REQUEST';
  const req = item as ClientAppointmentRequest | null;
  const conf = item as ClientConfirmedAppointment | null;
  const canCancel = Boolean(
    item && isRequest && (item.status || '').toUpperCase() === 'PENDING'
  );

  const handleCancel = () => {
    if (!item) return;
    Alert.alert('Cancel Request', 'Are you sure you want to cancel this appointment request?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          setCancelling(true);
          try {
            await clientPortalService.cancelAppointmentRequest(apiUrl, item.id);
            onCancelled();
            onClose();
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to cancel request.');
          } finally {
            setCancelling(false);
          }
        },
      },
    ]);
  };

  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const mutedColor = isDark ? '#a3a3a3' : '#64748b';

  return (
    <ClientBottomSheet
      visible={!!item}
      onClose={onClose}
      maxHeight="82%"
      header={
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <Text style={[styles.title, { color: textColor }]} numberOfLines={2}>
            {item?.title || ''}
          </Text>
          <TouchableOpacity onPress={onClose}>
            <Feather name="x" size={20} color={mutedColor} />
          </TouchableOpacity>
        </View>
      }
    >
      {item ? (
        <>
          <View
            style={[
              styles.detailCard,
              { backgroundColor: isDark ? '#1c1c1e' : '#f8fafc', borderColor },
            ]}
          >
            {[
              ['Status', (item.status || 'PENDING').replace(/_/g, ' ')],
              [
                'Start',
                formatDateTime(isRequest ? req?.preferredStart : conf?.startTime),
              ],
              [
                'End',
                formatDateTime(isRequest ? req?.preferredEnd : conf?.endTime),
              ],
              ['Department', item.department?.name || 'N/A'],
              [
                'Staff',
                isRequest
                  ? req?.preferredEmployee
                    ? `${req.preferredEmployee.firstName} ${req.preferredEmployee.lastName}`
                    : 'Any Available'
                  : conf?.employee
                    ? `${conf.employee.firstName} ${conf.employee.lastName}`
                    : 'Assigned Team',
              ],
              ...(!isRequest && conf?.location ? [['Location', conf.location]] : []),
            ].map(([label, val], idx, arr) => (
              <View
                key={label}
                style={[
                  styles.row,
                  idx < arr.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: borderColor,
                  },
                ]}
              >
                <Text style={[styles.rowLabel, { color: mutedColor }]}>{label}</Text>
                <Text style={[styles.rowVal, { color: textColor }]}>{val}</Text>
              </View>
            ))}
          </View>

          {item.description ? (
            <View
              style={[
                styles.noteBox,
                { backgroundColor: isDark ? '#1c1c1e' : '#f8fafc', borderColor },
              ]}
            >
              <Text style={[styles.noteLabel, { color: mutedColor }]}>DESCRIPTION</Text>
              <Text style={[styles.noteText, { color: textColor }]}>
                {item.description}
              </Text>
            </View>
          ) : null}

          {item.notes ? (
            <View
              style={[
                styles.noteBox,
                { backgroundColor: isDark ? '#1c1c1e' : '#f8fafc', borderColor },
              ]}
            >
              <Text style={[styles.noteLabel, { color: mutedColor }]}>NOTES</Text>
              <Text style={[styles.noteText, { color: textColor }]}>{item.notes}</Text>
            </View>
          ) : null}

          {!isRequest && conf?.meetingLink ? (
            <TouchableOpacity
              style={styles.joinBtn}
              onPress={() => Linking.openURL(conf.meetingLink!)}
            >
              <Feather name="video" size={16} color="#ffffff" />
              <Text style={styles.joinBtnText}>Join Meeting</Text>
            </TouchableOpacity>
          ) : null}

          {canCancel ? (
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={handleCancel}
              disabled={cancelling}
            >
              {cancelling ? (
                <ActivityIndicator size="small" color="#ef4444" />
              ) : (
                <Text style={styles.cancelBtnText}>Cancel Request</Text>
              )}
            </TouchableOpacity>
          ) : null}
        </>
      ) : null}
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
  title: { fontSize: 17, fontWeight: '800', flex: 1, marginRight: 10 },
  detailCard: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    gap: 10,
  },
  rowLabel: { fontSize: 13, fontWeight: '600' },
  rowVal: { fontSize: 13, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  noteBox: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 4 },
  noteLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  noteText: { fontSize: 13.5, lineHeight: 19 },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.orange,
    borderRadius: 14,
    paddingVertical: 14,
  },
  joinBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  cancelBtn: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ef4444',
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelBtnText: { color: '#ef4444', fontSize: 14, fontWeight: '800' },
});
