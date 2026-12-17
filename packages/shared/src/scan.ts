import { z } from 'zod';
import { DeviceCategorySchema } from './device.js';

/** Najveća slika koju šaljemo backendu (base64). Aplikacija pre slanja smanjuje sliku na ~1024 px. */
export const MAX_SCAN_IMAGE_BASE64 = 4_000_000;

/** POST /devices/scan: ili slika natpisne pločice, ili tekst pročitan iz QR koda. */
export const DeviceScanRequestSchema = z
  .object({
    image: z
      .object({
        base64: z.string().min(100).max(MAX_SCAN_IMAGE_BASE64),
        mediaType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
      })
      .optional(),
    qrText: z.string().trim().min(1).max(2000).optional(),
  })
  .refine((v) => Boolean(v.image) !== Boolean(v.qrText), 'Pošaljite ili sliku ili tekst QR koda.');
export type DeviceScanRequest = z.infer<typeof DeviceScanRequestSchema>;

/** Šta je AI pročitao. Polja koja ne mogu pouzdano da se pročitaju su null. */
export const DeviceScanResultSchema = z.object({
  found: z.boolean().describe('true ako je pročitana bar marka ili model'),
  category: DeviceCategorySchema.nullable().describe('Vrsta uređaja ako se vidi ili zaključuje iz modela, inače null'),
  brand: z.string().nullable(),
  model: z.string().nullable().describe('Oznaka modela tačno kako piše (Model, Type, Mod., M/N)'),
  serialNumber: z.string().nullable().describe('Serijski broj tačno kako piše (S/N, Serial No.), inače null'),
  note: z.string().nullable().describe('Kratka poruka korisniku na srpskom ako nešto nije čitljivo, inače null'),
});
export type DeviceScanResult = z.infer<typeof DeviceScanResultSchema>;

/** Okvir za nalepnicu na ekranu skeniranja, u delovima ekrana kamere (0–1). Isti broj crta okvir i seče sliku. */
export const SCAN_FRAME = { left: 0.1, top: 0.18, width: 0.8, height: 0.32 } as const;

export interface Size {
  width: number;
  height: number;
}

export interface CropRect {
  originX: number;
  originY: number;
  width: number;
  height: number;
}

/**
 * Preračunava okvir sa ekrana u piksele slike. Pregled kamere popunjava ekran ("cover"),
 * pa je deo slike odsečen sa strane ili gore/dole. `margin` dodaje malo prostora oko okvira
 * (deo širine ekrana), da se ne odseče ivica nalepnice.
 */
export function frameToPhotoCrop(
  view: Size,
  photo: Size,
  frame: { left: number; top: number; width: number; height: number } = SCAN_FRAME,
  margin = 0.05,
): CropRect {
  const scale = Math.max(view.width / photo.width, view.height / photo.height);
  const offsetX = (photo.width * scale - view.width) / 2;
  const offsetY = (photo.height * scale - view.height) / 2;
  const pad = margin * view.width;

  // okvir u tačkama ekrana, sa marginom
  const left = frame.left * view.width - pad;
  const top = frame.top * view.height - pad;
  const right = (frame.left + frame.width) * view.width + pad;
  const bottom = (frame.top + frame.height) * view.height + pad;

  // u piksele slike, unutar granica slike
  const clampX = (x: number) => Math.min(photo.width, Math.max(0, Math.round((x + offsetX) / scale)));
  const clampY = (y: number) => Math.min(photo.height, Math.max(0, Math.round((y + offsetY) / scale)));
  const originX = clampX(left);
  const originY = clampY(top);
  return { originX, originY, width: clampX(right) - originX, height: clampY(bottom) - originY };
}
