import { CATALOG, CATALOG_CATEGORIES, CatalogCategorySchema, catalogByCategory, searchCatalog } from '@fixme/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { RepairCard } from '@/components/catalog-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Katalog: kategorije, a popravke se vide tek kad se otvori kategorija. Pretraga ide kroz sve popravke. */
export default function CatalogScreen() {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const searching = query.trim().length > 0;
  const results = searching ? searchCatalog(query) : [];

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ThemedText type="subtitle">Katalog popravki</ThemedText>
          <ThemedText themeColor="textSecondary">
            Najčešće popravke po koracima iz zvaničnih uputstava proizvođača. Uz svaku popravku piše izvor.
          </ThemedText>

          <TextInput
            style={[styles.search, { color: theme.text, backgroundColor: theme.backgroundElement }]}
            placeholder="🔍  Pretraži, npr. „slavina“ ili „ruter“"
            placeholderTextColor={theme.textSecondary}
            value={query}
            onChangeText={setQuery}
            clearButtonMode="while-editing"
          />

          {searching ? (
            <View style={styles.list}>
              {results.map((repair) => (
                <RepairCard key={repair.id} repair={repair} />
              ))}
              {results.length === 0 && (
                <ThemedView type="backgroundElement" style={styles.empty}>
                  <ThemedText type="smallBold">Ovoga još nema u katalogu</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Opišite problem FixMe asistentu, pa će vas provesti kroz popravku.
                  </ThemedText>
                  <Button title="Pitaj FixMe" onPress={() => router.navigate('/')} />
                </ThemedView>
              )}
            </View>
          ) : (
            <View style={styles.grid}>
              {CatalogCategorySchema.options.map((id) => {
                const category = CATALOG_CATEGORIES[id];
                const count = catalogByCategory(id).length;
                return (
                  <Pressable
                    key={id}
                    style={({ pressed }) => [styles.cell, pressed && styles.dimmed]}
                    onPress={() =>
                      router.push({ pathname: '/katalog/kategorija/[kategorija]', params: { kategorija: id } })
                    }>
                    <ThemedView type="backgroundElement" style={[styles.tile, { borderColor: `${category.color}66` }]}>
                      <View style={[styles.tileIcon, { backgroundColor: `${category.color}26` }]}>
                        <ThemedText style={styles.tileIconText}>{category.icon}</ThemedText>
                      </View>
                      <ThemedText type="smallBold" style={styles.tileTitle}>
                        {category.name}
                      </ThemedText>
                      <ThemedText type="small" style={{ color: category.color }}>
                        {count === 1 ? '1 popravka' : `${count} popravke`}
                      </ThemedText>
                    </ThemedView>
                  </Pressable>
                );
              })}
            </View>
          )}

          <ThemedText type="small" themeColor="textSecondary" style={styles.footer}>
            {CATALOG.length} popravki · koraci su prevedeni iz uputstava proizvođača, bez izmišljanja
          </ThemedText>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  content: { padding: Spacing.three, gap: Spacing.three, paddingBottom: BottomTabInset + Spacing.four },
  dimmed: { opacity: 0.6 },
  search: { minHeight: 48, borderRadius: Spacing.three, paddingHorizontal: Spacing.three, fontSize: 16 },
  list: { gap: Spacing.two },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  // dve kolone: (100% - razmak) / 2
  cell: { width: '48.5%', flexGrow: 1 },
  tile: {
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.two,
    borderRadius: Spacing.four,
    borderWidth: 1,
  },
  tileIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  tileIconText: { fontSize: 30, lineHeight: 38 },
  tileTitle: { textAlign: 'center' },
  empty: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  footer: { textAlign: 'center' },
});
