export interface AuthEnv {
  AUTH_DB: D1Database;
  ALLOWED_ORIGINS?: string;
  GOOGLE_CLIENT_IDS?: string;
  APPLE_CLIENT_IDS?: string;
}

export type Provider = 'google' | 'apple';

export interface UserRow {
  id: string;
  email: string;
  full_name: string;
  password_hash: string | null;
  email_verified: number;
  role: 'player' | 'admin' | 'superadmin';
  created_at: number;
}

export function publicUser(user: UserRow) {
  return {
    id: user.id, email: user.email, name: user.full_name,
    emailVerified: user.email_verified === 1,
    role: user.role, createdAt: new Date(user.created_at * 1000).toISOString(),
  };
}

export class AuthError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export const now = () => Math.floor(Date.now() / 1000);
export const list = (value?: string) => (value ?? '').split(',').map(x => x.trim()).filter(Boolean);
