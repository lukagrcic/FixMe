import { ApplianceKnowledgeSchema, type ApplianceKnowledge } from '@fixme/shared';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const KNOWLEDGE_DIR = join(import.meta.dirname, 'data');

/**
 * Učitava i validira sve sažetke iz knowledge/data/*.json.
 * Neispravan fajl ruši pokretanje sa jasnom porukom, da greška ne prođe neprimećeno.
 */
export function loadKnowledge(dir: string = KNOWLEDGE_DIR): ApplianceKnowledge[] {
  const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  const entries = files.map((file) => {
    const raw: unknown = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    const result = ApplianceKnowledgeSchema.safeParse(raw);
    if (!result.success) {
      throw new Error(`Neispravan sažetak ${file}: ${result.error.message}`);
    }
    if (`${result.data.id}.json` !== file) {
      throw new Error(`Sažetak ${file} ima id "${result.data.id}"; id mora da bude isti kao ime fajla.`);
    }
    return result.data;
  });
  return entries;
}
