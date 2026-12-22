import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getUploadsDir } from '@/lib/db';
import { getAuthenticatedAdmin, verifySameOriginMutation } from '@/lib/auth';

const ALLOWED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.gif',
  '.svg',
  '.mp4',
  '.webm',
  '.mov',
]);

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const originalExt = path.extname(file.name).toLowerCase() || '.png';
    if (!ALLOWED_EXTENSIONS.has(originalExt)) {
      return NextResponse.json(
        { error: 'Unsupported file type. Allowed: PNG, JPG, WEBP, SVG, MP4, WEBM, MOV.' },
        { status: 400 }
      );
    }

    const maxBytes = originalExt === '.mp4' || originalExt === '.webm' || originalExt === '.mov' ? 100 * 1024 * 1024 : 15 * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json({ error: 'File exceeds maximum upload limit.' }, { status: 400 });
    }

    const safeStem = path
      .basename(file.name, originalExt)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'asset';
    const uniqueName = `${safeStem}-${crypto.randomBytes(6).toString('hex')}${originalExt}`;

    const uploadsDir = getUploadsDir();
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(uploadsDir, uniqueName), buffer);

    return NextResponse.json({
      url: `/api/media/${uniqueName}`,
      filename: uniqueName,
      size: file.size,
      type: file.type,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Upload failed' },
      { status: 500 }
    );
  }
}
