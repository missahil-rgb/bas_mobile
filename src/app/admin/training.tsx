import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { authFetch } from '../../utils/authFetch';
import {
  TallyAccessDenied,
  TallyEmptyState,
  TallyHeaderBar,
  TallyKpiGrid,
  TallySegmentedTabs,
} from '../../components/admin/tally-suite';

type MobileTrainingTab = 'overview' | 'courses' | 'grading' | 'activities';

export default function AdminTrainingMobileScreen() {
  const router = useRouter();
  const { user, apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const roleList = [
    ...(Array.isArray((user as any)?.roles) ? (user as any).roles : []),
    (user as any)?.role,
  ]
    .filter(Boolean)
    .map((r: any) => String(typeof r === 'string' ? r : r?.name || '').toLowerCase());
  const isAdmin = roleList.some((r) =>
    ['admin', 'administrator', 'super admin', 'md'].includes(r)
  );

  const canView =
    isAdmin ||
    hasCapability('view_training_dashboard') ||
    hasCapability('view_training_courses');

  const [tab, setTab] = useState<MobileTrainingTab>('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [kpis, setKpis] = useState<any>({});
  const [courses, setCourses] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);

  const [gradingAttempt, setGradingAttempt] = useState<any | null>(null);
  const [gradeMarks, setGradeMarks] = useState('');
  const [gradeNotes, setGradeNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token || !canView) {
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const base = apiUrl.replace(/\/+$/, '');
      const headers = { Authorization: `Bearer ${token}` };
      try {
        const [ovRes, crsRes, attRes, actRes] = await Promise.allSettled([
          authFetch(`${base}/training/overview`, { headers }).then((r) => r.json()),
          authFetch(`${base}/training/courses`, { headers }).then((r) => r.json()),
          authFetch(`${base}/training/assessments/attempts`, { headers }).then((r) => r.json()),
          authFetch(`${base}/training/recent-activities`, { headers }).then((r) => r.json()),
        ]);
        if (ovRes.status === 'fulfilled') setKpis(ovRes.value?.data?.kpis || {});
        if (crsRes.status === 'fulfilled') setCourses(crsRes.value?.data || []);
        if (attRes.status === 'fulfilled') setAttempts(attRes.value?.data || []);
        if (actRes.status === 'fulfilled') setActivities(actRes.value?.data || []);
      } catch (e) {
        console.warn('Training mobile fetch error:', e);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, canView]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const handlePublishCourse = async (course: any) => {
    if (!apiUrl || !token) return;
    Alert.alert('Publish Course', `Publish "${course.title}" so assigned employees can access it?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Publish',
        onPress: async () => {
          try {
            const base = apiUrl.replace(/\/+$/, '');
            const res = await authFetch(`${base}/training/courses/${course.id}/status`, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ status: 'PUBLISHED' }),
            });
            if (!res.ok) throw new Error('Failed to publish course');
            Alert.alert('Success', 'Course published.');
            loadData(true);
          } catch (e: any) {
            Alert.alert('Error', e?.message || 'Unable to publish course');
          }
        },
      },
    ]);
  };

  const handleSubmitGrade = async () => {
    if (!gradingAttempt || !apiUrl || !token) return;
    const total = Number(gradingAttempt.totalMarks || 0);
    const parsed = Number(gradeMarks);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > total) {
      Alert.alert('Invalid Marks', `Enter marks between 0 and ${total}.`);
      return;
    }
    setSubmitting(true);
    try {
      const base = apiUrl.replace(/\/+$/, '');
      const res = await authFetch(
        `${base}/training/assessments/attempts/${gradingAttempt.id}/evaluate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            obtainedMarks: parsed,
            evaluatorNotes: gradeNotes.trim() || undefined,
          }),
        }
      );
      if (!res.ok) throw new Error('Failed to save evaluation');
      setGradingAttempt(null);
      Alert.alert('Saved', 'Assessment evaluation updated.');
      loadData(true);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Unable to save evaluation');
    } finally {
      setSubmitting(false);
    }
  };

  if (!canView) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <TallyAccessDenied
          capability="view_training_courses"
          onBack={() =>
            router.canGoBack() ? router.back() : router.replace('/admin/settings' as any)
          }
        />
      </SafeAreaView>
    );
  }

  const pendingCount = attempts.filter((a) => a.status === 'SUBMITTED').length;
  const cardBg = isDark ? '#141414' : '#ffffff';
  const borderColor = isDark ? '#262626' : '#e2e8f0';

  const statusColor = (status: string) => {
    if (status === 'PUBLISHED' || status === 'EVALUATED' || status === 'PASSED') return '#10b981';
    if (status === 'SUBMITTED' || status === 'PENDING') return '#f59e0b';
    if (status === 'FAILED' || status === 'REVOKED') return '#ef4444';
    return theme.textSecondary;
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top', 'left', 'right']}
    >
      <TallyHeaderBar
        title="Training & Learning"
        compactNavbarOnly
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace('/admin/settings' as any)
        }
        companies={[]}
        selectedCompany=""
      />

      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        <TallySegmentedTabs
          activeTab={tab}
          onChange={(k) => setTab(k as MobileTrainingTab)}
          tabs={[
            { key: 'overview', label: 'Overview' },
            { key: 'courses', label: `Courses (${courses.length})` },
            { key: 'grading', label: pendingCount > 0 ? `Grading (${pendingCount})` : 'Grading' },
            { key: 'activities', label: 'Activities' },
          ]}
        />

        {loading ? (
          <SkeletonLoader type="list" count={4} />
        ) : tab === 'overview' ? (
          <View style={styles.sectionGap}>
            <TallyKpiGrid
              items={[
                {
                  title: 'Total Courses',
                  value: String(kpis.totalCourses || 0),
                  icon: 'book-open',
                  tone: 'gold',
                },
                {
                  title: 'Published',
                  value: String(kpis.publishedCourses || 0),
                  icon: 'check-circle',
                  tone: 'emerald',
                },
                {
                  title: 'Pending Grades',
                  value: String(pendingCount),
                  icon: 'clipboard',
                  tone: 'blue',
                },
                {
                  title: 'Library Assets',
                  value: String(kpis.totalAssets || 0),
                  icon: 'layers',
                  tone: 'purple',
                },
              ]}
            />
            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
              <Text style={[styles.title, { color: theme.text }]}>
                All-in-One Course Studio
              </Text>
              <Text style={[styles.sub, { color: theme.textSecondary }]}>
                Use the web Admin Portal to build modules, link 9-type quizzes, and issue certificates. Use this mobile workspace to monitor courses, publish drafts, and grade pending submissions.
              </Text>
            </View>
          </View>
        ) : tab === 'courses' ? (
          courses.length === 0 ? (
            <TallyEmptyState
              icon="book-open"
              title="No Courses Found"
              subtitle="Create courses in the web Admin Training workspace to manage them here."
            />
          ) : (
            courses.map((c) => (
              <View
                key={c.id}
                style={[styles.card, { backgroundColor: cardBg, borderColor }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.code}>{c.code}</Text>
                  <View
                    style={[
                      styles.pill,
                      { backgroundColor: `${statusColor(c.status)}1F` },
                    ]}
                  >
                    <Text style={[styles.pillText, { color: statusColor(c.status) }]}>
                      {c.status} · v{c.currentVersion}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.title, { color: theme.text }]}>{c.title}</Text>
                <Text style={[styles.sub, { color: theme.textSecondary }]}>
                  {c.category?.name || 'Uncategorized'} · {c.level} · {c.estimatedMinutes}m
                </Text>
                {c.status !== 'PUBLISHED' && (
                  <TouchableOpacity
                    onPress={() => handlePublishCourse(c)}
                    style={[styles.actionBtn, { backgroundColor: Brand.orange }]}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.actionBtnText}>Publish Course</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))
          )
        ) : tab === 'grading' ? (
          attempts.length === 0 ? (
            <TallyEmptyState
              icon="clipboard"
              title="No Assessment Submissions"
              subtitle="Employee quiz attempts and manual grading items will appear here."
            />
          ) : (
            attempts.map((att) => {
              const isPending = att.status === 'SUBMITTED';
              const badgeLabel = isPending
                ? 'PENDING EVALUATION'
                : att.passed
                  ? 'PASSED'
                  : 'FAILED';
              const badgeTone = statusColor(badgeLabel);
              return (
                <View
                  key={att.id}
                  style={[styles.card, { backgroundColor: cardBg, borderColor }]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={styles.code}>Attempt #{att.attemptNumber}</Text>
                    <View style={[styles.pill, { backgroundColor: `${badgeTone}1F` }]}>
                      <Text style={[styles.pillText, { color: badgeTone }]}>{badgeLabel}</Text>
                    </View>
                  </View>
                  <Text style={[styles.title, { color: theme.text }]}>
                    {att.assessment?.title || 'Assessment'}
                  </Text>
                  <Text style={[styles.sub, { color: theme.textSecondary }]}>
                    Score: {att.obtainedMarks}/{att.totalMarks} ({att.scorePercent}%) ·{' '}
                    {att.submittedAt ? new Date(att.submittedAt).toLocaleDateString() : '—'}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setGradingAttempt(att);
                      setGradeMarks(String(att.obtainedMarks ?? 0));
                      setGradeNotes(att.evaluatorNotes || '');
                    }}
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: isPending
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#f1f5f9',
                      },
                    ]}
                    activeOpacity={0.85}
                  >
                    <Text
                      style={[
                        styles.actionBtnText,
                        { color: isPending ? '#ffffff' : theme.text },
                      ]}
                    >
                      {isPending ? 'Evaluate Submission' : 'Update Grade'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )
        ) : activities.length === 0 ? (
          <TallyEmptyState
            icon="activity"
            title="No Recent Activities"
            subtitle="Training actions and audit events will appear here."
          />
        ) : (
          activities.map((a) => (
            <View
              key={a.id}
              style={[styles.card, { backgroundColor: cardBg, borderColor }]}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.code}>{a.action}</Text>
                <Text style={[styles.status, { color: '#10b981' }]}>{a.result}</Text>
              </View>
              <Text style={[styles.title, { color: theme.text }]}>
                {a.module}: {a.recordName || a.recordId || '-'}
              </Text>
              <Text style={[styles.sub, { color: theme.textSecondary }]}>
                {a.actorName} · {new Date(a.createdAt).toLocaleString()}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      {/* Evaluation Modal */}
      <Modal
        visible={Boolean(gradingAttempt)}
        transparent
        animationType="fade"
        onRequestClose={() => setGradingAttempt(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              Evaluate Assessment
            </Text>
            <Text style={[styles.sub, { color: theme.textSecondary }]}>
              {gradingAttempt?.assessment?.title} · Max Marks:{' '}
              {gradingAttempt?.totalMarks ?? 0}
            </Text>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Obtained Marks
              </Text>
              <TextInput
                value={gradeMarks}
                onChangeText={setGradeMarks}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={theme.textSecondary}
                style={[styles.input, { color: theme.text, borderColor }]}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Evaluator Notes (Optional)
              </Text>
              <TextInput
                value={gradeNotes}
                onChangeText={setGradeNotes}
                multiline
                numberOfLines={3}
                placeholder="Provide feedback for the employee..."
                placeholderTextColor={theme.textSecondary}
                style={[styles.input, styles.textArea, { color: theme.text, borderColor }]}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setGradingAttempt(null)}
                style={[styles.modalBtn, { borderWidth: 1, borderColor }]}
              >
                <Text style={[styles.modalBtnText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSubmitGrade}
                disabled={submitting}
                style={[styles.modalBtn, { backgroundColor: Brand.orange }]}
              >
                <Text style={[styles.modalBtnText, { color: '#ffffff' }]}>
                  {submitting ? 'Saving...' : 'Save Grade'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, paddingBottom: 110, gap: 12 },
  sectionGap: { gap: 12 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontSize: 11, fontWeight: '800', color: Brand.orange },
  status: { fontSize: 11, fontWeight: '700' },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  pillText: { fontSize: 10, fontWeight: '800' },
  title: { fontSize: 14, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '600', lineHeight: 16 },
  actionBtn: {
    marginTop: 6,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  actionBtnText: { fontSize: 12, fontWeight: '800', color: '#ffffff' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  modalTitle: { fontSize: 16, fontWeight: '900' },
  inputGroup: { gap: 5 },
  label: { fontSize: 11, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  textArea: { minHeight: 74, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  modalBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalBtnText: { fontSize: 12.5, fontWeight: '800' },
});
