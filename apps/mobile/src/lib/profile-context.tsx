import {
  AgeGroupSchema,
  DEFAULT_PROFILE,
  RepairExperienceSchema,
  TechLiteracySchema,
  type UserProfile,
} from '@fixme/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAuth } from './auth-context';
import { supabase } from './supabase';

/**
 * Profil iz ankete, sačuvan u Supabase tabeli `profiles` (jedan red po korisniku).
 * status: 'loading' dok se čita, 'missing' dok korisnik nije popunio anketu, 'ready' kad profil postoji.
 */
type ProfileStatus = 'loading' | 'missing' | 'ready';

interface ProfileContextValue {
  profile: UserProfile;
  status: ProfileStatus;
  /** Menja profil u aplikaciji i čuva ga u bazi. Vraća poruku greške ili null. */
  saveProfile: (profile: UserProfile) => Promise<string | null>;
  setProfile: (profile: UserProfile) => void;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [profile, setProfileState] = useState<UserProfile>(DEFAULT_PROFILE);
  const [status, setStatus] = useState<ProfileStatus>('loading');

  useEffect(() => {
    if (!userId) {
      setProfileState(DEFAULT_PROFILE);
      setStatus('loading');
      return;
    }
    let cancelled = false;
    setStatus('loading');
    supabase
      .from('profiles')
      .select('age_group, repair_experience, tech_literacy')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        const ageGroup = AgeGroupSchema.safeParse(data?.age_group);
        const repairExperience = RepairExperienceSchema.safeParse(data?.repair_experience);
        const techLiteracy = TechLiteracySchema.safeParse(data?.tech_literacy);
        if (ageGroup.success && repairExperience.success && techLiteracy.success) {
          setProfileState({
            ageGroup: ageGroup.data,
            repairExperience: repairExperience.data,
            techLiteracy: techLiteracy.data,
          });
          setStatus('ready');
        } else {
          setStatus('missing');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const saveProfile = useCallback(
    async (next: UserProfile): Promise<string | null> => {
      if (!userId) return 'Niste prijavljeni.';
      const { error } = await supabase.from('profiles').upsert({
        id: userId,
        age_group: next.ageGroup,
        repair_experience: next.repairExperience,
        tech_literacy: next.techLiteracy,
        updated_at: new Date().toISOString(),
      });
      if (error) return 'Profil nije sačuvan. Proverite vezu i pokušajte ponovo.';
      setProfileState(next);
      setStatus('ready');
      return null;
    },
    [userId],
  );

  const value = useMemo<ProfileContextValue>(
    () => ({
      profile,
      status,
      saveProfile,
      setProfile: (next) => {
        setProfileState(next);
        void saveProfile(next);
      },
    }),
    [profile, status, saveProfile],
  );

  return <ProfileContext value={value}>{children}</ProfileContext>;
}

export function useProfile(): ProfileContextValue {
  const value = useContext(ProfileContext);
  if (!value) throw new Error('useProfile mora da se koristi unutar ProfileProvider');
  return value;
}
