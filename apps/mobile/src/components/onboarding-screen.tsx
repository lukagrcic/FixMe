import {
  AGE_GROUP_LABELS,
  DEFAULT_PROFILE,
  REPAIR_EXPERIENCE_LABELS,
  TECH_LITERACY_LABELS,
  type UserProfile,
} from '@fixme/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OptionGroup } from '@/components/option-group';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useProfile } from '@/lib/profile-context';

/** Prva anketa posle registracije. Odgovori se čuvaju u bazi i prilagođavaju AI objašnjenja. */
export function OnboardingScreen() {
  const { saveProfile } = useProfile();
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    setError(await saveProfile(profile));
    setBusy(false);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Recite nam nešto o sebi</ThemedText>
          <ThemedText themeColor="textSecondary">
            Tri kratka pitanja. Na osnovu njih FixMe prilagođava objašnjenja i procenu težine popravke. Kasnije
            možete da ih promenite na profilu.
          </ThemedText>

          <OptionGroup
            title="Koliko imate godina?"
            value={profile.ageGroup}
            labels={AGE_GROUP_LABELS}
            onChange={(ageGroup) => setProfile({ ...profile, ageGroup })}
          />
          <OptionGroup
            title="Koliko iskustva imate sa popravkama?"
            value={profile.repairExperience}
            labels={REPAIR_EXPERIENCE_LABELS}
            onChange={(repairExperience) => setProfile({ ...profile, repairExperience })}
          />
          <OptionGroup
            title="Kako se snalazite sa tehnologijom?"
            value={profile.techLiteracy}
            labels={TECH_LITERACY_LABELS}
            onChange={(techLiteracy) => setProfile({ ...profile, techLiteracy })}
          />

          {error && (
            <ThemedText type="small" style={styles.error}>
              {error}
            </ThemedText>
          )}

          <Pressable onPress={submit} disabled={busy} style={({ pressed }) => [styles.button, (pressed || busy) && styles.dimmed]}>
            {busy ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <ThemedText type="smallBold" style={styles.buttonText}>
                Nastavi
              </ThemedText>
            )}
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  content: { padding: Spacing.four, gap: Spacing.four },
  button: {
    backgroundColor: '#208AEF',
    borderRadius: Spacing.three,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: '#ffffff' },
  error: { color: '#D63B3B' },
  dimmed: { opacity: 0.5 },
});
