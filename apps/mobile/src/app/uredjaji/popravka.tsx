import { formatSerbianDate, type RepairRecord } from '@fixme/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { chatPath, useStackBase } from '@/lib/nav';
import { deleteRepair, getRepair } from '@/lib/repairs';

function confirmDelete(): Promise<boolean> {
  const message = 'Obrisati ovaj sažetak popravke?';
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(message));
  return new Promise((resolve) =>
    Alert.alert('Brisanje', message, [
      { text: 'Odustani', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Obriši', style: 'destructive', onPress: () => resolve(true) },
    ]),
  );
}

/** Sažetak popravke: šta je bio problem, šta je pomoglo i koraci. Otvara se i iz "Kako se ovo radi?". */
export default function RepairScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const stackBase = useStackBase();
  const [repair, setRepair] = useState<RepairRecord | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getRepair(id)
      .then(setRepair)
      .catch((e: Error) => setError(e.message));
  }, [id]);

  async function remove() {
    if (!repair || !(await confirmDelete())) return;
    try {
      await deleteRepair(repair.id);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Brisanje nije uspelo.');
    }
  }

  if (repair === undefined && !error) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator />
      </ThemedView>
    );
  }
  if (!repair) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText style={styles.error}>{error ?? 'Popravka nije pronađena.'}</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: repair.title }} />
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="subtitle">{repair.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Rešeno {formatSerbianDate(repair.createdAt.slice(0, 10))}
        </ThemedText>

        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText type="smallBold">Problem</ThemedText>
          <ThemedText>{repair.problem}</ThemedText>
          <ThemedText type="smallBold">Šta je pomoglo</ThemedText>
          <ThemedText>{repair.solution}</ThemedText>
        </ThemedView>

        {repair.steps.length > 0 && (
          <View style={styles.section}>
            <ThemedText type="smallBold">Koraci</ThemedText>
            {repair.steps.map((step, i) => (
              <View key={i} style={styles.step}>
                <ThemedText type="smallBold" style={styles.stepNumber}>
                  {i + 1}.
                </ThemedText>
                <ThemedText style={styles.stepText}>{step}</ThemedText>
              </View>
            ))}
          </View>
        )}

        {repair.tools.length > 0 && (
          <View style={styles.section}>
            <ThemedText type="smallBold">Alat i materijal</ThemedText>
            <ThemedText>{repair.tools.join(', ')}</ThemedText>
          </View>
        )}

        {error && <ThemedText style={styles.error}>{error}</ThemedText>}

        <Button
          title="Opet ne radi? Pitaj FixMe"
          variant="secondary"
          onPress={() => {
            // bez automatske poruke: korisnik sam opisuje šta se sada dešava, a AI dobija prethodnu popravku
            if (repair.deviceId) {
              router.push({
                pathname: chatPath(stackBase),
                params: {
                  deviceId: repair.deviceId,
                  ...(repair.maintenanceTaskId ? { taskId: repair.maintenanceTaskId } : {}),
                  repairId: repair.id,
                },
              });
            } else if (repair.catalogId) {
              router.push({ pathname: '/katalog/chat', params: { id: repair.catalogId } });
            } else {
              router.navigate('/');
            }
          }}
        />
        <Button title="Obriši sažetak" variant="danger" onPress={remove} />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  card: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  section: { gap: Spacing.two },
  step: { flexDirection: 'row', gap: Spacing.two },
  stepNumber: { minWidth: 22 },
  stepText: { flex: 1 },
  error: { color: '#D63B3B' },
});
