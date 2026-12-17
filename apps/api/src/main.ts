import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);
  // 0.0.0.0 da bi telefon u istoj mreži (Expo Go) mogao da pristupi backendu
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
await bootstrap();
