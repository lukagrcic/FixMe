import { DeviceCategorySchema, type DeviceInput, type UserDevice } from '@fixme/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { DeviceForm, type ReceiptChange } from '@/components/device-form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { createDevice, getDevice, setReceiptPath, updateDevice } from '@/lib/devices';
import { KeyboardScroll } from '@/lib/keyboard';
import { createTasksForDevice } from '@/lib/maintenance';
import { removePhotos, uploadReceipt } from '@/lib/storage';

type Params = {
  id?: string;
  scanned?: string;
  category?: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
};

/** Polja koja je skeniranje popunilo (prazni stringovi = nije pročitano). */
function prefillFromScan(params: Params): Partial<UserDevice> | undefined {
  if (params.scanned !== '1') return undefined;
  const category = DeviceCategorySchema.safeParse(params.category);
  return {
    category: category.success ? category.data : undefined,
    brand: params.brand || undefined,
    model: params.model || undefined,
    serialNumber: params.serialNumber || undefined,
  };
}

/** Upload novog računa ili brisanje starog, posle čuvanja uređaja (treba nam ID uređaja za putanju). */
async function applyReceipt(device: UserDevice, change: ReceiptChange): Promise<void> {
  if (change.kind === 'keep') return;
  const newPath = change.kind === 'new' ? await uploadReceipt(device.id, change.image.base64) : null;
  await setReceiptPath(device.id, newPath);
  await removePhotos([device.receiptPhotoPath]).catch(() => undefined);
}

/** Novi uređaj (ručno ili posle skeniranja) ili izmena postojećeg (?id=...). */
export default function DeviceFormScreen() {
  const params = useLocalSearchParams<Params>();
  const { id } = params;
  const [device, setDevice] = useState<UserDevice | null | undefined>(id ? undefined : null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const prefill = prefillFromScan(params);

  useEffect(() => {
    if (!id) return;
    getDevice(id)
      .then(setDevice)
      .catch((e: Error) => setLoadError(e.message));
  }, [id]);

  async function save(input: DeviceInput, receipt: ReceiptChange): Promise<string | null> {
    try {
      if (device) {
        const updated = await updateDevice(device.id, input);
        await applyReceipt(device, receipt);
        // Druga vrsta ili marka = druga preporučena održavanja
        if (updated.category !== device.category || updated.brand !== device.brand) {
          await createTasksForDevice(updated).catch(() => undefined);
        }
        router.back();
      } else {
        const created = await createDevice(input);
        await applyReceipt(created, receipt);
        // Održavanja iz uputstva; uređaj ostaje sačuvan i ako backend nije dostupan
        await createTasksForDevice(created).catch(() => undefined);
        router.dismissAll();
        router.push({ pathname: '/uredjaji/[id]', params: { id: created.id } });
      }
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : 'Čuvanje nije uspelo.';
    }
  }

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: id ? 'Izmena uređaja' : 'Novi uređaj' }} />
      <KeyboardScroll contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {prefill && (
          <ThemedView type="backgroundElement" style={styles.banner}>
            <ThemedText type="smallBold">Podaci sa nalepnice su upisani</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Proverite da li su tačni, pa dopunite ostalo (datum kupovine, garancija, račun).
            </ThemedText>
          </ThemedView>
        )}
        {loadError ? (
          <ThemedText style={styles.error}>{loadError}</ThemedText>
        ) : device === undefined ? (
          <ActivityIndicator />
        ) : (
          <DeviceForm
            initial={device ?? prefill}
            submitLabel={id ? 'Sačuvaj izmene' : 'Dodaj uređaj'}
            onSubmit={save}
          />
        )}
      </KeyboardScroll>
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
  banner: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.one },
  error: { color: '#D63B3B' },
});
