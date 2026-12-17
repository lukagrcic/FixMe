import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from './auth.guard.js';
import { JWT_VERIFIER } from './auth.tokens.js';
import { createSupabaseJwtVerifier, type JwtVerifier } from './jwt-verifier.js';

@Global()
@Module({
  providers: [
    {
      provide: JWT_VERIFIER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): JwtVerifier | null => {
        const url = config.get<string>('SUPABASE_URL');
        if (!url) {
          new Logger('AuthModule').warn('SUPABASE_URL nije podešen: provera prijave je ISKLJUČENA.');
          return null;
        }
        return createSupabaseJwtVerifier(url);
      },
    },
    AuthGuard,
  ],
  exports: [JWT_VERIFIER, AuthGuard],
})
export class AuthModule {}
