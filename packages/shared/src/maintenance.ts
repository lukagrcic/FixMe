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

/**
 * Kratak natpis za rok, za oznaku pored datuma: "Kasni 3 d.", "Danas", "Sutra", "Za 4 dana",
 * "> 1 ned.", "> 2 ned.", "> 1 mes.", "> 3 mes.". `days` je broj dana do roka (negativno = kasni).
 */
export function dueLabel(nextDue: string, today: string): { label: string; days: number } {
  const days = daysBetween(today, nextDue);
  if (days < 0) return { label: `Kasni ${-days} d.`, days };
  if (days === 0) return { label: 'Danas', days };
  if (days === 1) return { label: 'Sutra', days };
  if (days < 7) return { label: `Za ${days} dana`, days };
  if (days < 14) return { label: '> 1 ned.', days };
  if (days < 30) return { label: '> 2 ned.', days };
  return { label: `> ${Math.floor(days / 30)} mes.`, days };
}

/** Lista održavanja: najbliži rok prvi. */
export function sortByDue<T extends Pick<MaintenanceTask, 'nextDue' | 'title'>>(tasks: T[]): T[] {
  return [...tasks].sort((a, b) => a.nextDue.localeCompare(b.nextDue) || a.title.localeCompare(b.title));
}
