import type { RepairRecord, RepairSummary, UserDevice } from '@fixme/shared';

import { supabase } from './supabase';

const COLUMNS = 'id, device_id, maintenance_task_id, catalog_id, title, problem, solution, steps, tools, created_at';

interface Row {
  id: string;
  device_id: string | null;
  maintenance_task_id: string | null;
  catalog_id: string | null;
  title: string;
  problem: string;
  solution: string;
  steps: unknown;
  tools: unknown;
  created_at: string;
}

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((s): s is string => typeof s === 'string') : [];

function fromRow(row: Row): RepairRecord {
  return {
    id: row.id,
    deviceId: row.device_id ?? undefined,
    maintenanceTaskId: row.maintenance_task_id ?? undefined,
    catalogId: row.catalog_id ?? undefined,
    title: row.title,
    problem: row.problem,
    solution: row.solution,
    steps: strings(row.steps),
    tools: strings(row.tools),
    createdAt: row.created_at,
  };
}

/** Popravke jednog uređaja, najnovija prva. */
export async function listRepairs(deviceId: string): Promise<RepairRecord[]> {
  const { data, error } = await supabase
    .from('repairs')
    .select(COLUMNS)
    .eq('device_id', deviceId)
    .order('created_at', { ascending: false });
  if (error) throw new Error('Učitavanje popravki nije uspelo.');
  return (data as Row[]).map(fromRow);
}

/** Popravka sa nazivom uređaja (ako postoji), za listu svih popravki. */
export interface RepairWithDevice extends RepairRecord {
  device?: Pick<UserDevice, 'category' | 'brand' | 'model' | 'nickname'>;
}

/** Sve popravke korisnika (sa uređajem i bez njega), najnovija prva. */
export async function listAllRepairs(): Promise<RepairWithDevice[]> {
  const { data, error } = await supabase
    .from('repairs')
    .select(`${COLUMNS}, devices(category, brand, model, nickname)`)
    .order('created_at', { ascending: false });
  if (error) throw new Error('Učitavanje popravki nije uspelo.');
  type JoinedRow = Row & {
    devices: {
      category: UserDevice['category'];
      brand: string | null;
      model: string | null;
      nickname: string | null;
    } | null;
  };
  return (data as unknown as JoinedRow[]).map((row) => ({
    ...fromRow(row),
    device: row.devices
      ? {
          category: row.devices.category,
          brand: row.devices.brand ?? undefined,
          model: row.devices.model ?? undefined,
          nickname: row.devices.nickname ?? undefined,
        }
      : undefined,
  }));
}

export async function getRepair(id: string): Promise<RepairRecord | null> {
  const { data, error } = await supabase.from('repairs').select(COLUMNS).eq('id', id).maybeSingle();
  if (error) throw new Error('Učitavanje popravke nije uspelo.');
  return data ? fromRow(data as Row) : null;
}

/**
 * Prethodni sažetak za ovo održavanje: prvo vezan za isti zadatak, pa popravka istog uređaja sa istim nazivom.
 * Ako postoji, "Kako se ovo radi?" otvara njega umesto novog razgovora.
 */
export async function findRepairForTask(task: {
  id: string;
  deviceId: string;
  title: string;
}): Promise<RepairRecord | null> {
  const linked = await supabase
    .from('repairs')
    .select(COLUMNS)
    .eq('maintenance_task_id', task.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (linked.data) return fromRow(linked.data as Row);

  const byTitle = await supabase
    .from('repairs')
    .select(COLUMNS)
    .eq('device_id', task.deviceId)
    .ilike('title', task.title)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return byTitle.data ? fromRow(byTitle.data as Row) : null;
}

/** Čuva popravku. `deviceId` je null za popravke bez uređaja (npr. sijalica ili brava iz kataloga). */
export async function saveRepair(
  deviceId: string | null,
  summary: RepairSummary,
  maintenanceTaskId?: string,
  catalogId?: string,
): Promise<RepairRecord> {
  const { data, error } = await supabase
    .from('repairs')
    .insert({
      device_id: deviceId,
      maintenance_task_id: maintenanceTaskId ?? null,
      catalog_id: catalogId ?? null,
      title: summary.title,
      problem: summary.problem,
      solution: summary.solution,
      steps: summary.steps,
      tools: summary.tools,
    })
    .select(COLUMNS)
    .single();
  if (error) throw new Error('Popravka nije sačuvana. Proverite internet i pokušajte ponovo.');
  return fromRow(data as Row);
}

export async function deleteRepair(id: string): Promise<void> {
  const { error } = await supabase.from('repairs').delete().eq('id', id);
  if (error) throw new Error('Brisanje nije uspelo.');
}
