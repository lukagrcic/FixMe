import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { ActivityIndicator, useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { AuthScreen } from '@/components/auth-screen';
import { OnboardingScreen } from '@/components/onboarding-screen';
import { ThemedView } from '@/components/themed-view';
import { AuthProvider, useAuth } from '@/lib/auth-context';
import { KeyboardRoot } from '@/lib/keyboard';
import { ProfileProvider, useProfile } from '@/lib/profile-context';

SplashScreen.preventAutoHideAsync();

function Spinner() {
  return (
    <ThemedView style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator />
    </ThemedView>
  );
}

/** Redosled ekrana: učitavanje, prijava, anketa (samo prvi put), pa aplikacija. */
function Gate() {
  const { session, loading } = useAuth();
  const { status } = useProfile();

  if (loading) return <Spinner />;
  if (!session) return <AuthScreen />;
  if (status === 'loading') return <Spinner />;
  if (status === 'missing') return <OnboardingScreen />;
  return <AppTabs />;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <KeyboardRoot>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AuthProvider>
          <ProfileProvider>
            <AnimatedSplashOverlay />
            <Gate />
          </ProfileProvider>
        </AuthProvider>
      </ThemeProvider>
    </KeyboardRoot>
  );
}
