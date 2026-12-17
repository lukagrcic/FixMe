import { Body, Controller, HttpCode, Inject, Post, UseGuards } from '@nestjs/common';
import { RepairSummaryRequestSchema, type RepairSummaryRequest } from '@fixme/shared';
import { AuthGuard } from '../auth/auth.guard.js';
import { RepairsService } from './repairs.service.js';

@Controller('repairs')
@UseGuards(AuthGuard)
export class RepairsController {
  constructor(@Inject(RepairsService) private readonly repairs: RepairsService) {}

  /** "Rešeno": AI iz razgovora izvlači problem i korake koji su ga rešili. Aplikacija sažetak čuva u bazi. */
  @Post('summary')
  @HttpCode(200)
  summary(@Body({ schema: RepairSummaryRequestSchema }) body: RepairSummaryRequest) {
    return this.repairs.summarize(body);
  }
}
