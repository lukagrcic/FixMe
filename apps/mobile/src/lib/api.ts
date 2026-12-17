import {
  ChatResponseSchema,
  DeviceScanResultSchema,
  MaintenanceTemplatesResponseSchema,
  RepairSummarySchema,
  type ChatRequest,
  type ChatResponse,
  type DeviceScanRequest,
  type DeviceScanResult,
  type MaintenanceTemplatesRequest,
  type MaintenanceTemplatesResponse,
  type RepairSummary,
  type RepairSummaryRequest,
} from '@fixme/shared';
import Constants from 'expo-constants';
import type { z } from 'zod';

import { supabase, SUPABASE_CONFIGURED } from './supabase';

/**
 * Adresa backenda:
 * 1. EXPO_PUBLIC_API_URL iz .env (npr. Vercel URL ili tunel)
 * 2. inače ista IP adresa sa koje radi Expo dev server, port 3000 (telefon u istoj Wi-Fi mreži)
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:3000`;
}

export const API_URL = resolveApiUrl();

export class ApiError extends Error {}

/** POST na backend sa tokenom prijavljenog korisnika; odgovor se proverava Zod šemom. */
async function post<T>(path: string, body: unknown, schema: z.ZodType<T>): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (SUPABASE_CONFIGURED) {
    // Backend proverava ovaj token da zna ko šalje zahtev
    const { data } = await supabase.auth.getSession();
    if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
  } catch {
    throw new ApiError(`Nema veze sa serverom (${API_URL}). Da li je backend pokrenut?`);
  }

  const json = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(json?.message ?? `Greška servera (${response.status})`);
  }
  return schema.parse(json);
}

export function sendChat(request: ChatRequest): Promise<ChatResponse> {
  return post('/chat', request, ChatResponseSchema);
}

export function scanDevice(request: DeviceScanRequest): Promise<DeviceScanResult> {
  return post('/devices/scan', request, DeviceScanResultSchema);
}

export function maintenanceTemplates(request: MaintenanceTemplatesRequest): Promise<MaintenanceTemplatesResponse> {
  return post('/maintenance/templates', request, MaintenanceTemplatesResponseSchema);
}

export function summarizeRepair(request: RepairSummaryRequest): Promise<RepairSummary> {
  return post('/repairs/summary', request, RepairSummarySchema);
}
