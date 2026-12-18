import {
  CATALOG_CATEGORIES,
  deviceTitle,
  findCatalogRepair,
  formatSerbianDate,
  todayIso,
  type UserDevice,
} from '@fixme/shared';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { deleteConversation, listConversations, type ConversationListItem } from '@/lib/conversations';
import { listDevices } from '@/lib/devices';

import { Button, PRIMARY } from './button';
import { ConfirmDialog } from './confirm-dialog';
import { CATEGORY_STYLE } from './device-icon';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

type Group = 'today' | 'week' | 'older';
const GROUP_TITLES: Record<Group, string> = { today: 'Danas', week: 'Prethodnih 7 dana', older: 'Starije' };

function localDate(iso: string): string {
  return todayIso(new Date(iso));
}

function groupOf(updatedAt: string, today: string): Group {
  const days = (Date.parse(today) - Date.parse(localDate(updatedAt))) / 86_400_000;
  if (days <= 0) return 'today';
  if (days <= 7) return 'week';
  return 'older';
}

/** "14:05" za danas, inače datum. */
function whenText(updatedAt: string, today: string): string {
  const date = new Date(updatedAt);
  if (localDate(updatedAt) === today) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  return formatSerbianDate(localDate(updatedAt));
}

interface ConversationDrawerProps {
  visible: boolean;
  activeId?: string;
  onClose: () => void;
  onSelect: (id: string) => void;
  onNew: () => void;
  /** Javlja kad je obrisan razgovor (ako je bio otvoren, početni ekran kreće novi). */
  onDeleted: (id: string) => void;
}

/** Meni sa leve strane: svi sačuvani razgovori sa AI-jem, grupisani po datumu. */
export function ConversationDrawer({
  visible,
  activeId,
  onClose,
  onSelect,
  onNew,
  onDeleted,
}: ConversationDrawerProps) {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ConversationListItem[] | null>(null);
  const [devices, setDevices] = useState<Record<string, UserDevice>>({});
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<ConversationListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setError(null);
    listConversations()
      .then(setItems)
      .catch((e: Error) => setError(e.message));
    listDevices()
      .then((list) => setDevices(Object.fromEntries(list.map((d) => [d.id, d]))))
      .catch(() => undefined);
  }, [visible]);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteConversation(toDelete.id);
      setItems((current) => current?.filter((c) => c.id !== toDelete.id) ?? null);
      onDeleted(toDelete.id);
      setToDelete(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Brisanje nije uspelo.');
    } finally {
      setDeleting(false);
    }
  }

  const today = todayIso();
  const groups: Group[] = ['today', 'week', 'older'];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <ThemedView style={[styles.panel, { paddingTop: insets.top + Spacing.three, paddingBottom: insets.bottom }]}>
          <View style={styles.header}>
            <ThemedText type="subtitle" style={styles.headerTitle}>
              Razgovori
            </ThemedText>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Zatvori meni">
              <ThemedText style={styles.close}>✕</ThemedText>
            </Pressable>
          </View>
          <Button title="＋  Novi razgovor" onPress={onNew} />

          <ScrollView contentContainerStyle={styles.list}>
            {items === null && !error && <ActivityIndicator style={styles.loading} />}
            {error && (
              <ThemedText type="small" style={styles.error}>
                {error}
              </ThemedText>
            )}
            {items?.length === 0 && (
              <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
                Još nema sačuvanih razgovora. Svaki razgovor sa FixMe asistentom se ovde čuva u celosti.
              </ThemedText>
            )}
            {items &&
              groups.map((group) => {
                const inGroup = items.filter((c) => groupOf(c.updatedAt, today) === group);
                if (inGroup.length === 0) return null;
                return (
                  <View key={group} style={styles.group}>
                    <ThemedText type="small" themeColor="textSecondary" style={styles.groupTitle}>
                      {GROUP_TITLES[group].toUpperCase()}
                    </ThemedText>
                    {inGroup.map((item) => {
                      const device = item.deviceId ? devices[item.deviceId] : undefined;
                      const catalog = item.catalogId ? findCatalogRepair(item.catalogId) : undefined;
                      const tag = device
                        ? { text: deviceTitle(device), color: CATEGORY_STYLE[device.category].color }
                        : catalog
                          ? { text: `Katalog: ${catalog.title}`, color: CATALOG_CATEGORIES[catalog.category].color }
                          : null;
                      const active = item.id === activeId;
                      return (
                        <Pressable
                          key={item.id}
                          onPress={() => onSelect(item.id)}
                          style={({ pressed }) => pressed && styles.dimmed}>
                          <ThemedView
                            type={active ? 'backgroundSelected' : 'backgroundElement'}
                            style={[styles.item, active && styles.itemActive]}>
                            <View style={styles.flex}>
                              <ThemedText type="smallBold" numberOfLines={2}>
                                {item.title}
                              </ThemedText>
                              <View style={styles.meta}>
                                <ThemedText type="small" themeColor="textSecondary">
                                  {whenText(item.updatedAt, today)} · {item.messageCount} poruka
                                </ThemedText>
                              </View>
                              {tag && (
                                <ThemedText type="small" style={{ color: tag.color }} numberOfLines={1}>
                                  {tag.text}
                                </ThemedText>
                              )}
                            </View>
                            <Pressable
                              onPress={() => setToDelete(item)}
                              hitSlop={8}
                              accessibilityLabel="Obriši razgovor"
                              style={({ pressed }) => pressed && styles.dimmed}>
                              <ThemedText style={styles.trash}>🗑</ThemedText>
                            </Pressable>
                          </ThemedView>
                        </Pressable>
                      );
                    })}
                  </View>
                );
              })}
          </ScrollView>
        </ThemedView>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Zatvori meni" />
      </View>

      <ConfirmDialog
        visible={toDelete !== null}
        icon="🗑"
        title="Obrisati razgovor?"
        message={`„${toDelete?.title ?? ''}“ će biti trajno obrisan. Sačuvane popravke ostaju.`}
        confirmLabel="Obriši"
        destructive
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  panel: {
    width: '86%',
    maxWidth: 360,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
    borderTopRightRadius: Spacing.four,
    borderBottomRightRadius: Spacing.four,
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 24, lineHeight: 30 },
  close: { fontSize: 20, lineHeight: 26, color: PRIMARY },
  list: { gap: Spacing.three, paddingBottom: Spacing.four },
  loading: { marginTop: Spacing.four },
  error: { color: '#D63B3B' },
  emptyText: { textAlign: 'center', marginTop: Spacing.three },
  group: { gap: Spacing.two },
  groupTitle: { letterSpacing: 0.5, paddingHorizontal: Spacing.one },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  itemActive: { borderColor: PRIMARY },
  flex: { flex: 1, gap: Spacing.half },
  meta: { flexDirection: 'row', alignItems: 'center' },
  trash: { fontSize: 18, lineHeight: 24, opacity: 0.7 },
  dimmed: { opacity: 0.6 },
});
