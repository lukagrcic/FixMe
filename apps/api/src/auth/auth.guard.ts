import { CanActivate, ExecutionContext, Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { JWT_VERIFIER } from './auth.tokens.js';
import type { AuthUser, JwtVerifier } from './jwt-verifier.js';

export type AuthedRequest = Request & { user?: AuthUser };

/**
 * Traži važeći Supabase token u zaglavlju `Authorization: Bearer ...`.
 * Ako backend nema SUPABASE_URL (razvoj bez naloga), propušta sve zahteve.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor(@Inject(JWT_VERIFIER) private readonly verifier: JwtVerifier | null) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!this.verifier) return true;

    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
    if (!token) throw new UnauthorizedException('Prijavite se da biste nastavili.');

    try {
      request.user = await this.verifier.verify(token);
      return true;
    } catch (error) {
      this.logger.warn(`Token odbijen: ${error instanceof Error ? error.message : String(error)}`);
      throw new UnauthorizedException('Sesija je istekla. Prijavite se ponovo.');
    }
  }
}
