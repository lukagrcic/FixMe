import { Module } from '@nestjs/common';
import { KnowledgeModule } from '../knowledge/knowledge.module.js';
import { MaintenanceController } from './maintenance.controller.js';

@Module({ imports: [KnowledgeModule], controllers: [MaintenanceController] })
export class MaintenanceModule {}
