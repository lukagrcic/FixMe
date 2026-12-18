import type { AssistantReply, ChatDevice, ChatMessage, RepairRecord, UserDevice } from '@fixme/shared';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { DevicePicker } from '@/components/device-picker';
import { ReplyCard } from '@/components/reply-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { sendChat, summarizeRepair } from '@/lib/api';
import { saveConversation, type ChatEntry } from '@/lib/conversations';
import { KeyboardAvoider, useKeyboardVisible } from '@/lib/keyboard';
import { markMaintenanceDone } from '@/lib/maintenance';
import { repairPath, useStackBase } from '@/lib/nav';
import { useProfile } from '@/lib/profile-context';
import { saveRepair } from '@/lib/repairs';

type Entry = ChatEntry;

/** Tekst odgovora koji se šalje nazad modelu kao istorija razgovora. */
function replyToHistory(reply: AssistantReply): string {
  const steps = reply.steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
  return [reply.message, reply.difficulty && `Težina: ${reply.difficulty}`, steps].filter(Boolean).join('\n');
}

function toMessages(entries: Entry[]): ChatMessage[] {
  return entries
    .slice(-MAX_HISTORY)
    .map((e) =>
      e.role === 'user' ? { role: 'user', content: e.text } : { role: 'assistant', content: replyToHistory(e.reply) },
    );
}

/** Skriveni kontekst (npr. prethodna popravka) ide uz prvu poruku korisnika; ne prikazuje se u četu. */
function withContext(messages: ChatMessage[], context?: string): ChatMessage[] {
  if (!context || messages[0]?.role !== 'user') return messages;
  const first = { role: 'user' as const, content: `${context}\n\n${messages[0].content}`.slice(0, 4000) };
  return [first, ...messages.slice(1)];
}

function toChatDevice(device: UserDevice): ChatDevice {
  return { category: device.category, brand: device.brand, model: device.model };
}

const MAX_HISTORY = 40;

interface ChatViewProps {
  /** Uređaj sa čije kartice je čet pokrenut: AI zna marku i model, a popravka se čuva uz njega. */
  device?: UserDevice;
  /** Održavanje iz liste ("Kako se ovo radi?"): posle "Odradio sam" označava se kao odrađeno. */
  maintenanceTask?: { id: string; intervalDays: number };
  /** Pitanje koje se šalje odmah po otvaranju. */
  initialQuestion?: string;
  /** Šta AI treba da zna, a korisnik ne mora da kuca (npr. prethodna popravka). Ne prikazuje se. */
  context?: string;
  /** Razmak ispod polja za unos (tab bar na glavnom ekranu). */
  bottomInset?: number;
  emptyTitle?: string;
  emptyText?: string;
  /** Sačuvan razgovor koji se nastavlja (iz menja na početnom ekranu). */
  conversation?: { id: string; entries: ChatEntry[] };
  /** Popravka iz kataloga, da se zapamti uz razgovor. */
  catalogId?: string;
  /** Javlja id razgovora kad se prvi put sačuva (da meni zna koji je otvoren). */
  onSaved?: (conversationId: string) => void;
}

/** Čet sa AI asistentom i dugmetom "Problem je rešen" koje čuva sažetak u "Moje popravke". */
export function ChatView({
  device,
  maintenanceTask,
  initialQuestion,
  context,
  bottomInset = Platform.OS === 'web' ? 0 : BottomTabInset,
  emptyTitle = 'Šta treba popraviti?',
  emptyText = 'Opišite problem svojim rečima, npr. „slavina u kupatilu kaplje“ ili „veš mašina ne izbacuje vodu“.',
  conversation,
  catalogId,
  onSaved,
}: ChatViewProps) {
  const theme = useTheme();
  const stackBase = useStackBase();
  const keyboardVisible = useKeyboardVisible();
  const { profile } = useProfile();
  const [entries, setEntries] = useState<Entry[]>(conversation?.entries ?? []);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<RepairRecord | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const listRef = useRef<FlatList<Entry>>(null);
  const askedInitial = useRef(false);
  // id sačuvanog razgovora; čuvanja idu jedno za drugim da se ne napravi duplikat
  const conversationId = useRef(conversation?.id);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  /** Čuva ceo razgovor posle svakog odgovora AI-ja. Greška u čuvanju ne prekida čet. */
  function persist(all: Entry[]) {
    saveQueue.current = saveQueue.current.then(async () => {
      try {
        const isNew = !conversationId.current;
        conversationId.current = await saveConversation({
          id: conversationId.current,
          entries: all,
          deviceId: device?.id,
          catalogId,
          context,
        });
        if (isNew) onSaved?.(conversationId.current);
      } catch (e) {
        console.warn('Razgovor nije sačuvan', e);
      }
    });
  }

  async function send(textOverride?: string) {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const next: Entry[] = [...entries, { id: `u${Date.now()}`, role: 'user', text }];
    setEntries(next);
    if (!textOverride) setInput('');
    setError(null);
    setSaved(null);
    setLoading(true);

    try {
      const reply = await sendChat({
        profile,
        messages: withContext(toMessages(next), context),
        device: device ? toChatDevice(device) : undefined,
      });
      const withReply: Entry[] = [...next, { id: `a${Date.now()}`, role: 'assistant', reply }];
      setEntries(withReply);
      persist(withReply);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Nešto nije u redu. Pokušajte ponovo.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialQuestion && !askedInitial.current) {
      askedInitial.current = true;
      void send(initialQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuestion]);

  /** AI pravi sažetak razgovora i on se čuva uz uređaj, ili bez uređaja (null). */
  async function saveSolved(target: UserDevice | null) {
    setPickerOpen(false);
    setSaving(true);
    setError(null);
    try {
      const summary = await summarizeRepair({
        profile,
        messages: withContext(toMessages(entries), context),
        device: target ? toChatDevice(target) : undefined,
      });
      const record = await saveRepair(target?.id ?? null, summary, maintenanceTask?.id, catalogId);
      if (maintenanceTask) await markMaintenanceDone(maintenanceTask);
      setSaved(record);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Čuvanje nije uspelo.');
    } finally {
      setSaving(false);
    }
  }

  const hasAnswer = entries.some((e) => e.role === 'assistant');
  const solvedLabel = maintenanceTask ? '✓ Odradio sam ovo' : '✓ Problem je rešen';

  const isEmpty = entries.length === 0 && !loading;
  // kad je tastatura otvorena, tab bar je ispod nje, pa ne treba razmak za njega
  const inputPadding = (keyboardVisible ? 0 : bottomInset) + Spacing.two;

  const inputRow = (
    <View style={[styles.inputRow, !isEmpty && { paddingBottom: inputPadding }]}>
      <TextInput
        style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        placeholder="Opišite problem…"
        placeholderTextColor={theme.textSecondary}
        value={input}
        onChangeText={setInput}
        onSubmitEditing={() => send()}
        multiline
      />
      <Pressable
        onPress={() => send()}
        disabled={loading || !input.trim()}
        style={({ pressed }) => [styles.sendButton, (pressed || loading || !input.trim()) && styles.dimmed]}>
        <ThemedText type="smallBold" style={styles.sendText}>
          Pošalji
        </ThemedText>
      </Pressable>
    </View>
  );

  return (
    <KeyboardAvoider style={styles.flex}>
      {isEmpty ? (
        // prazan čet: naslov, opis i polje za unos zajedno na sredini ekrana
        <View style={[styles.empty, { paddingBottom: inputPadding }]}>
          <ThemedText type="subtitle" style={styles.center}>
            {emptyTitle}
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.center}>
            {emptyText}
          </ThemedText>
          {error && (
            <ThemedText type="small" style={[styles.error, styles.center]}>
              {error}
            </ThemedText>
          )}
          {inputRow}
        </View>
      ) : (
        <>
          <FlatList
            ref={listRef}
            data={entries}
            keyExtractor={(e) => e.id}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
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
              <View style={styles.footer}>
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
                {hasAnswer && !loading && !saved && (
                  <Button
                    title={saving ? 'Pravim sažetak…' : solvedLabel}
                    variant="success"
                    busy={saving}
                    onPress={() => (device ? saveSolved(device) : setPickerOpen(true))}
                  />
                )}
                {saved && (
                  <ThemedView type="backgroundElement" style={styles.savedCard}>
                    <ThemedText type="smallBold">Sačuvano u „Moje popravke“: {saved.title}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {maintenanceTask
                        ? 'Održavanje je označeno kao odrađeno. Sledeći put „Kako se ovo radi?“ otvara ovaj sažetak.'
                        : saved.deviceId
                          ? 'Sledeći put kad vam zatreba, sažetak je na kartici uređaja.'
                          : 'Sažetak je u Profil → Sve moje popravke.'}
                    </ThemedText>
                    <Pressable
                      onPress={() => router.push({ pathname: repairPath(stackBase), params: { id: saved.id } })}>
                      <ThemedText type="linkPrimary">Pogledaj sažetak</ThemedText>
                    </Pressable>
                  </ThemedView>
                )}
              </View>
            }
          />
          {inputRow}
        </>
      )}

      <DevicePicker
        visible={pickerOpen}
        onPick={saveSolved}
        onNoDevice={() => void saveSolved(null)}
        onClose={() => setPickerOpen(false)}
      />
    </KeyboardAvoider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: Spacing.three, gap: Spacing.three, flexGrow: 1 },
  empty: { flex: 1, justifyContent: 'center', gap: Spacing.three },
  center: { textAlign: 'center', paddingHorizontal: Spacing.four },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  footer: { gap: Spacing.three },
  loading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.two },
  error: { color: '#D63B3B' },
  savedCard: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.one },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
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
