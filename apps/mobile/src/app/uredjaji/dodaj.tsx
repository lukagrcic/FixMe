import { router, Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';

import { ManualIllustration, ScanIllustration } from '@/components/illustrations';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

function Choice({ title, text, art, onPress }: { title: string; text: string; art: ReactNode; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => pressed && styles.pressed}>
      <ThemedView type="backgroundElement" style={styles.card}>
        {art}
        <ThemedText type="smallBold" style={styles.title}>
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.text}>
          {text}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

/** Prvi korak dodavanja: skeniranje nalepnice/QR koda ili ručni unos. Na malim ekranima se skroluje. */
export default function AddDeviceScreen() {
  const { height } = useWindowDimensions();
  // manje ilustracije na niskim ekranima, da obe opcije stanu bez skrolovanja kad god može
  const artSize = height < 720 ? 72 : 120;
  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: 'Dodaj uređaj' }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <ThemedText type="subtitle" style={styles.heading}>
          Kako želite da dodate uređaj?
        </ThemedText>
        <Choice
          title="Skeniraj uređaj"
          text="Slikajte nalepnicu sa podacima ili QR kod. Marku, model i serijski broj popunjavamo sami."
          art={<ScanIllustration size={artSize} />}
          onPress={() => router.push('/uredjaji/skeniraj')}
        />
        <Choice
          title="Unesi ručno"
          text="Upišite marku i model sami, ako nalepnica nije dostupna."
          art={<ManualIllustration size={artSize} />}
          onPress={() => router.push('/uredjaji/forma')}
        />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  // flexGrow (a ne flex: 1) da ScrollView zna pravu visinu sadržaja i da skrolovanje radi
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.four,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  heading: { textAlign: 'center' },
  card: { alignItems: 'center', padding: Spacing.four, borderRadius: Spacing.four, gap: Spacing.two },
  title: { fontSize: 18 },
  text: { textAlign: 'center' },
  pressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
});
