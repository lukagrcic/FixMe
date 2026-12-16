import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import type { LanguageModel } from 'ai';
import { AI_CONFIG, LANGUAGE_MODEL, type AiConfig } from './ai.tokens.js';
import { createMockModel } from './mock-model.js';

const DEFAULT_MODEL = 'gemini-3.5-flash';

@Global()
@Module({
  providers: [
    {
      provide: AI_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService): AiConfig => {
        const apiKey = config.get<string>('GOOGLE_GENERATIVE_AI_API_KEY');
        const mock = config.get<string>('AI_MOCK') === 'true' || !apiKey;
        if (mock) {
          new Logger('AiModule').warn('AI radi u MOCK režimu (nema API ključa ili je AI_MOCK=true).');
        }
        return { mock, modelId: config.get<string>('GEMINI_MODEL') ?? DEFAULT_MODEL };
      },
    },
    {
      provide: LANGUAGE_MODEL,
      inject: [AI_CONFIG, ConfigService],
      useFactory: (ai: AiConfig, config: ConfigService): LanguageModel => {
        if (ai.mock) return createMockModel();
        const google = createGoogleGenerativeAI({
          apiKey: config.get<string>('GOOGLE_GENERATIVE_AI_API_KEY'),
        });
        return google(ai.modelId);
      },
    },
  ],
  exports: [AI_CONFIG, LANGUAGE_MODEL],
})
export class AiModule { }
