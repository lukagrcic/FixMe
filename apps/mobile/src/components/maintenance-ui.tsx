import { deviceTitle, dueStatus, formatSerbianDate, todayIso, type DueStatus } from '@fixme/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { markMaintenanceDone, type MaintenanceItem } from '@/lib/maintenance';
import { findRepairForTask } from '@/lib/repairs';

import { Button } from './button';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

const STATUS_COLORS: Record<DueStatus['kind'], string> = {
  KASNI: '#D63B3B',
  DANAS: '#E08A00',
  USKORO: '#E08A00',
  KASNIJE: '#8A8F98',
};

function dayWord(n: number): string {
  return n === 1 ? 'dan' : 'dana';
}

export function dueText(nextDue: string): string {
  const status = dueStatus(nextDue, todayIso());
  switch (status.kind) {
    case 'KASNI':
      return `Kasni ${status.days} ${dayWord(status.days)}`;
    case 'DANAS':
      return 'Danas';
    case 'USKORO':
      return `Za ${status.days} ${dayWord(status.days)}`;
    case 'KASNIJE':
      return formatSerbianDate(nextDue);
  }
}

/** Jedan red u listi održavanja: šta, za koji uređaj i kada. */
export function MaintenanceRow({
  task,
  showDevice = true,
  onPress,
}: {
  task: MaintenanceItem;
  showDevice?: boolean;
  onPress: () => void;
}) {
  const color = STATUS_COLORS[dueStatus(task.nextDue, todayIso()).kind];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && styles.dimmed}>
      <ThemedView type="backgroundElement" style={styles.row}>
        <View style={[styles.bar, { backgroundColor: color }]} />
        <View style={styles.rowText}>
          <ThemedText>{task.title}</ThemedText>
          {showDevice && (
            <ThemedText type="small" themeColor="textSecondary">
              {deviceTitle(task.device)}
            </ThemedText>
          )}
        </View>
        <ThemedText type="smallBold" style={{ color }}>
          {dueText(task.nextDue)}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

/**
 * Prozor za održavanje: "Kako se ovo radi?" otvara prethodni sažetak (ako postoji) ili čet,
 * a "Označi kao odrađeno" pomera sledeći rok za interval.
 */
export function MaintenanceSheet({
  task,
  onClose,
  onChanged,
}: {
  task: MaintenanceItem | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState<'how' | 'done' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [doneUntil, setDoneUntil] = useState<string | null>(null);

  function close() {
    setError(null);
    setDoneUntil(null);
    onClose();
  }

  async function howTo() {
    if (!task) return;
    setBusy('how');
    setError(null);
    try {
      const previous = await findRepairForTask(task);
      close();
      if (previous) {
        router.push({ pathname: '/uredjaji/popravka', params: { id: previous.id } });
      } else {
        router.push({
          pathname: '/uredjaji/chat',
          params: { deviceId: task.deviceId, taskId: task.id, q: `Kako da uradim: ${task.title}?` },
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Nešto nije u redu.');
    } finally {
      setBusy(null);
    }
  }

  async function done() {
    if (!task) return;
    setBusy('done');
    setError(null);
    try {
      setDoneUntil(await markMaintenanceDone(task));
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Čuvanje nije uspelo.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <Modal visible={task !== null} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} />
      {task && (
        <ThemedView style={styles.sheet}>
          <ScrollView contentContainerStyle={styles.sheetContent}>
            <ThemedText type="smallBold" style={styles.sheetTitle}>
              {task.title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {deviceTitle(task.device)} · na svakih {task.intervalDays} dana
            </ThemedText>
            <ThemedText type="small">
              Sledeći rok: {formatSerbianDate(task.nextDue)} ({dueText(task.nextDue).toLowerCase()})
              {task.lastDone ? `\nPoslednji put odrađeno: ${formatSerbianDate(task.lastDone)}` : ''}
            </ThemedText>

            {doneUntil ? (
              <ThemedView type="backgroundElement" style={styles.doneCard}>
                <ThemedText type="smallBold">Odrađeno ✓</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Sledeći put vas podsećamo {formatSerbianDate(doneUntil)}.
                </ThemedText>
              </ThemedView>
            ) : (
              <>
                <Button title="Kako se ovo radi?" variant="secondary" onPress={howTo} busy={busy === 'how'} />
                <Button title="Označi kao odrađeno" variant="success" onPress={done} busy={busy === 'done'} />
              </>
            )}
            {error && (
              <ThemedText type="small" style={styles.error}>
                {error}
              </ThemedText>
            )}
            <Button title="Zatvori" variant="secondary" onPress={close} />
          </ScrollView>
        </ThemedView>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  bar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  rowText: { flex: 1, gap: Spacing.half },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '75%', borderTopLeftRadius: Spacing.four, borderTopRightRadius: Spacing.four },
  sheetContent: { padding: Spacing.four, gap: Spacing.three },
  sheetTitle: { fontSize: 20, lineHeight: 26 },
  doneCard: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.one },
  error: { color: '#D63B3B' },
  dimmed: { opacity: 0.6 },
});
