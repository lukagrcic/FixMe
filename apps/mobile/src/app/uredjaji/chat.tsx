import { deviceTitle, type UserDevice } from '@fixme/shared';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatView } from '@/components/chat-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { getDevice } from '@/lib/devices';
import { getMaintenance, type MaintenanceItem } from '@/lib/maintenance';

/** Čet pokrenut sa kartice uređaja ("Prijavi kvar") ili iz održavanja ("Kako se ovo radi?"). */
export default function DeviceChatScreen() {
  const { deviceId, taskId, q } = useLocalSearchParams<{ deviceId: string; taskId?: string; q?: string }>();
  const [device, setDevice] = useState<UserDevice | null | undefined>(undefined);
  const [task, setTask] = useState<MaintenanceItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getDevice(deviceId), taskId ? getMaintenance(taskId) : Promise.resolve(null)])
      .then(([d, t]) => {
        setDevice(d);
        setTask(t);
      })
      .catch((e: Error) => setError(e.message));
  }, [deviceId, taskId]);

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
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <ChatView
          device={device}
          maintenanceTask={task ?? undefined}
          initialQuestion={q}
          bottomInset={0}
          emptyTitle="Šta se dešava?"
          emptyText={`Opišite kvar na uređaju „${deviceTitle(device)}“. Marku i model već znam.`}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  error: { color: '#D63B3B' },
});
