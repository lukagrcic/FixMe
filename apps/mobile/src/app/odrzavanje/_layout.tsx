import { Stack } from 'expo-router';

/** Stek ekrana unutar taba "Održavanje". Čet i sažetak su isti ekrani kao u "Mojim uređajima". */
export default function MaintenanceLayout() {
  return (
    <Stack screenOptions={{ headerBackTitle: 'Nazad' }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="chat" options={{ title: 'Pomoć' }} />
      <Stack.Screen name="popravka" options={{ title: 'Popravka' }} />
    </Stack>
  );
}
