import {
  AGE_GROUP_LABELS,
  REPAIR_EXPERIENCE_LABELS,
  TECH_LITERACY_LABELS,
} from '@fixme/shared';
import { ScrollView, StyleSheet } from 'react-native';

import { OptionGroup } from '@/components/option-group';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useProfile } from '@/lib/profile-context';

/** Odgovori iz ankete. Menjaju kako AI objašnjava i koliko strogo procenjuje težinu. Čuva se odmah. */
export default function PersonalizationScreen() {
  const { profile, setProfile } = useProfile();

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText themeColor="textSecondary">
          Na osnovu ovih odgovora FixMe bira reči (npr. „kutija sa lampicama“ umesto „ruter“) i procenjuje da li
          popravku možete sami. Izmene se čuvaju odmah.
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
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: Spacing.three,
    gap: Spacing.four,
    paddingBottom: Spacing.six,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
});
