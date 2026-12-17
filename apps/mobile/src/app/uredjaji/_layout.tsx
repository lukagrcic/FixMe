import { Stack } from 'expo-router';

/** Stek ekrana unutar taba "Moji uređaji". */
export default function DevicesLayout() {
  return (
    <Stack screenOptions={{ headerBackTitle: 'Nazad' }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="dodaj" options={{ title: 'Dodaj uređaj' }} />
      <Stack.Screen name="skeniraj" options={{ title: 'Skeniraj uređaj' }} />
      <Stack.Screen name="forma" options={{ title: 'Uređaj' }} />
      <Stack.Screen name="[id]" options={{ title: 'Uređaj' }} />
      <Stack.Screen name="chat" options={{ title: 'Pomoć' }} />
      <Stack.Screen name="popravke" options={{ title: 'Moje popravke' }} />
      <Stack.Screen name="popravka" options={{ title: 'Popravka' }} />
    </Stack>
  );
}
