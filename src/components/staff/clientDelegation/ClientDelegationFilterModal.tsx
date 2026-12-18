// Breadcrumb: bas_mobile/src/components/staff/clientDelegation/ClientDelegationFilterModal.tsx
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { ConsumerSheet } from '../../../services/consumerDelegationService';

interface ClientDelegationFilterModalProps {
  visible: boolean;
  statusFilter: string;
  setStatusFilter: (val: string) => void;
  priorityFilter: string;
  setPriorityFilter: (val: string) => void;
  templateFilter: string;
  setTemplateFilter: (val: string) => void;
  availableSheets: ConsumerSheet[];
  onClose: () => void;
  onReset: () => void;
}

export const ClientDelegationFilterModal: React.FC<ClientDelegationFilterModalProps> = ({
  visible,
  statusFilter,
  setStatusFilter,
  priorityFilter,
  setPriorityFilter,
  templateFilter,
  setTemplateFilter,
  availableSheets,
  onClose,
  onReset,
}) => {
  const { theme, isDark } = useTheme();

  const statuses = [
    { label: 'All Statuses', value: '' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'In Progress', value: 'IN_PROGRESS' },
    { label: 'Submitted (Review)', value: 'SUBMITTED' },
    { label: 'Completed', value: 'COMPLETED' },
    { label: 'Returned', value: 'RETURNED' },
    { label: 'Cancelled', value: 'CANCELLED' },
  ];

  const priorities = [
    { label: 'All Priorities', value: '' },
    { label: 'Critical', value: 'CRITICAL' },
    { label: 'High', value: 'HIGH' },
    { label: 'Medium', value: 'MEDIUM' },
    { label: 'Low', value: 'LOW' },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.box, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Feather name="filter" size={18} color={Brand.orange} />
              <Text style={[styles.title, { color: theme.text }]}>Filter Allocations</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Feather name="x" size={20} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
            {/* Status Filter */}
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>STATUS</Text>
            <View style={styles.chipsWrap}>
              {statuses.map((s) => {
                const isSelected = statusFilter === s.value;
                return (
                  <TouchableOpacity
                    key={s.value}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isSelected
                          ? isDark ? primaryAlpha(0.2) : Brand.orangeBg
                          : isDark ? '#141414' : '#f8fafc',
                        borderColor: isSelected ? Brand.orange : theme.border,
                      },
                    ]}
                    onPress={() => setStatusFilter(s.value)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: isSelected ? Brand.orange : theme.textSecondary,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Priority Filter */}
            <Text style={[styles.sectionTitle, { color: theme.textSecondary, marginTop: 14 }]}>
              PRIORITY
            </Text>
            <View style={styles.chipsWrap}>
              {priorities.map((p) => {
                const isSelected = priorityFilter === p.value;
                return (
                  <TouchableOpacity
                    key={p.value}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isSelected
                          ? isDark ? primaryAlpha(0.2) : Brand.orangeBg
                          : isDark ? '#141414' : '#f8fafc',
                        borderColor: isSelected ? Brand.orange : theme.border,
                      },
                    ]}
                    onPress={() => setPriorityFilter(p.value)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: isSelected ? Brand.orange : theme.textSecondary,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Template Filter */}
            {availableSheets.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { color: theme.textSecondary, marginTop: 14 }]}>
                  FORM TEMPLATE
                </Text>
                <View style={styles.chipsWrap}>
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      {
                        backgroundColor: !templateFilter
                          ? isDark ? primaryAlpha(0.2) : Brand.orangeBg
                          : isDark ? '#141414' : '#f8fafc',
                        borderColor: !templateFilter ? Brand.orange : theme.border,
                      },
                    ]}
                    onPress={() => setTemplateFilter('')}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: !templateFilter ? Brand.orange : theme.textSecondary,
                          fontWeight: !templateFilter ? '700' : '500',
                        },
                      ]}
                    >
                      All Templates
                    </Text>
                  </TouchableOpacity>

                  {availableSheets.map((sheet) => {
                    const isSelected = templateFilter === sheet.id;
                    return (
                      <TouchableOpacity
                        key={sheet.id}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSelected
                              ? isDark ? primaryAlpha(0.2) : Brand.orangeBg
                              : isDark ? '#141414' : '#f8fafc',
                            borderColor: isSelected ? Brand.orange : theme.border,
                          },
                        ]}
                        onPress={() => setTemplateFilter(sheet.id)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            {
                              color: isSelected ? Brand.orange : theme.textSecondary,
                              fontWeight: isSelected ? '700' : '500',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {sheet.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity style={[styles.resetBtn, { borderColor: theme.border }]} onPress={onReset}>
              <Text style={[styles.resetBtnText, { color: theme.textSecondary }]}>Reset</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.applyBtn} onPress={onClose}>
              <Text style={styles.applyBtnText}>Apply Filters</Text>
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
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  box: {
    width: '100%',
    maxHeight: '80%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(150,150,150,0.2)',
  },
  resetBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  applyBtn: {
    flex: 1.5,
    height: 40,
    borderRadius: 10,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

