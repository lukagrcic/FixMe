import { nextDueAfterDone, sortByDue, todayIso, addDays, type MaintenanceTask, type UserDevice } from '@fixme/shared';

import { maintenanceTemplates } from './api';
import { supabase } from './supabase';

/** Održavanje sa podacima o uređaju, za zajedničku listu na tabu "Moji uređaji". */
export interface MaintenanceItem extends MaintenanceTask {
  device: Pick<UserDevice, 'id' | 'category' | 'brand' | 'model' | 'nickname'>;
}

const COLUMNS =
  'id, device_id, title, interval_days, steps, next_due, last_done, devices(id, category, brand, model, nickname)';

interface Row {
  id: string;
  device_id: string;
  title: string;
  interval_days: number;
  steps: unknown;
  next_due: string;
  last_done: string | null;
  devices: { id: string; category: UserDevice['category']; brand: string | null; model: string | null; nickname: string | null } | null;
}

function fromRow(row: Row): MaintenanceItem {
  return {
    id: row.id,
    deviceId: row.device_id,
    title: row.title,
    intervalDays: row.interval_days,
    steps: Array.isArray(row.steps) ? row.steps.filter((s): s is string => typeof s === 'string') : [],
    nextDue: row.next_due,
    lastDone: row.last_done ?? undefined,
    device: {
      id: row.device_id,
      category: row.devices?.category ?? 'DRUGO',
      brand: row.devices?.brand ?? undefined,
      model: row.devices?.model ?? undefined,
      nickname: row.devices?.nickname ?? undefined,
    },
  };
}

/** Sva održavanja (ili samo za jedan uređaj), najbliži rok prvi. */
export async function listMaintenance(deviceId?: string): Promise<MaintenanceItem[]> {
  let query = supabase.from('maintenance_tasks').select(COLUMNS);
  if (deviceId) query = query.eq('device_id', deviceId);
  const { data, error } = await query;
  if (error) throw new Error('Učitavanje održavanja nije uspelo.');
  return sortByDue((data as unknown as Row[]).map(fromRow));
}

export async function getMaintenance(id: string): Promise<MaintenanceItem | null> {
  const { data, error } = await supabase.from('maintenance_tasks').select(COLUMNS).eq('id', id).maybeSingle();
  if (error) throw new Error('Učitavanje održavanja nije uspelo.');
  return data ? fromRow(data as unknown as Row) : null;
}

/**
 * Pravi održavanja za uređaj po preporukama iz uputstva (backend, baza znanja).
 * Prvi rok je danas + interval. Postojeća održavanja uređaja se brišu (npr. posle promene marke).
 * Vraća broj napravljenih održavanja.
 */
export async function createTasksForDevice(device: Pick<UserDevice, 'id' | 'category' | 'brand'>): Promise<number> {
  const { templates } = await maintenanceTemplates({ category: device.category, brand: device.brand });
  await supabase.from('maintenance_tasks').delete().eq('device_id', device.id);
  if (templates.length === 0) return 0;

  const today = todayIso();
  const { error } = await supabase.from('maintenance_tasks').insert(
    templates.map((t) => ({
      device_id: device.id,
      title: t.task,
      interval_days: t.intervalDays,
      steps: t.steps,
      next_due: addDays(today, t.intervalDays),
    })),
  );
  if (error) throw new Error('Održavanja nisu sačuvana.');
  return templates.length;
}

/** Odrađeno danas: sledeći rok se pomera za interval, pa se zadatak pomera niže u listi. */
export async function markMaintenanceDone(task: Pick<MaintenanceTask, 'id' | 'intervalDays'>): Promise<string> {
  const today = todayIso();
  const nextDue = nextDueAfterDone(today, task.intervalDays);
  const { error } = await supabase
    .from('maintenance_tasks')
    .update({ last_done: today, next_due: nextDue })
    .eq('id', task.id);
  if (error) throw new Error('Čuvanje nije uspelo. Proverite internet i pokušajte ponovo.');
  return nextDue;
}
