import { hashPassword, randomToken, sha256, verifyPassword } from './crypto';
import { configuredAudiences, verifyIdentityToken } from './oauth';
import { AuthError, now, publicUser, type AuthEnv, type Provider, type UserRow } from './types';

const SESSION_TTL = 7 * 24 * 60 * 60;
const CHALLENGE_TTL = 5 * 60;
const USER_COLUMNS = 'u.id, u.email, u.full_name, u.role, u.created_at, c.password_hash, COALESCE(c.email_verified, 0) AS email_verified';

export function emailAddress(value: unknown): string {
  if (typeof value !== 'string') throw new AuthError(400, 'INVALID_EMAIL', 'Email invalid.');
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AuthError(400, 'INVALID_EMAIL', 'Email invalid.');
  }
  return email;
}

function passwordValue(value: unknown): string {
  if (typeof value !== 'string' || value.length < 12 || value.length > 128) {
    throw new AuthError(400, 'INVALID_PASSWORD', 'Parola trebuie să aibă între 12 și 128 de caractere.');
  }
  return value;
}

function displayName(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 80 || /[\u0000-\u001f\u007f]/.test(value)) {
    throw new AuthError(400, 'INVALID_NAME', 'Numele trebuie să aibă între 1 și 80 de caractere.');
  }
  return value.trim();
}

function byEmail(env: AuthEnv, email: string) {
  return env.AUTH_DB.prepare(`SELECT ${USER_COLUMNS} FROM users u LEFT JOIN auth_credentials c ON c.user_id = u.id WHERE u.email = ? COLLATE NOCASE`).bind(email).first<UserRow>();
}

function newUserStatements(env: AuthEnv, user: UserRow): D1PreparedStatement[] {
  return [
    env.AUTH_DB.prepare('INSERT INTO users (id, email, full_name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(user.id, user.email, user.full_name, 'player', user.created_at, user.created_at),
    env.AUTH_DB.prepare('INSERT INTO auth_credentials (user_id, password_hash, email_verified) VALUES (?, ?, ?)')
      .bind(user.id, user.password_hash, user.email_verified),
  ];
}

async function newSession(env: AuthEnv, user: UserRow, status = 200): Promise<Response> {
  const accessToken = randomToken();
  const timestamp = now();
  await env.AUTH_DB.prepare('INSERT INTO auth_sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256(accessToken), user.id, timestamp + SESSION_TTL, timestamp).run();
  return Response.json({
    user: publicUser(user), accessToken, tokenType: 'Bearer', expiresIn: SESSION_TTL,
    expiresAt: new Date((timestamp + SESSION_TTL) * 1000).toISOString(),
  }, { status });
}

export async function register(env: AuthEnv, body: Record<string, unknown>) {
  const email = emailAddress(body.email);
  const password = passwordValue(body.password);
  const name = displayName(body.name);
  if (await byEmail(env, email)) throw new AuthError(409, 'EMAIL_IN_USE', 'Există deja un cont cu acest email.');
  const user: UserRow = {
    id: crypto.randomUUID(), email, full_name: name, password_hash: await hashPassword(password),
    email_verified: 0, role: 'player', created_at: now(),
  };
  try {
    await env.AUTH_DB.batch(newUserStatements(env, user));
  } catch (error) {
    // The UNIQUE constraint also handles concurrent registrations.
    if (await byEmail(env, email)) throw new AuthError(409, 'EMAIL_IN_USE', 'Există deja un cont cu acest email.');
    throw error;
  }
  return newSession(env, user, 201);
}

export async function login(env: AuthEnv, body: Record<string, unknown>) {
  const email = emailAddress(body.email);
  const password = passwordValue(body.password);
  await rateLimit(env, `account:${email}`, 10);
  const user = await byEmail(env, email);
  const valid = await verifyPassword(password, user?.password_hash ?? null);
  if (!user || !valid) throw new AuthError(401, 'INVALID_CREDENTIALS', 'Email sau parolă incorectă.');
  return newSession(env, user);
}

export async function createChallenge(env: AuthEnv, provider: Provider) {
  configuredAudiences(provider, env);
  const challengeId = randomToken();
  const nonce = randomToken();
  const nonceHash = await sha256(nonce);
  await env.AUTH_DB.prepare('INSERT INTO auth_oauth_challenges (id, provider, nonce_hash, expires_at) VALUES (?, ?, ?, ?)')
    .bind(challengeId, provider, nonceHash, now() + CHALLENGE_TTL).run();
  // Web/Google send nonce; native Apple sends SHA256(rawNonce) as the SDK nonce.
  return Response.json({ challengeId, nonce, appleNonce: nonceHash, expiresIn: CHALLENGE_TTL });
}

export async function socialLogin(env: AuthEnv, provider: Provider, body: Record<string, unknown>) {
  if (typeof body.challengeId !== 'string' || !/^[a-f0-9]{64}$/.test(body.challengeId) ||
      typeof body.idToken !== 'string' || body.idToken.length > 12000 || body.idToken.length < 20) {
    throw new AuthError(400, 'INVALID_OAUTH_REQUEST', 'Sunt necesare challengeId și idToken.');
  }
  const challenge = await env.AUTH_DB.prepare('SELECT nonce_hash FROM auth_oauth_challenges WHERE id = ? AND provider = ? AND expires_at > ?')
    .bind(body.challengeId, provider, now()).first<{ nonce_hash: string }>();
  if (!challenge) throw new AuthError(401, 'INVALID_CHALLENGE', 'Challenge expirat sau deja utilizat.');
  const identity = await verifyIdentityToken(provider, body.idToken, env);
  const matches = await sha256(identity.nonce) === challenge.nonce_hash ||
    (provider === 'apple' && identity.nonce === challenge.nonce_hash);
  if (!matches) throw new AuthError(401, 'INVALID_NONCE', 'Tokenul nu aparține acestei cereri de autentificare.');
  const consumed = await env.AUTH_DB.prepare('DELETE FROM auth_oauth_challenges WHERE id = ? AND provider = ? AND expires_at > ? RETURNING id')
    .bind(body.challengeId, provider, now()).first();
  if (!consumed) throw new AuthError(401, 'INVALID_CHALLENGE', 'Challenge expirat sau deja utilizat.');

  let user = await env.AUTH_DB.prepare(`SELECT ${USER_COLUMNS} FROM users u JOIN auth_identities i ON i.user_id = u.id LEFT JOIN auth_credentials c ON c.user_id = u.id WHERE i.provider = ? AND i.subject = ?`)
    .bind(provider, identity.subject).first<UserRow>();
  let status = 200;
  if (!user) {
    if (!identity.email || !identity.emailVerified) {
      throw new AuthError(401, 'VERIFIED_EMAIL_REQUIRED', 'Furnizorul trebuie să confirme o adresă de email.');
    }
    const email = emailAddress(identity.email);
    if (await byEmail(env, email)) {
      // Never silently link by email: a password account may have an unverified address.
      throw new AuthError(409, 'ACCOUNT_LINK_REQUIRED', 'Există deja un cont cu acest email. Folosește metoda inițială de autentificare.');
    }
    user = {
      id: crypto.randomUUID(), email, full_name: displayName(body.name ?? identity.name ?? email.split('@')[0]),
      password_hash: null, email_verified: 1, role: 'player', created_at: now(),
    };
    try {
      await env.AUTH_DB.batch([
        ...newUserStatements(env, user),
        env.AUTH_DB.prepare('INSERT INTO auth_identities (provider, subject, user_id) VALUES (?, ?, ?)')
          .bind(provider, identity.subject, user.id),
      ]);
    } catch (error) {
      if (await byEmail(env, email)) throw new AuthError(409, 'ACCOUNT_EXISTS', 'Contul a fost creat între timp. Reîncearcă autentificarea cu un challenge nou.');
      throw error;
    }
    status = 201;
  }
  return newSession(env, user, status);
}

function bearer(request: Request): string {
  const match = /^Bearer ([a-f0-9]{64})$/i.exec(request.headers.get('Authorization') ?? '');
  if (!match) throw new AuthError(401, 'UNAUTHORIZED', 'Este necesară autentificarea.');
  return match[1];
}

/** Use in other modules; always checks expiration and revocation in D1. */
export async function requireAuth(request: Request, env: AuthEnv) {
  const user = await env.AUTH_DB.prepare(`SELECT ${USER_COLUMNS} FROM auth_sessions s JOIN users u ON u.id = s.user_id LEFT JOIN auth_credentials c ON c.user_id = u.id WHERE s.token_hash = ? AND s.expires_at > ?`)
    .bind(await sha256(bearer(request)), now()).first<UserRow>();
  if (!user) throw new AuthError(401, 'UNAUTHORIZED', 'Sesiune invalidă sau expirată.');
  return publicUser(user);
}

export async function logout(request: Request, env: AuthEnv, all = false) {
  const user = await requireAuth(request, env);
  if (all) await env.AUTH_DB.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(user.id).run();
  else await env.AUTH_DB.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').bind(await sha256(bearer(request))).run();
  return new Response(null, { status: 204 });
}

export async function rateLimit(env: AuthEnv, key: string, maximum: number) {
  const timestamp = now();
  const result = await env.AUTH_DB.prepare(`INSERT INTO auth_rate_limits (key, attempts, expires_at) VALUES (?, 1, ?)
    ON CONFLICT(key) DO UPDATE SET
    attempts = CASE WHEN expires_at <= ? THEN 1 ELSE attempts + 1 END,
    expires_at = CASE WHEN expires_at <= ? THEN excluded.expires_at ELSE expires_at END
    RETURNING attempts`)
    .bind(await sha256(key), timestamp + 900, timestamp, timestamp).first<{ attempts: number }>();
  if (!result || result.attempts > maximum) throw new AuthError(429, 'RATE_LIMITED', 'Prea multe încercări. Reîncearcă peste 15 minute.');
}

/** Run daily from the host Worker's scheduled handler, or from the standalone Worker. */
export async function cleanupExpiredAuth(env: AuthEnv): Promise<void> {
  const timestamp = now();
  await env.AUTH_DB.batch([
    env.AUTH_DB.prepare('DELETE FROM auth_sessions WHERE expires_at <= ?').bind(timestamp),
    env.AUTH_DB.prepare('DELETE FROM auth_oauth_challenges WHERE expires_at <= ?').bind(timestamp),
    env.AUTH_DB.prepare('DELETE FROM auth_rate_limits WHERE expires_at <= ?').bind(timestamp),
  ]);
}
