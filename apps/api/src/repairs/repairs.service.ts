import { Inject, Injectable, Logger } from '@nestjs/common';
import { DEVICE_CATEGORY_LABELS, RepairSummarySchema, type RepairSummary, type RepairSummaryRequest } from '@fixme/shared';
import { generateText, Output, type LanguageModel } from 'ai';
import { throwAiError } from '../ai/ai-errors.js';
import { LANGUAGE_MODEL } from '../ai/ai.tokens.js';

const SYSTEM = `Korisnik je uz pomoć asistenta FixMe uspešno rešio kvar ili odradio održavanje. Dobijaš ceo razgovor.
Napravi kratak sažetak koji će korisnik sledeći put otvoriti umesto novog razgovora:
- title: kratak naziv popravke (2 do 6 reči).
- problem: šta je bio problem, 1–2 rečenice.
- solution: šta je na kraju rešilo problem, 1–2 rečenice.
- steps: SAMO koraci koji su zaista doveli do rešenja, redom; izostavi pokušaje koji nisu pomogli i pitanja asistenta.
- tools: alat i materijal koji je korišćen.
Piši na srpskom, latinicom, jednostavno. Ne izmišljaj korake kojih nema u razgovoru.`;

@Injectable()
export class RepairsService {
  private readonly logger = new Logger(RepairsService.name);

  constructor(@Inject(LANGUAGE_MODEL) private readonly model: LanguageModel) {}

  async summarize(request: RepairSummaryRequest): Promise<RepairSummary> {
    const device = request.device
      ? `\nUređaj: ${[DEVICE_CATEGORY_LABELS[request.device.category], request.device.brand, request.device.model]
          .filter(Boolean)
          .join(' ')}`
      : '';
    const transcript = request.messages
      .map((m) => `${m.role === 'user' ? 'KORISNIK' : 'ASISTENT'}: ${m.content}`)
      .join('\n\n');

    try {
      const { output } = await generateText({
        model: this.model,
        system: SYSTEM + device,
        messages: [{ role: 'user', content: `Razgovor:\n\n${transcript}` }],
        output: Output.object({ schema: RepairSummarySchema }),
        temperature: 0.2,
        maxRetries: 2,
      });
      return output;
    } catch (error) {
      throwAiError(error, this.logger);
    }
  }
}
