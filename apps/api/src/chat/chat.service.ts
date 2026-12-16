import { Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { AssistantReplySchema, type AssistantReply, type ChatRequest } from '@fixme/shared';
import { APICallError, generateText, Output, type LanguageModel } from 'ai';
import { LANGUAGE_MODEL } from '../ai/ai.tokens.js';
import { buildSystemPrompt } from './prompt.js';
import { applySafetyRules } from './safety.js';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(@Inject(LANGUAGE_MODEL) private readonly model: LanguageModel) { }

  async reply(request: ChatRequest): Promise<AssistantReply> {
    try {
      const { output } = await generateText({
        model: this.model,
        system: buildSystemPrompt(request.profile),
        messages: request.messages,
        output: Output.object({ schema: AssistantReplySchema }),
        temperature: 0.3,
        maxRetries: 2,
      });
      return applySafetyRules(output, request);
    } catch (error) {
      if (APICallError.isInstance(error) && error.statusCode === 429) {
        throw new ServiceUnavailableException('AI je trenutno preopterećen. Pokušajte ponovo za minut.');
      }
      if (APICallError.isInstance(error) && error.statusCode === 404) {
        throw new ServiceUnavailableException('AI model nije pronađen. Proverite GEMINI_MODEL u .env fajlu.');
      }
      this.logger.error(error);
      throw new ServiceUnavailableException('AI trenutno nije dostupan. Pokušajte ponovo.');
    }
  }
}
