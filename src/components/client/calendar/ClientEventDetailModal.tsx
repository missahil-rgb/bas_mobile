import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { ClientCalendarEvent } from '../../../client';
import { ClientBottomSheet } from '../ClientBottomSheet';
import { getClientEventStyle, formatTimeLabel } from './clientCalendarHelpers';

export interface ClientEventDetailModalProps {
  event: ClientCalendarEvent | null;
  onClose: () => void;
}

export const ClientEventDetailModal: React.FC<ClientEventDetailModalProps> = ({
  event,
  onClose,
}) => {
  const { isDark } = useTheme();
  const vis = event ? getClientEventStyle(event, isDark) : null;
  const dateLabel = event
    ? event.start.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';
  const timeRange = event
    ? event.allDay
      ? 'All Day'
      : `${formatTimeLabel(event.start)} – ${formatTimeLabel(event.end)}`
    : '';
  const meetingLink = event?.meta?.meetingLink || event?.meta?.link;

  return (
    <ClientBottomSheet
      visible={!!event}
      onClose={onClose}
      maxHeight="78%"
      header={
        event && vis ? (
          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={{ flex: 1, marginRight: 10 }}>
              <View style={[styles.typeBadge, { backgroundColor: vis.chipBg }]}>
                <Feather name={vis.icon as any} size={11} color={vis.accent} />
                <Text style={[styles.typeText, { color: vis.accent }]}>
                  {vis.label.toUpperCase()}
                </Text>
              </View>
              <Text
                style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}
                numberOfLines={2}
              >
                {event.title}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Feather name="x" size={20} color={isDark ? '#a3a3a3' : '#64748b'} />
            </TouchableOpacity>
          </View>
        ) : null
      }
    >
      {event && vis ? (
        <>
          <View
            style={[
              styles.detailCard,
              {
                backgroundColor: isDark ? '#1c1c1e' : '#f8fafc',
                borderColor: isDark ? '#2a2a2d' : '#e2e8f0',
              },
            ]}
          >
            <View style={styles.row}>
              <Feather name="calendar" size={15} color={vis.accent} />
              <Text style={[styles.rowText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {dateLabel}
              </Text>
            </View>
            <View
              style={[
                styles.row,
                {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: isDark ? '#2a2a2d' : '#e2e8f0',
                },
              ]}
            >
              <Feather name="clock" size={15} color={vis.accent} />
              <Text style={[styles.rowText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {timeRange}
              </Text>
            </View>
            {event.meta?.location ? (
              <View
                style={[
                  styles.row,
                  {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: isDark ? '#2a2a2d' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="map-pin" size={15} color={vis.accent} />
                <Text style={[styles.rowText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {event.meta.location}
                </Text>
              </View>
            ) : null}
            {event.meta?.status ? (
              <View
                style={[
                  styles.row,
                  {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: isDark ? '#2a2a2d' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="info" size={15} color={vis.accent} />
                <Text style={[styles.rowText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  Status: {String(event.meta.status).replace(/_/g, ' ')}
                </Text>
              </View>
            ) : null}
          </View>

          {event.meta?.description ? (
            <View
              style={[
                styles.descBox,
                {
                  backgroundColor: isDark ? '#1c1c1e' : '#f8fafc',
                  borderColor: isDark ? '#2a2a2d' : '#e2e8f0',
                },
              ]}
            >
              <Text style={[styles.descLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                DETAILS
              </Text>
              <Text style={[styles.descText, { color: isDark ? '#e4e4e7' : '#1e293b' }]}>
                {event.meta.description}
              </Text>
            </View>
          ) : null}

          {meetingLink ? (
            <TouchableOpacity
              style={[styles.joinBtn, { backgroundColor: Brand.orange }]}
              onPress={async () => {
                try {
                  await Linking.openURL(meetingLink);
                } catch {
                  Alert.alert('Link', meetingLink);
                }
              }}
            >
              <Feather name="video" size={16} color="#ffffff" />
              <Text style={styles.joinBtnText}>Join Meeting</Text>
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 6,
  },
  typeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  title: { fontSize: 18, fontWeight: '800' },
  detailCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowText: { fontSize: 14, fontWeight: '600', flex: 1 },
  descBox: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 4 },
  descLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  descText: { fontSize: 13.5, lineHeight: 19 },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    paddingVertical: 14,
  },
  joinBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
});
