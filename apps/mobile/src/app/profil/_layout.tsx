import { Stack } from 'expo-router';

/** Stek ekrana unutar taba "Profil". */
export default function ProfileLayout() {
  return (
    <Stack screenOptions={{ headerBackTitle: 'Nazad' }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="prilagodjavanje" options={{ title: 'Prilagođavanje' }} />
      <Stack.Screen name="popravke" options={{ title: 'Sve moje popravke' }} />
      <Stack.Screen name="popravka" options={{ title: 'Popravka' }} />
    </Stack>
  );
}
