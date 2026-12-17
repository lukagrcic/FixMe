import type { ChatMessage } from '@fixme/shared';
import { loadKnowledge } from './knowledge.loader.js';
import { detectBrand, detectCategory, formatKnowledge, matchKnowledge } from './knowledge.match.js';

const entries = loadKnowledge();
const user = (content: string): ChatMessage[] => [{ role: 'user', content }];

describe('loadKnowledge', () => {
  it('učitava sve sažetke i svi prolaze šemu', () => {
    expect(entries.length).toBeGreaterThanOrEqual(15);
  });

  it('svaka vrsta uređaja ima opšti zapis bez marke', () => {
    for (const category of ['VES_MASINA', 'SUDOMASINA', 'FRIZIDER']) {
      expect(entries.some((e) => e.category === category && e.brand === null)).toBe(true);
    }
  });

  it('nijedan kod se ne ponavlja unutar istog zapisa', () => {
    for (const entry of entries) {
      const codes = entry.errorCodes.flatMap((c) => c.codes);
      expect(new Set(codes).size, entry.id).toBe(codes.length);
    }
  });
});

describe('detectCategory / detectBrand', () => {
  it('prepoznaje uređaj u raznim oblicima', () => {
    expect(detectCategory('Veš mašina ne izbacuje vodu')).toBe('VES_MASINA');
    expect(detectCategory('mašina za pranje veša curi')).toBe('VES_MASINA');
    expect(detectCategory('sudomasina ne pere')).toBe('SUDOMASINA');
    expect(detectCategory('mašina za sudove pokazuje grešku')).toBe('SUDOMASINA');
    expect(detectCategory('voda na dnu frižidera')).toBe('FRIZIDER');
    expect(detectCategory('ruter ne radi')).toBeNull();
  });

  it('kad se pomenu dva uređaja, važi poslednji', () => {
    expect(detectCategory('veš mašina je ok, ali frižider curi')).toBe('FRIZIDER');
  });

  it('prepoznaje marke', () => {
    expect(detectBrand('imam GORENJE')).toBe('Gorenje');
    expect(detectBrand('Bosch serije 4')).toBe('Bosch');
    expect(detectBrand('LG mašina')).toBe('LG');
    expect(detectBrand('nemam pojma koja je')).toBeNull();
  });
});

describe('matchKnowledge', () => {
  it('marka + uređaj daje zapis te marke i nalazi pomenuti kod', () => {
    const match = matchKnowledge(entries, user('Gorenje veš mašina, na displeju E:07'));
    expect(match?.entry.id).toBe('gorenje-ves-masina');
    expect(match?.mentionedCodes[0]?.codes).toContain('E:07');
  });

  it('kod se prepoznaje i bez dvotačke i crtice', () => {
    const match = matchKnowledge(entries, user('Bosch veš mašina piše E36 10'));
    expect(match?.mentionedCodes[0]?.codes).toContain('E:36-10');
  });

  it('LG kod OE se prepoznaje, a reč "oe" u rečenici ne', () => {
    expect(matchKnowledge(entries, user('LG veš mašina pokazuje OE'))?.mentionedCodes).toHaveLength(1);
    expect(matchKnowledge(entries, user('LG veš mašina, joj oe što curi'))?.mentionedCodes).toHaveLength(0);
  });

  it('bez marke daje opšti zapis za uređaj', () => {
    expect(matchKnowledge(entries, user('veš mašina ne izbacuje vodu'))?.entry.id).toBe('opste-ves-masina');
  });

  it('marka za koju nema zapisa daje opšti zapis', () => {
    expect(matchKnowledge(entries, user('Bosch frižider curi'))?.entry.id).toBe('opste-frizider');
  });

  it('samo marka i kod, bez uređaja, nalazi pravi zapis', () => {
    expect(matchKnowledge(entries, user('Samsung pokazuje 4C'))?.entry.id).toBe('samsung-ves-masina');
  });

  it('marka se uzima samo iz korisnikovih poruka', () => {
    const match = matchKnowledge(entries, [
      { role: 'user', content: 'veš mašina ne radi' },
      { role: 'assistant', content: 'Da li je Gorenje, Beko ili neka druga marka?' },
    ]);
    expect(match?.entry.brand).toBeNull();
  });

  it('bez uređaja i marke nema izvoda', () => {
    expect(matchKnowledge(entries, user('slavina kaplje'))).toBeNull();
  });
});

describe('formatKnowledge', () => {
  it('pomenuti kod ide na vrh izvoda', () => {
    const match = matchKnowledge(entries, user('Gorenje veš mašina E:07'))!;
    const text = formatKnowledge(match);
    expect(text.indexOf('KOD KOJI JE KORISNIK POMENUO')).toBeLessThan(text.indexOf('Ostali kodovi'));
    expect(text).toContain('Bezbednost:');
  });

  it('izvod ostaje razumne dužine (štedimo tokene)', () => {
    for (const entry of entries) {
      expect(formatKnowledge({ entry, mentionedCodes: [] }).length, entry.id).toBeLessThan(12000);
    }
  });
});
