import { deviceTitle, formatSerbianDate, type RepairRecord, type UserDevice } from '@fixme/shared';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { getDevice } from '@/lib/devices';
import { listRepairs } from '@/lib/repairs';

/** Istorija popravki jednog uređaja: sažeci razgovora koje je korisnik označio kao rešene. */
export default function RepairsScreen() {
  const { deviceId } = useLocalSearchParams<{ deviceId: string }>();
  const [device, setDevice] = useState<UserDevice | null>(null);
  const [repairs, setRepairs] = useState<RepairRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getDevice(deviceId), listRepairs(deviceId)])
        .then(([d, r]) => {
          setDevice(d);
          setRepairs(r);
        })
        .catch((e: Error) => setError(e.message));
    }, [deviceId]),
  );

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: 'Moje popravke' }} />
      <ScrollView contentContainerStyle={styles.content}>
        {device && <ThemedText type="subtitle">{deviceTitle(device)}</ThemedText>}
        {error && <ThemedText style={styles.error}>{error}</ThemedText>}
        {repairs === null && !error && <ActivityIndicator />}
        {repairs?.length === 0 && (
          <>
            <ThemedText themeColor="textSecondary">
              Još nema sačuvanih popravki. Kad u četu rešite problem, pritisnite „Problem je rešen“ i ovde će se
              sačuvati kratak sažetak sa koracima koji su pomogli.
            </ThemedText>
            <Button
              title="Prijavi kvar"
              onPress={() => router.push({ pathname: '/uredjaji/chat', params: { deviceId } })}
            />
          </>
        )}
        {repairs?.map((repair) => (
          <Pressable
            key={repair.id}
            onPress={() => router.push({ pathname: '/uredjaji/popravka', params: { id: repair.id } })}
            style={({ pressed }) => pressed && styles.dimmed}>
            <ThemedView type="backgroundElement" style={styles.card}>
              <ThemedText>{repair.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formatSerbianDate(repair.createdAt.slice(0, 10))} · {repair.problem}
              </ThemedText>
            </ThemedView>
          </Pressable>
        ))}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  card: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.one },
  error: { color: '#D63B3B' },
  dimmed: { opacity: 0.6 },
});
