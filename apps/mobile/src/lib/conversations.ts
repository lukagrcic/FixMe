import { ChatResponseSchema, type ChatResponse } from '@fixme/shared';

import { supabase } from './supabase';

/** Jedna poruka u četu: tekst korisnika ili ceo odgovor AI-ja (sa koracima, težinom i izvorima). */
export type ChatEntry =
  { id: string; role: 'user'; text: string } | { id: string; role: 'assistant'; reply: ChatResponse };

/** Sačuvan razgovor iz tabele `conversations`. */
export interface Conversation {
  id: string;
  title: string;
  deviceId?: string;
  catalogId?: string;
  context?: string;
  entries: ChatEntry[];
  createdAt: string;
  updatedAt: string;
}

/** Za listu u meniju ne treba ceo razgovor. */
export type ConversationListItem = Omit<Conversation, 'entries' | 'context'> & { messageCount: number };

interface Row {
  id: string;
  title: string;
  device_id: string | null;
  catalog_id: string | null;
  context: string | null;
  entries: unknown;
  created_at: string;
  updated_at: string;
}

/** Stari ili oštećeni zapisi se preskaču, da jedan loš red ne obori ceo razgovor. */
function parseEntries(value: unknown): ChatEntry[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): ChatEntry[] => {
    if (!item || typeof item !== 'object') return [];
    const e = item as Record<string, unknown>;
    if (typeof e.id !== 'string') return [];
    if (e.role === 'user' && typeof e.text === 'string') return [{ id: e.id, role: 'user', text: e.text }];
    if (e.role === 'assistant') {
      const reply = ChatResponseSchema.safeParse(e.reply);
      return reply.success ? [{ id: e.id, role: 'assistant', reply: reply.data }] : [];
    }
    return [];
  });
}

function fromRow(row: Row): Conversation {
  return {
    id: row.id,
    title: row.title,
    deviceId: row.device_id ?? undefined,
    catalogId: row.catalog_id ?? undefined,
    context: row.context ?? undefined,
    entries: parseEntries(row.entries),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Naslov razgovora: prva poruka korisnika, skraćena. */
export function conversationTitle(entries: ChatEntry[]): string {
  const first = entries.find((e) => e.role === 'user');
  const text = first?.role === 'user' ? first.text.replace(/\s+/g, ' ').trim() : '';
  if (!text) return 'Novi razgovor';
  return text.length > 60 ? `${text.slice(0, 57)}…` : text;
}

/** Svi razgovori, poslednji aktivan prvi. */
export async function listConversations(): Promise<ConversationListItem[]> {
  const { data, error } = await supabase
    .from('conversations')
    .select('id, title, device_id, catalog_id, entries, created_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(100);
  if (error) throw new Error('Učitavanje razgovora nije uspelo.');
  return (data as Row[]).map((row) => {
    const { entries, context: _context, ...rest } = fromRow(row);
    return { ...rest, messageCount: entries.length };
  });
}

export async function getConversation(id: string): Promise<Conversation | null> {
  const { data, error } = await supabase.from('conversations').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error('Učitavanje razgovora nije uspelo.');
  return data ? fromRow(data as Row) : null;
}

/**
 * Čuva ceo razgovor: prvi put pravi novi red i vraća njegov id, posle samo menja poruke.
 * Poziva se posle svakog odgovora AI-ja.
 */
export async function saveConversation(input: {
  id?: string;
  entries: ChatEntry[];
  deviceId?: string;
  catalogId?: string;
  context?: string;
}): Promise<string> {
  const now = new Date().toISOString();
  if (input.id) {
    const { error } = await supabase
      .from('conversations')
      .update({ entries: input.entries, updated_at: now })
      .eq('id', input.id);
    if (error) throw new Error('Razgovor nije sačuvan.');
    return input.id;
  }
  const { data, error } = await supabase
    .from('conversations')
    .insert({
      title: conversationTitle(input.entries),
      device_id: input.deviceId ?? null,
      catalog_id: input.catalogId ?? null,
      context: input.context ?? null,
      entries: input.entries,
    })
    .select('id')
    .single();
  if (error) throw new Error('Razgovor nije sačuvan.');
  return (data as { id: string }).id;
}

export async function deleteConversation(id: string): Promise<void> {
  const { error } = await supabase.from('conversations').delete().eq('id', id);
  if (error) throw new Error('Brisanje razgovora nije uspelo.');
}
