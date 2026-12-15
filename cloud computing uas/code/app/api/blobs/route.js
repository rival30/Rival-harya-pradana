import { put, list, del } from '@vercel/blob';

export const dynamic = 'force-dynamic';

// GET: daftar semua objek (bucket, folder, file)
export async function GET() {
  const out = [];
  let cursor;
  do {
    const r = await list({ cursor, limit: 1000 });
    out.push(...r.blobs.map(b => ({ pathname: b.pathname, url: b.url, size: b.size, uploadedAt: b.uploadedAt })));
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return Response.json(out);
}

// POST: simpan file, atau marker bucket/folder (tanpa file)
export async function POST(req) {
  const f = await req.formData();
  const pathname = String(f.get('pathname') || '');
  if (!pathname.includes('/') || pathname.includes('..')) {
    return Response.json({ error: 'pathname tidak valid' }, { status: 400 });
  }
  const blob = await put(pathname, f.get('file') || 'keep', {
    access: 'public', addRandomSuffix: false, allowOverwrite: true,
  });
  return Response.json({ url: blob.url, pathname: blob.pathname });
}

// DELETE: hapus satu atau banyak objek berdasarkan URL
export async function DELETE(req) {
  const { urls } = await req.json();
  if (urls?.length) await del(urls);
  return Response.json({ ok: true });
}
