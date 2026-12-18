import { CATALOG_CATEGORIES, DIFFICULTY_LABELS, type CatalogRepair } from '@fixme/shared';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CATALOG_DIFFICULTY_COLORS } from '@/constants/catalog';
import { Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

/** Kartica popravke u katalogu (lista u kategoriji i rezultati pretrage). */
export function RepairCard({ repair }: { repair: CatalogRepair }) {
  const category = CATALOG_CATEGORIES[repair.category];
  const difficultyColor = CATALOG_DIFFICULTY_COLORS[repair.difficulty];
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/katalog/[id]', params: { id: repair.id } })}
      style={({ pressed }) => pressed && styles.dimmed}>
      <ThemedView type="backgroundElement" style={styles.card}>
        <View style={[styles.cardBar, { backgroundColor: category.color }]} />
        <View style={[styles.icon, { backgroundColor: `${category.color}26`, borderColor: `${category.color}66` }]}>
          <ThemedText style={styles.iconText}>{category.icon}</ThemedText>
        </View>
        <View style={styles.cardText}>
          <ThemedText type="smallBold">{repair.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {repair.summary}
          </ThemedText>
          <View style={styles.meta}>
            <View style={[styles.badge, { backgroundColor: difficultyColor }]}>
              <ThemedText type="small" style={styles.badgeText}>
                {DIFFICULTY_LABELS[repair.difficulty]}
              </ThemedText>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {repair.steps.length} koraka · ✓ zvanično uputstvo
            </ThemedText>
          </View>
        </View>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  cardBar: { width: 5, alignSelf: 'stretch', marginVertical: -Spacing.three },
  icon: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 22, lineHeight: 28 },
  cardText: { flex: 1, gap: Spacing.one },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap', marginTop: Spacing.half },
  badge: { borderRadius: Spacing.two, paddingHorizontal: Spacing.two, paddingVertical: 1 },
  badgeText: { color: '#ffffff', fontSize: 12, lineHeight: 18, fontWeight: '700' },
});
