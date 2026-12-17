import { z } from 'zod';
import { addDays, daysBetween, DeviceCategorySchema } from './device.js';
import { KnowledgeSourceSchema } from './knowledge.js';

/** POST /maintenance/templates: koja redovna održavanja preporučuje uputstvo za ovaj uređaj. */
export const MaintenanceTemplatesRequestSchema = z.object({
  category: DeviceCategorySchema,
  brand: z.string().trim().max(60).optional(),
});
export type MaintenanceTemplatesRequest = z.infer<typeof MaintenanceTemplatesRequestSchema>;

export const MaintenanceTemplateSchema = z.object({
  task: z.string(),
  intervalDays: z.number().int().positive(),
  frequency: z.string().nullable(),
  steps: z.array(z.string()),
});
export type MaintenanceTemplate = z.infer<typeof MaintenanceTemplateSchema>;

export const MaintenanceTemplatesResponseSchema = z.object({
  templates: z.array(MaintenanceTemplateSchema),
  sources: z.array(KnowledgeSourceSchema),
});
export type MaintenanceTemplatesResponse = z.infer<typeof MaintenanceTemplatesResponseSchema>;

/** Zakazano održavanje jednog uređaja (red u tabeli maintenance_tasks). */
export interface MaintenanceTask {
  id: string;
  deviceId: string;
  title: string;
  intervalDays: number;
  steps: string[];
  /** ISO datum sledećeg održavanja */
  nextDue: string;
  lastDone?: string;
}

/** Posle odrađenog održavanja: sledeći rok je danas + interval. */
export function nextDueAfterDone(today: string, intervalDays: number): string {
  return addDays(today, intervalDays);
}

export type DueStatus =
  | { kind: 'KASNI'; days: number }
  | { kind: 'DANAS' }
  | { kind: 'USKORO'; days: number }
  | { kind: 'KASNIJE'; days: number };

/** USKORO = u narednih 7 dana. */
export function dueStatus(nextDue: string, today: string): DueStatus {
  const days = daysBetween(today, nextDue);
  if (days < 0) return { kind: 'KASNI', days: -days };
  if (days === 0) return { kind: 'DANAS' };
  if (days <= 7) return { kind: 'USKORO', days };
  return { kind: 'KASNIJE', days };
}

/** Lista održavanja: najbliži rok prvi. */
export function sortByDue<T extends Pick<MaintenanceTask, 'nextDue' | 'title'>>(tasks: T[]): T[] {
  return [...tasks].sort((a, b) => a.nextDue.localeCompare(b.nextDue) || a.title.localeCompare(b.title));
}
