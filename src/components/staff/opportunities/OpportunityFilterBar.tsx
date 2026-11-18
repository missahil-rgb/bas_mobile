// Breadcrumb: bas_mobile/src/components/staff/opportunities/OpportunityFilterBar.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { CrmPipeline } from '../../../services/crmOpportunityService';

interface OpportunityFilterBarProps {
  viewMode: 'OPEN' | 'CLOSED';
  onViewModeChange: (mode: 'OPEN' | 'CLOSED') => void;
  searchQuery: string;
  onSearchChange: (text: string) => void;
  pipelineSort: 'NEWEST' | 'OLDEST';
  onTogglePipelineSort: () => void;
  activePipelineId: string;
  onSelectPipeline: (id: string) => void;
  pipelines: CrmPipeline[];
}

export const OpportunityFilterBar: React.FC<OpportunityFilterBarProps> = ({
  viewMode,
  onViewModeChange,
  searchQuery,
  onSearchChange,
  pipelineSort,
  onTogglePipelineSort,
  activePipelineId,
  onSelectPipeline,
  pipelines,
}) => {
  const { isDark } = useTheme();
  const [showPipelineMenu, setShowPipelineMenu] = useState(false);

  const selectedPipelineName =
    activePipelineId === 'ALL'
      ? 'All Pipelines'
      : pipelines.find((p) => p.id === activePipelineId)?.name || 'All Pipelines';

  return (
    <View style={styles.container}>
      {/* 1. View Mode Switcher: Kanban vs Closed Deals (Segmented Control) */}
      <View
        style={[
          styles.segmentedContainer,
          {
            backgroundColor: isDark ? '#141419' : '#f1f5f9',
            borderColor: isDark ? '#262633' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.segmentBtn,
            viewMode === 'OPEN' && [
              styles.segmentBtnActive,
              {
                backgroundColor: isDark ? '#262633' : '#ffffff',
                shadowColor: '#000',
              },
            ],
          ]}
          onPress={() => onViewModeChange('OPEN')}
          activeOpacity={0.8}
        >
          <Feather
            name="columns"
            size={13}
            color={
              viewMode === 'OPEN'
                ? Brand.orange
                : isDark
                ? '#94a3b8'
                : '#64748b'
            }
          />
          <Text
            style={[
              styles.segmentBtnText,
              {
                color:
                  viewMode === 'OPEN'
                    ? isDark
                      ? '#ffffff'
                      : '#0f172a'
                    : isDark
                    ? '#94a3b8'
                    : '#64748b',
                fontWeight: viewMode === 'OPEN' ? '800' : '600',
              },
            ]}
          >
            Kanban
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.segmentBtn,
            viewMode === 'CLOSED' && [
              styles.segmentBtnActive,
              {
                backgroundColor: isDark ? '#262633' : '#ffffff',
                shadowColor: '#000',
              },
            ],
          ]}
          onPress={() => onViewModeChange('CLOSED')}
          activeOpacity={0.8}
        >
          <Feather
            name="list"
            size={13}
            color={
              viewMode === 'CLOSED'
                ? Brand.orange
                : isDark
                ? '#94a3b8'
                : '#64748b'
            }
          />
          <Text
            style={[
              styles.segmentBtnText,
              {
                color:
                  viewMode === 'CLOSED'
                    ? isDark
                      ? '#ffffff'
                      : '#0f172a'
                    : isDark
                    ? '#94a3b8'
                    : '#64748b',
                fontWeight: viewMode === 'CLOSED' ? '800' : '600',
              },
            ]}
          >
            Closed Deals
          </Text>
        </TouchableOpacity>
      </View>

      {/* 2. Search Deals Input */}
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: isDark ? '#141419' : '#ffffff',
            borderColor: isDark ? '#262633' : '#e2e8f0',
          },
        ]}
      >
        <Feather
          name="search"
          size={15}
          color={isDark ? '#737373' : '#94a3b8'}
          style={styles.searchIcon}
        />
        <TextInput
          style={[styles.input, { color: isDark ? '#ffffff' : '#0f172a' }]}
          placeholder="Search deals..."
          placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
          value={searchQuery}
          onChangeText={onSearchChange}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            onPress={() => onSearchChange('')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather
              name="x-circle"
              size={14}
              color={isDark ? '#737373' : '#94a3b8'}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* 3. Controls Row: Newest First Toggle + Pipeline Dropdown */}
      <View style={styles.controlsRow}>
        {/* Sort Toggle Button */}
        <TouchableOpacity
          style={[
            styles.sortBtn,
            {
              backgroundColor: isDark ? '#141419' : '#ffffff',
              borderColor: isDark ? '#262633' : '#e2e8f0',
            },
          ]}
          onPress={onTogglePipelineSort}
          activeOpacity={0.7}
        >
          <Feather
            name="clock"
            size={13}
            color={isDark ? '#a5b4fc' : '#6366f1'}
          />
          <Text
            style={[
              styles.sortBtnText,
              { color: isDark ? '#d4d4d8' : '#334155' },
            ]}
          >
            {pipelineSort === 'NEWEST' ? 'Newest First' : 'Oldest First'}
          </Text>
        </TouchableOpacity>

        {/* Pipeline Selector Dropdown Trigger */}
        <TouchableOpacity
          style={[
            styles.pipelineDropdownBtn,
            {
              backgroundColor: isDark ? '#141419' : '#ffffff',
              borderColor: isDark ? '#262633' : '#e2e8f0',
            },
          ]}
          onPress={() => setShowPipelineMenu(true)}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.pipelineDropdownText,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            numberOfLines={1}
          >
            {selectedPipelineName}
          </Text>
          <Feather
            name="chevron-down"
            size={14}
            color={isDark ? '#a1a1aa' : '#64748b'}
          />
        </TouchableOpacity>
      </View>

      {/* Pipeline Selector Modal Dropdown */}
      {showPipelineMenu && (
        <Modal
          visible={showPipelineMenu}
          transparent
          animationType="fade"
          onRequestClose={() => setShowPipelineMenu(false)}
        >
          <TouchableWithoutFeedback onPress={() => setShowPipelineMenu(false)}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback>
                <View
                  style={[
                    styles.menuPopup,
                    {
                      backgroundColor: isDark ? '#18181f' : '#ffffff',
                      borderColor: isDark ? '#2c2c3a' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.menuHeader}>
                    <Text
                      style={[
                        styles.menuTitle,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      Select Pipeline
                    </Text>
                    <TouchableOpacity
                      onPress={() => setShowPipelineMenu(false)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Feather
                        name="x"
                        size={16}
                        color={isDark ? '#a1a1aa' : '#64748b'}
                      />
                    </TouchableOpacity>
                  </View>

                  {/* All Pipelines Option */}
                  <TouchableOpacity
                    style={[
                      styles.menuOption,
                      activePipelineId === 'ALL' && [
                        styles.menuOptionActive,
                        {
                          backgroundColor: isDark
                            ? 'rgba(99, 102, 241, 0.15)'
                            : '#eef2ff',
                        },
                      ],
                    ]}
                    onPress={() => {
                      onSelectPipeline('ALL');
                      setShowPipelineMenu(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuOptionText,
                        {
                          color:
                            activePipelineId === 'ALL'
                              ? '#6366f1'
                              : isDark
                              ? '#d4d4d8'
                              : '#334155',
                          fontWeight:
                            activePipelineId === 'ALL' ? '800' : '500',
                        },
                      ]}
                    >
                      All Pipelines
                    </Text>
                    {activePipelineId === 'ALL' && (
                      <Feather name="check" size={14} color="#6366f1" />
                    )}
                  </TouchableOpacity>

                  {/* Individual Pipelines */}
                  {pipelines.map((pipe) => {
                    const isSelected = activePipelineId === pipe.id;
                    return (
                      <TouchableOpacity
                        key={pipe.id}
                        style={[
                          styles.menuOption,
                          isSelected && [
                            styles.menuOptionActive,
                            {
                              backgroundColor: isDark
                                ? 'rgba(99, 102, 241, 0.15)'
                                : '#eef2ff',
                            },
                          ],
                        ]}
                        onPress={() => {
                          onSelectPipeline(pipe.id);
                          setShowPipelineMenu(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.menuOptionText,
                            {
                              color: isSelected
                                ? '#6366f1'
                                : isDark
                                ? '#d4d4d8'
                                : '#334155',
                              fontWeight: isSelected ? '800' : '500',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {pipe.name}
                        </Text>
                        {isSelected && (
                          <Feather name="check" size={14} color="#6366f1" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 10,
    gap: 8,
  },
  segmentedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: 9,
  },
  segmentBtnActive: {
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentBtnText: {
    fontSize: 12.5,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
  },
  sortBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pipelineDropdownBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
  },
  pipelineDropdownText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
    marginRight: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  menuPopup: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    maxHeight: 380,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#333333',
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 4,
  },
  menuOptionActive: {},
  menuOptionText: {
    fontSize: 13,
  },
});
