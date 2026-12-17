import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ApplianceKnowledge, ChatMessage } from '@fixme/shared';
import { formatKnowledge, matchKnowledge, type KnowledgeMatch } from './knowledge.match.js';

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

  findForConversation(messages: ChatMessage[]): KnowledgeContext | null {
    const match = matchKnowledge(this.entries, messages);
    if (!match) return null;
    return { match, text: formatKnowledge(match) };
  }
}
