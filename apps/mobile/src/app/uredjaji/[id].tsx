import {
  DEVICE_CATEGORY_LABELS,
  deviceTitle,
  formatSerbianDate,
  maxWarrantyMonths,
  monthsText,
  nextWarrantyStep,
  todayIso,
  type UserDevice,
} from '@fixme/shared';
import { Image } from 'expo-image';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { MaintenanceRow, MaintenanceSheet } from '@/components/maintenance-ui';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WarrantyBadge, warrantyStepText } from '@/components/warranty-badge';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { deleteDevice, getDevice, markWarrantyStepDone } from '@/lib/devices';
import { createTasksForDevice, listMaintenance, type MaintenanceItem } from '@/lib/maintenance';
import { photoUrl } from '@/lib/storage';

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.row}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText>{value ?? '—'}</ThemedText>
    </View>
  );
}

/** Opis produžene garancije za karticu uređaja. */
function extensionText(device: UserDevice): string | undefined {
  const ext = device.warrantyExtension;
  if (!ext || device.warrantyMonths === undefined) return undefined;
  const max = monthsText(maxWarrantyMonths(device.warrantyMonths, ext));
  if (ext.kind === 'REGISTRACIJA') {
    return `${ext.done > 0 ? 'Registrovano' : 'Uz registraciju'}: +${monthsText(ext.extraMonths)} (ukupno ${max})`;
  }
  return `Uz servis: +${monthsText(ext.extraMonths)} po servisu, najviše ${max} (odrađeno servisa: ${ext.done})`;
}

/** Pitanje pre brisanja. Na webu Alert sa dugmićima ne radi, pa se koristi confirm. */
function confirmDelete(title: string): Promise<boolean> {
  const message = `Obrisati „${title}“? Brišu se i račun, održavanja i sačuvane popravke. Ovo ne može da se vrati.`;
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(message));
  return new Promise((resolve) =>
    Alert.alert('Brisanje uređaja', message, [
      { text: 'Odustani', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Obriši', style: 'destructive', onPress: () => resolve(true) },
    ]),
  );
}

export default function DeviceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [device, setDevice] = useState<UserDevice | null | undefined>(undefined);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [tasks, setTasks] = useState<MaintenanceItem[] | null>(null);
  const [openTask, setOpenTask] = useState<MaintenanceItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [tasksInfo, setTasksInfo] = useState<string | null>(null);
  const [savingStep, setSavingStep] = useState(false);

  const load = useCallback(async () => {
    try {
      const loaded = await getDevice(id);
      setDevice(loaded);
      setReceiptUrl(loaded?.receiptPhotoPath ? await photoUrl(loaded.receiptPhotoPath) : null);
      setTasks(await listMaintenance(id).catch(() => []));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Učitavanje nije uspelo.');
    }
  }, [id]);

  // Ponovo učitava posle povratka sa izmene, čet-a ili popravki
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function loadRecommended() {
    if (!device) return;
    setLoadingTasks(true);
    setTasksInfo(null);
    try {
      const count = await createTasksForDevice(device);
      if (count === 0) setTasksInfo('Za ovaj uređaj još nemamo preporučena redovna održavanja iz uputstva.');
      await load();
    } catch (e) {
      setTasksInfo(e instanceof Error ? e.message : 'Učitavanje preporuka nije uspelo.');
    } finally {
      setLoadingTasks(false);
    }
  }

  async function warrantyStepDone() {
    if (!device) return;
    setSavingStep(true);
    try {
      const warrantyExtension = await markWarrantyStepDone(device);
      setDevice({ ...device, warrantyExtension });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Čuvanje nije uspelo.');
    } finally {
      setSavingStep(false);
    }
  }

  async function remove() {
    if (!device || !(await confirmDelete(deviceTitle(device)))) return;
    setDeleting(true);
    try {
      await deleteDevice(device);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Brisanje nije uspelo.');
      setDeleting(false);
    }
  }

  if (error && !device) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText style={styles.error}>{error}</ThemedText>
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
  if (device === null) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText>Uređaj nije pronađen.</ThemedText>
      </ThemedView>
    );
  }

  const step = nextWarrantyStep(device, todayIso());

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: deviceTitle(device) }} />
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="subtitle">{deviceTitle(device)}</ThemedText>
        <WarrantyBadge device={device} />

        {step && (
          <ThemedView type="backgroundElement" style={[styles.card, styles.stepCard, step.missed && styles.stepMissed]}>
            <ThemedText type="smallBold">Produžena garancija</ThemedText>
            <ThemedText type="small">{warrantyStepText(device)}</ThemedText>
            {device.warrantyExtension?.where && (
              <ThemedText type="small" themeColor="textSecondary">
                Gde: {device.warrantyExtension.where}
              </ThemedText>
            )}
            {!step.missed && (
              <Button
                title={step.kind === 'REGISTRACIJA' ? '✓ Registrovao sam uređaj' : '✓ Servis je odrađen'}
                variant="success"
                onPress={warrantyStepDone}
                busy={savingStep}
              />
            )}
          </ThemedView>
        )}

        <Button
          title="Prijavi kvar"
          onPress={() => router.push({ pathname: '/uredjaji/chat', params: { deviceId: device.id } })}
        />

        <ThemedView type="backgroundElement" style={styles.card}>
          <Row label="Vrsta" value={DEVICE_CATEGORY_LABELS[device.category]} />
          <Row label="Marka" value={device.brand} />
          <Row label="Model" value={device.model} />
          <Row label="Serijski broj" value={device.serialNumber} />
          <Row label="Datum kupovine" value={device.purchaseDate && formatSerbianDate(device.purchaseDate)} />
          <Row
            label="Garancija"
            value={device.warrantyMonths === undefined ? undefined : monthsText(device.warrantyMonths)}
          />
          {device.warrantyExtension && <Row label="Produžena garancija" value={extensionText(device)} />}
        </ThemedView>

        <View style={styles.section}>
          <ThemedText type="smallBold">Račun</ThemedText>
          {receiptUrl ? (
            <Image source={{ uri: receiptUrl }} style={styles.receipt} contentFit="contain" />
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              Nije sačuvan. Dodajte ga preko „Izmeni uređaj“.
            </ThemedText>
          )}
        </View>

        <View style={styles.section}>
          <ThemedText type="smallBold">Održavanje</ThemedText>
          {tasks === null ? (
            <ActivityIndicator />
          ) : tasks.length > 0 ? (
            tasks.map((task) => (
              <MaintenanceRow key={task.id} task={task} showDevice={false} onPress={() => setOpenTask(task)} />
            ))
          ) : (
            <>
              <ThemedText type="small" themeColor="textSecondary">
                {tasksInfo ?? 'Nema zakazanih održavanja.'}
              </ThemedText>
              {!tasksInfo && (
                <Button
                  title="Učitaj preporuke iz uputstva"
                  variant="secondary"
                  onPress={loadRecommended}
                  busy={loadingTasks}
                />
              )}
            </>
          )}
        </View>

        {error && (
          <ThemedText type="small" style={styles.error}>
            {error}
          </ThemedText>
        )}

        <View style={styles.actions}>
          <Button
            title="Moje popravke"
            variant="secondary"
            onPress={() => router.push({ pathname: '/uredjaji/popravke', params: { deviceId: device.id } })}
          />
          <Button
            title="Izmeni uređaj"
            variant="secondary"
            onPress={() => router.push({ pathname: '/uredjaji/forma', params: { id: device.id } })}
          />
          <Button title={deleting ? 'Brišem…' : 'Obriši uređaj'} variant="danger" onPress={remove} busy={deleting} />
        </View>
      </ScrollView>

      <MaintenanceSheet task={openTask} onClose={() => setOpenTask(null)} onChanged={load} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  content: {
    padding: Spacing.three,
    gap: Spacing.four,
    paddingBottom: Spacing.six,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  card: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.three },
  row: { gap: Spacing.half },
  section: { gap: Spacing.two },
  receipt: { width: '100%', height: 320, borderRadius: Spacing.three, backgroundColor: '#00000010' },
  actions: { gap: Spacing.two },
  stepCard: { gap: Spacing.two, borderLeftWidth: 4, borderLeftColor: '#E08A00' },
  stepMissed: { borderLeftColor: '#8A8F98' },
  error: { color: '#D63B3B' },
});
