import { deviceTitle, type RepairRecord, type UserDevice } from '@fixme/shared';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatView } from '@/components/chat-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { getDevice } from '@/lib/devices';
import { getMaintenance, type MaintenanceItem } from '@/lib/maintenance';
import { getRepair } from '@/lib/repairs';

/** Skriveni kontekst za AI kad se isti problem vratio ("Opet ne radi?"). */
function repairContext(repair: RepairRecord): string {
  return `[Kontekst: ovaj problem je već rešavan ranije. Problem: ${repair.problem} Tada je pomoglo: ${repair.solution}]`;
}

type Params = { deviceId: string; taskId?: string; q?: string; repairId?: string };

/**
 * Čet pokrenut sa kartice uređaja ("Prijavi kvar"), iz održavanja ("Kako se ovo radi?")
 * ili iz sažetka popravke ("Opet ne radi?", tada korisnik sam opisuje problem).
 */
export default function DeviceChatScreen() {
  const { deviceId, taskId, q, repairId } = useLocalSearchParams<Params>();
  const [device, setDevice] = useState<UserDevice | null | undefined>(undefined);
  const [task, setTask] = useState<MaintenanceItem | null>(null);
  const [repair, setRepair] = useState<RepairRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  // donji sistemski razmak (navigacija telefona); ChatView ga sklanja kad se otvori tastatura
  const insets = useSafeAreaInsets();

  useEffect(() => {
    Promise.all([
      getDevice(deviceId),
      taskId ? getMaintenance(taskId) : Promise.resolve(null),
      repairId ? getRepair(repairId).catch(() => null) : Promise.resolve(null),
    ])
      .then(([d, t, r]) => {
        setDevice(d);
        setTask(t);
        setRepair(r);
      })
      .catch((e: Error) => setError(e.message));
  }, [deviceId, taskId, repairId]);

  if (error || device === null) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText style={styles.error}>{error ?? 'Uređaj nije pronađen.'}</ThemedText>
      </ThemedView>
    );
  }
  if (device === undefined) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: task ? task.title : deviceTitle(device) }} />
      <View style={styles.safeArea}>
        <ChatView
          device={device}
          maintenanceTask={task ?? undefined}
          initialQuestion={q}
          context={repair ? repairContext(repair) : undefined}
          bottomInset={insets.bottom}
          emptyTitle={repair ? 'Šta se sada dešava?' : 'Šta se dešava?'}
          emptyText={
            repair
              ? `Opišite svojim rečima šta se sada dešava. Znam da je prošli put pomoglo: ${repair.solution}`
              : `Opišite kvar na uređaju „${deviceTitle(device)}“. Marku i model već znam.`
          }
        />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  error: { color: '#D63B3B' },
});
