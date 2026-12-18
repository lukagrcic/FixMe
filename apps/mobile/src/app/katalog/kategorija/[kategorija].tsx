import { CATALOG_CATEGORIES, CatalogCategorySchema, catalogByCategory } from '@fixme/shared';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { RepairCard } from '@/components/catalog-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CATALOG_DIFFICULTY_COLORS } from '@/constants/catalog';
import { MaxContentWidth, Spacing } from '@/constants/theme';

type DifficultyFilter = 'SVE' | 'LAKO' | 'SREDNJE' | 'TESKO';

const FILTERS: { id: DifficultyFilter; label: string; color: string }[] = [
  { id: 'SVE', label: 'Sve', color: '#208AEF' },
  { id: 'LAKO', label: 'Lako', color: CATALOG_DIFFICULTY_COLORS.LAKO },
  { id: 'SREDNJE', label: 'Srednje', color: CATALOG_DIFFICULTY_COLORS.SREDNJE },
  { id: 'TESKO', label: 'Teško', color: '#E46A1F' },
];

/** Popravke jedne kategorije kataloga. */
export default function CatalogCategoryScreen() {
  const { kategorija } = useLocalSearchParams<{ kategorija: string }>();
  const parsed = CatalogCategorySchema.safeParse(kategorija);
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('SVE');

  if (!parsed.success) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText>Kategorija nije pronađena.</ThemedText>
      </ThemedView>
    );
  }

  const category = CATALOG_CATEGORIES[parsed.data];
  const all = catalogByCategory(parsed.data);
  const repairs = difficulty === 'SVE' ? all : all.filter((r) => r.difficulty === difficulty);

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: category.name }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={[styles.icon, { backgroundColor: `${category.color}26`, borderColor: `${category.color}66` }]}>
            <ThemedText style={styles.iconText}>{category.icon}</ThemedText>
          </View>
          <View style={styles.flex}>
            <ThemedText type="subtitle" style={styles.title}>
              {category.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Izaberite šta treba popraviti.
            </ThemedText>
          </View>
        </View>
        <View style={styles.filters}>
          {FILTERS.map((f) => {
            const selected = difficulty === f.id;
            const count = f.id === 'SVE' ? all.length : all.filter((r) => r.difficulty === f.id).length;
            return (
              <Pressable
                key={f.id}
                onPress={() => setDifficulty(f.id)}
                style={({ pressed }) => pressed && styles.dimmed}>
                <View
                  style={[
                    styles.chip,
                    { borderColor: f.color },
                    selected ? { backgroundColor: f.color } : { backgroundColor: `${f.color}14` },
                  ]}>
                  <ThemedText type="small" style={[styles.chipText, { color: selected ? '#ffffff' : f.color }]}>
                    {f.label} ({count})
                  </ThemedText>
                </View>
              </Pressable>
            );
          })}
        </View>

        {repairs.map((repair) => (
          <RepairCard key={repair.id} repair={repair} />
        ))}

        {repairs.length === 0 && (
          <ThemedView type="backgroundElement" style={styles.empty}>
            <ThemedText type="small" themeColor="textSecondary">
              {difficulty === 'TESKO'
                ? 'U katalogu nema teških popravki: njih prepuštamo majstoru. Ako niste sigurni, pitajte FixMe.'
                : 'U ovoj kategoriji nema popravki ove težine.'}
            </ThemedText>
          </ThemedView>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  content: {
    padding: Spacing.three,
    gap: Spacing.two,
    paddingBottom: Spacing.six,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginBottom: Spacing.two },
  icon: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 28, lineHeight: 34 },
  title: { fontSize: 22, lineHeight: 28 },
  dimmed: { opacity: 0.6 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginBottom: Spacing.two },
  chip: { borderWidth: 1, borderRadius: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  chipText: { fontWeight: '700' },
  empty: { padding: Spacing.three, borderRadius: Spacing.three },
});
