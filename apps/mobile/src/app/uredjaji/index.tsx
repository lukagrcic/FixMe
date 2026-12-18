import { DEVICE_CATEGORY_LABELS, deviceTitle, dueStatus, todayIso, type UserDevice } from '@fixme/shared';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { CATEGORY_STYLE, DeviceIcon } from '@/components/device-icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WarrantyBadge, WarrantyStepNote } from '@/components/warranty-badge';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { listDevices } from '@/lib/devices';
import { listMaintenance, type MaintenanceItem } from '@/lib/maintenance';

/** Lista uređaja. Održavanja su u posebnom tabu; ovde samo podsetnik ako nešto kasni ili je danas. */
export default function DevicesScreen() {
  const [devices, setDevices] = useState<UserDevice[] | null>(null);
  const [tasks, setTasks] = useState<MaintenanceItem[]>([]);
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

  const today = todayIso();
  const urgent = tasks.filter((t) => ['KASNI', 'DANAS'].includes(dueStatus(t.nextDue, today).kind)).length;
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

          {urgent > 0 && (
            <Pressable onPress={() => router.navigate('/odrzavanje')} style={({ pressed }) => pressed && styles.dimmed}>
              <ThemedView type="backgroundElement" style={styles.banner}>
                <View style={styles.bannerBar} />
                <View style={styles.flex}>
                  <ThemedText type="smallBold">
                    {urgent === 1 ? '1 održavanje čeka' : `${urgent} održavanja čekaju`}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Rok je danas ili je prošao. Pogledajte u tabu „Održavanje“.
                  </ThemedText>
                </View>
                <ThemedText type="smallBold" themeColor="textSecondary">
                  ›
                </ThemedText>
              </ThemedView>
            </Pressable>
          )}

          {devices?.length === 0 && (
            <View style={styles.section}>
              <ThemedText themeColor="textSecondary">
                Dodajte uređaje koje imate kod kuće. FixMe će tada znati marku i model kad prijavite kvar, čuvati račun
                kao dokaz za garanciju i podsećati vas na održavanje i istek garancije.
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
                    <View style={[styles.cardBar, { backgroundColor: CATEGORY_STYLE[item.category].color }]} />
                    <DeviceIcon category={item.category} size={44} />
                    <View style={styles.cardText}>
                      <ThemedText type="smallBold">{deviceTitle(item)}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {[
                          DEVICE_CATEGORY_LABELS[item.category],
                          item.nickname && [item.brand, item.model].filter(Boolean).join(' '),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </ThemedText>
                      <WarrantyBadge device={item} />
                      <WarrantyStepNote device={item} />
                    </View>
                  </ThemedView>
                </Pressable>
              ))}
              <Button title="+ Dodaj uređaj" onPress={addDevice} />
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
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
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    paddingRight: Spacing.three,
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  cardBar: { width: 5, alignSelf: 'stretch', marginVertical: -Spacing.three },
  cardText: { flex: 1, gap: Spacing.two },
  error: { color: '#D63B3B' },
  dimmed: { opacity: 0.6 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  bannerBar: { width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: '#E08A00' },
  flex: { flex: 1 },
});
