// Breadcrumb: bas_mobile/src/components/staff/officedoc/OfficeDocList.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { OfficeDoc } from './officeDocService';
import { OfficeDocCard } from './OfficeDocCard';

interface OfficeDocListProps {
  docs: OfficeDoc[];
  isLoading: boolean;
  onPressDoc: (doc: OfficeDoc) => void;
  onEditDoc?: (doc: OfficeDoc) => void;
  onDeleteDoc?: (doc: OfficeDoc) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  isFiltered?: boolean;
  onResetFilters?: () => void;
}

export const OfficeDocList: React.FC<OfficeDocListProps> = ({
  docs,
  isLoading,
  onPressDoc,
  onEditDoc,
  onDeleteDoc,
  canEdit = false,
  canDelete = false,
  isFiltered = false,
  onResetFilters,
}) => {
  const { theme, isDark } = useTheme();

  if (isLoading && docs.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Brand.orange} />
        <Text style={[styles.loadingText, { color: theme.textMuted }]}>
          Loading documents...
        </Text>
      </View>
    );
  }

  if (docs.length === 0) {
    return (
      <View
        style={[
          styles.emptyContainer,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View
          style={[
            styles.emptyIconCircle,
            { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
          ]}
        >
          <Feather name="folder" size={32} color={Brand.orange} />
        </View>

        <Text style={[styles.emptyTitle, { color: theme.text }]}>
          {isFiltered ? 'No matching documents' : 'No office documents recorded'}
        </Text>

        <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
          {isFiltered
            ? 'Try changing or clearing your search and filter criteria.'
            : 'Track incoming and outgoing physical letters, files, and dispatches here.'}
        </Text>

        {isFiltered && onResetFilters ? (
          <TouchableOpacity
            style={[styles.emptyActionBtn, { backgroundColor: Brand.orange }]}
            onPress={onResetFilters}
            activeOpacity={0.8}
          >
            <Feather name="rotate-ccw" size={14} color="#ffffff" />
            <Text style={styles.emptyActionText}>Reset Filters</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.listContainer}>
      {docs.map((doc) => (
        <OfficeDocCard
          key={doc.id}
          item={doc}
          onPress={onPressDoc}
          onEdit={onEditDoc}
          onDelete={onDeleteDoc}
          canEdit={canEdit}
          canDelete={canDelete}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  loadingContainer: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyContainer: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 28,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
    paddingHorizontal: 10,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  emptyActionText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

