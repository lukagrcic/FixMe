import { Body, Controller, HttpCode, Inject, Post, UseGuards } from '@nestjs/common';
import { MaintenanceTemplatesRequestSchema, type MaintenanceTemplatesRequest } from '@fixme/shared';
import { AuthGuard } from '../auth/auth.guard.js';
import { KnowledgeService } from '../knowledge/knowledge.service.js';

@Controller('maintenance')
@UseGuards(AuthGuard)
export class MaintenanceController {
  constructor(@Inject(KnowledgeService) private readonly knowledge: KnowledgeService) {}

  /** Redovna održavanja iz uputstva za vrstu i marku uređaja (bez AI-ja, iz baze znanja). */
  @Post('templates')
  @HttpCode(200)
  templates(@Body({ schema: MaintenanceTemplatesRequestSchema }) body: MaintenanceTemplatesRequest) {
    return this.knowledge.maintenanceTemplates(body.category, body.brand);
  }
}
