import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { exportJWK, generateKeyPair, SignJWT, createLocalJWKSet } from 'jose';
import { AuthGuard, type AuthedRequest } from './auth.guard.js';
import { createJwtVerifier } from './jwt-verifier.js';

const ISSUER = 'https://test.supabase.co/auth/v1';

function contextWith(headers: Record<string, string>): { ctx: ExecutionContext; request: AuthedRequest } {
  const request = { headers } as unknown as AuthedRequest;
  const ctx = { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
  return { ctx, request };
}

describe('AuthGuard', () => {
  async function setup() {
    const { publicKey, privateKey } = await generateKeyPair('ES256');
    const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'ES256', use: 'sig' };
    const verifier = createJwtVerifier(createLocalJWKSet({ keys: [jwk] }), ISSUER);
    const sign = (claims: { issuer?: string; audience?: string; exp?: string; sub?: string; key?: CryptoKey } = {}) =>
      new SignJWT({ email: 'luka@example.com' })
        .setProtectedHeader({ alg: 'ES256', kid: 'k1' })
        .setSubject(claims.sub ?? 'user-1')
        .setIssuer(claims.issuer ?? ISSUER)
        .setAudience(claims.audience ?? 'authenticated')
        .setIssuedAt()
        .setExpirationTime(claims.exp ?? '1h')
        .sign(claims.key ?? privateKey);
    return { guard: new AuthGuard(verifier), sign };
  }

  it('propušta važeći token i upisuje korisnika', async () => {
    const { guard, sign } = await setup();
    const { ctx, request } = contextWith({ authorization: `Bearer ${await sign()}` });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(request.user).toEqual({ id: 'user-1', email: 'luka@example.com' });
  });

  it('odbija zahtev bez tokena', async () => {
    const { guard } = await setup();
    await expect(guard.canActivate(contextWith({}).ctx)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('odbija istekao token', async () => {
    const { guard, sign } = await setup();
    const token = await sign({ exp: '-1m' });
    await expect(guard.canActivate(contextWith({ authorization: `Bearer ${token}` }).ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('odbija token drugog projekta', async () => {
    const { guard, sign } = await setup();
    const token = await sign({ issuer: 'https://other.supabase.co/auth/v1' });
    await expect(guard.canActivate(contextWith({ authorization: `Bearer ${token}` }).ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('odbija token potpisan tuđim ključem', async () => {
    const { guard, sign } = await setup();
    const other = await generateKeyPair('ES256');
    const token = await sign({ key: other.privateKey });
    await expect(guard.canActivate(contextWith({ authorization: `Bearer ${token}` }).ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('odbija token sa pogrešnom publikom (anon, ne korisnik)', async () => {
    const { guard, sign } = await setup();
    const token = await sign({ audience: 'something-else' });
    await expect(guard.canActivate(contextWith({ authorization: `Bearer ${token}` }).ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('bez verifiera (nema SUPABASE_URL) propušta sve', async () => {
    const guard = new AuthGuard(null);
    await expect(guard.canActivate(contextWith({}).ctx)).resolves.toBe(true);
  });
});
