import { DIFFICULTY_LABELS, type ChatResponse, type Difficulty } from '@fixme/shared';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  LAKO: '#2E9E5B',
  SREDNJE: '#D9A400',
  TESKO: '#E46A1F',
  POZOVI_MAJSTORA: '#D63B3B',
};

/** Prikaz jednog odgovora asistenta: poruka, težina, upozorenja, postupak i izvor iz uputstva. */
export function ReplyCard({ reply }: { reply: ChatResponse }) {
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText>{reply.message}</ThemedText>

      {reply.difficulty && (
        <View style={styles.difficultyRow}>
          <View style={[styles.badge, { backgroundColor: DIFFICULTY_COLORS[reply.difficulty] }]}>
            <ThemedText type="smallBold" style={styles.badgeText}>
              {DIFFICULTY_LABELS[reply.difficulty]}
            </ThemedText>
          </View>
          {reply.difficultyReason && (
            <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
              {reply.difficultyReason}
            </ThemedText>
          )}
        </View>
      )}

      {reply.safetyWarnings.length > 0 && (
        <View style={styles.warningBox}>
          <ThemedText type="smallBold" style={styles.warningTitle}>
            ⚠️ Bezbednost
          </ThemedText>
          {reply.safetyWarnings.map((warning) => (
            <ThemedText key={warning} type="small" style={styles.warningText}>
              {warning}
            </ThemedText>
          ))}
        </View>
      )}

      <Section title="Potreban alat" items={reply.tools} />
      <Section title="Delovi za nabavku" items={reply.partsNeeded} />

      {reply.steps.length > 0 && (
        <View style={styles.section}>
          <ThemedText type="smallBold">Postupak</ThemedText>
          {reply.steps.map((step, index) => (
            <ThemedText key={index} type="small">
              {index + 1}. {step}
            </ThemedText>
          ))}
        </View>
      )}

      {reply.sources.length > 0 && (
        <View style={styles.sources}>
          <ThemedText type="small" themeColor="textSecondary">
            📘 Prema uputstvu proizvođača:
          </ThemedText>
          {reply.sources.map((source) => (
            <Pressable key={source.url} onPress={() => Linking.openURL(source.url)}>
              <ThemedText type="small" style={styles.sourceLink}>
                {source.title}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      )}
    </ThemedView>
  );
}

function Section({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold">{title}</ThemedText>
      <ThemedText type="small">{items.join(', ')}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
    alignSelf: 'flex-start',
    maxWidth: '92%',
  },
  difficultyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  badge: { paddingHorizontal: Spacing.two, paddingVertical: Spacing.half, borderRadius: Spacing.two },
  badgeText: { color: '#ffffff' },
  flex: { flex: 1 },
  warningBox: {
    backgroundColor: '#FDECEC',
    borderRadius: Spacing.two,
    padding: Spacing.two,
    gap: Spacing.one,
  },
  warningTitle: { color: '#9B1C1C' },
  warningText: { color: '#5C1111' },
  section: { gap: Spacing.half },
  sources: { gap: Spacing.half, paddingTop: Spacing.one },
  sourceLink: { color: '#208AEF', textDecorationLine: 'underline' },
});
