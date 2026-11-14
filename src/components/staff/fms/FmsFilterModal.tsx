import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

interface FmsFilterModalProps {
  isOpen: boolean;
  activeTab: 'my-tasks' | 'tracked';
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  filterStatus: string;
  setFilterStatus: (val: string) => void;
  selectedWorkflow: string;
  setSelectedWorkflow: (val: string) => void;
  availableWorkflows: string[];
  onReset: () => void;
  onClose: () => void;
}

export const FmsFilterModal: React.FC<FmsFilterModalProps> = ({
  isOpen,
  activeTab,
  searchQuery,
  setSearchQuery,
  filterStatus,
  setFilterStatus,
  selectedWorkflow,
  setSelectedWorkflow,
  availableWorkflows,
  onReset,
  onClose,
}) => {
  const { theme, isDark } = useTheme();

  const statusOptions =
    activeTab === 'tracked'
      ? [
          { label: 'All Status', value: 'ALL' },
          { label: 'Pending With Me', value: 'PENDING_WITH_ME' },
          { label: 'Pending On Others', value: 'PENDING_ON_OTHERS' },
          { label: 'Completed', value: 'COMPLETED' },
          { label: 'Cancelled', value: 'CANCELLED' },
        ]
      : [
          { label: 'All Status', value: 'ALL' },
          { label: 'Pending', value: 'PENDING' },
          { label: 'In Progress', value: 'IN_PROGRESS' },
          { label: 'Completed', value: 'COMPLETED' },
        ];

  if (!isOpen) return null;

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: isDark ? '#141414' : '#ffffff' },
          ]}
        >
          {/* Header */}
          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={styles.titleRow}>
              <Feather name="filter" size={16} color={Brand.orange} />
              <Text style={[styles.title, { color: theme.text }]}>Filter Tasks</Text>
            </View>

            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color={theme.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Search Input */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Search</Text>
              <View
                style={[
                  styles.searchBox,
                  {
                    backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                    borderColor: isDark ? '#333333' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="search" size={16} color={theme.textMuted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Task, workflow, client..."
                  placeholderTextColor={theme.textMuted}
                  style={[styles.searchInput, { color: theme.text }]}
                />
                {searchQuery ? (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Feather name="x" size={14} color={theme.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            {/* Status Filter */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Status</Text>
              <View style={styles.chipsRow}>
                {statusOptions.map((opt) => {
                  const isSelected = filterStatus === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: isSelected
                            ? Brand.orange
                            : isDark
                            ? '#1f1f1f'
                            : '#f8fafc',
                          borderColor: isSelected
                            ? Brand.orange
                            : isDark
                            ? '#333333'
                            : '#cbd5e1',
                        },
                      ]}
                      onPress={() => setFilterStatus(opt.value)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: isSelected ? '#ffffff' : theme.text },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Workflow Filter */}
            {availableWorkflows.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Workflow</Text>
                <View style={styles.chipsRow}>
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      {
                        backgroundColor:
                          selectedWorkflow === 'ALL'
                            ? Brand.orange
                            : isDark
                            ? '#1f1f1f'
                            : '#f8fafc',
                        borderColor:
                          selectedWorkflow === 'ALL'
                            ? Brand.orange
                            : isDark
                            ? '#333333'
                            : '#cbd5e1',
                      },
                    ]}
                    onPress={() => setSelectedWorkflow('ALL')}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selectedWorkflow === 'ALL' ? '#ffffff' : theme.text },
                      ]}
                    >
                      All Workflows
                    </Text>
                  </TouchableOpacity>

                  {availableWorkflows.map((wf) => {
                    const isSelected = selectedWorkflow === wf;
                    return (
                      <TouchableOpacity
                        key={wf}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSelected
                              ? Brand.orange
                              : isDark
                              ? '#1f1f1f'
                              : '#f8fafc',
                            borderColor: isSelected
                              ? Brand.orange
                              : isDark
                              ? '#333333'
                              : '#cbd5e1',
                          },
                        ]}
                        onPress={() => setSelectedWorkflow(wf)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: isSelected ? '#ffffff' : theme.text },
                          ]}
                          numberOfLines={1}
                        >
                          {wf}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}
          </ScrollView>

          {/* Footer with Reset and Apply buttons */}
          <View
            style={[
              styles.footer,
              { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <TouchableOpacity
              style={[styles.resetBtn, { borderColor: theme.border }]}
              onPress={() => {
                onReset();
                onClose();
              }}
            >
              <Feather name="rotate-ccw" size={14} color="#ef4444" />
              <Text style={styles.resetBtnText}>Reset</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.applyBtn, { backgroundColor: Brand.orange }]}
              onPress={onClose}
            >
              <Text style={styles.applyBtnText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 25,
  },
  header: {
    height: 55,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 6,
  },
  body: {
    padding: 20,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  resetBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  resetBtnText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '700',
  },
  applyBtn: {
    flex: 2,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});

