import { dueStatus, todayIso } from '@fixme/shared';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { MaintenanceRow, MaintenanceSheet } from '@/components/maintenance-ui';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { listMaintenance, type MaintenanceItem } from '@/lib/maintenance';

type Group = 'late' | 'week' | 'later';

const GROUP_COLORS: Record<Group, string> = { late: '#E5484D', week: '#F76B15', later: '#30A46C' };

const GROUP_SHORT: Record<Group, string> = { late: 'kasni', week: 'ove nedelje', later: 'kasnije' };

const GROUP_TITLES: Record<Group, string> = {
  late: 'Kasni',
  week: 'Danas i ove nedelje',
  later: 'Kasnije',
};

function groupOf(task: MaintenanceItem, today: string): Group {
  const kind = dueStatus(task.nextDue, today).kind;
  if (kind === 'KASNI') return 'late';
  if (kind === 'KASNIJE') return 'later';
  return 'week';
}

/** Sva zakazana održavanja svih uređaja, grupisana po roku. Osvežava se kad se tab otvori. */
export default function MaintenanceScreen() {
  const [tasks, setTasks] = useState<MaintenanceItem[] | null>(null);
  const [openTask, setOpenTask] = useState<MaintenanceItem | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setTasks(await listMaintenance());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Učitavanje nije uspelo.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const today = todayIso();
  const groups: Group[] = ['late', 'week', 'later'];

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
          <ThemedText type="subtitle">Održavanje</ThemedText>
          <ThemedText themeColor="textSecondary">
            Redovno održavanje po preporukama iz uputstva proizvođača. Dodirnite stavku da vidite kako se radi.
          </ThemedText>

          {error && (
            <ThemedText type="small" style={styles.error}>
              {error}
            </ThemedText>
          )}
          {tasks === null && !error && <ActivityIndicator style={styles.loading} />}

          {tasks?.length === 0 && (
            <ThemedView type="backgroundElement" style={styles.empty}>
              <ThemedText type="smallBold">Nema zakazanih održavanja</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Kad dodate veš mašinu, sudomašinu ili frižider, ovde se pojave preporučena održavanja (npr. čišćenje
                filtera) sa rokovima.
              </ThemedText>
              <Button title="+ Dodaj uređaj" onPress={() => router.push('/uredjaji/dodaj')} />
            </ThemedView>
          )}

          {tasks && tasks.length > 0 && (
            <View style={styles.summary}>
              {groups.map((group) => {
                const count = tasks.filter((task) => groupOf(task, today) === group).length;
                const color = GROUP_COLORS[group];
                return (
                  <View key={group} style={[styles.summaryCard, { borderColor: color, backgroundColor: `${color}1F` }]}>
                    <ThemedText type="subtitle" style={[styles.summaryValue, { color }]}>
                      {count}
                    </ThemedText>
                    <ThemedText type="small" style={{ color }}>
                      {GROUP_SHORT[group]}
                    </ThemedText>
                  </View>
                );
              })}
            </View>
          )}

          {tasks &&
            groups.map((group) => {
              const items = tasks.filter((task) => groupOf(task, today) === group);
              if (items.length === 0) return null;
              return (
                <View key={group} style={styles.section}>
                  <View style={styles.groupHeader}>
                    <View style={[styles.groupDot, { backgroundColor: GROUP_COLORS[group] }]} />
                    <ThemedText type="smallBold">
                      {GROUP_TITLES[group]} ({items.length})
                    </ThemedText>
                  </View>
                  {items.map((task) => (
                    <MaintenanceRow key={task.id} task={task} onPress={() => setOpenTask(task)} />
                  ))}
                </View>
              );
            })}
        </ScrollView>
      </SafeAreaView>

      <MaintenanceSheet task={openTask} onClose={() => setOpenTask(null)} onChanged={load} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  content: { padding: Spacing.three, gap: Spacing.four, paddingBottom: BottomTabInset + Spacing.four },
  section: { gap: Spacing.two },
  summary: { flexDirection: 'row', gap: Spacing.two },
  summaryCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
    borderWidth: 1,
  },
  summaryValue: { fontSize: 26, lineHeight: 32 },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  groupDot: { width: 10, height: 10, borderRadius: 5 },
  loading: { marginTop: Spacing.five },
  empty: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  error: { color: '#D63B3B' },
});
