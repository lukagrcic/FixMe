import {
  DeviceCategorySchema,
  DeviceInputSchema,
  WarrantyExtensionSchema,
  type DeviceInput,
  type UserDevice,
  type WarrantyExtension,
} from '@fixme/shared';

import { removePhotos } from './storage';
import { supabase } from './supabase';

/**
 * Rad sa tabelom `devices` direktno iz aplikacije.
 * RLS politike u bazi dozvoljavaju korisniku da vidi i menja samo svoje uređaje.
 */
const COLUMNS =
  'id, category, brand, model, serial_number, nickname, purchase_date, warranty_months, warranty_extension, label_photo_path, receipt_photo_path, created_at';

interface DeviceRow {
  id: string;
  category: string;
  brand: string | null;
  model: string | null;
  serial_number: string | null;
  nickname: string | null;
  purchase_date: string | null;
  warranty_months: number | null;
  warranty_extension: unknown;
  label_photo_path: string | null;
  receipt_photo_path: string | null;
  created_at: string;
}

function fromRow(row: DeviceRow): UserDevice {
  return {
    id: row.id,
    category: DeviceCategorySchema.catch('DRUGO').parse(row.category),
    brand: row.brand ?? undefined,
    model: row.model ?? undefined,
    serialNumber: row.serial_number ?? undefined,
    nickname: row.nickname ?? undefined,
    purchaseDate: row.purchase_date ?? undefined,
    warrantyMonths: row.warranty_months ?? undefined,
    // neispravan zapis u bazi ne sme da obori listu: tada kao da produženja nema
    warrantyExtension: WarrantyExtensionSchema.optional().catch(undefined).parse(row.warranty_extension ?? undefined),
    labelPhotoPath: row.label_photo_path ?? undefined,
    receiptPhotoPath: row.receipt_photo_path ?? undefined,
    createdAt: row.created_at,
  };
}

/** Prazna polja se upisuju kao null, da bi izmena mogla i da obriše vrednost. */
function toRow(input: DeviceInput) {
  const data = DeviceInputSchema.parse(input);
  return {
    category: data.category,
    brand: data.brand ?? null,
    model: data.model ?? null,
    serial_number: data.serialNumber ?? null,
    nickname: data.nickname ?? null,
    purchase_date: data.purchaseDate ?? null,
    warranty_months: data.warrantyMonths ?? null,
    warranty_extension: data.warrantyExtension ?? null,
    updated_at: new Date().toISOString(),
  };
}

export class DeviceError extends Error {}

function fail(action: string): never {
  throw new DeviceError(`${action} nije uspelo. Proverite internet i pokušajte ponovo.`);
}

export async function listDevices(): Promise<UserDevice[]> {
  const { data, error } = await supabase.from('devices').select(COLUMNS).order('created_at', { ascending: false });
  if (error) fail('Učitavanje uređaja');
  return (data as DeviceRow[]).map(fromRow);
}

export async function getDevice(id: string): Promise<UserDevice | null> {
  const { data, error } = await supabase.from('devices').select(COLUMNS).eq('id', id).maybeSingle();
  if (error) fail('Učitavanje uređaja');
  return data ? fromRow(data as DeviceRow) : null;
}

export async function createDevice(input: DeviceInput): Promise<UserDevice> {
  const { data, error } = await supabase.from('devices').insert(toRow(input)).select(COLUMNS).single();
  if (error) fail('Čuvanje uređaja');
  return fromRow(data as DeviceRow);
}

export async function updateDevice(id: string, input: DeviceInput): Promise<UserDevice> {
  const { data, error } = await supabase.from('devices').update(toRow(input)).eq('id', id).select(COLUMNS).single();
  if (error) fail('Čuvanje izmena');
  return fromRow(data as DeviceRow);
}

/** Registracija ili servis za produženu garanciju je odrađen: povećava brojač. */
export async function markWarrantyStepDone(device: UserDevice): Promise<WarrantyExtension> {
  if (!device.warrantyExtension) throw new DeviceError('Uređaj nema produženu garanciju.');
  const next = { ...device.warrantyExtension, done: device.warrantyExtension.done + 1 };
  const { error } = await supabase.from('devices').update({ warranty_extension: next }).eq('id', device.id);
  if (error) fail('Čuvanje');
  return next;
}

/** Upisuje (ili briše, za null) putanju slike računa. */
export async function setReceiptPath(id: string, path: string | null): Promise<void> {
  const { error } = await supabase.from('devices').update({ receipt_photo_path: path }).eq('id', id);
  if (error) fail('Čuvanje računa');
}

/** Briše uređaj; održavanja i popravke se brišu u bazi (on delete cascade), slike ovde. */
export async function deleteDevice(device: UserDevice): Promise<void> {
  const { error } = await supabase.from('devices').delete().eq('id', device.id);
  if (error) fail('Brisanje uređaja');
  await removePhotos([device.receiptPhotoPath, device.labelPhotoPath]).catch(() => undefined);
}
