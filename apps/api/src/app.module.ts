import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiModule } from './ai/ai.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ChatModule } from './chat/chat.module.js';
import { HealthController } from './health.controller.js';
import { MaintenanceModule } from './maintenance/maintenance.module.js';
import { RepairsModule } from './repairs/repairs.module.js';
import { ScanModule } from './scan/scan.module.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), AiModule, AuthModule, ChatModule, ScanModule, MaintenanceModule, RepairsModule],
  controllers: [HealthController],
})
export class AppModule {}
