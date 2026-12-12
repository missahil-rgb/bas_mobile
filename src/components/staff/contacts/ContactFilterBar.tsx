// Breadcrumb: bas_mobile/src/components/staff/contacts/ContactFilterBar.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';

interface ContactFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedGender: string;
  onGenderChange: (gender: string) => void;
  genderCounts: {
    ALL: number;
    MALE: number;
    FEMALE: number;
    OTHER: number;
  };
}

const GENDER_OPTIONS = [
  { key: 'ALL', label: 'All Gender', icon: 'users' },
  { key: 'MALE', label: 'Male', icon: 'user' },
  { key: 'FEMALE', label: 'Female', icon: 'user' },
  { key: 'OTHER', label: 'Other', icon: 'user-plus' },
];

export const ContactFilterBar: React.FC<ContactFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedGender,
  onGenderChange,
  genderCounts,
}) => {
  const { isDark } = useTheme();
  const [showPicker, setShowPicker] = useState(false);

  const isFilterActive = selectedGender !== 'ALL';

  const getGenderLabel = (key: string) => {
    switch (key) {
      case 'MALE':
        return 'Male';
      case 'FEMALE':
        return 'Female';
      case 'OTHER':
        return 'Other';
      default:
        return 'All Gender';
    }
  };

  const currentLabel = getGenderLabel(selectedGender);

  return (
    <View style={styles.container}>
      {/* Search Input Bar & Gender Filter in a Single Row */}
      <View style={styles.topFilterRow}>
        {/* Search Box on the Left */}
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name="search"
            size={16}
            color={isDark ? '#737373' : '#94a3b8'}
            style={styles.searchIcon}
          />
          <TextInput
            style={[styles.input, { color: isDark ? '#ffffff' : '#0f172a' }]}
            placeholder="Search contacts..."
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x-circle"
                size={15}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Gender Filter Dropdown Button Beside Search Bar */}
        <TouchableOpacity
          style={[
            styles.genderBtn,
            {
              backgroundColor: isFilterActive
                ? (isDark ? '#2a1a0f' : Brand.orangeBg)
                : (isDark ? '#141414' : '#ffffff'),
              borderColor: isFilterActive
                ? Brand.orange
                : (isDark ? '#262626' : '#e2e8f0'),
            },
          ]}
          onPress={() => setShowPicker(true)}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Filter by gender"
        >
          <Feather
            name="filter"
            size={13}
            color={isFilterActive ? Brand.orange : (isDark ? '#a1a1aa' : '#64748b')}
          />
          <Text
            style={[
              styles.genderBtnText,
              {
                color: isFilterActive
                  ? Brand.orange
                  : (isDark ? '#e4e4e7' : '#334155'),
              },
            ]}
            numberOfLines={1}
          >
            {currentLabel}
          </Text>
          <Feather
            name="chevron-down"
            size={13}
            color={isFilterActive ? Brand.orange : (isDark ? '#71717a' : '#94a3b8')}
          />
        </TouchableOpacity>
      </View>

      {/* Gender Picker Bottom Sheet Modal */}
      <Modal
        visible={showPicker}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPicker(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowPicker(false)}
        >
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: isDark ? '#171717' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
            onStartShouldSetResponder={() => true}
          >
            {/* Modal Drag Handle */}
            <View style={styles.handleContainer}>
              <View
                style={[
                  styles.handleBar,
                  { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
                ]}
              />
            </View>

            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text
                  style={[
                    styles.modalTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Filter by Gender
                </Text>
                <Text
                  style={[
                    styles.modalSubtitle,
                    { color: isDark ? '#a1a1aa' : '#64748b' },
                  ]}
                >
                  Select a gender to filter contacts
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowPicker(false)}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather
                  name="x"
                  size={16}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>
            </View>

            {/* Options List */}
            <View style={styles.optionsList}>
              {GENDER_OPTIONS.map((opt) => {
                const isSelected = selectedGender === opt.key;
                const count = genderCounts[opt.key as keyof typeof genderCounts] ?? 0;

                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.optionItem,
                      {
                        backgroundColor: isSelected
                          ? (isDark ? '#2a170d' : Brand.orangeBg)
                          : (isDark ? '#202020' : '#f8fafc'),
                        borderColor: isSelected
                          ? Brand.orange
                          : (isDark ? '#2e2e2e' : '#e2e8f0'),
                      },
                    ]}
                    onPress={() => {
                      onGenderChange(opt.key);
                      setShowPicker(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.optionLeft}>
                      <View
                        style={[
                          styles.optionIconCircle,
                          {
                            backgroundColor: isSelected
                              ? Brand.orange
                              : (isDark ? '#2d2d2d' : '#e2e8f0'),
                          },
                        ]}
                      >
                        <Feather
                          name={opt.icon as any}
                          size={15}
                          color={isSelected ? '#ffffff' : (isDark ? '#a1a1aa' : '#64748b')}
                        />
                      </View>
                      <Text
                        style={[
                          styles.optionLabel,
                          {
                            color: isSelected
                              ? Brand.orange
                              : (isDark ? '#ffffff' : '#0f172a'),
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </View>

                    <View style={styles.optionRight}>
                      <View
                        style={[
                          styles.countBadge,
                          {
                            backgroundColor: isSelected
                              ? Brand.orange
                              : (isDark ? '#2d2d2d' : '#e2e8f0'),
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.countBadgeText,
                            {
                              color: isSelected
                                ? '#ffffff'
                                : (isDark ? '#d4d4d8' : '#475569'),
                            },
                          ]}
                        >
                          {count}
                        </Text>
                      </View>
                      {isSelected ? (
                        <Feather name="check" size={18} color={Brand.orange} />
                      ) : (
                        <View style={{ width: 18 }} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  topFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    height: '100%',
    paddingVertical: 0,
  },
  genderBtn: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
    maxWidth: 135,
  },
  genderBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 32,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  modalSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsList: {
    gap: 8,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  optionIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: {
    fontSize: 14,
  },
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    minWidth: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
