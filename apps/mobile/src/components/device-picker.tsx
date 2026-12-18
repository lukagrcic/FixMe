import { DEVICE_CATEGORY_LABELS, deviceTitle, type UserDevice } from '@fixme/shared';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { listDevices } from '@/lib/devices';

import { Button } from './button';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

interface DevicePickerProps {
  visible: boolean;
  onPick: (device: UserDevice) => void;
  onClose: () => void;
  /** Ako je zadato, nudi se i "Sačuvaj bez uređaja" (popravka se ipak pamti u "Sve moje popravke"). */
  onNoDevice?: () => void;
}

/** "Za koji uređaj je ova popravka?" kad je problem rešen u čet-u koji nije pokrenut sa kartice uređaja. */
export function DevicePicker({ visible, onPick, onClose, onNoDevice }: DevicePickerProps) {
  const [devices, setDevices] = useState<UserDevice[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setDevices(null);
    listDevices()
      .then(setDevices)
      .catch((e: Error) => setError(e.message));
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <ThemedView style={styles.sheet}>
        <ThemedText type="smallBold">Za koji uređaj da sačuvam popravku?</ThemedText>
        {error && <ThemedText style={styles.error}>{error}</ThemedText>}
        {devices === null && !error && <ActivityIndicator />}
        {devices?.length === 0 && (
          <View style={styles.list}>
            <ThemedText themeColor="textSecondary">
              {onNoDevice
                ? 'Još nemate dodate uređaje. Popravku možete sačuvati i bez uređaja.'
                : 'Još nemate dodate uređaje. Dodajte uređaj, pa ćete ovde moći da sačuvate popravku.'}
            </ThemedText>
            <Button
              title="Dodaj uređaj"
              variant={onNoDevice ? 'secondary' : 'primary'}
              onPress={() => {
                onClose();
                router.push('/uredjaji/dodaj');
              }}
            />
          </View>
        )}
        <ScrollView contentContainerStyle={styles.list}>
          {devices?.map((device) => (
            <Pressable key={device.id} onPress={() => onPick(device)} style={({ pressed }) => pressed && styles.dimmed}>
              <ThemedView type="backgroundElement" style={styles.item}>
                <ThemedText>{deviceTitle(device)}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {DEVICE_CATEGORY_LABELS[device.category]}
                </ThemedText>
              </ThemedView>
            </Pressable>
          ))}
        </ScrollView>
        {onNoDevice && <Button title="Sačuvaj bez uređaja" onPress={onNoDevice} />}
        <Button title="Odustani" variant="secondary" onPress={onClose} />
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    maxHeight: '70%',
    padding: Spacing.four,
    gap: Spacing.three,
    borderTopLeftRadius: Spacing.four,
    borderTopRightRadius: Spacing.four,
  },
  list: { gap: Spacing.two },
  item: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.half },
  error: { color: '#D63B3B' },
  dimmed: { opacity: 0.6 },
});
