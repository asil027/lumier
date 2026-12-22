import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';
import {
  ADMIN_COOKIE_NAME,
  createSession,
  deleteSession,
  getAuthenticatedAdmin,
  setAuthCookie,
  verifyPassword,
  verifySameOriginMutation,
} from '@/lib/auth';

export async function GET() {
  ensureSeeded();
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ admin: null }, { status: 401 });
  }
  return NextResponse.json({ admin });
}

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  ensureSeeded();
  try {
    const body = await req.json();
    if (body.action === 'logout') {
      const raw = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
      deleteSession(raw);
      const res = NextResponse.json({ ok: true });
      setAuthCookie(res, ADMIN_COOKIE_NAME, '', 0, req);
      return res;
    }

    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const db = getDb();
    const admin = db
      .prepare(`SELECT id, name, email, password_hash, role FROM admins WHERE email = ?`)
      .get(email) as
      | { id: number; name: string; email: string; password_hash: string; role: string }
      | undefined;

    if (!admin || !verifyPassword(password, admin.password_hash)) {
      return NextResponse.json({ error: 'Invalid admin credentials.' }, { status: 401 });
    }

    const { rawToken } = createSession('admin', admin.id, 3);
    const res = NextResponse.json({
      admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
    });
    setAuthCookie(res, ADMIN_COOKIE_NAME, rawToken, 60 * 60 * 24 * 3, req);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Login error' },
      { status: 500 }
    );
  }
}
