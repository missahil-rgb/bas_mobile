import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';

export interface ClientDelegationFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  selectedPriority: string;
  onSelectPriority: (priority: string) => void;
  statusCounts: Record<string, number>;
  onReset: () => void;
  isFiltered: boolean;
}

const STATUS_OPTIONS = [
  { key: 'ALL', label: 'All Statuses' },
  { key: 'PENDING', label: 'Pending', dotColor: '#f97316' },
  { key: 'IN_PROGRESS', label: 'In Progress', dotColor: '#3b82f6' },
  { key: 'SUBMITTED', label: 'Submitted', dotColor: '#8b5cf6' },
  { key: 'COMPLETED', label: 'Completed', dotColor: '#10b981' },
  { key: 'RETURNED', label: 'Returned', dotColor: '#ef4444' },
];

const PRIORITIES = ['ALL', 'CRITICAL', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'];

export const ClientDelegationFilterBar: React.FC<ClientDelegationFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  selectedPriority,
  onSelectPriority,
  statusCounts,
  onReset,
  isFiltered,
}) => {
  const { isDark } = useTheme();
  const [priorityModalOpen, setPriorityModalOpen] = useState(false);

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Feather name="search" size={14} color={isDark ? '#737373' : '#94a3b8'} />
          <TextInput
            style={[styles.searchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
            placeholder="Search task title, assignor, dates..."
            placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            clearButtonMode="while-editing"
          />
          {Boolean(searchTerm) && (
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onSearchChange('');
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather name="x-circle" size={14} color={isDark ? '#737373' : '#94a3b8'} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.priorityBtn,
            {
              backgroundColor:
                selectedPriority !== 'ALL'
                  ? isDark
                    ? primaryAlpha(0.16)
                    : Brand.orangeBg
                  : isDark
                    ? '#141414'
                    : '#ffffff',
              borderColor:
                selectedPriority !== 'ALL'
                  ? Brand.orange
                  : isDark
                    ? '#262626'
                    : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            setPriorityModalOpen(true);
          }}
        >
          <Feather
            name="activity"
            size={14}
            color={selectedPriority !== 'ALL' ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
          />
          <Text
            style={[
              styles.priorityBtnText,
              {
                color:
                  selectedPriority !== 'ALL'
                    ? Brand.orange
                    : isDark
                      ? '#d4d4d4'
                      : '#475569',
              },
            ]}
          >
            {selectedPriority === 'ALL' ? 'All Priorities' : selectedPriority}
          </Text>
        </TouchableOpacity>

        {isFiltered ? (
          <TouchableOpacity
            style={[
              styles.iconBtn,
              {
                backgroundColor: isDark ? primaryAlpha(0.16) : Brand.orangeBg,
                borderColor: Brand.orange,
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onReset();
            }}
            activeOpacity={0.78}
          >
            <Feather name="rotate-ccw" size={15} color={Brand.orange} />
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {STATUS_OPTIONS.map((opt) => {
          const active = selectedStatus === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[
                styles.statusChip,
                {
                  backgroundColor: active
                    ? Brand.orange
                    : isDark
                      ? '#141414'
                      : '#ffffff',
                  borderColor: active
                    ? Brand.orange
                    : isDark
                      ? '#262626'
                      : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onSelectStatus(opt.key);
              }}
              activeOpacity={0.78}
            >
              {opt.dotColor ? (
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: active ? '#ffffff' : opt.dotColor },
                  ]}
                />
              ) : null}
              <Text
                style={[
                  styles.chipText,
                  { color: active ? '#ffffff' : isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                {opt.label} ({statusCounts[opt.key] ?? 0})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Modal
        visible={priorityModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPriorityModalOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setPriorityModalOpen(false)}
        >
          <View
            style={[
              styles.pickerCard,
              {
                backgroundColor: isDark ? '#18181b' : '#ffffff',
                borderColor: isDark ? '#27272a' : '#e2e8f0',
              },
            ]}
          >
            <Text style={[styles.pickerTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
              Filter by Priority
            </Text>
            {PRIORITIES.map((p) => {
              const active = selectedPriority === p;
              return (
                <TouchableOpacity
                  key={p}
                  style={[
                    styles.pickerRow,
                    { borderTopColor: isDark ? '#27272a' : '#f1f5f9' },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    onSelectPriority(p);
                    setPriorityModalOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerRowText,
                      { color: active ? Brand.orange : isDark ? '#e4e4e7' : '#1e293b' },
                    ]}
                  >
                    {p === 'ALL' ? 'All Priorities' : p}
                  </Text>
                  {active ? <Feather name="check" size={16} color={Brand.orange} /> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: 12, gap: 10 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13.5 },
  priorityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 44,
    paddingHorizontal: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  priorityBtnText: { fontSize: 12, fontWeight: '700' },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: { gap: 8, paddingVertical: 2 },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: { width: 7, height: 7, borderRadius: 3.5 },
  chipText: { fontSize: 12, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 24,
  },
  pickerCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  pickerTitle: { fontSize: 16, fontWeight: '800', padding: 16 },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pickerRowText: { fontSize: 14, fontWeight: '600' },
});
