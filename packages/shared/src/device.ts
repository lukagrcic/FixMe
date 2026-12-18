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

/**
 * Produžena garancija koja traži nešto od korisnika:
 * - REGISTRACIJA: npr. "2+3", nalog na sajtu prodavca/proizvođača u roku od N dana od kupovine (jednom).
 * - SERVIS: npr. laptop, servis kod prodavca pre isteka garancije dodaje godinu, i tako u krug do maksimuma.
 */
export const WarrantyExtensionKindSchema = z.enum(['REGISTRACIJA', 'SERVIS']);
export type WarrantyExtensionKind = z.infer<typeof WarrantyExtensionKindSchema>;

export const WarrantyExtensionSchema = z.object({
  kind: WarrantyExtensionKindSchema,
  /** Koliko meseci dodaje registracija, odnosno jedan servis. */
  extraMonths: z.number().int().min(1).max(120),
  /** REGISTRACIJA: rok u danima od kupovine (podrazumevano 30). */
  deadlineDays: z.number().int().min(1).max(365).optional(),
  /** SERVIS: najduža ukupna garancija u mesecima (podrazumevano osnovna + jedno produženje). */
  maxMonths: z.number().int().min(1).max(240).optional(),
  /** Koliko puta je uslov ispunjen (registracija: 0 ili 1, servis: broj odrađenih servisa). */
  done: z.number().int().min(0).max(20).default(0),
  /** Gde se registruje ili servisira, npr. "sajt prodavca". */
  where: optionalText(120),
});
export type WarrantyExtensionInput = z.input<typeof WarrantyExtensionSchema>;
export type WarrantyExtension = z.output<typeof WarrantyExtensionSchema>;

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
  warrantyExtension: WarrantyExtensionSchema.optional(),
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

type WarrantyFields = Pick<UserDevice, 'purchaseDate' | 'warrantyMonths' | 'warrantyExtension'>;

/** Najveći ukupan broj meseci garancije ako se ispune svi uslovi produženja. */
export function maxWarrantyMonths(base: number, ext: WarrantyExtension | undefined): number {
  if (!ext) return base;
  if (ext.kind === 'REGISTRACIJA') return base + ext.extraMonths;
  return Math.max(base, ext.maxMonths ?? base + ext.extraMonths);
}

/** Koliko meseci garancija važi sada, sa uslovima koji su već ispunjeni. */
export function coveredWarrantyMonths(base: number, ext: WarrantyExtension | undefined): number {
  if (!ext || ext.done === 0) return base;
  return Math.min(base + ext.done * ext.extraMonths, maxWarrantyMonths(base, ext));
}

/** Sledeći korak za produženje garancije: šta, do kada i koliko dodaje. */
export interface WarrantyStep {
  kind: WarrantyExtensionKind;
  /** Poslednji dan za registraciju ili servis. */
  deadline: string;
  daysLeft: number;
  /** Rok je prošao, produženje više ne može da se aktivira. */
  missed: boolean;
  /** Koliko meseci se dobija. */
  addsMonths: number;
}

/** Šta korisnik treba da uradi da bi dobio dužu garanciju (ili null ako nema šta). */
export function nextWarrantyStep(device: WarrantyFields, today: string): WarrantyStep | null {
  const ext = device.warrantyExtension;
  if (!ext || !device.purchaseDate || device.warrantyMonths === undefined) return null;
  const base = device.warrantyMonths;
  const covered = coveredWarrantyMonths(base, ext);
  const max = maxWarrantyMonths(base, ext);
  if (covered >= max) return null;

  // registracija: rok od kupovine; servis: pre isteka garancije koja trenutno važi
  const deadline =
    ext.kind === 'REGISTRACIJA'
      ? addDays(device.purchaseDate, ext.deadlineDays ?? 30)
      : warrantyEndDate(device.purchaseDate, covered);
  const daysLeft = daysBetween(today, deadline);
  return {
    kind: ext.kind,
    deadline,
    daysLeft,
    missed: daysLeft < 0,
    addsMonths: Math.min(ext.extraMonths, max - covered),
  };
}

/** Stanje garancije na dan `today` (ISO datum), sa već ispunjenim uslovima produžene garancije. */
export function warrantyStatus(device: WarrantyFields, today: string): WarrantyStatus {
  if (!device.purchaseDate || device.warrantyMonths === undefined) return { kind: 'NEPOZNATO' };
  const months = coveredWarrantyMonths(device.warrantyMonths, device.warrantyExtension);
  const endDate = warrantyEndDate(device.purchaseDate, months);
  const daysLeft = daysBetween(today, endDate);
  if (daysLeft < 0) return { kind: 'ISTEKLA', endDate };
  if (daysLeft <= WARRANTY_SOON_DAYS) return { kind: 'ISTICE_USKORO', endDate, daysLeft };
  return { kind: 'VAZI', endDate, daysLeft };
}

/** "1 godina", "2 godine", "5 godina", "6 meseci", "18 meseci". */
export function monthsText(months: number): string {
  if (months % 12 !== 0) return `${months} ${months === 1 ? 'mesec' : 'meseci'}`;
  const years = months / 12;
  const lastTwo = years % 100;
  const last = years % 10;
  if (last === 1 && lastTwo !== 11) return `${years} godina`;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${years} godine`;
  return `${years} godina`;
}

// ---------------------------------------------------------------------------
// Kalendar
// ---------------------------------------------------------------------------

export const MONTH_NAMES = [
  'Januar',
  'Februar',
  'Mart',
  'April',
  'Maj',
  'Jun',
  'Jul',
  'Avgust',
  'Septembar',
  'Oktobar',
  'Novembar',
  'Decembar',
];

export const WEEKDAY_SHORT = ['Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub', 'Ned'];

/**
 * Dani meseca za kalendar, po nedeljama koje počinju ponedeljkom.
 * `month` je 1–12. Prazna mesta pre prvog i posle poslednjeg dana su null.
 */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  // getUTCDay: 0 = nedelja; pomeramo da ponedeljak bude 0
  const offset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = Array.from({ length: offset }, () => null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(isoFromParts(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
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
