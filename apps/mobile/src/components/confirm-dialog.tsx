import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { Button, DANGER, PRIMARY } from './button';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

interface ConfirmDialogProps {
  visible: boolean;
  icon: string;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Crveno dugme i ikonica (odjava, brisanje). */
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Prozor za potvrdu u stilu aplikacije (umesto sistemskog Alert-a), isti na Androidu, iOS-u i webu. */
export function ConfirmDialog({
  visible,
  icon,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Odustani',
  destructive,
  busy,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const color = destructive ? DANGER : PRIMARY;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        {/* dodir unutar prozora ga ne zatvara */}
        <Pressable onPress={() => undefined} style={styles.wrapper}>
          <ThemedView style={styles.dialog}>
            <View style={[styles.iconCircle, { backgroundColor: `${color}1F`, borderColor: `${color}55` }]}>
              <ThemedText style={styles.icon}>{icon}</ThemedText>
            </View>
            <ThemedText type="subtitle" style={styles.title}>
              {title}
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.message}>
              {message}
            </ThemedText>
            <View style={styles.actions}>
              <Button
                title={confirmLabel}
                variant={destructive ? 'destructive' : 'primary'}
                onPress={onConfirm}
                busy={busy}
              />
              <Button title={cancelLabel} variant="secondary" onPress={onCancel} disabled={busy} />
            </View>
          </ThemedView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: Spacing.four },
  wrapper: { width: '100%', maxWidth: 380, alignSelf: 'center' },
  dialog: { borderRadius: Spacing.four, padding: Spacing.four, alignItems: 'center', gap: Spacing.two },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  icon: { fontSize: 32, lineHeight: 40 },
  title: { fontSize: 22, lineHeight: 28, textAlign: 'center' },
  message: { textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: Spacing.two, marginTop: Spacing.three },
});
