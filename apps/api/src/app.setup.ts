import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';

/** Zajednička podešavanja aplikacije (main.ts i e2e testovi). */
export function configureApp(app: NestExpressApplication): void {
  // Validira @Body({ schema }) preko Zod šema iz @fixme/shared
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  // Slika natpisne pločice ide kao base64 (aplikacija je smanji na ~1024 px); podrazumevani limit je 100 kB
  app.useBodyParser('json', { limit: '5mb' });
  app.enableCors();
}
