import { createRemoteJWKSet, jwtVerify } from 'jose';
import { AuthError, list, type AuthEnv, type Provider } from './types';

const keys = {
  google: createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs')),
  apple: createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys')),
};

export function configuredAudiences(provider: Provider, env: AuthEnv): string[] {
  const audience = list(provider === 'google' ? env.GOOGLE_CLIENT_IDS : env.APPLE_CLIENT_IDS);
  if (!audience.length) throw new AuthError(503, 'PROVIDER_NOT_CONFIGURED', 'Autentificarea cu acest furnizor nu este configurată.');
  return audience;
}

export async function verifyIdentityToken(provider: Provider, token: string, env: AuthEnv) {
  const audience = configuredAudiences(provider, env);
  try {
    const { payload } = await jwtVerify(token, keys[provider], {
      algorithms: ['RS256'], audience,
      issuer: provider === 'google' ? ['https://accounts.google.com', 'accounts.google.com'] : 'https://appleid.apple.com',
      requiredClaims: ['sub', 'iat', 'exp', 'nonce'],
      maxTokenAge: '10m', clockTolerance: 5,
    });
    if (!payload.sub || typeof payload.nonce !== 'string' ||
        (payload.azp !== undefined && (typeof payload.azp !== 'string' || !audience.includes(payload.azp)))) throw new Error('Invalid claims');
    return {
      subject: payload.sub, nonce: payload.nonce,
      email: typeof payload.email === 'string' ? payload.email : undefined,
      emailVerified: payload.email_verified === true || payload.email_verified === 'true',
      name: typeof payload.name === 'string' ? payload.name : undefined,
    };
  } catch {
    throw new AuthError(401, 'INVALID_ID_TOKEN', 'Tokenul furnizorului este invalid sau expirat.');
  }
}
