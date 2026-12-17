import type { AssistantReply, DeviceScanResult, RepairSummary } from '@fixme/shared';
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

const SCAN: DeviceScanResult = {
  found: true,
  category: 'VES_MASINA',
  brand: 'Gorenje',
  model: 'WNEI84APS',
  serialNumber: '12345678',
  note: null,
};

const SUMMARY: RepairSummary = {
  title: 'Zamena gumice u slavini',
  problem: 'Slavina u kupatilu je kapala i kad je bila zatvorena.',
  solution: 'Zamenjena je istrošena gumica (dihtung) u glavi ventila.',
  steps: [
    'Zatvoriti ventil za vodu ispod lavaboa.',
    'Skinuti ručku i odvrnuti glavu ventila.',
    'Zameniti gumicu novom iste veličine.',
    'Vratiti delove i otvoriti ventil.',
  ],
  tools: ['podesivi ključ', 'odvijač'],
};

/** Koji odgovor mock vraća zavisi od šeme koju servis traži (chat, skeniranje ili sažetak). */
function pickReply(schema: unknown, userMessages: number): unknown {
  const properties = Object.keys((schema as { properties?: object } | undefined)?.properties ?? {});
  if (properties.includes('serialNumber')) return SCAN;
  if (properties.includes('solution')) return SUMMARY;
  return userMessages <= 1 ? NEED_INFO : DIAGNOSIS;
}

export function createMockModel(): MockLanguageModelV4 {
  return new MockLanguageModelV4({
    modelId: 'mock',
    doGenerate: async (options) => {
      const userMessages = options.prompt.filter((m) => m.role === 'user').length;
      const schema = options.responseFormat?.type === 'json' ? options.responseFormat.schema : undefined;
      const reply = pickReply(schema, userMessages);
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
