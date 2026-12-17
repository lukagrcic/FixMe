import type { AssistantReply, ChatMessage, ChatResponse } from '@fixme/shared';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ReplyCard } from '@/components/reply-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { sendChat } from '@/lib/api';
import { useProfile } from '@/lib/profile-context';

type Entry =
  | { id: string; role: 'user'; text: string }
  | { id: string; role: 'assistant'; reply: ChatResponse };

/** Tekst odgovora koji se šalje nazad modelu kao istorija razgovora. */
function replyToHistory(reply: AssistantReply): string {
  const steps = reply.steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
  return [reply.message, reply.difficulty && `Težina: ${reply.difficulty}`, steps].filter(Boolean).join('\n');
}

const MAX_HISTORY = 40;

export default function ChatScreen() {
  const theme = useTheme();
  const { profile } = useProfile();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList<Entry>>(null);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const next: Entry[] = [...entries, { id: `u${Date.now()}`, role: 'user', text }];
    setEntries(next);
    setInput('');
    setError(null);
    setLoading(true);

    const messages: ChatMessage[] = next.slice(-MAX_HISTORY).map((e) =>
      e.role === 'user' ? { role: 'user', content: e.text } : { role: 'assistant', content: replyToHistory(e.reply) },
    );

    try {
      const reply = await sendChat({ profile, messages });
      setEntries((current) => [...current, { id: `a${Date.now()}`, role: 'assistant', reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Nešto nije u redu. Pokušajte ponovo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={BottomTabInset}>
          <FlatList
            ref={listRef}
            data={entries}
            keyExtractor={(e) => e.id}
            contentContainerStyle={styles.list}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
            ListEmptyComponent={
              <View style={styles.empty}>
                <ThemedText type="subtitle">Šta treba popraviti?</ThemedText>
                <ThemedText themeColor="textSecondary">
                  Opišite problem svojim rečima, npr. „slavina u kupatilu kaplje“ ili „veš mašina ne izbacuje vodu“.
                </ThemedText>
              </View>
            }
            renderItem={({ item }) =>
              item.role === 'user' ? (
                <ThemedView type="backgroundSelected" style={styles.userBubble}>
                  <ThemedText>{item.text}</ThemedText>
                </ThemedView>
              ) : (
                <ReplyCard reply={item.reply} />
              )
            }
            ListFooterComponent={
              <>
                {loading && (
                  <View style={styles.loading}>
                    <ActivityIndicator />
                    <ThemedText type="small" themeColor="textSecondary">
                      FixMe razmišlja…
                    </ThemedText>
                  </View>
                )}
                {error && (
                  <ThemedText type="small" style={styles.error}>
                    {error}
                  </ThemedText>
                )}
              </>
            }
          />

          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
              placeholder="Opišite problem…"
              placeholderTextColor={theme.textSecondary}
              value={input}
              onChangeText={setInput}
              onSubmitEditing={send}
              multiline
            />
            <Pressable
              onPress={send}
              disabled={loading || !input.trim()}
              style={({ pressed }) => [styles.sendButton, (pressed || loading || !input.trim()) && styles.dimmed]}>
              <ThemedText type="smallBold" style={styles.sendText}>
                Pošalji
              </ThemedText>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  flex: { flex: 1 },
  list: { padding: Spacing.three, gap: Spacing.three, flexGrow: 1 },
  empty: { flex: 1, justifyContent: 'center', gap: Spacing.two },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  loading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.two },
  error: { color: '#D63B3B', paddingTop: Spacing.two },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Platform.OS === 'web' ? Spacing.three : BottomTabInset + Spacing.two,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
  },
  sendButton: {
    backgroundColor: '#208AEF',
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    height: 44,
    justifyContent: 'center',
  },
  sendText: { color: '#ffffff' },
  dimmed: { opacity: 0.5 },
});
