import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ApplianceKnowledge, ChatDevice, ChatMessage, MaintenanceTemplatesResponse } from '@fixme/shared';
import {
  findEntryForDevice,
  findMentionedCodes,
  formatKnowledge,
  matchKnowledge,
  type KnowledgeMatch,
} from './knowledge.match.js';

export const KNOWLEDGE_ENTRIES = Symbol('KNOWLEDGE_ENTRIES');

export interface KnowledgeContext {
  match: KnowledgeMatch;
  /** Tekst izvoda za system prompt. */
  text: string;
}

/**
 * Baza znanja iz uputstava proizvođača. Za sada se čita iz JSON fajlova;
 * kad pređemo na Supabase, menja se samo izvor (KNOWLEDGE_ENTRIES), ne i ovaj servis.
 */
@Injectable()
export class KnowledgeService {
  private readonly logger = new Logger(KnowledgeService.name);

  constructor(@Inject(KNOWLEDGE_ENTRIES) private readonly entries: ApplianceKnowledge[]) {
    this.logger.log(`Učitano ${entries.length} sažetaka uputstava.`);
  }

  /**
   * Izvod za razgovor. Kad je chat pokrenut sa kartice uređaja, vrsta i marka su poznati,
   * pa se zapis bira po njima; inače se prepoznaju iz teksta poruka.
   */
  findForConversation(messages: ChatMessage[], device?: ChatDevice): KnowledgeContext | null {
    const match = device ? this.matchDevice(messages, device) : matchKnowledge(this.entries, messages);
    if (!match) return null;
    return { match, text: formatKnowledge(match) };
  }

  /** Redovna održavanja sa vremenskim razmakom iz uputstva za ovaj uređaj. */
  maintenanceTemplates(category: string, brand?: string): MaintenanceTemplatesResponse {
    const entry = findEntryForDevice(this.entries, category, brand);
    if (!entry) return { templates: [], sources: [] };
    const templates = entry.maintenance
      .filter((m) => m.intervalDays !== null)
      .map((m) => ({ task: m.task, intervalDays: m.intervalDays!, frequency: m.frequency, steps: m.steps }));
    return { templates, sources: entry.sources };
  }

  private matchDevice(messages: ChatMessage[], device: ChatDevice): KnowledgeMatch | null {
    const entry = findEntryForDevice(this.entries, device.category, device.brand);
    if (!entry) return matchKnowledge(this.entries, messages);
    const userText = messages
      .filter((m) => m.role === 'user')
      .map((m) => m.content)
      .join('\n');
    return { entry, mentionedCodes: entry.brand ? findMentionedCodes(entry, userText) : [] };
  }
}
