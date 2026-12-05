import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAuthClient } from '../src/features/auth/authClient.js';

function storage() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
}
const token = 'a'.repeat(64);
const user = { id: 'real-user', name: 'Andrei', email: 'andrei@example.com', role: 'player' };

test('session restore validates the user with the backend after reload and logout revokes it', async () => {
  const tab = storage();
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith('/logout')) return new Response(null, { status: 204 });
    if (url.endsWith('/me')) return Response.json({ user: { ...user, name: 'Nume din DB' } });
    return Response.json({ user, accessToken: token });
  };
  const client = createAuthClient({ storage: tab, fetchImpl });
  assert.deepEqual(await client.login({ email: user.email, password: 'Parola-sigura-2026' }), user);
  const reloaded = createAuthClient({ storage: tab, fetchImpl });
  assert.equal((await reloaded.restoreSession()).name, 'Nume din DB');
  assert.equal(calls[1].options.headers.Authorization, `Bearer ${token}`);
  await reloaded.logout();
  assert.equal(await reloaded.restoreSession(), null);
  assert.equal(calls[2].options.method, 'POST');
  assert.equal(calls[2].url, '/api/auth/logout');
});

test('expired or forged sessions are cleared after a 401', async () => {
  const tab = storage();
  tab.setItem('reservo.session', token);
  let attempts = 0;
  const client = createAuthClient({ storage: tab, fetchImpl: async () => {
    attempts++;
    return Response.json({ error: { message: 'Sesiune expirată' } }, { status: 401 });
  } });
  assert.equal(await client.restoreSession(), null);
  assert.equal(await client.restoreSession(), null);
  assert.equal(attempts, 1);
  assert.equal(tab.getItem('reservo.session'), null);
});

test('failed login does not save a session, and server errors are readable', async () => {
  const tab = storage();
  const client = createAuthClient({ storage: tab, fetchImpl: async () => Response.json({ error: { message: 'Email sau parolă incorectă.' } }, { status: 401 }) });
  await assert.rejects(client.login({}), /Email sau parolă incorectă/);
  assert.equal(tab.getItem('reservo.session'), null);
});

test('unavailable API and HTML proxy errors are handled without accepting a session', async () => {
  const offline = createAuthClient({ storage: storage(), fetchImpl: async () => { throw new TypeError('Network error'); } });
  await assert.rejects(offline.register({}), /Nu putem contacta serverul/);
  const html = createAuthClient({ storage: storage(), fetchImpl: async () => new Response('<html>Unavailable</html>', { status: 502 }) });
  await assert.rejects(html.login({}), /Serverul nu este disponibil/);
});

test('failed logout keeps the session available for retry, while an expired session can be dismissed', async () => {
  const tab = storage();
  tab.setItem('reservo.session', token);
  const offline = createAuthClient({ storage: tab, fetchImpl: async () => { throw new TypeError('Network error'); } });
  await assert.rejects(offline.logout(), /Nu putem contacta serverul/);
  assert.equal(tab.getItem('reservo.session'), token);
  const expired = createAuthClient({ storage: tab, fetchImpl: async () => Response.json({ error: {} }, { status: 401 }) });
  await expired.logout();
  assert.equal(tab.getItem('reservo.session'), null);
});

test('blocked browser storage falls back to memory without breaking authentication', async () => {
  const blocked = { getItem() { throw new Error('Blocked'); }, setItem() { throw new Error('Blocked'); }, removeItem() { throw new Error('Blocked'); } };
  const client = createAuthClient({ storage: blocked, fetchImpl: async url => url.endsWith('/me') ? Response.json({ user }) : Response.json({ user, accessToken: token }) });
  await client.login({});
  assert.deepEqual(await client.restoreSession(), user);
});
