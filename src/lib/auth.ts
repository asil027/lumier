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

function getSigningSecret(): string {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  const db = getDb();
  const row = db.prepare(`SELECT created_at FROM admins ORDER BY id ASC LIMIT 1`).get() as
    | { created_at: string }
    | undefined;
  return crypto
    .createHash('sha256')
    .update(`lumiere-session-key:${row?.created_at || 'default'}`)
    .digest('hex');
}

function signTokenPayload(userType: 'admin' | 'customer', userId: number, expiresAtMs: number): string {
  const payload = Buffer.from(
    JSON.stringify({ t: userType, id: userId, exp: expiresAtMs, n: crypto.randomBytes(8).toString('hex') })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySignedToken(token: string, expectedType: 'admin' | 'customer'): { userId: number } | null {
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expectedSig = crypto.createHmac('sha256', getSigningSecret()).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      t: string;
      id: number;
      exp: number;
    };
    if (parsed.t !== expectedType || !Number.isFinite(parsed.id) || parsed.exp <= Date.now()) {
      return null;
    }
    return { userId: parsed.id };
  } catch {
    return null;
  }
}

export function createSession(userType: 'admin' | 'customer', userId: number, ttlDays = 7): {
  rawToken: string;
  expiresAt: string;
} {
  const db = getDb();
  const now = new Date();
  const expires = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);
  const rawToken = signTokenPayload(userType, userId, expires.getTime());
  const tokenHash = hashSessionToken(rawToken);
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

  if (row) {
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      db.prepare(`DELETE FROM sessions WHERE id = ?`).run(tokenHash);
      return null;
    }
    return { id: row.id, name: row.name, email: row.email, role: row.role };
  }

  // Stateless HMAC fallback for multi-instance serverless deployments (e.g. Vercel)
  const verified = verifySignedToken(raw, 'admin');
  if (!verified) return null;
  const admin = db
    .prepare(`SELECT id, name, email, role FROM admins WHERE id = ?`)
    .get(verified.userId) as { id: number; name: string; email: string; role: string } | undefined;
  return admin ? { id: admin.id, name: admin.name, email: admin.email, role: admin.role } : null;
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

  if (row) {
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

  const verified = verifySignedToken(raw, 'customer');
  if (!verified) return null;
  const cust = db
    .prepare(`SELECT id, full_name, email, phone, default_address, default_city FROM customers WHERE id = ?`)
    .get(verified.userId) as
    | {
        id: number;
        full_name: string;
        email: string;
        phone: string;
        default_address: string;
        default_city: string;
      }
    | undefined;
  return cust
    ? {
        id: cust.id,
        full_name: cust.full_name,
        email: cust.email,
        phone: cust.phone,
        default_address: cust.default_address,
        default_city: cust.default_city,
      }
    : null;
}

export function verifySameOriginMutation(req: NextRequest): boolean {
  const fetchSite = req.headers.get('sec-fetch-site');
  if (fetchSite && !['same-origin', 'same-site', 'none'].includes(fetchSite)) {
    return false;
  }
  const origin = req.headers.get('origin');
  if (origin) {
    const host = req.headers.get('x-forwarded-host')?.split(',')[0].trim() || req.headers.get('host');
    try {
      const originHost = new URL(origin).host;
      if (host && originHost !== host) return false;
    } catch {
      return false;
    }
  }
  return true;
}
