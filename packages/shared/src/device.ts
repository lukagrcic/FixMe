import { z } from 'zod';

/** Vrste uređaja u "Mojim uređajima". DRUGO = sve za šta još nemamo bazu znanja. */
export const DeviceCategorySchema = z.enum(['VES_MASINA', 'SUDOMASINA', 'FRIZIDER', 'DRUGO']);
export type DeviceCategory = z.infer<typeof DeviceCategorySchema>;

export const DEVICE_CATEGORY_LABELS: Record<DeviceCategory, string> = {
  VES_MASINA: 'Veš mašina',
  SUDOMASINA: 'Sudomašina',
  FRIZIDER: 'Frižider',
  DRUGO: 'Drugo',
};

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? undefined : v))
    .optional();

/** Uređaj iz korisnikove liste, kad chat krene sa njegove kartice. AI tada ne pita za marku i model. */
export const ChatDeviceSchema = z.object({
  category: DeviceCategorySchema,
  brand: z.string().trim().max(60).optional(),
  model: z.string().trim().max(80).optional(),
});
export type ChatDevice = z.infer<typeof ChatDeviceSchema>;

/** Podaci koje korisnik unosi za uređaj (ručno ili sa slike natpisne pločice). */
export const DeviceInputSchema = z.object({
  category: DeviceCategorySchema,
  brand: optionalText(60),
  model: optionalText(80),
  serialNumber: optionalText(80),
  nickname: optionalText(60),
  /** ISO datum, npr. 2024-03-15 */
  purchaseDate: z.iso.date().optional(),
  warrantyMonths: z.number().int().min(0).max(240).optional(),
});
export type DeviceInput = z.input<typeof DeviceInputSchema>;
export type DeviceInputParsed = z.output<typeof DeviceInputSchema>;

export interface UserDevice extends DeviceInputParsed {
  id: string;
  labelPhotoPath?: string;
  receiptPhotoPath?: string;
  createdAt: string;
}

/** Naziv uređaja za prikaz: nadimak, pa marka i model, pa vrsta. */
export function deviceTitle(device: Pick<UserDevice, 'nickname' | 'brand' | 'model' | 'category'>): string {
  if (device.nickname) return device.nickname;
  const name = [device.brand, device.model].filter(Boolean).join(' ');
  return name || DEVICE_CATEGORY_LABELS[device.category];
}

// ---------------------------------------------------------------------------
// Datumi u srpskom formatu (dd.mm.gggg.)
// ---------------------------------------------------------------------------

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function isoFromParts(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  const valid = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return valid ? `${year}-${pad(month)}-${pad(day)}` : null;
}

/** "15.3.2024." ili "15.03.2024" -> "2024-03-15". Vraća null za neispravan datum. */
export function parseSerbianDate(text: string): string | null {
  const match = /^\s*(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\.?\s*$/.exec(text);
  if (!match) return null;
  return isoFromParts(Number(match[3]), Number(match[2]), Number(match[1]));
}

/** "2024-03-15" -> "15.03.2024." */
export function formatSerbianDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}.`;
}

// ---------------------------------------------------------------------------
// Garancija
// ---------------------------------------------------------------------------

/** Datum isteka garancije. 31.01. + 1 mesec = 28/29.02. (poslednji dan meseca). */
export function warrantyEndDate(purchaseDate: string, months: number): string {
  const [year, month, day] = purchaseDate.split('-').map(Number);
  const totalMonths = year * 12 + (month - 1) + months;
  const endYear = Math.floor(totalMonths / 12);
  const endMonth = (totalMonths % 12) + 1;
  const lastDay = new Date(Date.UTC(endYear, endMonth, 0)).getUTCDate();
  return isoFromParts(endYear, endMonth, Math.min(day, lastDay))!;
}

export const WARRANTY_SOON_DAYS = 30;

export type WarrantyStatus =
  | { kind: 'NEPOZNATO' }
  | { kind: 'VAZI'; endDate: string; daysLeft: number }
  | { kind: 'ISTICE_USKORO'; endDate: string; daysLeft: number }
  | { kind: 'ISTEKLA'; endDate: string };

/** Stanje garancije na dan `today` (ISO datum). */
export function warrantyStatus(
  device: Pick<UserDevice, 'purchaseDate' | 'warrantyMonths'>,
  today: string,
): WarrantyStatus {
  if (!device.purchaseDate || device.warrantyMonths === undefined) return { kind: 'NEPOZNATO' };
  const endDate = warrantyEndDate(device.purchaseDate, device.warrantyMonths);
  const daysLeft = daysBetween(today, endDate);
  if (daysLeft < 0) return { kind: 'ISTEKLA', endDate };
  if (daysLeft <= WARRANTY_SOON_DAYS) return { kind: 'ISTICE_USKORO', endDate, daysLeft };
  return { kind: 'VAZI', endDate, daysLeft };
}

/** Današnji datum kao ISO string, po lokalnom vremenu telefona. */
export function todayIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** ISO datum + broj dana. */
export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Broj dana od `from` do `to` (negativno ako je `to` ranije). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}
