import { findCatalogRepair, type CatalogRepair } from '@fixme/shared';
import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatView } from '@/components/chat-view';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth } from '@/constants/theme';

/** Skriveni kontekst za AI: koje uputstvo je korisnik pratio. Ne prikazuje se u četu. */
function catalogContext(repair: CatalogRepair): string {
  const steps = repair.steps.map((s, i) => `${i + 1}. ${s}`).join(' ');
  return `[Kontekst: korisnik je pratio uputstvo iz kataloga „${repair.title}“ (izvor: ${repair.sources[0].title}). Koraci: ${steps}]`;
}

/** "Ne uspeva? Pitaj FixMe" iz kataloga: korisnik sam opisuje gde je zapeo, AI zna uputstvo. */
export default function CatalogChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const repair = findCatalogRepair(id);
  const insets = useSafeAreaInsets();

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: repair?.title ?? 'Pitaj FixMe' }} />
      <View style={styles.inner}>
        <ChatView
          context={repair ? catalogContext(repair) : undefined}
          catalogId={repair?.id}
          bottomInset={insets.bottom}
          emptyTitle="Gde ste zapeli?"
          emptyText={
            repair
              ? `Opišite svojim rečima šta ne uspeva. Znam uputstvo „${repair.title}“ koje ste pratili.`
              : 'Opišite problem svojim rečima.'
          }
        />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
});
