import { DEFAULT_PROFILE } from '@fixme/shared';
import { createMockModel } from '../ai/mock-model.js';
import { ChatService } from './chat.service.js';

describe('ChatService (mock model)', () => {
  const service = new ChatService(createMockModel());

  it('na prvu poruku traži još podataka', async () => {
    const reply = await service.reply({
      profile: DEFAULT_PROFILE,
      messages: [{ role: 'user', content: 'Slavina u kupatilu kaplje' }],
    });
    expect(reply.status).toBe('NEED_INFO');
    expect(reply.missingInfo.length).toBeGreaterThan(0);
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
});
