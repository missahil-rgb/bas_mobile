import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand, primaryAlpha } from '../../constants/theme';
import { hapticFeedback } from '../../utils/haptics';
import {
  TallyAccessDenied,
  TallyEmptyState,
  TallyHeaderBar,
} from '../../components/admin/tally-suite';
import { adminGstSuiteService } from '../../components/admin/gst/adminGstSuiteService';

export default function AdminGstPublicSearchScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = hasCapability('view_gst_public_search');

  const [gstin, setGstin] = useState('');
  const [searching, setSearching] = useState(false);
  const [taxpayer, setTaxpayer] = useState<any>(null);

  const handleSearch = async () => {
    const clean = gstin.trim().toUpperCase();
    if (clean.length !== 15) {
      Alert.alert('Invalid GSTIN', 'Please enter a valid 15-character GSTIN.');
      return;
    }
    if (!apiUrl || !token) return;
    hapticFeedback.selection();
    setSearching(true);
    try {
      const res = await adminGstSuiteService.searchGstinPublic(apiUrl, token, clean);
      const data = res?.data?.data || res?.data || res;
      setTaxpayer(data);
    } catch (e: any) {
      Alert.alert('Search Failed', e?.message || 'Unable to fetch taxpayer details.');
    } finally {
      setSearching(false);
    }
  };

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_gst_public_search"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        />
      </SafeAreaView>
    );
  }

  const cardBg = isDark ? '#141414' : '#ffffff';
  const borderColor = isDark ? '#262626' : '#e2e8f0';

  const addrObj = taxpayer?.pradr?.addr;
  const fullAddress = addrObj
    ? [addrObj.bno, addrObj.bnm, addrObj.st, addrObj.loc, addrObj.dst, addrObj.stcd, addrObj.pncd]
        .filter(Boolean)
        .join(', ')
    : taxpayer?.pradr?.adr || 'N/A';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <TallyHeaderBar
        title="GST Public Search"
        compactNavbarOnly
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/settings' as any))}
        companies={[]}
        selectedCompany=""
      />

      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={[styles.searchCard, { backgroundColor: cardBg, borderColor }]}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>ENTER 15-DIGIT GSTIN</Text>
          <View style={styles.searchRow}>
            <TextInput
              value={gstin}
              onChangeText={(v) => setGstin(v.toUpperCase())}
              maxLength={15}
              autoCapitalize="characters"
              placeholder="e.g. 27AAACR5055K1Z7"
              placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
              style={[
                styles.input,
                {
                  color: theme.text,
                  borderColor,
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                },
              ]}
            />
            <TouchableOpacity
              onPress={handleSearch}
              disabled={searching}
              style={styles.searchBtn}
            >
              {searching ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="search" size={16} color="#ffffff" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {taxpayer ? (
          <View style={[styles.resultCard, { backgroundColor: cardBg, borderColor }]}>
            <View style={styles.resTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.gstinBadge}>{taxpayer.gstin || gstin}</Text>
                <Text style={[styles.legalName, { color: theme.text }]}>
                  {taxpayer.tradeNam || taxpayer.lgnm || 'Taxpayer'}
                </Text>
              </View>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor:
                      (taxpayer.sts || '').toLowerCase() === 'active'
                        ? 'rgba(16,185,129,0.16)'
                        : primaryAlpha(0.16),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    {
                      color:
                        (taxpayer.sts || '').toLowerCase() === 'active'
                          ? '#10b981'
                          : Brand.orange,
                    },
                  ]}
                >
                  {taxpayer.sts || 'Unknown'}
                </Text>
              </View>
            </View>

            {[
              { label: 'Legal Name', val: taxpayer.lgnm || 'N/A' },
              { label: 'Trade Name', val: taxpayer.tradeNam || 'N/A' },
              { label: 'Constitution', val: taxpayer.ctb || 'N/A' },
              { label: 'Registration Date', val: taxpayer.rgdt || 'N/A' },
              { label: 'Taxpayer Type', val: taxpayer.dty || 'N/A' },
              { label: 'State Jurisdiction', val: taxpayer.stj || 'N/A' },
              { label: 'Principal Address', val: fullAddress },
            ].map((row) => (
              <View key={row.label} style={[styles.infoRow, { borderTopColor: borderColor }]}>
                <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>{row.label}</Text>
                <Text style={[styles.infoVal, { color: theme.text }]}>{row.val}</Text>
              </View>
            ))}
          </View>
        ) : (
          <TallyEmptyState
            icon="globe"
            title="Search Taxpayer by GSTIN"
            subtitle="Enter any 15-character GSTIN above to view live GST portal registration details."
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 110, gap: 14 },
  searchCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  label: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  searchRow: { flexDirection: 'row', gap: 10 },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '700',
  },
  searchBtn: {
    width: 48,
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  resTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  gstinBadge: { fontSize: 12, fontWeight: '800', color: Brand.orange },
  legalName: { fontSize: 16, fontWeight: '800', marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusText: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  infoRow: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 3,
  },
  infoLabel: { fontSize: 11, fontWeight: '700' },
  infoVal: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
});
