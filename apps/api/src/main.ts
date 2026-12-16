import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Validira @Body({ schema }) i ostale parametre preko Zod šema iz @fixme/shared
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableCors();
  // 0.0.0.0 da bi telefon u istoj mreži (Expo Go) mogao da pristupi backendu
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
await bootstrap();
