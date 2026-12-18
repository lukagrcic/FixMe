import type { UserDevice } from '@fixme/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PRIMARY } from '@/components/button';
import { ChatView } from '@/components/chat-view';
import { ConversationDrawer } from '@/components/conversation-drawer';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { getConversation, type Conversation } from '@/lib/conversations';
import { getDevice } from '@/lib/devices';

/** Šta je otvoreno u četu: novi razgovor ili sačuvan (sa uređajem, ako je vezan za uređaj). */
interface ActiveChat {
  /** Menja se kad se otvori drugi razgovor, da se čet ponovo napravi. */
  key: string;
  conversation?: Conversation;
  device?: UserDevice;
}

const newChat = (): ActiveChat => ({ key: `novi-${Date.now()}` });

/** Čet na početnom ekranu, sa menijem (☰) u kom su svi sačuvani razgovori. */
export default function ChatScreen() {
  const [active, setActive] = useState<ActiveChat>(newChat);
  // id razgovora koji je otvoren (i novi dobije id kad se prvi put sačuva)
  const [activeId, setActiveId] = useState<string | undefined>();
  const [menuOpen, setMenuOpen] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startNew() {
    setMenuOpen(false);
    setActive(newChat());
    setActiveId(undefined);
    setError(null);
  }

  async function open(id: string) {
    setMenuOpen(false);
    if (id === activeId) return;
    setOpening(true);
    setError(null);
    try {
      const conversation = await getConversation(id);
      if (!conversation) throw new Error('Razgovor nije pronađen.');
      const device = conversation.deviceId
        ? ((await getDevice(conversation.deviceId).catch(() => null)) ?? undefined)
        : undefined;
      setActive({ key: id, conversation, device });
      setActiveId(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Otvaranje razgovora nije uspelo.');
    } finally {
      setOpening(false);
    }
  }

  const title = active.conversation?.title ?? 'FixMe';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <Pressable
            onPress={() => setMenuOpen(true)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Otvori razgovore"
            style={({ pressed }) => [styles.iconButton, pressed && styles.dimmed]}>
            <View style={styles.burgerLine} />
            <View style={styles.burgerLine} />
            <View style={styles.burgerLine} />
          </Pressable>
          <ThemedText type="smallBold" numberOfLines={1} style={styles.title}>
            {title}
          </ThemedText>
          <Pressable
            onPress={startNew}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Novi razgovor"
            style={({ pressed }) => [styles.iconButton, pressed && styles.dimmed]}>
            <ThemedText style={styles.plus}>＋</ThemedText>
          </Pressable>
        </View>

        {error && (
          <ThemedText type="small" style={styles.error}>
            {error}
          </ThemedText>
        )}

        {opening ? (
          <View style={styles.center}>
            <ActivityIndicator />
          </View>
        ) : (
          <ChatView
            key={active.key}
            conversation={active.conversation}
            device={active.device}
            context={active.conversation?.context}
            catalogId={active.conversation?.catalogId}
            onSaved={setActiveId}
          />
        )}
      </SafeAreaView>

      <ConversationDrawer
        visible={menuOpen}
        activeId={activeId}
        onClose={() => setMenuOpen(false)}
        onSelect={open}
        onNew={startNew}
        onDeleted={(id) => id === activeId && startNew()}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 4 },
  burgerLine: { width: 22, height: 2.5, borderRadius: 2, backgroundColor: PRIMARY },
  plus: { fontSize: 24, lineHeight: 30, color: PRIMARY },
  title: { flex: 1, textAlign: 'center', fontSize: 17 },
  dimmed: { opacity: 0.5 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  error: { color: '#D63B3B', textAlign: 'center', paddingHorizontal: Spacing.three },
});
