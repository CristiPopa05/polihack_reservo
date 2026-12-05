import { cleanupExpiredAuth, createChallenge, login, logout, rateLimit, register, requireAuth, socialLogin } from './service';
import { AuthError, list, type AuthEnv } from './types';

export { cleanupExpiredAuth, requireAuth, AuthError };
export type { AuthEnv };

const POST_ROUTES = new Set(['/auth/register', '/auth/login', '/auth/oauth/challenge', '/auth/google', '/auth/apple', '/auth/logout', '/auth/logout-all']);
const ALLOWED_HEADERS = new Set(['authorization', 'content-type']);

async function jsonBody(request: Request): Promise<Record<string, unknown>> {
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new AuthError(415, 'JSON_REQUIRED', 'Trimite Content-Type: application/json.');
  }
  if (Number(request.headers.get('Content-Length')) > 16384) throw new AuthError(413, 'BODY_TOO_LARGE', 'Cererea este prea mare.');
  if (!request.body) throw new AuthError(400, 'INVALID_JSON', 'Corpul cererii trebuie să fie un obiect JSON.');
  const reader = request.body.getReader();
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16384) {
        await reader.cancel();
        throw new AuthError(413, 'BODY_TOO_LARGE', 'Cererea este prea mare.');
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try {
    const result: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error('Not an object');
    return result as Record<string, unknown>;
  } catch {
    throw new AuthError(400, 'INVALID_JSON', 'Corpul cererii trebuie să fie un obiect JSON valid.');
  }
}

/** Mount at /auth in the team's Worker; other paths are not handled here. */
export async function handleAuth(request: Request, env: AuthEnv): Promise<Response> {
  const origin = request.headers.get('Origin');
  const allowedOrigin = origin !== null && list(env.ALLOWED_ORIGINS).includes(origin);
  let response: Response;
  try {
    if (origin && !allowedOrigin) throw new AuthError(403, 'ORIGIN_NOT_ALLOWED', 'Originea nu este permisă.');
    const path = new URL(request.url).pathname.replace(/\/$/, '');
    if (!POST_ROUTES.has(path) && path !== '/auth/me') throw new AuthError(404, 'NOT_FOUND', 'Ruta nu există.');
    if (request.method === 'OPTIONS') {
      const method = request.headers.get('Access-Control-Request-Method');
      const expected = path === '/auth/me' ? 'GET' : 'POST';
      const headers = list(request.headers.get('Access-Control-Request-Headers')?.toLowerCase());
      if (method !== expected || headers.some(header => !ALLOWED_HEADERS.has(header))) {
        throw new AuthError(403, 'PREFLIGHT_NOT_ALLOWED', 'Preflight invalid.');
      }
      response = new Response(null, { status: 204 });
    } else if (request.method === 'GET' && path === '/auth/me') {
      response = Response.json({ user: await requireAuth(request, env) });
    } else if (request.method === 'POST' && POST_ROUTES.has(path)) {
      if (path === '/auth/logout' || path === '/auth/logout-all') {
        response = await logout(request, env, path === '/auth/logout-all');
      } else {
        // CF-Connecting-IP is supplied by Cloudflare; never trust X-Forwarded-For.
        const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
        await rateLimit(env, `ip:${ip}:${path}`, path === '/auth/register' ? 10 : 30);
        const body = await jsonBody(request);
        if (path === '/auth/register') response = await register(env, body);
        else if (path === '/auth/login') response = await login(env, body);
        else if (path === '/auth/oauth/challenge') {
          if (body.provider !== 'google' && body.provider !== 'apple') throw new AuthError(400, 'INVALID_PROVIDER', 'Alege google sau apple.');
          response = await createChallenge(env, body.provider);
        } else response = await socialLogin(env, path === '/auth/google' ? 'google' : 'apple', body);
      }
    } else {
      throw new AuthError(405, 'METHOD_NOT_ALLOWED', 'Metoda nu este permisă.');
    }
  } catch (error) {
    const known = error instanceof AuthError;
    if (!known) console.error('Auth request failed; inspect D1 bindings and migration state.');
    response = Response.json({ error: {
      code: known ? error.code : 'INTERNAL_ERROR',
      message: known ? error.message : 'Eroare internă. Reîncearcă mai târziu.',
    } }, { status: known ? error.status : 500 });
    if (known && error.status === 401) response.headers.set('WWW-Authenticate', 'Bearer');
    if (known && error.status === 429) response.headers.set('Retry-After', '900');
    if (known && error.code === 'AUTH_BUSY') response.headers.set('Retry-After', '2');
    if (known && error.status === 405) response.headers.set('Allow', new URL(request.url).pathname.replace(/\/$/, '') === '/auth/me' ? 'GET, OPTIONS' : 'POST, OPTIONS');
  }
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Vary', 'Origin');
  if (allowedOrigin) {
    response.headers.set('Access-Control-Allow-Origin', origin!);
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    response.headers.set('Access-Control-Max-Age', '600');
  }
  return response;
}

export default {
  fetch: handleAuth,
  async scheduled(_event: ScheduledController, env: AuthEnv) { await cleanupExpiredAuth(env); },
} satisfies ExportedHandler<AuthEnv>;
