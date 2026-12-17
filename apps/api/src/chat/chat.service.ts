import { Inject, Injectable, Logger } from '@nestjs/common';
import { AssistantReplySchema, type ChatRequest, type ChatResponse } from '@fixme/shared';
import { generateText, Output, type LanguageModel } from 'ai';
import { throwAiError } from '../ai/ai-errors.js';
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
    const context = this.knowledge.findForConversation(request.messages, request.device);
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
        system: buildSystemPrompt(request.profile, context?.text, request.device),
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
      throwAiError(error, this.logger);
    }
  }
}
