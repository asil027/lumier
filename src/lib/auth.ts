import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';
import { getDb } from './db';

export const ADMIN_COOKIE_NAME = 'lumiere_admin_sid';
export const CUSTOMER_COOKIE_NAME = 'lumiere_customer_sid';
export const GUEST_TOKEN_COOKIE = 'lumiere_guest_tid';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hashHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function createSession(userType: 'admin' | 'customer', userId: number, ttlDays = 7): {
  rawToken: string;
  expiresAt: string;
} {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);
  db.prepare(
    `INSERT INTO sessions (id, user_type, user_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run(tokenHash, userType, userId, expires.toISOString(), now.toISOString());
  return { rawToken, expiresAt: expires.toISOString() };
}

export function deleteSession(rawToken: string | undefined) {
  if (!rawToken) return;
  const db = getDb();
  const tokenHash = hashSessionToken(rawToken);
  db.prepare(`DELETE FROM sessions WHERE id = ?`).run(tokenHash);
}

export function isSecureRequest(req?: NextRequest): boolean {
  if (!req) return process.env.NODE_ENV === 'production' && process.env.ALLOW_INSECURE_LOCAL !== '1';
  const proto = req.headers.get('x-forwarded-proto');
  if (proto) return proto === 'https';
  try {
    return new URL(req.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function setAuthCookie(
  res: NextResponse,
  name: string,
  value: string,
  maxAgeSeconds: number,
  req?: NextRequest
) {
  res.cookies.set(name, value, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureRequest(req),
    path: '/',
    maxAge: maxAgeSeconds,
  });
}

export async function getAuthenticatedAdmin(): Promise<{
  id: number;
  name: string;
  email: string;
  role: string;
} | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!raw) return null;
  const db = getDb();
  const tokenHash = hashSessionToken(raw);
  const row = db
    .prepare(
      `SELECT a.id, a.name, a.email, a.role, s.expires_at
       FROM sessions s
       JOIN admins a ON a.id = s.user_id
       WHERE s.id = ? AND s.user_type = 'admin'`
    )
    .get(tokenHash) as { id: number; name: string; email: string; role: string; expires_at: string } | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare(`DELETE FROM sessions WHERE id = ?`).run(tokenHash);
    return null;
  }
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}

export async function getAuthenticatedCustomer(): Promise<{
  id: number;
  full_name: string;
  email: string;
  phone: string;
  default_address: string;
  default_city: string;
} | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
  if (!raw) return null;
  const db = getDb();
  const tokenHash = hashSessionToken(raw);
  const row = db
    .prepare(
      `SELECT c.id, c.full_name, c.email, c.phone, c.default_address, c.default_city, s.expires_at
       FROM sessions s
       JOIN customers c ON c.id = s.user_id
       WHERE s.id = ? AND s.user_type = 'customer'`
    )
    .get(tokenHash) as
    | {
        id: number;
        full_name: string;
        email: string;
        phone: string;
        default_address: string;
        default_city: string;
        expires_at: string;
      }
    | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare(`DELETE FROM sessions WHERE id = ?`).run(tokenHash);
    return null;
  }
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    default_address: row.default_address,
    default_city: row.default_city,
  };
}

export function verifySameOriginMutation(req: NextRequest): boolean {
  const fetchSite = req.headers.get('sec-fetch-site');
  if (fetchSite && !['same-origin', 'same-site', 'none'].includes(fetchSite)) {
    return false;
  }
  const origin = req.headers.get('origin');
  if (origin) {
    const host = req.headers.get('host');
    try {
      const originHost = new URL(origin).host;
      if (host && originHost !== host) return false;
    } catch {
      return false;
    }
  }
  return true;
}
