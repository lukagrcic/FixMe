import { z } from 'zod';

/**
 * Sažeci uputstava proizvođača. Jedan zapis = jedna marka i vrsta uređaja (ili opšti zapis bez marke).
 * Ovo je oblik koji se čuva u bazi (tabela appliance_knowledge, kolona data) i u JSON fajlovima.
 */

export const ApplianceCategorySchema = z.enum(['VES_MASINA', 'SUDOMASINA', 'FRIZIDER']);
export type ApplianceCategory = z.infer<typeof ApplianceCategorySchema>;

export const APPLIANCE_CATEGORY_LABELS: Record<ApplianceCategory, string> = {
  VES_MASINA: 'veš mašina',
  SUDOMASINA: 'mašina za pranje sudova',
  FRIZIDER: 'frižider',
};

/** Kada korisnik treba da zove servis za ovaj kod. */
export const CallServiceSchema = z.enum(['NE', 'AKO_SE_PONAVLJA', 'ODMAH']);

export const ErrorCodeEntrySchema = z.object({
  /** Svi oblici pod kojima se kod pojavljuje, npr. ["E:03", "E03"] ili ["OE", "E03", "E21"]. */
  codes: z.array(z.string().min(1)).min(1),
  meaning: z.string(),
  userSteps: z.array(z.string()),
  callService: CallServiceSchema,
});
export type ErrorCodeEntry = z.infer<typeof ErrorCodeEntrySchema>;

export const TroubleshootingEntrySchema = z.object({
  symptom: z.string(),
  causes: z.array(z.string()),
  userSteps: z.array(z.string()),
  callServiceIf: z.string().nullable(),
});
export type TroubleshootingEntry = z.infer<typeof TroubleshootingEntrySchema>;

export const MaintenanceEntrySchema = z.object({
  task: z.string(),
  frequency: z.string().nullable(),
  /** Preporučeni razmak u danima za podsetnik; null = nije vremenski (po potrebi, kad se upali indikator...). */
  intervalDays: z.number().int().positive().nullable(),
  steps: z.array(z.string()),
});
export type MaintenanceEntry = z.infer<typeof MaintenanceEntrySchema>;

export const KnowledgeSourceSchema = z.object({
  title: z.string(),
  url: z.string().url(),
});
export type KnowledgeSource = z.infer<typeof KnowledgeSourceSchema>;

export const ApplianceKnowledgeSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  category: ApplianceCategorySchema,
  /** null = opšti zapis za vrstu uređaja, koristi se kad marka nije poznata. */
  brand: z.string().nullable(),
  /** Na koje modele/serije se zapis odnosi, rečima. */
  modelHint: z.string(),
  sources: z.array(KnowledgeSourceSchema).min(1),
  errorCodes: z.array(ErrorCodeEntrySchema),
  troubleshooting: z.array(TroubleshootingEntrySchema),
  maintenance: z.array(MaintenanceEntrySchema),
  safety: z.array(z.string()),
  notes: z.array(z.string()),
});
export type ApplianceKnowledge = z.infer<typeof ApplianceKnowledgeSchema>;
