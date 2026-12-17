import { DEFAULT_PROFILE } from '@fixme/shared';
import { buildSystemPrompt } from '../chat/prompt.js';
import { loadKnowledge } from './knowledge.loader.js';
import { KnowledgeService } from './knowledge.service.js';

describe('znanje za uređaj iz "Mojih uređaja"', () => {
  const knowledge = new KnowledgeService(loadKnowledge());

  it('bira zapis po vrsti i marki uređaja, i kad poruka ne pominje marku', () => {
    const context = knowledge.findForConversation([{ role: 'user', content: 'pokazuje E:07' }], {
      category: 'VES_MASINA',
      brand: 'gorenje',
    });
    expect(context?.match.entry.id).toBe('gorenje-ves-masina');
    expect(context?.match.mentionedCodes.length).toBe(1);
  });

  it('za nepoznatu marku koristi opšti zapis, a za DRUGO ništa', () => {
    expect(
      knowledge.findForConversation([{ role: 'user', content: 'ne radi' }], { category: 'FRIZIDER', brand: 'Vox' })
        ?.match.entry.id,
    ).toBe('opste-frizider');
    expect(knowledge.findForConversation([{ role: 'user', content: 'ne radi' }], { category: 'DRUGO' })).toBeNull();
  });

  it('šabloni održavanja imaju samo vremenska održavanja', () => {
    const { templates } = knowledge.maintenanceTemplates('VES_MASINA', 'Gorenje');
    expect(templates.map((t) => [t.task, t.intervalDays])).toEqual([
      ['Čišćenje filtera pumpe', 30],
      ['Čišćenje fioke za deterdžent', 15],
      ['Čišćenje bubnja i uklanjanje kamenca', 30],
    ]);
    expect(knowledge.maintenanceTemplates('DRUGO').templates).toEqual([]);
  });

  it('prompt navodi uređaj korisnika', () => {
    const prompt = buildSystemPrompt(DEFAULT_PROFILE, undefined, { category: 'FRIZIDER', brand: 'Beko', model: 'RCNA' });
    expect(prompt).toContain('UREĐAJ KORISNIKA');
    expect(prompt).toContain('marka: Beko');
    expect(prompt).toContain('model: RCNA');
  });
});
