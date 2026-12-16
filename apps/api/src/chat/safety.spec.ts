import { DEFAULT_PROFILE, type AssistantReply, type ChatRequest } from '@fixme/shared';
import { applySafetyRules, findTriggeredRules } from './safety.js';

const diagnosis = (overrides: Partial<AssistantReply> = {}): AssistantReply => ({
  status: 'DIAGNOSIS',
  message: 'Evo kako da popravite.',
  missingInfo: [],
  device: { category: 'bojler', brand: null, model: null },
  difficulty: 'SREDNJE',
  difficultyReason: 'Treba malo alata.',
  steps: ['Korak 1', 'Korak 2'],
  tools: [],
  partsNeeded: [],
  safetyWarnings: [],
  ...overrides,
});

const request = (text: string, profile = DEFAULT_PROFILE): ChatRequest => ({
  profile,
  messages: [{ role: 'user', content: text }],
});

describe('findTriggeredRules', () => {
  it('prepoznaje gas u raznim oblicima i bez dijakritika', () => {
    expect(findTriggeredRules('Osećam miris gasa u kuhinji')).toHaveLength(1);
    expect(findTriggeredRules('GASNI bojler ne pali')).toHaveLength(1);
  });

  it('ne reaguje na glagol "gasiti"', () => {
    expect(findTriggeredRules('TV se sam gasi posle 5 minuta')).toHaveLength(0);
    expect(findTriggeredRules('lampice na ruteru se gasnu')).toHaveLength(0);
  });

  it('prepoznaje razvodnu tablu', () => {
    expect(findTriggeredRules('stalno izbacuje osigurač u razvodnoj tabli')[0]?.id).toBe('ELEKTRO_INSTALACIJA');
  });
});

describe('applySafetyRules', () => {
  it('gas uvek prebacuje na majstora i briše korake', () => {
    const result = applySafetyRules(diagnosis(), request('Gasni bojler ne pali plamen'));
    expect(result.difficulty).toBe('POZOVI_MAJSTORA');
    expect(result.steps).toEqual([]);
    expect(result.safetyWarnings.length).toBeGreaterThan(0);
  });

  it('gas prebacuje na majstora i kad AI još traži podatke', () => {
    const result = applySafetyRules(
      diagnosis({ status: 'NEED_INFO', difficulty: null, missingInfo: ['model'] }),
      request('miris gasa kod šporeta'),
    );
    expect(result.status).toBe('DIAGNOSIS');
    expect(result.difficulty).toBe('POZOVI_MAJSTORA');
  });

  it('početnik ne dobija teške popravke', () => {
    const result = applySafetyRules(
      diagnosis({ difficulty: 'TESKO' }),
      request('veš mašina ne izbacuje vodu', { ...DEFAULT_PROFILE, repairExperience: 'POCETNIK' }),
    );
    expect(result.difficulty).toBe('POZOVI_MAJSTORA');
    expect(result.steps).toEqual([]);
  });

  it('iskusan korisnik dobija tešku popravku sa koracima', () => {
    const result = applySafetyRules(
      diagnosis({ difficulty: 'TESKO' }),
      request('veš mašina ne izbacuje vodu', { ...DEFAULT_PROFILE, repairExperience: 'NAPREDNO' }),
    );
    expect(result.difficulty).toBe('TESKO');
    expect(result.steps).toHaveLength(2);
  });
});
