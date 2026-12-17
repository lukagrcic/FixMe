import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { SUPABASE_CONFIGURED } from '@/lib/supabase';

/** Prijava i registracija (mejl + lozinka). */
export function AuthScreen() {
  const theme = useTheme();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const canSubmit = email.includes('@') && password.length >= 6 && !busy;

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    if (mode === 'login') {
      setError(await signIn(email, password));
    } else {
      const result = await signUp(email, password);
      setError(result.error);
      if (!result.error && result.needsConfirmation) {
        setInfo('Poslali smo vam mejl. Otvorite link za potvrdu, pa se prijavite.');
        setMode('login');
      }
    }
    setBusy(false);
  }

  const inputStyle = [styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }];

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <ThemedText type="title">FixMe</ThemedText>
            <ThemedText themeColor="textSecondary">
              Pomoćnik za male kućne popravke. {mode === 'login' ? 'Prijavite se' : 'Napravite nalog'} da nastavite.
            </ThemedText>

            {!SUPABASE_CONFIGURED && (
              <ThemedText type="small" style={styles.error}>
                Nedostaje podešavanje naloga. U apps/mobile/.env upišite EXPO_PUBLIC_SUPABASE_URL i
                EXPO_PUBLIC_SUPABASE_KEY, pa ponovo pokrenite aplikaciju.
              </ThemedText>
            )}

            <TextInput
              style={inputStyle}
              placeholder="Mejl"
              placeholderTextColor={theme.textSecondary}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
            />
            <TextInput
              style={inputStyle}
              placeholder="Lozinka (najmanje 6 karaktera)"
              placeholderTextColor={theme.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              textContentType={mode === 'login' ? 'password' : 'newPassword'}
              onSubmitEditing={submit}
            />

            {error && (
              <ThemedText type="small" style={styles.error}>
                {error}
              </ThemedText>
            )}
            {info && <ThemedText type="small">{info}</ThemedText>}

            <Pressable
              onPress={submit}
              disabled={!canSubmit || !SUPABASE_CONFIGURED}
              style={({ pressed }) => [
                styles.button,
                (pressed || !canSubmit || !SUPABASE_CONFIGURED) && styles.dimmed,
              ]}>
              {busy ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <ThemedText type="smallBold" style={styles.buttonText}>
                  {mode === 'login' ? 'Prijavi se' : 'Registruj se'}
                </ThemedText>
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError(null);
                setInfo(null);
              }}>
              <ThemedText type="linkPrimary">
                {mode === 'login' ? 'Nemate nalog? Registrujte se' : 'Već imate nalog? Prijavite se'}
              </ThemedText>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  content: { flexGrow: 1, justifyContent: 'center', padding: Spacing.four, gap: Spacing.three },
  input: { minHeight: 48, borderRadius: Spacing.three, paddingHorizontal: Spacing.three, fontSize: 16 },
  button: {
    backgroundColor: '#208AEF',
    borderRadius: Spacing.three,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: '#ffffff' },
  error: { color: '#D63B3B' },
  dimmed: { opacity: 0.5 },
});
