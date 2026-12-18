import { formatSerbianDate, MONTH_NAMES, monthGrid, todayIso, WEEKDAY_SHORT } from '@fixme/shared';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Button, PRIMARY } from './button';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

interface DateFieldProps {
  label: string;
  hint?: string;
  /** ISO datum ili undefined (nije izabran). */
  value?: string;
  onChange: (iso: string | undefined) => void;
  /** Najkasniji dozvoljeni datum (ISO). Podrazumevano danas. */
  maxDate?: string;
}

function parts(iso: string): { year: number; month: number } {
  const [year, month] = iso.split('-').map(Number);
  return { year, month };
}

/** Polje za datum: dodir otvara kalendar (bez kucanja u formatu dd.mm.gggg.). Radi i na webu. */
export function DateField({ label, hint, value, onChange, maxDate = todayIso() }: DateFieldProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => parts(value ?? maxDate));

  function show() {
    setView(parts(value ?? maxDate));
    setOpen(true);
  }

  function pick(iso: string) {
    onChange(iso);
    setOpen(false);
  }

  /** Pomeranje za broj meseci (-12 = godinu dana unazad). */
  function move(months: number) {
    const total = view.year * 12 + (view.month - 1) + months;
    setView({ year: Math.floor(total / 12), month: (total % 12) + 1 });
  }

  const max = parts(maxDate);
  const canGoForward = (months: number) => view.year * 12 + view.month + months <= max.year * 12 + max.month;
  const today = todayIso();

  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <Pressable onPress={show} accessibilityRole="button" style={({ pressed }) => pressed && styles.dimmed}>
        <ThemedView type="backgroundElement" style={styles.input}>
          <ThemedText themeColor={value ? 'text' : 'textSecondary'} style={styles.flex}>
            {value ? formatSerbianDate(value) : 'Izaberite datum'}
          </ThemedText>
          <ThemedText>📅</ThemedText>
        </ThemedView>
      </Pressable>
      {hint && (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      )}
      {value && (
        <Pressable onPress={() => onChange(undefined)}>
          <ThemedText type="linkPrimary">Ukloni datum</ThemedText>
        </Pressable>
      )}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          {/* dodir unutar kalendara ne zatvara prozor */}
          <Pressable onPress={() => undefined}>
            <ThemedView style={styles.sheet}>
              <View style={styles.header}>
                <NavButton label="«" onPress={() => move(-12)} />
                <NavButton label="‹" onPress={() => move(-1)} />
                <ThemedText type="smallBold" style={styles.monthTitle}>
                  {MONTH_NAMES[view.month - 1]} {view.year}.
                </ThemedText>
                <NavButton label="›" onPress={() => move(1)} disabled={!canGoForward(1)} />
                <NavButton label="»" onPress={() => move(12)} disabled={!canGoForward(12)} />
              </View>

              <View style={styles.week}>
                {WEEKDAY_SHORT.map((day) => (
                  <ThemedText key={day} type="small" themeColor="textSecondary" style={styles.weekday}>
                    {day}
                  </ThemedText>
                ))}
              </View>

              {monthGrid(view.year, view.month).map((week, i) => (
                <View key={i} style={styles.week}>
                  {week.map((iso, j) => {
                    if (!iso) return <View key={j} style={styles.day} />;
                    const disabled = iso > maxDate;
                    const selected = iso === value;
                    return (
                      <Pressable
                        key={iso}
                        disabled={disabled}
                        onPress={() => pick(iso)}
                        style={[
                          styles.day,
                          selected && { backgroundColor: PRIMARY },
                          iso === today && !selected && { borderColor: PRIMARY, borderWidth: 1 },
                          disabled && styles.disabled,
                        ]}>
                        <ThemedText style={selected ? styles.selectedText : { color: theme.text }}>
                          {Number(iso.slice(8))}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              ))}

              <View style={styles.actions}>
                <Button title="Danas" variant="secondary" onPress={() => pick(today)} style={styles.flex} />
                <Button title="Zatvori" variant="secondary" onPress={() => setOpen(false)} style={styles.flex} />
              </View>
            </ThemedView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function NavButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [styles.nav, (pressed || disabled) && styles.dimmed]}>
      <ThemedText type="smallBold" style={styles.navText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.two },
  input: {
    minHeight: 48,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex: { flex: 1 },
  dimmed: { opacity: 0.4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: Spacing.three },
  sheet: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 380,
    borderRadius: Spacing.four,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.two },
  monthTitle: { flex: 1, textAlign: 'center', fontSize: 17 },
  nav: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  navText: { fontSize: 20, lineHeight: 24, color: PRIMARY },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center' },
  day: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  disabled: { opacity: 0.25 },
  selectedText: { color: '#ffffff', fontWeight: '700' },
  actions: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.two },
});
