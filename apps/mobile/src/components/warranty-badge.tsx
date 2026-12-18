import { formatSerbianDate, monthsText, nextWarrantyStep, todayIso, warrantyStatus, type UserDevice } from '@fixme/shared';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';

const COLORS = {
  VAZI: '#1E9E5A',
  ISTICE_USKORO: '#E08A00',
  ISTEKLA: '#8A8F98',
  NEPOZNATO: '#8A8F98',
} as const;

type WarrantyDevice = Pick<UserDevice, 'purchaseDate' | 'warrantyMonths' | 'warrantyExtension'>;

function label(device: WarrantyDevice): string {
  const status = warrantyStatus(device, todayIso());
  switch (status.kind) {
    case 'VAZI':
      return `Garancija do ${formatSerbianDate(status.endDate)}`;
    case 'ISTICE_USKORO':
      return status.daysLeft === 0
        ? 'Garancija ističe danas'
        : `Garancija ističe za ${status.daysLeft} ${status.daysLeft === 1 ? 'dan' : 'dana'}`;
    case 'ISTEKLA':
      return `Garancija istekla ${formatSerbianDate(status.endDate)}`;
    case 'NEPOZNATO':
      return 'Garancija: nema podataka';
  }
}

/** Obojena oznaka stanja garancije (zelena, narandžasta, siva). */
export function WarrantyBadge({ device }: { device: WarrantyDevice }) {
  const kind = warrantyStatus(device, todayIso()).kind;
  const color = COLORS[kind];
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <ThemedText type="small" style={{ color }}>
        {label(device)}
      </ThemedText>
    </View>
  );
}

function dayWord(n: number): string {
  return n === 1 ? 'dan' : 'dana';
}

/** Tekst za sledeći korak produžene garancije, npr. "Registrujte do 31.12.2026. (+3 godine)". */
export function warrantyStepText(device: WarrantyDevice): string | null {
  const step = nextWarrantyStep(device, todayIso());
  if (!step) return null;
  const action = step.kind === 'REGISTRACIJA' ? 'Registrujte uređaj' : 'Odradite servis';
  if (step.missed) {
    return step.kind === 'REGISTRACIJA'
      ? `Rok za registraciju je prošao ${formatSerbianDate(step.deadline)}.`
      : `Rok za servis je prošao ${formatSerbianDate(step.deadline)}.`;
  }
  const when = step.daysLeft === 0 ? 'danas' : `za ${step.daysLeft} ${dayWord(step.daysLeft)}`;
  return `${action} do ${formatSerbianDate(step.deadline)} (${when}) i dobijate još ${monthsText(step.addsMonths)}.`;
}

/** Narandžasta napomena ispod oznake kad treba nešto uraditi za produženu garanciju. */
export function WarrantyStepNote({ device }: { device: WarrantyDevice }) {
  const step = nextWarrantyStep(device, todayIso());
  const text = warrantyStepText(device);
  if (!step || !text) return null;
  return (
    <ThemedText type="small" style={{ color: step.missed ? COLORS.ISTEKLA : COLORS.ISTICE_USKORO }}>
      {step.missed ? text : `⚠ ${text}`}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.two,
    borderWidth: 1,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
