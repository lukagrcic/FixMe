import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

/** Podaci o prijavljenom korisniku, pročitani iz Supabase tokena. */
export interface AuthUser {
  id: string;
  email?: string;
}

export interface JwtVerifier {
  /** Baca grešku ako token nije ispravan, istekao je ili je izdat za neki drugi projekat. */
  verify(token: string): Promise<AuthUser>;
}

/** Proverava potpis, izdavaoca i rok važenja Supabase access tokena. */
export function createJwtVerifier(keys: JWTVerifyGetKey, issuer: string): JwtVerifier {
  return {
    async verify(token) {
      const { payload } = await jwtVerify(token, keys, { issuer, audience: 'authenticated' });
      if (!payload.sub) throw new Error('Token nema korisnika');
      return { id: payload.sub, email: typeof payload.email === 'string' ? payload.email : undefined };
    },
  };
}

/**
 * Verifier za Supabase projekat: javni ključevi se preuzimaju sa /auth/v1/.well-known/jwks.json
 * (jose ih kešira), pa nijedna tajna ne mora da bude na backendu.
 */
export function createSupabaseJwtVerifier(supabaseUrl: string): JwtVerifier {
  const base = supabaseUrl.replace(/\/$/, '');
  return createJwtVerifier(createRemoteJWKSet(new URL(`${base}/auth/v1/.well-known/jwks.json`)), `${base}/auth/v1`);
}
