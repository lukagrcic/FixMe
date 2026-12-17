import { Body, Controller, HttpCode, Inject, Post, UseGuards } from '@nestjs/common';
import { DeviceScanRequestSchema, type DeviceScanRequest } from '@fixme/shared';
import { AuthGuard } from '../auth/auth.guard.js';
import { ScanService } from './scan.service.js';

@Controller('devices')
@UseGuards(AuthGuard)
export class ScanController {
  constructor(@Inject(ScanService) private readonly scanner: ScanService) {}

  /** Slika natpisne pločice ili tekst QR koda -> marka, model, serijski broj. */
  @Post('scan')
  @HttpCode(200)
  scan(@Body({ schema: DeviceScanRequestSchema }) body: DeviceScanRequest) {
    return this.scanner.scan(body);
  }
}
