import {
  APPLIANCE_CATEGORY_LABELS,
  type ApplianceCategory,
  type ApplianceKnowledge,
  type ChatMessage,
  type ErrorCodeEntry,
} from '@fixme/shared';
import { normalize } from '../common/text.js';

/** Prepoznavanje uređaja, marke i koda greške iz razgovora. Čiste funkcije, bez Nest-a, da se lako testiraju. */

const CATEGORY_PATTERNS: Record<ApplianceCategory, RegExp[]> = {
  VES_MASINA: [/\bves[\s-]?masin/g, /\bmasin[a-z]* za (pranje )?vesa?\b/g, /\bperilic[a-z]* (za )?rublj/g],
  SUDOMASINA: [/\bsudo[\s-]?masin/g, /\bmasin[a-z]* za (pranje )?(sudova|sudove|sudja|posudja|posudje)\b/g, /\bperilic[a-z]* (za )?posud/g],
  FRIZIDER: [/\bfrizider/g, /\bhladnjak/g, /\bzamrzivac/g],
};

const BRAND_PATTERNS: { brand: string; pattern: RegExp }[] = [
  { brand: 'Gorenje', pattern: /\bgorenj/g },
  { brand: 'Beko', pattern: /\bbeko\b/g },
  { brand: 'Bosch', pattern: /\bbos(c)?h\b/g },
  { brand: 'LG', pattern: /\blg\b/g },
  { brand: 'Samsung', pattern: /\bsamsung/g },
  { brand: 'Candy', pattern: /\b(candy|kendi)\b/g },
];

/** Pozicija poslednjeg pojavljivanja nekog od obrazaca, ili -1. Poslednje pomenuto ima prednost. */
function lastIndexOf(text: string, patterns: RegExp[]): number {
  let last = -1;
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      last = Math.max(last, match.index ?? -1);
    }
  }
  return last;
}

export function detectCategory(text: string): ApplianceCategory | null {
  const normalized = normalize(text);
  let best: { category: ApplianceCategory; index: number } | null = null;
  for (const category of Object.keys(CATEGORY_PATTERNS) as ApplianceCategory[]) {
    const index = lastIndexOf(normalized, CATEGORY_PATTERNS[category]);
    if (index >= 0 && (!best || index > best.index)) best = { category, index };
  }
  return best?.category ?? null;
}

export function detectBrand(text: string): string | null {
  const normalized = normalize(text);
  let best: { brand: string; index: number } | null = null;
  for (const { brand, pattern } of BRAND_PATTERNS) {
    const index = lastIndexOf(normalized, [pattern]);
    if (index >= 0 && (!best || index > best.index)) best = { brand, index };
  }
  return best?.brand ?? null;
}

/**
 * Pravi regex za kod greške. "E:36-10" prepoznaje i "E36-10", "e 36 10"...
 * Kodovi bez cifre ("dE", "UE") moraju da se poklope tačno po velikim/malim slovima, da ne bi hvatali obične reči.
 */
function codeRegex(code: string): RegExp | null {
  const chars = code.replace(/[^A-Za-z0-9]/g, '');
  if (!chars) return null;
  const body = chars.split('').join('[\\s:.\\-]*');
  const flags = /\d/.test(chars) ? 'i' : '';
  return new RegExp(`(?<![A-Za-z0-9])${body}(?![A-Za-z0-9])`, flags);
}

export function findMentionedCodes(entry: ApplianceKnowledge, text: string): ErrorCodeEntry[] {
  return entry.errorCodes.filter((errorCode) =>
    errorCode.codes.some((code) => codeRegex(code)?.test(text) ?? false),
  );
}

export interface KnowledgeMatch {
  entry: ApplianceKnowledge;
  mentionedCodes: ErrorCodeEntry[];
}

/** Zapis iz uputstva za tačno poznat uređaj (vrsta + marka), inače opšti zapis za vrstu. */
export function findEntryForDevice(
  entries: ApplianceKnowledge[],
  category: string,
  brand: string | undefined,
): ApplianceKnowledge | null {
  const wanted = brand ? normalize(brand) : null;
  const exact = wanted ? entries.find((e) => e.category === category && e.brand && normalize(e.brand) === wanted) : undefined;
  return exact ?? entries.find((e) => e.category === category && e.brand === null) ?? null;
}

/** Bira najbolji zapis za razgovor: marka + uređaj, pa opšti zapis za uređaj, pa samo marka ako je pomenut kod. */
export function matchKnowledge(entries: ApplianceKnowledge[], messages: ChatMessage[]): KnowledgeMatch | null {
  const userText = messages
    .filter((m) => m.role === 'user')
    .map((m) => m.content)
    .join('\n');
  const allText = messages.map((m) => m.content).join('\n');

  const category = detectCategory(allText);
  const brand = detectBrand(userText);

  if (category && brand) {
    const exact = entries.find((e) => e.category === category && e.brand === brand);
    if (exact) return { entry: exact, mentionedCodes: findMentionedCodes(exact, userText) };
  }
  if (category) {
    const generic = entries.find((e) => e.category === category && e.brand === null);
    if (generic) return { entry: generic, mentionedCodes: [] };
  }
  if (brand) {
    for (const entry of entries.filter((e) => e.brand === brand)) {
      const mentionedCodes = findMentionedCodes(entry, userText);
      if (mentionedCodes.length > 0) return { entry, mentionedCodes };
    }
  }
  return null;
}

const CALL_SERVICE_LABELS: Record<ErrorCodeEntry['callService'], string> = {
  NE: 'servis nije potreban',
  AKO_SE_PONAVLJA: 'servis ako se ponavlja',
  ODMAH: 'odmah pozvati servis',
};

function formatCode(code: ErrorCodeEntry): string {
  const steps = code.userSteps.length > 0 ? ` Koraci: ${code.userSteps.join(' ')}` : '';
  return `- ${code.codes.join(' / ')}: ${code.meaning}${steps} (${CALL_SERVICE_LABELS[code.callService]})`;
}

/** Kompaktan tekst izvoda koji ide u system prompt. */
export function formatKnowledge({ entry, mentionedCodes }: KnowledgeMatch): string {
  const title = entry.brand
    ? `${entry.brand} — ${APPLIANCE_CATEGORY_LABELS[entry.category]}`
    : `${APPLIANCE_CATEGORY_LABELS[entry.category]} (opšte, marka nije poznata)`;
  const lines: string[] = [`Uređaj: ${title}`, `Važi za: ${entry.modelHint}`];

  if (mentionedCodes.length > 0) {
    lines.push('', 'KOD KOJI JE KORISNIK POMENUO:', ...mentionedCodes.map(formatCode));
  }
  const otherCodes = entry.errorCodes.filter((c) => !mentionedCodes.includes(c));
  if (otherCodes.length > 0) {
    lines.push('', 'Ostali kodovi grešaka:', ...otherCodes.map(formatCode));
  }
  if (entry.troubleshooting.length > 0) {
    lines.push('', 'Rešavanje problema:');
    for (const t of entry.troubleshooting) {
      const causes = t.causes.length > 0 ? ` Uzroci: ${t.causes.join(' ')}` : '';
      const service = t.callServiceIf ? ` Servis: ${t.callServiceIf}` : '';
      lines.push(`- ${t.symptom}${causes} Koraci: ${t.userSteps.join(' ')}${service}`);
    }
  }
  if (entry.maintenance.length > 0) {
    lines.push('', 'Održavanje:');
    for (const m of entry.maintenance) {
      const frequency = m.frequency ? ` (${m.frequency})` : '';
      lines.push(`- ${m.task}${frequency}: ${m.steps.join(' ')}`);
    }
  }
  if (entry.safety.length > 0) lines.push('', 'Bezbednost:', ...entry.safety.map((s) => `- ${s}`));
  if (entry.notes.length > 0) lines.push('', 'Napomene:', ...entry.notes.map((n) => `- ${n}`));
  return lines.join('\n');
}
