import { DEVICE_CATEGORY_LABELS, deviceTitle, type UserDevice } from '@fixme/shared';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { MaintenanceRow, MaintenanceSheet } from '@/components/maintenance-ui';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WarrantyBadge } from '@/components/warranty-badge';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { listDevices } from '@/lib/devices';
import { listMaintenance, type MaintenanceItem } from '@/lib/maintenance';

/** Koliko održavanja se vidi pre "Prikaži sva". */
const MAINTENANCE_PREVIEW = 4;

/** Održavanja (najbliži rok gore) i lista uređaja. Osvežava se svaki put kad se tab otvori. */
export default function DevicesScreen() {
  const [devices, setDevices] = useState<UserDevice[] | null>(null);
  const [tasks, setTasks] = useState<MaintenanceItem[]>([]);
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [openTask, setOpenTask] = useState<MaintenanceItem | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [deviceList, taskList] = await Promise.all([listDevices(), listMaintenance().catch(() => [])]);
      setDevices(deviceList);
      setTasks(taskList);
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

  const visibleTasks = showAllTasks ? tasks : tasks.slice(0, MAINTENANCE_PREVIEW);
  const addDevice = () => router.push('/uredjaji/dodaj');

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
          <ThemedText type="subtitle">Moji uređaji</ThemedText>
          {error && (
            <ThemedText type="small" style={styles.error}>
              {error}
            </ThemedText>
          )}

          {devices === null && !error && <ActivityIndicator style={styles.loading} />}

          {tasks.length > 0 && (
            <View style={styles.section}>
              <ThemedText type="smallBold">Sledeće održavanje</ThemedText>
              {visibleTasks.map((task) => (
                <MaintenanceRow key={task.id} task={task} onPress={() => setOpenTask(task)} />
              ))}
              {tasks.length > MAINTENANCE_PREVIEW && (
                <Pressable onPress={() => setShowAllTasks(!showAllTasks)}>
                  <ThemedText type="linkPrimary">
                    {showAllTasks ? 'Prikaži manje' : `Prikaži sva (${tasks.length})`}
                  </ThemedText>
                </Pressable>
              )}
            </View>
          )}

          {devices?.length === 0 && (
            <View style={styles.section}>
              <ThemedText themeColor="textSecondary">
                Dodajte uređaje koje imate kod kuće. FixMe će tada znati marku i model kad prijavite kvar, čuvati
                račun kao dokaz za garanciju i podsećati vas na održavanje i istek garancije.
              </ThemedText>
              <Button title="+ Dodaj prvi uređaj" onPress={addDevice} />
            </View>
          )}

          {devices && devices.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <ThemedText type="smallBold">Uređaji</ThemedText>
              </View>
              {devices.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => router.push({ pathname: '/uredjaji/[id]', params: { id: item.id } })}
                  style={({ pressed }) => pressed && styles.dimmed}>
                  <ThemedView type="backgroundElement" style={styles.card}>
                    <ThemedText>{deviceTitle(item)}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {[
                        DEVICE_CATEGORY_LABELS[item.category],
                        item.nickname && [item.brand, item.model].filter(Boolean).join(' '),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </ThemedText>
                    <WarrantyBadge device={item} />
                  </ThemedView>
                </Pressable>
              ))}
              <Button title="+ Dodaj uređaj" onPress={addDevice} />
            </View>
          )}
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
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  loading: { marginTop: Spacing.five },
  card: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  error: { color: '#D63B3B' },
  dimmed: { opacity: 0.6 },
});
