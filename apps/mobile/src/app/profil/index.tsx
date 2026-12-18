import { AGE_GROUP_LABELS, REPAIR_EXPERIENCE_LABELS, TECH_LITERACY_LABELS, formatSerbianDate } from '@fixme/shared';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DANGER, PRIMARY } from '@/components/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { useProfile } from '@/lib/profile-context';
import { supabase } from '@/lib/supabase';

interface Stats {
  devices: number;
  repairs: number;
  maintenance: number;
}

/** Broj redova u tabeli (RLS vraća samo korisnikove). Bez skidanja samih podataka. */
async function countRows(table: 'devices' | 'repairs' | 'maintenance_tasks'): Promise<number> {
  const { count } = await supabase.from(table).select('id', { count: 'exact', head: true });
  return count ?? 0;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.sectionTitle}>
        {title.toUpperCase()}
      </ThemedText>
      <ThemedView type="backgroundElement" style={styles.group}>
        {children}
      </ThemedView>
    </View>
  );
}

/** Red u listi podešavanja: ikonica, naslov, opis i strelica ako vodi dalje. */
function Row({
  icon,
  title,
  subtitle,
  onPress,
  danger,
  last,
}: {
  icon: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  danger?: boolean;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [styles.row, !last && styles.rowDivider, pressed && styles.dimmed]}>
      <ThemedText style={styles.rowIcon}>{icon}</ThemedText>
      <View style={styles.flex}>
        <ThemedText style={danger ? { color: DANGER } : undefined}>{title}</ThemedText>
        {subtitle && (
          <ThemedText type="small" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        )}
      </View>
      {onPress && !danger && (
        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.chevron}>
          ›
        </ThemedText>
      )}
    </Pressable>
  );
}

function Stat({ value, label, onPress }: { value: number | null; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.flex, pressed && styles.dimmed]}>
      <ThemedView type="backgroundElement" style={styles.stat}>
        <ThemedText type="subtitle" style={styles.statValue}>
          {value ?? '–'}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

/** Pregled naloga: ko je prijavljen, kratka statistika i podešavanja u posebnim stavkama. */
export default function ProfileScreen() {
  const { profile } = useProfile();
  const { session, signOut } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useFocusEffect(
    useCallback(() => {
      Promise.all([countRows('devices'), countRows('repairs'), countRows('maintenance_tasks')])
        .then(([devices, repairs, maintenance]) => setStats({ devices, repairs, maintenance }))
        .catch(() => setStats(null));
    }, []),
  );

  const email = session?.user.email ?? '';
  const initial = (email[0] ?? '?').toUpperCase();
  const memberSince = session?.user.created_at ? formatSerbianDate(session.user.created_at.slice(0, 10)) : null;
  const personalization = [
    AGE_GROUP_LABELS[profile.ageGroup],
    REPAIR_EXPERIENCE_LABELS[profile.repairExperience],
    TECH_LITERACY_LABELS[profile.techLiteracy],
  ].join(' · ');

  async function logout() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
      setConfirmOpen(false);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <View style={styles.avatar}>
              <ThemedText style={styles.avatarText}>{initial}</ThemedText>
            </View>
            <ThemedText type="smallBold" style={styles.email}>
              {email}
            </ThemedText>
            {memberSince && (
              <ThemedText type="small" themeColor="textSecondary">
                Koristi FixMe od {memberSince}
              </ThemedText>
            )}
          </View>

          <View style={styles.stats}>
            <Stat value={stats?.devices ?? null} label="uređaja" onPress={() => router.navigate('/uredjaji')} />
            <Stat value={stats?.repairs ?? null} label="popravki" onPress={() => router.push('/profil/popravke')} />
            <Stat
              value={stats?.maintenance ?? null}
              label="održavanja"
              onPress={() => router.navigate('/odrzavanje')}
            />
          </View>

          <Section title="Aktivnost">
            <Row
              icon="🛠️"
              title="Sve moje popravke"
              subtitle="Sa sažetkom, i uz uređaj i bez njega"
              onPress={() => router.push('/profil/popravke')}
              last
            />
          </Section>

          <Section title="Podešavanja">
            <Row
              icon="🗣️"
              title="Kako FixMe priča sa vama"
              subtitle={personalization}
              onPress={() => router.push('/profil/prilagodjavanje')}
              last
            />
          </Section>

          <Section title="Nalog">
            <Row icon="✉️" title="Mejl" subtitle={email} />
            <Row icon="↩️" title="Odjavi se" onPress={() => setConfirmOpen(true)} danger last />
          </Section>

          <ThemedText type="small" themeColor="textSecondary" style={styles.footer}>
            FixMe · AI pomoćnik za kućne popravke
          </ThemedText>
        </ScrollView>
      </SafeAreaView>

      <ConfirmDialog
        visible={confirmOpen}
        icon="👋"
        title="Odjava"
        message={`Odjavljujete se sa naloga ${email}. Vaši uređaji i popravke ostaju sačuvani i čekaju vas kad se ponovo prijavite.`}
        confirmLabel="Odjavi se"
        destructive
        busy={signingOut}
        onConfirm={logout}
        onCancel={() => setConfirmOpen(false)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  content: { padding: Spacing.three, gap: Spacing.four, paddingBottom: BottomTabInset + Spacing.four },
  flex: { flex: 1 },
  dimmed: { opacity: 0.6 },
  header: { alignItems: 'center', gap: Spacing.one, paddingTop: Spacing.three },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  avatarText: { color: '#ffffff', fontSize: 32, lineHeight: 40, fontWeight: '700' },
  email: { fontSize: 17 },
  stats: { flexDirection: 'row', gap: Spacing.two },
  stat: { alignItems: 'center', paddingVertical: Spacing.three, borderRadius: Spacing.three },
  statValue: { fontSize: 26, lineHeight: 32 },
  section: { gap: Spacing.two },
  sectionTitle: { paddingHorizontal: Spacing.two, letterSpacing: 0.5 },
  group: { borderRadius: Spacing.three, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    minHeight: 56,
  },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(128,128,128,0.35)' },
  rowIcon: { fontSize: 20, lineHeight: 26, width: 28, textAlign: 'center' },
  chevron: { fontSize: 22, lineHeight: 26 },
  footer: { textAlign: 'center' },
});
