import type { AssistantReply, ChatRequest } from '@fixme/shared';

/**
 * Tvrda bezbednosna pravila. Važe bez obzira na to šta je AI odgovorio i kakav je profil:
 * ako razgovor dotakne opasnu oblast, odgovor se uvek pretvara u "pozovite majstora".
 */
interface SafetyRule {
  id: string;
  patterns: RegExp[];
  warning: string;
}

export const SAFETY_RULES: SafetyRule[] = [
  {
    id: 'GAS',
    // "gas", "gasa", "gasom", "gasni bojler"... ali ne "TV se gasi" ni "lampice se gasnu"
    patterns: [/\bgas(a|om|u)?\b/, /\bgasn(i|a|o|og|om|oj|ih|im)\b/, /\bplin/],
    warning:
      'Gasne instalacije i uređaje sme da popravlja samo ovlašćeni serviser. Ako osetite miris gasa: zatvorite ventil, otvorite prozore, ne palite svetla ni uređaje i pozovite hitnu službu za gas.',
  },
  {
    id: 'ELEKTRO_INSTALACIJA',
    patterns: [/razvodn/, /\bbrojil/, /glavni vod/, /(instalacij|kabl|zic|provodnik)[a-z]* (u|iz) zid/],
    warning: 'Radove na električnoj instalaciji u zidu, razvodnoj tabli ili brojilu obavlja isključivo električar.',
  },
  {
    id: 'NOSIVI_ZID',
    patterns: [/\bnosiv/, /rusenj[a-z]* zid/],
    warning: 'Zahvati na nosivim zidovima zahtevaju statičara i ovlašćenog izvođača radova.',
  },
  {
    id: 'VISINA',
    patterns: [/\bkrov/, /\bdimnjak/, /\boluk/],
    warning: 'Rad na krovu, dimnjaku ili olucima je rad na visini i opasan je bez zaštitne opreme.',
  },
];

/** Mala slova i bez dijakritika, da "gasni", "gasní" i "GASNI" prolaze isto pravilo. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, 'dj')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

export function findTriggeredRules(text: string): SafetyRule[] {
  const normalized = normalize(text);
  return SAFETY_RULES.filter((rule) => rule.patterns.some((p) => p.test(normalized)));
}

export function applySafetyRules(reply: AssistantReply, request: ChatRequest): AssistantReply {
  const conversation = [
    ...request.messages.filter((m) => m.role === 'user').map((m) => m.content),
    reply.device?.category ?? '',
    reply.message,
    ...reply.steps,
  ].join('\n');

  const triggered = findTriggeredRules(conversation);
  if (triggered.length > 0) {
    const warnings = triggered.map((r) => r.warning).filter((w) => !reply.safetyWarnings.includes(w));
    return {
      ...reply,
      // Pitanja o marki i modelu ovde nemaju smisla, korisnik odmah dobija uputstvo za bezbednost
      message:
        reply.status === 'NEED_INFO'
          ? 'Ovo nije popravka koju treba da radite sami. Pročitajte bezbednosna upozorenja i pozovite stručnu osobu.'
          : reply.message,
      status: 'DIAGNOSIS',
      missingInfo: [],
      difficulty: 'POZOVI_MAJSTORA',
      difficultyReason: 'Ova popravka spada u opasne radove i ne treba je raditi sami.',
      steps: [],
      safetyWarnings: [...warnings, ...reply.safetyWarnings],
    };
  }

  // Početniku ne dajemo teške popravke, već ga upućujemo na majstora
  if (reply.difficulty === 'TESKO' && request.profile.repairExperience === 'POCETNIK') {
    return {
      ...reply,
      difficulty: 'POZOVI_MAJSTORA',
      difficultyReason:
        'Ova popravka je zahtevna, a nemate iskustva sa popravkama. Bezbednije je da je uradi majstor.',
      steps: [],
    };
  }

  // Kod "pozovite majstora" nikad ne prikazujemo korake, čak i ako ih je model vratio
  if (reply.difficulty === 'POZOVI_MAJSTORA' && reply.steps.length > 0) {
    return { ...reply, steps: [] };
  }

  return reply;
}
