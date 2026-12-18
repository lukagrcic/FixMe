import {
  CATALOG,
  CatalogRepairSchema,
  catalogAdvice,
  findCatalogRepair,
  nextStepIndex,
  searchCatalog,
  toggleStep,
} from '@fixme/shared';
import { findTriggeredRules } from '../chat/safety.js';

describe('katalog popravki', () => {
  it('svaka popravka ima ispravan oblik i bar jedan zvaničan izvor sa https adresom', () => {
    for (const repair of CATALOG) {
      expect(() => CatalogRepairSchema.parse(repair)).not.toThrow();
      expect(repair.sources.every((s) => s.url.startsWith('https://'))).toBe(true);
    }
  });

  it('id-jevi su jedinstveni', () => {
    const ids = CATALOG.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('nijedna popravka ne spada u opasne radove po istim pravilima kao čet (safety.ts)', () => {
    for (const repair of CATALOG) {
      const text = [repair.title, repair.summary, ...repair.steps].join('\n');
      expect(findTriggeredRules(text).map((r) => r.id)).toEqual([]);
    }
  });

  it('pretraga ne zavisi od kvačica', () => {
    expect(searchCatalog('vodokotlic').map((r) => r.id)).toEqual(['vodokotlic-stalno-pusta']);
    expect(searchCatalog('VEŠ mašina').map((r) => r.id)).toContain('ves-ne-izbacuje-vodu');
    expect(searchCatalog('')).toHaveLength(CATALOG.length);
  });

  it('početnik dobija napomenu za srednje zahtevne popravke', () => {
    const repair = findCatalogRepair('vodokotlic-stalno-pusta')!;
    const profile = { ageGroup: 'PREKO_60', techLiteracy: 'NISKA' } as const;
    expect(catalogAdvice(repair, { ...profile, repairExperience: 'POCETNIK' })).not.toBeNull();
    expect(catalogAdvice(repair, { ...profile, repairExperience: 'NAPREDNO' })).toBeNull();
  });

  it('koraci se štikliraju samo redom', () => {
    const start = [false, false, false];
    expect(toggleStep(start, 2)).toBe(start); // korak 3 pre 1 i 2: ništa
    const one = toggleStep(start, 0);
    expect(one).toEqual([true, false, false]);
    expect(toggleStep(one, 1)).toEqual([true, true, false]);
    expect(nextStepIndex([true, true, false])).toBe(2);
    // poništavanje koraka 1 poništava i sve posle njega
    expect(toggleStep([true, true, true], 0)).toEqual([false, false, false]);
    expect(nextStepIndex([true, true, true])).toBe(-1);
  });
});
