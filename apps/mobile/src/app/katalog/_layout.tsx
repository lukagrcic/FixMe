import { Stack } from 'expo-router';

/** Stek ekrana unutar taba "Katalog". */
export default function CatalogLayout() {
  return (
    <Stack screenOptions={{ headerBackTitle: 'Nazad' }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="kategorija/[kategorija]" options={{ title: 'Kategorija' }} />
      <Stack.Screen name="[id]" options={{ title: 'Popravka' }} />
      <Stack.Screen name="chat" options={{ title: 'Pitaj FixMe' }} />
      <Stack.Screen name="popravka" options={{ title: 'Popravka' }} />
    </Stack>
  );
}
