import { DEFAULT_PROFILE } from '@fixme/shared';
import { createMockModel } from '../ai/mock-model.js';
import { loadKnowledge } from '../knowledge/knowledge.loader.js';
import { KnowledgeService } from '../knowledge/knowledge.service.js';
import { ChatService } from './chat.service.js';

describe('ChatService (mock model)', () => {
  const model = createMockModel();
  const service = new ChatService(model, new KnowledgeService(loadKnowledge()));

  it('na prvu poruku traži još podataka', async () => {
    const reply = await service.reply({
      profile: DEFAULT_PROFILE,
      messages: [{ role: 'user', content: 'Slavina u kupatilu kaplje' }],
    });
    expect(reply.status).toBe('NEED_INFO');
    expect(reply.missingInfo.length).toBeGreaterThan(0);
    expect(reply.sources).toEqual([]);
  });

  it('kad ima dovoljno podataka vraća težinu i korake', async () => {
    const reply = await service.reply({
      profile: DEFAULT_PROFILE,
      messages: [
        { role: 'user', content: 'Slavina u kupatilu kaplje' },
        { role: 'assistant', content: 'Koja je marka i od kada?' },
        { role: 'user', content: 'Ne znam marku, kaplje nedelju dana' },
      ],
    });
    expect(reply.status).toBe('DIAGNOSIS');
    expect(reply.difficulty).toBe('LAKO');
    expect(reply.steps.length).toBeGreaterThan(0);
  });

  it('za poznatu marku i uređaj ubacuje izvod iz uputstva u prompt i vraća izvor', async () => {
    const reply = await service.reply({
      profile: DEFAULT_PROFILE,
      messages: [{ role: 'user', content: 'Gorenje veš mašina pokazuje E:07' }],
    });
    const system = JSON.stringify(model.doGenerateCalls.at(-1)?.prompt);
    expect(system).toContain('IZVOD IZ UPUTSTVA PROIZVOĐAČA');
    expect(system).toContain('KOD KOJI JE KORISNIK POMENUO');
    expect(reply.sources[0]?.url).toContain('gorenje.com');
  });
});
