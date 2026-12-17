import { formatSerbianDate, todayIso, warrantyStatus, type UserDevice } from '@fixme/shared';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';

const COLORS = {
  VAZI: '#1E9E5A',
  ISTICE_USKORO: '#E08A00',
  ISTEKLA: '#8A8F98',
  NEPOZNATO: '#8A8F98',
} as const;

function label(device: Pick<UserDevice, 'purchaseDate' | 'warrantyMonths'>): string {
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
export function WarrantyBadge({ device }: { device: Pick<UserDevice, 'purchaseDate' | 'warrantyMonths'> }) {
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
