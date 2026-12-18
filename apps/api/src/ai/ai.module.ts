import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { defaultSettingsMiddleware, wrapLanguageModel, type LanguageModel } from 'ai';
import { AI_CONFIG, LANGUAGE_MODEL, type AiConfig } from './ai.tokens.js';
import { createMockModel } from './mock-model.js';

const DEFAULT_MODEL = 'gemini-3.5-flash';

/**
 * Koliko model "razmišlja" pre odgovora. Gemini 3.x po defaultu razmišlja dugo (i po nekoliko sekundi),
 * a nama su odgovori kratki i strukturisani, pa je "minimal" mnogo brže. Menja se sa GEMINI_THINKING.
 */
const THINKING_LEVELS = ['minimal', 'low', 'medium', 'high'] as const;
type ThinkingLevel = (typeof THINKING_LEVELS)[number];
const DEFAULT_THINKING: ThinkingLevel = 'minimal';

function thinkingLevel(value: string | undefined): ThinkingLevel {
  return THINKING_LEVELS.find((level) => level === value) ?? DEFAULT_THINKING;
}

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
        const level = thinkingLevel(config.get<string>('GEMINI_THINKING'));
        new Logger('AiModule').log(`Model: ${ai.modelId}, razmišljanje: ${level}`);
        return wrapLanguageModel({
          model: google(ai.modelId),
          middleware: defaultSettingsMiddleware({
            settings: { providerOptions: { google: { thinkingConfig: { thinkingLevel: level } } } },
          }),
        });
      },
    },
  ],
  exports: [AI_CONFIG, LANGUAGE_MODEL],
})
export class AiModule {}
