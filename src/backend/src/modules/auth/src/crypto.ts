import { scryptAsync } from '@noble/hashes/scrypt.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { AuthError } from './types';

// OWASP scrypt profile: N=2^15, r=8, p=3 (~32 MiB), compatible with Workers memory limits.
const options = { N: 32768, r: 8, p: 3, dkLen: 32, maxmem: 64 * 1024 * 1024 };

// Async hashing yields to other requests. Serialize it so simultaneous logins
// cannot allocate multiple 32 MiB workspaces in one 128 MiB Worker isolate.
let passwordQueue = Promise.resolve();
let queuedPasswords = 0;

async function passwordWork<T>(operation: () => Promise<T>): Promise<T> {
  if (queuedPasswords >= 4) throw new AuthError(503, 'AUTH_BUSY', 'Serverul este ocupat. Reîncearcă în câteva secunde.');
  queuedPasswords++;
  const previous = passwordQueue;
  let release!: () => void;
  passwordQueue = new Promise<void>(resolve => { release = resolve; });
  await previous;
  try { return await operation(); }
  finally { queuedPasswords--; release(); }
}

export function randomToken(): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256(value: string): Promise<string> {
  return bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await passwordWork(() => scryptAsync(password, salt, options));
  return `scrypt$32768$8$3$${bytesToHex(salt)}$${bytesToHex(hash)}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  // Perform the same expensive operation for nonexistent and OAuth-only accounts.
  const fallback = `scrypt$32768$8$3$${'00'.repeat(16)}$${'00'.repeat(32)}`;
  const parts = (stored ?? fallback).split('$');
  if (parts.length !== 6 || parts.slice(0, 4).join('$') !== 'scrypt$32768$8$3' ||
      !/^[0-9a-f]{32}$/.test(parts[4]) || !/^[0-9a-f]{64}$/.test(parts[5])) return false;
  const actual = await passwordWork(() => scryptAsync(password, hexToBytes(parts[4]), options));
  const expected = hexToBytes(parts[5]);
  let difference = 0;
  for (let i = 0; i < actual.length; i++) difference |= actual[i] ^ expected[i];
  return stored !== null && difference === 0;
}
