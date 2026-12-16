import { DEFAULT_PROFILE, type UserProfile } from '@fixme/shared';
import { createContext, useContext, useState, type ReactNode } from 'react';

/**
 * Profil iz ankete. Za sada živi samo u memoriji aplikacije;
 * u sledećem koraku se posle registracije čuva u Supabase bazi.
 */
interface ProfileContextValue {
  profile: UserProfile;
  setProfile: (profile: UserProfile) => void;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  return <ProfileContext value={{ profile, setProfile }}>{children}</ProfileContext>;
}

export function useProfile(): ProfileContextValue {
  const value = useContext(ProfileContext);
  if (!value) throw new Error('useProfile mora da se koristi unutar ProfileProvider');
  return value;
}
