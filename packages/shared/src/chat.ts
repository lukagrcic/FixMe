import { z } from 'zod';
import { ChatDeviceSchema } from './device.js';
import { KnowledgeSourceSchema } from './knowledge.js';
import { UserProfileSchema } from './profile.js';

/** Težina popravke. POZOVI_MAJSTORA znači da korisnik ne treba sam da radi popravku. */
export const DifficultySchema = z.enum(['LAKO', 'SREDNJE', 'TESKO', 'POZOVI_MAJSTORA']);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  LAKO: 'Lako',
  SREDNJE: 'Srednje',
  TESKO: 'Teško',
  POZOVI_MAJSTORA: 'Pozovite majstora',
};

export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(4000),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

/** Telo zahteva za POST /chat. Klijent šalje celu istoriju razgovora. */
export const ChatRequestSchema = z.object({
  profile: UserProfileSchema,
  messages: z.array(ChatMessageSchema).min(1).max(40),
  /** Uređaj iz "Mojih uređaja", ako je chat pokrenut sa kartice uređaja. */
  device: ChatDeviceSchema.optional(),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

/** Uređaj ili element o kom se radi, onoliko koliko se zna. */
export const DeviceInfoSchema = z.object({
  category: z.string().describe('Vrsta uređaja ili elementa, npr. "veš mašina", "slavina", "ruter"'),
  brand: z.string().nullable().describe('Marka ako je poznata, inače null'),
  model: z.string().nullable().describe('Model ako je poznat, inače null'),
});
export type DeviceInfo = z.infer<typeof DeviceInfoSchema>;

/**
 * Strukturisan odgovor AI asistenta. Isti oblik vraća i slobodan chat i vođeni tok.
 * - NEED_INFO: asistent traži još podataka (missingInfo nije prazno, steps je prazno)
 * - DIAGNOSIS: asistent zna dovoljno i daje težinu i postupak
 */
export const AssistantReplySchema = z.object({
  status: z.enum(['NEED_INFO', 'DIAGNOSIS']),
  message: z.string().describe('Tekst koji se prikazuje korisniku, prilagođen njegovom profilu'),
  missingInfo: z.array(z.string()).describe('Podaci koji još nedostaju; prazno kad je status DIAGNOSIS'),
  device: DeviceInfoSchema.nullable(),
  difficulty: DifficultySchema.nullable().describe('null dok je status NEED_INFO'),
  difficultyReason: z.string().nullable(),
  steps: z.array(z.string()).describe('Koraci popravke redom; prazno ako je NEED_INFO ili POZOVI_MAJSTORA'),
  tools: z.array(z.string()).describe('Alat i materijal potreban za popravku'),
  partsNeeded: z.array(z.string()).describe('Rezervni delovi koje treba nabaviti, ako ih ima'),
  safetyWarnings: z.array(z.string()),
});
export type AssistantReply = z.infer<typeof AssistantReplySchema>;

/**
 * Ono što backend vraća klijentu: odgovor AI-ja + izvori iz baze uputstava koje je backend ubacio u prompt.
 * sources ne generiše model, već backend, pa se ne može izmisliti.
 */
export const ChatResponseSchema = AssistantReplySchema.extend({
  sources: z.array(KnowledgeSourceSchema),
});
export type ChatResponse = z.infer<typeof ChatResponseSchema>;
