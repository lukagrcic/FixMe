import { ServiceUnavailableException, type Logger } from '@nestjs/common';
import { APICallError } from 'ai';

/** Pretvara grešku AI poziva u poruku razumljivu korisniku (503). Zajedničko za chat, skeniranje i sažetke. */
export function throwAiError(error: unknown, logger: Logger): never {
  logger.error(error);
  if (APICallError.isInstance(error) && error.statusCode === 429) {
    throw new ServiceUnavailableException('AI je trenutno preopterećen. Pokušajte ponovo za minut.');
  }
  if (APICallError.isInstance(error) && error.statusCode === 404) {
    throw new ServiceUnavailableException('AI model nije pronađen. Proverite GEMINI_MODEL u .env fajlu.');
  }
  throw new ServiceUnavailableException('AI trenutno nije dostupan. Pokušajte ponovo.');
}
