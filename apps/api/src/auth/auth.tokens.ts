/** JwtVerifier za Supabase tokene, ili null kad SUPABASE_URL nije podešen (razvoj bez naloga). */
export const JWT_VERIFIER = Symbol('JWT_VERIFIER');
