import assert from 'node:assert/strict';
import { before, after, beforeEach, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { Miniflare, Response as WorkerResponse, convertV4MiniflareOptions } from 'miniflare';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';

let mf, db, privateKey, jwk;
const timestamp = () => Math.floor(Date.now() / 1000);
const sha256 = value => createHash('sha256').update(value).digest('hex');
const credentials = { email: 'player@example.com', password: 'Parola-sigura-2026', name: 'Andrei' };

async function initializeSchema(database) {
  for (const path of ['../../../../db/schema.sql', '../migrations/0001_auth.sql']) {
    const sql = await readFile(new URL(path, import.meta.url), 'utf8');
    await database.batch(sql.split(';').map(x => x.trim()).filter(Boolean).map(x => database.prepare(x)));
  }
}

before(async () => {
  const pair = await generateKeyPair('RS256', { extractable: true });
  privateKey = pair.privateKey;
  jwk = { ...await exportJWK(pair.publicKey), kid: 'test-key', alg: 'RS256', use: 'sig' };
  const bundle = await build({ entryPoints: ['../../index.mjs'], bundle: true, format: 'esm', platform: 'browser', write: false });
  mf = new Miniflare(convertV4MiniflareOptions({
    modules: true, script: bundle.outputFiles[0].text, compatibilityDate: '2026-12-01',
    d1Databases: { DB: 'auth-test' },
    bindings: {
      ALLOWED_ORIGINS: 'https://reservo.example',
      GOOGLE_CLIENT_IDS: 'google-web-client,google-ios-client', APPLE_CLIENT_IDS: 'com.reservo.web,com.reservo.ios',
    },
    outboundService: async request => {
      assert.ok(['https://www.googleapis.com/oauth2/v3/certs', 'https://appleid.apple.com/auth/keys'].includes(request.url));
      return new WorkerResponse(JSON.stringify({ keys: [jwk] }), { headers: { 'Content-Type': 'application/json' } });
    },
  }));
  db = await mf.getD1Database('DB');
  await initializeSchema(db);
});

after(async () => { if (mf) await mf.dispose(); });

beforeEach(async () => {
  await db.batch(['bookings', 'slots', 'pitches', 'venues', 'organizations', 'auth_sessions', 'auth_identities', 'auth_credentials', 'users', 'auth_oauth_challenges', 'auth_rate_limits']
    .map(table => db.prepare(`DELETE FROM ${table}`)));
});

async function request(path, { method = 'POST', body, token, headers = {} } = {}) {
  const response = await mf.dispatchFetch(`https://api.reservo.example${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json', 'CF-Connecting-IP': '127.0.0.1',
      ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  return { status: response.status, headers: response.headers, data: text ? JSON.parse(text) : null };
}

async function tokenFor(provider, nonce, overrides = {}, key = privateKey) {
  return new SignJWT({
    iss: provider === 'google' ? 'https://accounts.google.com' : 'https://appleid.apple.com',
    aud: provider === 'google' ? 'google-web-client' : 'com.reservo.web',
    sub: `${provider}-subject`, email: `${provider}@example.com`, email_verified: true,
    iat: timestamp(), exp: timestamp() + 300, nonce, name: 'Jucător', ...overrides,
  }).setProtectedHeader({ alg: 'RS256', kid: 'test-key' }).sign(key);
}

async function socialRequest(provider, overrides = {}, options = {}) {
  const challenge = await request('/auth/oauth/challenge', { body: { provider } });
  assert.equal(challenge.status, 200);
  const nonce = options.appleHashed ? challenge.data.appleNonce : challenge.data.nonce;
  const idToken = await tokenFor(provider, nonce, overrides, options.key);
  return request(`/auth/${provider}`, { body: { challengeId: challenge.data.challengeId, idToken } });
}

test('email registration normalizes email, hashes secrets and prevents role escalation', async () => {
  const result = await request('/auth/register', { body: { ...credentials, email: ' PLAYER@example.com ', role: 'admin' } });
  assert.equal(result.status, 201);
  assert.equal(result.data.user.email, credentials.email);
  assert.equal(result.data.user.role, 'player');
  assert.equal(result.data.user.emailVerified, false);
  assert.equal(result.data.user.password_hash, undefined);
  assert.equal(result.headers.get('Cache-Control'), 'no-store');
  assert.match(result.data.accessToken, /^[a-f0-9]{64}$/);
  const stored = await db.prepare('SELECT password_hash FROM auth_credentials').first();
  assert.match(stored.password_hash, /^scrypt\$32768\$8\$3\$/);
  assert.notEqual(stored.password_hash, credentials.password);
  const session = await db.prepare('SELECT token_hash FROM auth_sessions').first();
  assert.equal(session.token_hash, sha256(result.data.accessToken));
});

test('login, me, logout and logout-all revoke exactly the intended sessions', async () => {
  const registered = await request('/auth/register', { body: credentials });
  const loggedIn = await request('/auth/login', { body: credentials });
  assert.equal(loggedIn.status, 200);
  assert.notEqual(loggedIn.data.accessToken, registered.data.accessToken);
  assert.equal((await request('/auth/me', { method: 'GET', token: loggedIn.data.accessToken })).data.user.id, registered.data.user.id);
  assert.equal((await request('/auth/logout', { token: loggedIn.data.accessToken })).status, 204);
  assert.equal((await request('/auth/me', { method: 'GET', token: loggedIn.data.accessToken })).status, 401);
  assert.equal((await request('/auth/me', { method: 'GET', token: registered.data.accessToken })).status, 200);
  assert.equal((await request('/auth/logout-all', { token: registered.data.accessToken })).status, 204);
  assert.equal((await request('/auth/me', { method: 'GET', token: registered.data.accessToken })).status, 401);
});

test('shared Worker mounts /api/auth with the same identity and CORS as /auth', async () => {
  const registered = await request('/api/auth/register', { body: credentials, headers: { Origin: 'https://reservo.example' } });
  assert.equal(registered.status, 201);
  assert.equal(registered.headers.get('Access-Control-Allow-Origin'), 'https://reservo.example');
  const login = await request('/api/auth/login', { body: credentials });
  assert.equal(login.status, 200);
  const me = await request('/api/auth/me', { method: 'GET', token: login.data.accessToken });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.id, registered.data.user.id);
  const alias = await request('/auth/me', { method: 'GET', token: login.data.accessToken });
  assert.deepEqual(alias.data, me.data);
  assert.equal((await request('/api/auth/logout-all', { token: login.data.accessToken })).status, 204);
  assert.equal((await request('/api/auth/me', { method: 'GET', token: registered.data.accessToken })).status, 401);
});

test('shared Worker preserves colleague health and venues endpoints using DB', async () => {
  const health = await request('/health', { method: 'GET' });
  assert.equal(health.status, 200);
  assert.deepEqual(health.data, { status: 'ok' });
  await db.batch([
    db.prepare("INSERT INTO organizations (id, name, type) VALUES ('org', 'Test', 'sports_facility')"),
    db.prepare("INSERT INTO venues (id, organization_id, name, address, lat, lng) VALUES ('venue', 'org', 'Teren test', 'Cluj', 46.7, 23.6)"),
  ]);
  const venues = await request('/api/venues', { method: 'GET' });
  assert.equal(venues.status, 200);
  assert.deepEqual(venues.data, [{ id: 'venue', name: 'Teren test' }]);
  assert.equal((await request('/api/venues', { method: 'POST' })).status, 405);
  assert.equal((await request('/api/authentication', { method: 'GET' })).status, 404);
});

test('invalid password and unknown email return the same authentication error', async () => {
  await request('/auth/register', { body: credentials });
  const wrong = await request('/auth/login', { body: { ...credentials, password: 'wrong-password-123' } });
  const unknown = await request('/auth/login', { body: { ...credentials, email: 'missing@example.com' } });
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong.data, unknown.data);
});

test('concurrent duplicate registrations create exactly one user', async () => {
  const results = await Promise.all([
    request('/auth/register', { body: credentials }), request('/auth/register', { body: credentials }),
  ]);
  assert.deepEqual(results.map(x => x.status).sort(), [201, 409]);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM users').first()).n, 1);
});

test('expired, missing and forged sessions cannot access the current user', async () => {
  const registered = await request('/auth/register', { body: credentials });
  await db.prepare('UPDATE auth_sessions SET expires_at = ?').bind(timestamp() - 1).run();
  assert.equal((await request('/auth/me', { method: 'GET', token: registered.data.accessToken })).status, 401);
  assert.equal((await request('/auth/me', { method: 'GET' })).status, 401);
  assert.equal((await request('/auth/me', { method: 'GET', token: 'a'.repeat(64) })).status, 401);
});

test('existing Cristi users cannot be claimed through registration or OAuth', async () => {
  await db.prepare("INSERT INTO users (id, email, full_name, role) VALUES ('existing', 'PLAYER@example.com', 'Cristi', 'superadmin')").run();
  assert.equal((await request('/auth/register', { body: credentials })).status, 409);
  assert.equal((await request('/auth/login', { body: credentials })).status, 401);
  assert.equal((await socialRequest('google', { email: credentials.email })).status, 409);
  const user = await db.prepare("SELECT full_name, role FROM users WHERE id = 'existing'").first();
  assert.deepEqual(user, { full_name: 'Cristi', role: 'superadmin' });
  assert.equal((await db.prepare('SELECT count(*) AS n FROM auth_credentials').first()).n, 0);
});

test('me uses current full_name and database roles while keeping the frontend name contract', async () => {
  const registered = await request('/auth/register', { body: credentials });
  await db.prepare("UPDATE users SET full_name = 'Nume actualizat', role = 'superadmin' WHERE id = ?").bind(registered.data.user.id).run();
  const me = await request('/auth/me', { method: 'GET', token: registered.data.accessToken });
  assert.equal(me.data.user.name, 'Nume actualizat');
  assert.equal(me.data.user.role, 'superadmin');
  assert.equal(me.data.user.password_hash, undefined);
});

test('registration rolls back users when credential storage fails', async () => {
  await db.prepare("CREATE TRIGGER reject_test_credentials BEFORE INSERT ON auth_credentials BEGIN SELECT RAISE(ABORT, 'test rejection'); END").run();
  try {
    assert.equal((await request('/auth/register', { body: credentials })).status, 500);
    assert.equal((await db.prepare('SELECT count(*) AS n FROM users').first()).n, 0);
    assert.equal((await db.prepare('SELECT count(*) AS n FROM auth_sessions').first()).n, 0);
  } finally { await db.prepare('DROP TRIGGER reject_test_credentials').run(); }
});

test('auth IDs work directly with Cristi booking foreign keys without changing users schema', async () => {
  const registered = await request('/auth/register', { body: credentials });
  const id = registered.data.user.id;
  await db.batch([
    db.prepare("INSERT INTO organizations (id, name, type) VALUES ('org', 'Organizație test', 'sports_facility')"),
    db.prepare("INSERT INTO venues (id, organization_id, name, address, lat, lng) VALUES ('venue', 'org', 'Teren test', 'Cluj', 46.7, 23.6)"),
    db.prepare("INSERT INTO pitches (id, venue_id, name, format, default_price_cents) VALUES ('pitch', 'venue', 'Fotbal', '6v6', 10000)"),
    db.prepare("INSERT INTO slots (id, pitch_id, start_time, end_time, price_cents) VALUES ('slot', 'pitch', 1800000000, 1800003600, 10000)"),
  ]);
  const booking = 'INSERT INTO bookings (id, slot_id, organizer_id, payment_mode, total_amount_cents, total_spots) VALUES (?, ?, ?, ?, ?, ?)';
  await assert.rejects(db.prepare(booking).bind('invalid', 'slot', 'unknown-user', 'full', 10000, 12).run(), /FOREIGN KEY/);
  await db.prepare(booking).bind('booking', 'slot', id, 'full', 10000, 12).run();
  assert.equal((await db.prepare("SELECT organizer_id FROM bookings WHERE id = 'booking'").first()).organizer_id, id);
  const { results: columns } = await db.prepare('PRAGMA table_info(users)').all();
  assert.deepEqual(columns.map(x => x.name), ['id', 'email', 'phone', 'full_name', 'avatar_url', 'role', 'created_at', 'updated_at']);
  assert.equal(await db.prepare("SELECT name FROM sqlite_master WHERE name = 'auth_users'").first(), null);
  const stored = await db.prepare('SELECT created_at, updated_at FROM users WHERE id = ?').bind(id).first();
  assert.equal(stored.created_at, stored.updated_at);
});

test('Google creates and later finds the same user by provider subject', async () => {
  const first = await socialRequest('google');
  assert.equal(first.status, 201);
  assert.equal(first.data.user.emailVerified, true);
  const next = await socialRequest('google', { email: undefined, email_verified: undefined });
  assert.equal(next.status, 200);
  assert.equal(next.data.user.id, first.data.user.id);
  const login = await request('/auth/login', { body: { email: first.data.user.email, password: credentials.password } });
  assert.equal(login.status, 401);
});

test('Apple accepts the hashed native nonce and string email_verified claim', async () => {
  const result = await socialRequest('apple', { email: 'relay@privaterelay.appleid.com', email_verified: 'true', name: undefined }, { appleHashed: true });
  assert.equal(result.status, 201);
  assert.equal(result.data.user.email, 'relay@privaterelay.appleid.com');
});

test('Apple web accepts the raw challenge nonce', async () => {
  assert.equal((await socialRequest('apple')).status, 201);
});

for (const provider of ['google', 'apple']) {
  test(`${provider}: rejects expired tokens, incorrect issuer/audience, unverified emails and nonce mismatch`, async () => {
    for (const claims of [
      { exp: timestamp() - 60 }, { iss: 'https://attacker.example' }, { aud: 'other-app' },
      { email_verified: false }, { nonce: 'unrelated-nonce' }, { azp: 'other-client' }, { iat: timestamp() - 3600 },
    ]) {
      const result = await socialRequest(provider, claims);
      assert.equal(result.status, 401, JSON.stringify(claims));
    }
    assert.equal((await db.prepare('SELECT count(*) AS n FROM users').first()).n, 0);
  });
}

test('forged signature is rejected with a real RSA/JWKS verification', async () => {
  const attacker = await generateKeyPair('RS256');
  assert.equal((await socialRequest('google', {}, { key: attacker.privateKey })).status, 401);
});

test('OAuth challenge can only create one session even during concurrent replay', async () => {
  const { data: challenge } = await request('/auth/oauth/challenge', { body: { provider: 'google' } });
  const idToken = await tokenFor('google', challenge.nonce);
  const body = { challengeId: challenge.challengeId, idToken };
  const results = await Promise.all([request('/auth/google', { body }), request('/auth/google', { body })]);
  assert.deepEqual(results.map(x => x.status).sort(), [201, 401]);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM auth_sessions').first()).n, 1);
  assert.equal((await request('/auth/google', { body })).status, 401);
});

test('expired and cross-provider challenges are rejected', async () => {
  const { data: challenge } = await request('/auth/oauth/challenge', { body: { provider: 'google' } });
  const body = { challengeId: challenge.challengeId, idToken: await tokenFor('apple', challenge.nonce) };
  assert.equal((await request('/auth/apple', { body })).status, 401);
  await db.prepare('UPDATE auth_oauth_challenges SET expires_at = ?').bind(timestamp() - 1).run();
  assert.equal((await request('/auth/google', { body: { ...body, idToken: await tokenFor('google', challenge.nonce) } })).status, 401);
});

test('social login never silently links or takes over an existing email account', async () => {
  const registered = await request('/auth/register', { body: credentials });
  const result = await socialRequest('google', { email: credentials.email });
  assert.equal(result.status, 409);
  assert.equal(result.data.error.code, 'ACCOUNT_LINK_REQUIRED');
  assert.equal((await db.prepare('SELECT count(*) AS n FROM auth_identities').first()).n, 0);
  assert.equal((await request('/auth/me', { method: 'GET', token: registered.data.accessToken })).data.user.emailVerified, false);
});

test('racing provider registrations roll back the losing user and identity atomically', async () => {
  const results = await Promise.all([
    socialRequest('google', { email: 'same@example.com' }), socialRequest('apple', { email: 'same@example.com' }),
  ]);
  assert.deepEqual(results.map(x => x.status).sort(), [201, 409]);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM users').first()).n, 1);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM auth_identities').first()).n, 1);
});

test('input validation, SQL injection, content type and body size are handled', async () => {
  for (const body of [null, [], {}, { ...credentials, email: "' OR 1=1 --" }, { ...credentials, password: 'short' }, { ...credentials, name: '' }]) {
    assert.equal((await request('/auth/register', { body })).status, 400);
  }
  assert.equal((await request('/auth/register', { body: credentials, headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await request('/auth/register', { body: { name: 'a'.repeat(17000) } })).status, 413);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM users').first()).n, 0);
});

test('CORS permits only configured origins, methods and headers', async () => {
  const allowed = await request('/auth/me', { method: 'OPTIONS', headers: {
    Origin: 'https://reservo.example', 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization,content-type',
  } });
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get('Access-Control-Allow-Origin'), 'https://reservo.example');
  const blocked = await request('/auth/register', { body: credentials, headers: { Origin: 'https://attacker.example' } });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.headers.get('Access-Control-Allow-Origin'), null);
  assert.equal((await request('/auth/me', { method: 'OPTIONS', headers: { Origin: 'https://reservo.example', 'Access-Control-Request-Method': 'DELETE' } })).status, 403);
  assert.equal((await request('/auth/me', { method: 'POST' })).status, 405);
  assert.equal((await request('/unrelated', { method: 'GET' })).status, 404);
});

test('atomic rate limiting blocks abuse and resets after expiration', async () => {
  const results = await Promise.all(Array.from({ length: 11 }, () => request('/auth/register', { body: {} })));
  assert.equal(results.filter(x => x.status === 400).length, 10);
  const blocked = results.find(x => x.status === 429);
  assert.equal(blocked.headers.get('Retry-After'), '900');
  await db.prepare('UPDATE auth_rate_limits SET expires_at = ?').bind(timestamp() - 1).run();
  assert.equal((await request('/auth/register', { body: {} })).status, 400);
});

test('missing OAuth configuration returns 503 without creating a challenge', async () => {
  const bundle = await build({ entryPoints: ['../../index.mjs'], bundle: true, format: 'esm', platform: 'browser', write: false });
  const unconfigured = new Miniflare(convertV4MiniflareOptions({ modules: true, script: bundle.outputFiles[0].text, compatibilityDate: '2026-12-01', d1Databases: { DB: 'empty' } }));
  try {
    const emptyDb = await unconfigured.getD1Database('DB');
    await initializeSchema(emptyDb);
    const result = await unconfigured.dispatchFetch('https://api.reservo.example/auth/oauth/challenge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider: 'google' }) });
    assert.equal(result.status, 503);
    assert.equal((await result.json()).error.code, 'PROVIDER_NOT_CONFIGURED');
  } finally { await unconfigured.dispose(); }
});
