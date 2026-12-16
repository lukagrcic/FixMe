import { Controller, Get, Inject } from '@nestjs/common';
import { AI_CONFIG, type AiConfig } from './ai/ai.tokens.js';

@Controller('health')
export class HealthController {
  constructor(@Inject(AI_CONFIG) private readonly ai: AiConfig) {}

  @Get()
  check() {
    return { status: 'ok', model: this.ai.mock ? 'mock' : this.ai.modelId };
  }
}
