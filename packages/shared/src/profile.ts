import { z } from 'zod';

/** Starosna grupa korisnika (iz ankete posle registracije). */
export const AgeGroupSchema = z.enum(['DO_25', 'OD_26_DO_40', 'OD_41_DO_60', 'PREKO_60']);
export type AgeGroup = z.infer<typeof AgeGroupSchema>;

/** Koliko je korisnik do sada sam popravljao stvari po kući. */
export const RepairExperienceSchema = z.enum(['POCETNIK', 'OSNOVNO', 'SREDNJE', 'NAPREDNO']);
export type RepairExperience = z.infer<typeof RepairExperienceSchema>;

/** Koliko se korisnik snalazi sa tehnologijom i tehničkim izrazima. */
export const TechLiteracySchema = z.enum(['NISKA', 'SREDNJA', 'VISOKA']);
export type TechLiteracy = z.infer<typeof TechLiteracySchema>;

export const UserProfileSchema = z.object({
  ageGroup: AgeGroupSchema,
  repairExperience: RepairExperienceSchema,
  techLiteracy: TechLiteracySchema,
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const DEFAULT_PROFILE: UserProfile = {
  ageGroup: 'OD_26_DO_40',
  repairExperience: 'OSNOVNO',
  techLiteracy: 'SREDNJA',
};

/** Tekstovi za prikaz u anketi i na profilu. */
export const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  DO_25: 'Do 25',
  OD_26_DO_40: '26–40',
  OD_41_DO_60: '41–60',
  PREKO_60: 'Preko 60',
};

export const REPAIR_EXPERIENCE_LABELS: Record<RepairExperience, string> = {
  POCETNIK: 'Nikad nisam ništa popravljao',
  OSNOVNO: 'Sitnice (sijalica, slavina)',
  SREDNJE: 'Snalazim se sa alatom',
  NAPREDNO: 'Majstor sam za sebe',
};

export const TECH_LITERACY_LABELS: Record<TechLiteracy, string> = {
  NISKA: 'Slabo se snalazim',
  SREDNJA: 'Snalazim se',
  VISOKA: 'Odlično se snalazim',
};
