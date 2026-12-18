import { CATALOG_CATEGORIES, deviceTitle, findCatalogRepair, formatSerbianDate } from '@fixme/shared';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { CATEGORY_STYLE, DeviceIcon } from '@/components/device-icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { listAllRepairs, type RepairWithDevice } from '@/lib/repairs';

/** Sličica, boja i opis porekla popravke: uređaj, katalog ili ništa od toga. */
function origin(repair: RepairWithDevice): { icon: ReactNode; color: string; text: string } {
  if (repair.device) {
    return {
      icon: <DeviceIcon category={repair.device.category} />,
      color: CATEGORY_STYLE[repair.device.category].color,
      text: deviceTitle(repair.device),
    };
  }
  const catalog = repair.catalogId ? findCatalogRepair(repair.catalogId) : undefined;
  const category = catalog ? CATALOG_CATEGORIES[catalog.category] : undefined;
  const color = category?.color ?? '#8A8F98';
  return {
    icon: (
      <View style={[styles.icon, { backgroundColor: `${color}26`, borderColor: `${color}66` }]}>
        <ThemedText style={styles.iconText}>{category?.icon ?? '🛠️'}</ThemedText>
      </View>
    ),
    color,
    text: catalog ? `Katalog · ${category?.name}` : 'Bez uređaja',
  };
}

/** Sve popravke koje je korisnik uradio, sa sažetkom: uz uređaje, iz kataloga i iz četa. */
export default function AllRepairsScreen() {
  const [repairs, setRepairs] = useState<RepairWithDevice[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      listAllRepairs()
        .then(setRepairs)
        .catch((e: Error) => setError(e.message));
    }, []),
  );

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {error && <ThemedText style={styles.error}>{error}</ThemedText>}
        {repairs === null && !error && <ActivityIndicator style={styles.loading} />}
        {repairs?.length === 0 && (
          <ThemedView type="backgroundElement" style={styles.empty}>
            <ThemedText type="smallBold">Još nema sačuvanih popravki</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Kad nešto popravite uz FixMe („✓ Problem je rešen“ u četu ili „✓ Uspeo sam“ u katalogu), sažetak se čuva
              ovde.
            </ThemedText>
          </ThemedView>
        )}
        {repairs?.map((repair) => {
          const o = origin(repair);
          return (
            <Pressable
              key={repair.id}
              onPress={() => router.push({ pathname: '/profil/popravka', params: { id: repair.id } })}
              style={({ pressed }) => pressed && styles.dimmed}>
              <ThemedView type="backgroundElement" style={styles.card}>
                <View style={[styles.bar, { backgroundColor: o.color }]} />
                {o.icon}
                <View style={styles.text}>
                  <ThemedText type="smallBold">{repair.title}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                    {repair.solution}
                  </ThemedText>
                  <ThemedText type="small" style={{ color: o.color }} numberOfLines={1}>
                    {o.text} · {formatSerbianDate(repair.createdAt.slice(0, 10))}
                  </ThemedText>
                </View>
              </ThemedView>
            </Pressable>
          );
        })}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: Spacing.three,
    gap: Spacing.two,
    paddingBottom: Spacing.six,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  loading: { marginTop: Spacing.five },
  error: { color: '#D63B3B' },
  empty: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  dimmed: { opacity: 0.6 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    paddingRight: Spacing.three,
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  bar: { width: 5, alignSelf: 'stretch', marginVertical: -Spacing.three },
  icon: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 20, lineHeight: 26 },
  text: { flex: 1, gap: Spacing.half },
});
