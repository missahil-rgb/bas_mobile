import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { ClientGrievance, clientPortalService } from '../../../client';
import { ClientBottomSheet } from '../ClientBottomSheet';

export interface ClientSupportDetailModalProps {
  ticket: ClientGrievance | null;
  apiUrl: string;
  token?: string | null;
  onClose: () => void;
  onUpdated: () => void;
}

const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const ClientSupportDetailModal: React.FC<ClientSupportDetailModalProps> = ({
  ticket,
  apiUrl,
  token,
  onClose,
  onUpdated,
}) => {
  const { isDark } = useTheme();
  const [detailed, setDetailed] = useState<ClientGrievance | null>(ticket);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setDetailed(ticket);
    if (!ticket || !apiUrl) return;
    let active = true;
    clientPortalService
      .getGrievanceById(apiUrl, ticket.id, token)
      .then((res) => {
        if (active) setDetailed(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [ticket, apiUrl, token]);

  const handleSendReply = async () => {
    if (!detailed || !replyText.trim()) return;
    setSending(true);
    try {
      await clientPortalService.addGrievanceComment(
        apiUrl,
        detailed.id,
        replyText.trim(),
        token
      );
      setReplyText('');
      const refreshed = await clientPortalService.getGrievanceById(
        apiUrl,
        detailed.id,
        token
      );
      setDetailed(refreshed);
      onUpdated();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to send reply.');
    } finally {
      setSending(false);
    }
  };

  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const mutedColor = isDark ? '#a3a3a3' : '#64748b';
  const activeTicket = detailed || ticket;

  const handlerName = activeTicket?.handler?.employee
    ? `${activeTicket.handler.employee.firstName} ${activeTicket.handler.employee.lastName}`.trim()
    : activeTicket?.handler?.username || 'Unassigned';

  return (
    <ClientBottomSheet
      visible={!!ticket}
      onClose={onClose}
      maxHeight="86%"
      header={
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={[styles.refTag, { color: Brand.orange }]}>
              #{activeTicket?.referenceId || activeTicket?.id.slice(0, 8).toUpperCase()}
            </Text>
            <Text style={[styles.title, { color: textColor }]} numberOfLines={2}>
              {activeTicket?.title || ''}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose}>
            <Feather name="x" size={20} color={mutedColor} />
          </TouchableOpacity>
        </View>
      }
    >
      {activeTicket ? (
        <>
          <View
            style={[
              styles.detailCard,
              { backgroundColor: isDark ? '#1c1c1e' : '#f8fafc', borderColor },
            ]}
          >
            {[
              ['Status', (activeTicket.status || 'OPEN').replace(/_/g, ' ')],
              ['Category', activeTicket.category || 'N/A'],
              ['Priority', activeTicket.priority || 'MEDIUM'],
              ['Assigned Agent', handlerName],
              ['Created', formatDateTime(activeTicket.createdAt)],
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

          <View
            style={[
              styles.descBox,
              { backgroundColor: isDark ? '#1c1c1e' : '#f8fafc', borderColor },
            ]}
          >
            <Text style={[styles.sectionLabel, { color: mutedColor }]}>DESCRIPTION</Text>
            <Text style={[styles.descText, { color: textColor }]}>
              {activeTicket.cleanDescription || activeTicket.description}
            </Text>
          </View>

          {activeTicket.comments && activeTicket.comments.length > 0 ? (
            <View style={{ gap: 8 }}>
              <Text style={[styles.sectionLabel, { color: mutedColor }]}>
                UPDATES ({activeTicket.comments.length})
              </Text>
              {activeTicket.comments.map((c) => {
                const author = c.commenter
                  ? `${c.commenter.firstName || ''} ${c.commenter.lastName || ''}`.trim() ||
                    'Agent'
                  : 'User';
                return (
                  <View
                    key={c.id}
                    style={[
                      styles.commentCard,
                      { backgroundColor: isDark ? '#1c1c1e' : '#f8fafc', borderColor },
                    ]}
                  >
                    <View style={styles.commentHead}>
                      <Text style={[styles.commentAuthor, { color: Brand.orange }]}>
                        {author}
                      </Text>
                      <Text style={[styles.commentDate, { color: mutedColor }]}>
                        {formatDateTime(c.createdAt)}
                      </Text>
                    </View>
                    <Text style={[styles.commentBody, { color: textColor }]}>
                      {c.cleanMessage || c.message}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}

          {!['CLOSED', 'REJECTED'].includes((activeTicket.status || '').toUpperCase()) ? (
            <View style={styles.replyRow}>
              <TextInput
                style={[
                  styles.replyInput,
                  {
                    backgroundColor: isDark ? '#1c1c1e' : '#f8fafc',
                    borderColor,
                    color: textColor,
                  },
                ]}
                placeholder="Write a reply..."
                placeholderTextColor={mutedColor}
                value={replyText}
                onChangeText={setReplyText}
              />
              <TouchableOpacity
                style={styles.sendBtn}
                onPress={handleSendReply}
                disabled={sending}
              >
                {sending ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Feather name="send" size={16} color="#ffffff" />
                )}
              </TouchableOpacity>
            </View>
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
  refTag: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  title: { fontSize: 17, fontWeight: '800', marginTop: 2 },
  detailCard: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    gap: 10,
  },
  rowLabel: { fontSize: 13, fontWeight: '600' },
  rowVal: { fontSize: 13, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  descBox: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 4 },
  sectionLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  descText: { fontSize: 13.5, lineHeight: 19 },
  commentCard: { borderRadius: 12, borderWidth: 1, padding: 11, gap: 4 },
  commentHead: { flexDirection: 'row', justifyContent: 'space-between' },
  commentAuthor: { fontSize: 12, fontWeight: '800' },
  commentDate: { fontSize: 11 },
  commentBody: { fontSize: 13, lineHeight: 18 },
  replyRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  replyInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
