import { AssistantReplySchema, type AssistantReply, type ChatRequest } from '@fixme/shared';
import Constants from 'expo-constants';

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

export async function sendChat(request: ChatRequest): Promise<AssistantReply> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
  } catch {
    throw new ApiError(`Nema veze sa serverom (${API_URL}). Da li je backend pokrenut?`);
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(body?.message ?? `Greška servera (${response.status})`);
  }
  return AssistantReplySchema.parse(body);
}
