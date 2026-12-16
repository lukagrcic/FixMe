import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';

/** Kategorije kataloga. Popravke sa ličnom težinom dolaze u koraku za katalog. */
const CATEGORIES = [
  { name: 'Kuhinja', icon: '🍳', examples: 'sudopera, slavina, frižider, šporet' },
  { name: 'Kupatilo', icon: '🚿', examples: 'vodokotlić, slavina, bojler, odvod' },
  { name: 'Struja i rasveta', icon: '💡', examples: 'sijalica, prekidač, utičnica' },
  { name: 'Internet i TV', icon: '📶', examples: 'ruter, Wi-Fi, daljinski, TV' },
  { name: 'Veš i sudovi', icon: '🧺', examples: 'veš mašina, sudomašina, sušilica' },
  { name: 'Stan i nameštaj', icon: '🚪', examples: 'vrata, brava, ormar, prozor' },
];

export default function CatalogScreen() {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Katalog popravki</ThemedText>
          <ThemedText themeColor="textSecondary">Najčešće popravke po prostorijama — uskoro.</ThemedText>
          {CATEGORIES.map((category) => (
            <ThemedView key={category.name} type="backgroundElement" style={styles.card}>
              <ThemedText style={styles.icon}>{category.icon}</ThemedText>
              <View style={styles.flex}>
                <ThemedText type="smallBold">{category.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {category.examples}
                </ThemedText>
              </View>
            </ThemedView>
          ))}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  content: { padding: Spacing.three, gap: Spacing.three, paddingBottom: BottomTabInset + Spacing.four },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  icon: { fontSize: 28, lineHeight: 34 },
  flex: { flex: 1 },
});
