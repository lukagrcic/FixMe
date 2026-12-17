import {
  AGE_GROUP_LABELS,
  REPAIR_EXPERIENCE_LABELS,
  TECH_LITERACY_LABELS,
} from '@fixme/shared';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OptionGroup } from '@/components/option-group';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { useProfile } from '@/lib/profile-context';

/** Anketa o korisniku. Odgovori menjaju kako AI objašnjava i koliko strogo procenjuje težinu. */
export default function ProfileScreen() {
  const { profile, setProfile } = useProfile();
  const { session, signOut } = useAuth();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Vaš profil</ThemedText>
          <ThemedText themeColor="textSecondary">
            Na osnovu ovih odgovora FixMe prilagođava objašnjenja i procenu težine popravke.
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

          <ThemedView style={styles.account}>
            <ThemedText type="small" themeColor="textSecondary">
              Prijavljeni ste kao {session?.user.email}
            </ThemedText>
            <Pressable onPress={signOut}>
              <ThemedText type="linkPrimary">Odjavi se</ThemedText>
            </Pressable>
          </ThemedView>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  account: { gap: Spacing.one },
  content: { padding: Spacing.three, gap: Spacing.four, paddingBottom: BottomTabInset + Spacing.four },
});
