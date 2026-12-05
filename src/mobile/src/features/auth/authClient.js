const TOKEN_KEY = 'reservo.session';

function tabStorage() {
  try { return globalThis.sessionStorage; } catch { return undefined; }
}

export function createAuthClient({ fetchImpl = globalThis.fetch, storage = tabStorage() } = {}) {
  let memoryToken = null;

  function getToken() {
    let token = memoryToken;
    try { token ??= storage?.getItem(TOKEN_KEY); } catch { /* Memory-only fallback. */ }
    return typeof token === 'string' && /^[a-f0-9]{64}$/.test(token) ? token : null;
  }

  function setToken(token) {
    memoryToken = token;
    try {
      if (token) storage?.setItem(TOKEN_KEY, token);
      else storage?.removeItem(TOKEN_KEY);
    } catch { /* Authentication also works when storage is disabled. */ }
  }

  async function request(path, { body, token, signal } = {}) {
    let response;
    try {
      response = await fetchImpl(`/api/auth${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        cache: 'no-store', signal,
      });
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      throw new Error('Nu putem contacta serverul. Verifică conexiunea și încearcă din nou.');
    }
    if (response.status === 204) return null;
    let result;
    try { result = await response.json(); }
    catch { throw new Error('Serverul nu este disponibil momentan. Încearcă din nou.'); }
    if (!response.ok) {
      const error = new Error(result?.error?.message ?? 'Cererea nu a reușit. Încearcă din nou.');
      error.status = response.status;
      throw error;
    }
    return result;
  }

  async function authenticate(path, credentials) {
    const result = await request(path, { body: credentials });
    if (!result?.user?.id || !/^[a-f0-9]{64}$/.test(result.accessToken ?? '')) {
      throw new Error('Răspuns de autentificare invalid. Încearcă din nou.');
    }
    setToken(result.accessToken);
    return result.user;
  }

  return {
    login: credentials => authenticate('/login', credentials),
    register: credentials => authenticate('/register', credentials),
    async restoreSession(signal) {
      const token = getToken();
      if (!token) return null;
      try {
        const result = await request('/me', { token, signal });
        if (!result?.user?.id) throw new Error('Sesiunea nu a putut fi verificată.');
        return result.user;
      } catch (error) {
        if (error.status === 401) { setToken(null); return null; }
        throw error;
      }
    },
    async logout() {
      const token = getToken();
      if (token) {
        try { await request('/logout', { body: {}, token }); }
        catch (error) { if (error.status !== 401) throw error; }
      }
      setToken(null);
    },
  };
}

export const authClient = createAuthClient();
