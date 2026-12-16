import type { AssistantReply } from '@fixme/shared';
import { MockLanguageModelV4 } from 'ai/test';

/**
 * Lažni model za rad bez API ključa (frontend razvoj, rezerva na prezentaciji).
 * Na prvu poruku traži marku i model, posle toga vraća primer dijagnoze.
 */
const NEED_INFO: AssistantReply = {
  status: 'NEED_INFO',
  message: 'Razumem. Da bih vam pomogao, recite mi marku i model uređaja i od kada se problem javlja?',
  missingInfo: ['marka i model', 'od kada se problem javlja'],
  device: null,
  difficulty: null,
  difficultyReason: null,
  steps: [],
  tools: [],
  partsNeeded: [],
  safetyWarnings: [],
};

const DIAGNOSIS: AssistantReply = {
  status: 'DIAGNOSIS',
  message: 'Najverovatnije je istrošena gumica (dihtung) u slavini. To možete sami da zamenite.',
  missingInfo: [],
  device: { category: 'slavina', brand: null, model: null },
  difficulty: 'LAKO',
  difficultyReason: 'Zamena gumice traži samo ključ i nekoliko minuta, bez struje i bez rizika.',
  steps: [
    'Zatvorite ventil za vodu ispod lavaboa.',
    'Otvorite slavinu da isteče preostala voda.',
    'Skinite ručku slavine i odvrnite glavu ventila ključem.',
    'Zamenite staru gumicu novom iste veličine.',
    'Vratite delove, otvorite ventil i proverite da li slavina kaplje.',
  ],
  tools: ['podesivi ključ', 'odvijač', 'krpa'],
  partsNeeded: ['gumica (dihtung) za slavinu'],
  safetyWarnings: [],
};

export function createMockModel(): MockLanguageModelV4 {
  return new MockLanguageModelV4({
    modelId: 'mock',
    doGenerate: async (options) => {
      const userMessages = options.prompt.filter((m) => m.role === 'user').length;
      const reply = userMessages <= 1 ? NEED_INFO : DIAGNOSIS;
      return {
        content: [{ type: 'text', text: JSON.stringify(reply) }],
        finishReason: { unified: 'stop', raw: undefined },
        usage: {
          inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
          outputTokens: { total: 0, text: 0, reasoning: undefined },
        },
        warnings: [],
      };
    },
  });
}
