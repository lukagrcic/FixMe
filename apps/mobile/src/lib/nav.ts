import { useSegments } from 'expo-router';

/**
 * Čet i sažetak popravke postoje u dva taba ("Moji uređaji" i "Održavanje").
 * Otvaramo ih u tabu u kom je korisnik, da dugme "Nazad" vrati na pravo mesto.
 */
export type StackBase = 'uredjaji' | 'odrzavanje' | 'katalog' | 'profil';

export function useStackBase(): StackBase {
  const segments = useSegments() as string[];
  if (segments[0] === 'odrzavanje' || segments[0] === 'katalog' || segments[0] === 'profil') return segments[0];
  return 'uredjaji';
}

/** Čet za uređaj (sa kartice ili iz održavanja). Katalog ima svoj čet bez uređaja, pa ide na "Moji uređaji". */
export function chatPath(base: StackBase) {
  return base === 'odrzavanje' ? ('/odrzavanje/chat' as const) : ('/uredjaji/chat' as const);
}

export function repairPath(base: StackBase) {
  if (base === 'odrzavanje') return '/odrzavanje/popravka' as const;
  if (base === 'katalog') return '/katalog/popravka' as const;
  if (base === 'profil') return '/profil/popravka' as const;
  return '/uredjaji/popravka' as const;
}
