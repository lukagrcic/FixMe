import { Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { AssistantReplySchema, type ChatRequest, type ChatResponse } from '@fixme/shared';
import { APICallError, generateText, Output, type LanguageModel } from 'ai';
import { LANGUAGE_MODEL } from '../ai/ai.tokens.js';
import { KnowledgeService } from '../knowledge/knowledge.service.js';
import { buildSystemPrompt } from './prompt.js';
import { applySafetyRules } from './safety.js';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    @Inject(LANGUAGE_MODEL) private readonly model: LanguageModel,
    @Inject(KnowledgeService) private readonly knowledge: KnowledgeService,
  ) {}

  async reply(request: ChatRequest): Promise<ChatResponse> {
    // Izvod iz uputstva za prepoznat uređaj i marku (ako postoji)
    const context = this.knowledge.findForConversation(request.messages);
    if (context) {
      this.logger.log(
        `Izvod iz uputstva: ${context.match.entry.id}` +
          (context.match.mentionedCodes.length > 0
            ? `, kod: ${context.match.mentionedCodes.map((c) => c.codes[0]).join(', ')}`
            : ''),
      );
    }

    try {
      const { output } = await generateText({
        model: this.model,
        system: buildSystemPrompt(request.profile, context?.text),
        messages: request.messages,
        output: Output.object({ schema: AssistantReplySchema }),
        temperature: 0.3,
        maxRetries: 2,
      });
      return {
        ...applySafetyRules(output, request),
        sources: context?.match.entry.sources ?? [],
      };
    } catch (error) {
      this.logger.error(error);
      if (APICallError.isInstance(error) && error.statusCode === 429) {
        throw new ServiceUnavailableException('AI je trenutno preopterećen. Pokušajte ponovo za minut.');
      }
      if (APICallError.isInstance(error) && error.statusCode === 404) {
        throw new ServiceUnavailableException('AI model nije pronađen. Proverite GEMINI_MODEL u .env fajlu.');
      }
      throw new ServiceUnavailableException('AI trenutno nije dostupan. Pokušajte ponovo.');
    }
  }
}
