// Breadcrumb: bas_mobile/src/components/staff/clientDelegation/ClientTemplateCard.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { ConsumerSheet } from '../../../services/consumerDelegationService';

interface ClientTemplateCardProps {
  sheet: ConsumerSheet;
  onUseTemplate: (sheet: ConsumerSheet) => void;
  onViewFields: (sheet: ConsumerSheet) => void;
  onDeleteSheet: (sheetId: string) => void;
}

export const ClientTemplateCard: React.FC<ClientTemplateCardProps> = ({
  sheet,
  onUseTemplate,
  onViewFields,
  onDeleteSheet,
}) => {
  const { theme, isDark } = useTheme();

  const fieldCount = Array.isArray(sheet.fields) ? sheet.fields.length : 0;
  const clientCount = Array.isArray(sheet.allowedConsumers) ? sheet.allowedConsumers.length : 0;

  const confirmDelete = () => {
    Alert.alert(
      'Delete Template',
      `Are you sure you want to delete template "${sheet.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => onDeleteSheet(sheet.id) },
      ]
    );
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: theme.cardBorder,
        },
      ]}
    >
      {/* Header: Title & Field Count Badge */}
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Feather name="layers" size={18} color={Brand.orange} />
        </View>

        <View style={styles.titleCol}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
            {sheet.name}
          </Text>
          <Text style={[styles.fieldCountText, { color: theme.textMuted }]}>
            {fieldCount} custom {fieldCount === 1 ? 'field' : 'fields'} configured
          </Text>
        </View>

        <TouchableOpacity
          onPress={confirmDelete}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.deleteBtn}
        >
          <Feather name="trash-2" size={16} color={theme.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Description */}
      {sheet.description ? (
        <Text style={[styles.description, { color: theme.textSecondary }]} numberOfLines={2}>
          {sheet.description}
        </Text>
      ) : null}

      {/* Allowed Clients Pill */}
      <View style={styles.clientScopeRow}>
        <Feather name="users" size={13} color={theme.textMuted} style={{ marginRight: 6 }} />
        <Text style={[styles.clientScopeText, { color: theme.textSecondary }]}>
          {clientCount > 0
            ? `${clientCount} assigned client${clientCount > 1 ? 's' : ''}`
            : 'Available to all clients'}
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[styles.viewFieldsBtn, { borderColor: theme.border }]}
          activeOpacity={0.7}
          onPress={() => onViewFields(sheet)}
        >
          <Feather name="list" size={14} color={theme.textSecondary} style={{ marginRight: 6 }} />
          <Text style={[styles.viewFieldsText, { color: theme.textSecondary }]}>View Fields</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.useTemplateBtn}
          activeOpacity={0.85}
          onPress={() => onUseTemplate(sheet)}
        >
          <Feather name="plus" size={14} color="#ffffff" style={{ marginRight: 6 }} />
          <Text style={styles.useTemplateText}>Allocate Task</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: primaryAlpha(0.12),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  titleCol: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  fieldCountText: {
    fontSize: 12,
    marginTop: 2,
  },
  deleteBtn: {
    padding: 4,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 10,
  },
  clientScopeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  clientScopeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(150,150,150,0.15)',
  },
  viewFieldsBtn: {
    flex: 1,
    height: 38,
    borderWidth: 1,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewFieldsText: {
    fontSize: 12,
    fontWeight: '600',
  },
  useTemplateBtn: {
    flex: 1.2,
    height: 38,
    backgroundColor: Brand.orange,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  useTemplateText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});

