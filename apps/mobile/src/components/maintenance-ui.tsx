import { deviceTitle, dueLabel, dueStatus, formatSerbianDate, todayIso, type DueStatus } from '@fixme/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { markMaintenanceDone, type MaintenanceItem } from '@/lib/maintenance';
import { chatPath, repairPath, useStackBase } from '@/lib/nav';
import { findRepairForTask } from '@/lib/repairs';

import { Button } from './button';
import { CATEGORY_STYLE, DeviceIcon } from './device-icon';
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

/** Tačke na skali boja: što je rok bliži, to crvenije (dani do roka -> boja). */
const DUE_COLOR_STOPS: [number, [number, number, number]][] = [
  [0, [229, 72, 77]], // crvena
  [3, [247, 107, 21]], // narandžasta
  [7, [233, 176, 0]], // žuta
  [14, [140, 182, 52]], // žuto-zelena
  [30, [48, 164, 108]], // zelena
];

/** Boja oznake roka: zelena kad je daleko, preko žute i narandžaste do crvene kad je blizu. */
export function dueColor(days: number): string {
  if (days <= 0) return '#E5484D';
  for (let i = 1; i < DUE_COLOR_STOPS.length; i++) {
    const [d1, c1] = DUE_COLOR_STOPS[i];
    if (days <= d1) {
      const [d0, c0] = DUE_COLOR_STOPS[i - 1];
      const t = (days - d0) / (d1 - d0);
      const [r, g, b] = c0.map((v, k) => Math.round(v + (c1[k] - v) * t));
      return `rgb(${r}, ${g}, ${b})`;
    }
  }
  return 'rgb(48, 164, 108)';
}

/** Oznaka roka: gore koliko je ostalo ("Za 4 dana", "> 1 ned."), dole datum. Uvek iste širine. */
export function DueBadge({ nextDue }: { nextDue: string }) {
  const { label, days } = dueLabel(nextDue, todayIso());
  const late = days < 0;
  const color = dueColor(days);
  return (
    <View
      style={[
        styles.badge,
        late ? { backgroundColor: STATUS_COLORS.KASNI, borderColor: STATUS_COLORS.KASNI } : { borderColor: color },
      ]}>
      <View style={[styles.badgeTop, { backgroundColor: late ? 'rgba(0,0,0,0.18)' : color }]}>
        <ThemedText type="smallBold" style={styles.badgeLabel} numberOfLines={1}>
          {late ? `⚠ ${label}` : label}
        </ThemedText>
      </View>
      <ThemedText type="small" style={[styles.badgeDate, late ? styles.lateText : { color }]} numberOfLines={1}>
        {formatSerbianDate(nextDue)}
      </ThemedText>
    </View>
  );
}

/** Jedan red u listi održavanja: uređaj (sličica i boja trake), šta treba uraditi i oznaka roka. */
export function MaintenanceRow({
  task,
  showDevice = true,
  onPress,
}: {
  task: MaintenanceItem;
  showDevice?: boolean;
  onPress: () => void;
}) {
  const late = dueStatus(task.nextDue, todayIso()).kind === 'KASNI';
  const { color } = CATEGORY_STYLE[task.device.category];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && styles.dimmed}>
      <ThemedView type="backgroundElement" style={[styles.row, late && styles.rowLate]}>
        <View style={[styles.bar, { backgroundColor: color }]} />
        <DeviceIcon category={task.device.category} />
        <View style={styles.rowText}>
          <ThemedText type="smallBold">{task.title}</ThemedText>
          {showDevice && (
            <ThemedText type="small" style={{ color }} numberOfLines={1}>
              {deviceTitle(task.device)}
            </ThemedText>
          )}
          {late && (
            <ThemedText type="small" style={styles.lateHint}>
              Rok je prošao, uradite što pre
            </ThemedText>
          )}
        </View>
        <DueBadge nextDue={task.nextDue} />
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
  const stackBase = useStackBase();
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
        router.push({ pathname: repairPath(stackBase), params: { id: previous.id } });
      } else {
        router.push({
          pathname: chatPath(stackBase),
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
    paddingVertical: Spacing.three,
    paddingRight: Spacing.three,
    borderRadius: Spacing.three,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  rowLate: { borderColor: '#D63B3B', backgroundColor: 'rgba(214,59,59,0.10)' },
  // traka u boji uređaja, uz levu ivicu kartice
  bar: {
    width: 5,
    alignSelf: 'stretch',
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    marginVertical: -Spacing.three,
  },
  rowText: { flex: 1, gap: Spacing.half },
  lateHint: { color: '#D63B3B' },
  badge: { width: 92, borderRadius: Spacing.two, borderWidth: 1, overflow: 'hidden', alignItems: 'stretch' },
  badgeTop: { paddingVertical: Spacing.one, alignItems: 'center' },
  badgeLabel: { color: '#ffffff', fontSize: 13, lineHeight: 18 },
  badgeDate: { textAlign: 'center', fontSize: 12, lineHeight: 18, paddingVertical: 2 },
  lateText: { color: '#ffffff' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '75%', borderTopLeftRadius: Spacing.four, borderTopRightRadius: Spacing.four },
  sheetContent: { padding: Spacing.four, gap: Spacing.three },
  sheetTitle: { fontSize: 20, lineHeight: 26 },
  doneCard: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.one },
  error: { color: '#D63B3B' },
  dimmed: { opacity: 0.6 },
});
