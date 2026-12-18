import {
  CATALOG_CATEGORIES,
  DIFFICULTY_LABELS,
  catalogAdvice,
  findCatalogRepair,
  nextStepIndex,
  toggleStep,
  type CatalogRepair,
  type UserDevice,
} from '@fixme/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { DevicePicker } from '@/components/device-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CATALOG_DIFFICULTY_COLORS } from '@/constants/catalog';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useProfile } from '@/lib/profile-context';
import { saveRepair } from '@/lib/repairs';

/** Istaknuta kartica: ikonica i naslov u boji, svetla pozadina iste boje i traka sa leve strane. */
function InfoCard({
  icon,
  title,
  color,
  children,
}: {
  icon: string;
  title: string;
  color: string;
  children: ReactNode;
}) {
  return (
    <View
      style={[styles.infoCard, { backgroundColor: `${color}14`, borderColor: `${color}40`, borderLeftColor: color }]}>
      <View style={styles.infoHeader}>
        <View style={[styles.infoIcon, { backgroundColor: `${color}26` }]}>
          <ThemedText style={styles.infoIconText}>{icon}</ThemedText>
        </View>
        <ThemedText type="smallBold" style={[styles.infoTitle, { color }]}>
          {title}
        </ThemedText>
      </View>
      {children}
    </View>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <>
      {items.map((item, i) => (
        <View key={i} style={styles.bullet}>
          <ThemedText>•</ThemedText>
          <ThemedText style={styles.flex}>{item}</ThemedText>
        </View>
      ))}
    </>
  );
}

/** Sažetak koji se čuva u "Moje popravke": samo tekst iz kataloga, bez AI-ja. */
function toSummary(repair: CatalogRepair) {
  return {
    title: repair.title,
    problem: repair.summary,
    solution: `Urađeno po uputstvu iz kataloga (izvor: ${repair.sources[0].title}).`,
    steps: repair.steps,
    tools: repair.tools,
  };
}

/** Jedna popravka iz kataloga: koraci koji se štikliraju, upozorenja i izvori. */
export default function CatalogRepairScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const repair = findCatalogRepair(id);
  const { profile } = useProfile();
  const [done, setDone] = useState<boolean[]>(() => repair?.steps.map(() => false) ?? []);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [finished, setFinished] = useState<'saved' | 'done' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lockedHint, setLockedHint] = useState<number | null>(null);

  if (!repair) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText>Popravka nije pronađena.</ThemedText>
      </ThemedView>
    );
  }

  const category = CATALOG_CATEGORIES[repair.category];
  const doneCount = done.filter(Boolean).length;
  const next = nextStepIndex(done);

  function pressStep(i: number) {
    const updated = toggleStep(done, i);
    // korak još nije na redu: kratko objasni zašto ne može
    setLockedHint(updated === done ? i : null);
    setDone(updated);
  }
  const advice = catalogAdvice(repair, profile);

  /** Popravka se uvek pamti: uz izabrani uređaj ili bez njega (vidi se u Profil → Sve moje popravke). */
  async function saveTo(device: UserDevice | null) {
    if (!repair) return;
    setPickerOpen(false);
    setSaving(true);
    setError(null);
    try {
      await saveRepair(device?.id ?? null, toSummary(repair), undefined, repair.id);
      setFinished(device ? 'saved' : 'done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Čuvanje nije uspelo.');
    } finally {
      setSaving(false);
    }
  }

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
              {repair.title}
            </ThemedText>
            <View style={styles.meta}>
              <View style={[styles.badge, { backgroundColor: CATALOG_DIFFICULTY_COLORS[repair.difficulty] }]}>
                <ThemedText type="small" style={styles.badgeText}>
                  {DIFFICULTY_LABELS[repair.difficulty]}
                </ThemedText>
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                ✓ zvanično uputstvo
              </ThemedText>
            </View>
          </View>
        </View>

        <ThemedText themeColor="textSecondary">{repair.summary}</ThemedText>
        {repair.appliesTo && (
          <ThemedView type="backgroundElement" style={styles.note}>
            <ThemedText type="small">ℹ️ {repair.appliesTo}</ThemedText>
          </ThemedView>
        )}
        {advice && (
          <ThemedView type="backgroundElement" style={[styles.note, styles.adviceNote]}>
            <ThemedText type="small">{advice}</ThemedText>
          </ThemedView>
        )}

        {repair.tools.length > 0 && (
          <InfoCard icon="🧰" title="Šta vam treba" color="#60646C">
            <Bullets items={repair.tools} />
          </InfoCard>
        )}

        {repair.warnings.length > 0 && (
          <InfoCard icon="⚠️" title="Pre nego što počnete" color="#E08A00">
            <Bullets items={repair.warnings} />
          </InfoCard>
        )}

        <View style={styles.section}>
          <View style={styles.stepsHeader}>
            <ThemedText type="smallBold">Koraci</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {doneCount}/{repair.steps.length} urađeno
            </ThemedText>
          </View>
          <View style={styles.progress}>
            <View style={[styles.progressFill, { width: `${(doneCount / repair.steps.length) * 100}%` }]} />
          </View>
          {repair.steps.map((step, i) => {
            const locked = !done[i] && i > next;
            return (
              <Pressable
                key={i}
                onPress={() => pressStep(i)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done[i], disabled: locked }}>
                <ThemedView
                  type="backgroundElement"
                  style={[
                    styles.step,
                    done[i] && styles.stepDone,
                    i === next && styles.stepCurrent,
                    locked && styles.stepLocked,
                  ]}>
                  <View style={[styles.check, done[i] && styles.checkDone, locked && styles.checkLocked]}>
                    <ThemedText type="smallBold" style={done[i] ? styles.checkMark : undefined}>
                      {done[i] ? '✓' : locked ? '🔒' : i + 1}
                    </ThemedText>
                  </View>
                  <View style={styles.flex}>
                    <ThemedText style={done[i] && styles.stepDoneText}>{step}</ThemedText>
                    {lockedHint === i && (
                      <ThemedText type="small" style={styles.lockedHint}>
                        Prvo završite korak {next + 1}.
                      </ThemedText>
                    )}
                  </View>
                </ThemedView>
              </Pressable>
            );
          })}
        </View>

        {repair.tips.length > 0 && (
          <InfoCard icon="💡" title="Saveti" color="#208AEF">
            <Bullets items={repair.tips} />
          </InfoCard>
        )}

        {repair.callProIf.length > 0 && (
          <InfoCard icon="👷" title="Kada zvati majstora" color="#D63B3B">
            <Bullets items={repair.callProIf} />
          </InfoCard>
        )}

        <InfoCard icon="📄" title={repair.sources.length > 1 ? 'Izvori' : 'Izvor'} color="#2E9E5B">
          <ThemedText type="small" themeColor="textSecondary">
            Koraci su prevedeni iz ovog zvaničnog uputstva. Dodirnite da otvorite original.
          </ThemedText>
          {repair.sources.map((source) => (
            <Pressable
              key={source.url}
              onPress={() => void WebBrowser.openBrowserAsync(source.url)}
              style={({ pressed }) => pressed && styles.dimmed}>
              <ThemedView type="backgroundElement" style={styles.sourceRow}>
                <ThemedText type="small" style={styles.flex}>
                  {source.title}
                </ThemedText>
                <ThemedText type="smallBold" style={styles.sourceArrow}>
                  ↗
                </ThemedText>
              </ThemedView>
            </Pressable>
          ))}
        </InfoCard>

        {error && <ThemedText style={styles.error}>{error}</ThemedText>}

        {finished ? (
          <ThemedView type="backgroundElement" style={styles.note}>
            <ThemedText type="smallBold">Bravo, uspeli ste! 🎉</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {finished === 'saved'
                ? 'Popravka je sačuvana u „Moje popravke“ na kartici uređaja.'
                : 'Popravka je sačuvana u Profil → Sve moje popravke.'}
            </ThemedText>
          </ThemedView>
        ) : (
          <View style={styles.actions}>
            <Button
              title="✓ Uspeo sam"
              variant="success"
              busy={saving}
              onPress={() => (repair.deviceCategory ? setPickerOpen(true) : void saveTo(null))}
            />
            <Button
              title="Ne uspeva? Pitaj FixMe"
              variant="secondary"
              onPress={() => router.push({ pathname: '/katalog/chat', params: { id: repair.id } })}
            />
          </View>
        )}
      </ScrollView>

      <DevicePicker
        visible={pickerOpen}
        onPick={saveTo}
        onNoDevice={() => void saveTo(null)}
        onClose={() => setPickerOpen(false)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  icon: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 28, lineHeight: 34 },
  title: { fontSize: 22, lineHeight: 28 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.one },
  badge: { borderRadius: Spacing.two, paddingHorizontal: Spacing.two, paddingVertical: 1 },
  badgeText: { color: '#ffffff', fontSize: 12, lineHeight: 18, fontWeight: '700' },
  note: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.one },
  adviceNote: { borderLeftWidth: 4, borderLeftColor: '#D9A400' },
  section: { gap: Spacing.two },
  dimmed: { opacity: 0.6 },
  infoCard: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
    borderWidth: 1,
    borderLeftWidth: 5,
  },
  infoHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  infoIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  infoIconText: { fontSize: 16, lineHeight: 22 },
  infoTitle: { fontSize: 16 },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.two,
  },
  sourceArrow: { color: '#2E9E5B', fontSize: 18 },
  stepsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progress: { height: 6, borderRadius: 3, backgroundColor: 'rgba(128,128,128,0.25)', overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: '#2E9E5B' },
  stepCurrent: { borderColor: '#208AEF' },
  stepLocked: { opacity: 0.45 },
  checkLocked: { borderColor: 'rgba(128,128,128,0.5)' },
  lockedHint: { color: '#E08A00', marginTop: Spacing.one },
  bullet: { flexDirection: 'row', gap: Spacing.two },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  stepDone: { borderColor: '#2E9E5B' },
  stepDoneText: { opacity: 0.6 },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#208AEF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: '#2E9E5B', borderColor: '#2E9E5B' },
  checkMark: { color: '#ffffff' },
  actions: { gap: Spacing.two },
  error: { color: '#D63B3B' },
});
