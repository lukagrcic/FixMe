import { decode } from 'base64-arraybuffer';

import { supabase } from './supabase';

/** Privatni bucket; RLS dozvoljava pristup samo fajlovima ispod foldera sa ID-jem korisnika. */
const BUCKET = 'device-photos';

/** Čuva sliku računa i vraća putanju u bucketu: <user_id>/<device_id>/receipt-<vreme>.jpg */
export async function uploadReceipt(deviceId: string, base64: string): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) throw new Error('Niste prijavljeni.');
  const path = `${userId}/${deviceId}/receipt-${Date.now()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, decode(base64), { contentType: 'image/jpeg' });
  if (error) throw new Error('Slika računa nije sačuvana. Proverite internet i pokušajte ponovo.');
  return path;
}

/** Privremeni link (1 sat) za prikaz privatne slike. */
export async function photoUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

export async function removePhotos(paths: (string | undefined)[]): Promise<void> {
  const existing = paths.filter((p): p is string => Boolean(p));
  if (existing.length > 0) await supabase.storage.from(BUCKET).remove(existing);
}
