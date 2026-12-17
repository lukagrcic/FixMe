import { Inject, Injectable, Logger } from '@nestjs/common';
import { DeviceScanResultSchema, type DeviceScanRequest, type DeviceScanResult } from '@fixme/shared';
import { generateText, Output, type LanguageModel, type UserContent } from 'ai';
import { throwAiError } from '../ai/ai-errors.js';
import { LANGUAGE_MODEL } from '../ai/ai.tokens.js';

const SYSTEM = `Čitaš podatke o kućnom aparatu sa natpisne pločice (nalepnice sa tehničkim podacima) ili iz teksta QR koda.
Pravila:
- Marku, model i serijski broj prepiši TAČNO kako piše, ne izmišljaj i ne dopunjuj. Ako nešto nije čitljivo, vrati null.
- Model je obično označen sa Model, Mod., Type, M/N ili Typ. Serijski broj sa S/N, Serial No., SN ili Ser. No.
- Vrstu uređaja (category) odredi samo ako se vidi na slici ili je očigledna iz modela; VES_MASINA, SUDOMASINA, FRIZIDER ili DRUGO.
- Ako QR kod sadrži samo internet adresu bez marke i modela (npr. EU energetska nalepnica, eprel.ec.europa.eu), vrati found=false i u note napiši da korisnik slika nalepnicu sa podacima.
- found je true ako si pročitao bar marku ili model.
- note piši na srpskom, latinicom, jednom kratkom rečenicom, samo ako nešto nije u redu (mutna slika, nema nalepnice).`;

@Injectable()
export class ScanService {
  private readonly logger = new Logger(ScanService.name);

  constructor(@Inject(LANGUAGE_MODEL) private readonly model: LanguageModel) {}

  async scan(request: DeviceScanRequest): Promise<DeviceScanResult> {
    const content: UserContent = request.image
      ? [
          { type: 'text', text: 'Pročitaj podatke sa ove natpisne pločice.' },
          { type: 'image', image: request.image.base64, mediaType: request.image.mediaType },
        ]
      : `Sadržaj QR koda sa uređaja:\n${request.qrText}`;

    try {
      const { output } = await generateText({
        model: this.model,
        system: SYSTEM,
        messages: [{ role: 'user', content }],
        output: Output.object({ schema: DeviceScanResultSchema }),
        temperature: 0,
        maxRetries: 2,
      });
      this.logger.log(`Skeniranje (${request.image ? 'slika' : 'QR'}): ${output.brand ?? '?'} ${output.model ?? '?'}`);
      return output;
    } catch (error) {
      throwAiError(error, this.logger);
    }
  }
}
