import { z } from 'zod';
import { ChatMessageSchema } from './chat.js';
import { ChatDeviceSchema } from './device.js';
import { UserProfileSchema } from './profile.js';

/** POST /repairs/summary: korisnik je kliknuo "Rešeno", AI izvlači šta je pomoglo. */
export const RepairSummaryRequestSchema = z.object({
  profile: UserProfileSchema,
  messages: z.array(ChatMessageSchema).min(2).max(40),
  device: ChatDeviceSchema.optional(),
});
export type RepairSummaryRequest = z.infer<typeof RepairSummaryRequestSchema>;

export const RepairSummarySchema = z.object({
  title: z.string().describe('Kratak naziv popravke, 2 do 6 reči, npr. "Čišćenje filtera pumpe"'),
  problem: z.string().describe('Jedna ili dve rečenice: šta je bio problem'),
  solution: z.string().describe('Jedna ili dve rečenice: šta je na kraju rešilo problem'),
  steps: z.array(z.string()).describe('Samo koraci koji su doveli do rešenja, redom, kratko'),
  tools: z.array(z.string()).describe('Alat i materijal koji je korišćen'),
});
export type RepairSummary = z.infer<typeof RepairSummarySchema>;

/** Sačuvana popravka (red u tabeli repairs). */
export interface RepairRecord extends RepairSummary {
  id: string;
  /** Uređaj uz koji je popravka sačuvana; prazno za popravke bez uređaja (npr. sijalica iz kataloga). */
  deviceId?: string;
  maintenanceTaskId?: string;
  /** Popravka urađena po uputstvu iz kataloga. */
  catalogId?: string;
  createdAt: string;
}
