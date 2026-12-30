import { NextRequest, NextResponse } from 'next/server';
export const runtime = 'edge';
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get('url');
  if (!raw) return new NextResponse('missing url', { status: 400 });
  let target: URL;
  try { target = new URL(raw); } catch { return new NextResponse('bad url', { status: 400 }); }
  if (!target.hostname.endsWith('.doubanio.com') && target.hostname !== 'doubanio.com') {
    return new NextResponse('host not allowed', { status: 403 });
  }
  target.protocol = 'https:';
  const upstream = await fetch(target.toString(), { headers: { Referer: 'https://movie.douban.com/', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36', Accept: 'image/avif,image/webp,image/png,image/jpeg,*/*' } });
  if (!upstream.ok) return new NextResponse('upstream ' + upstream.status, { status: 502 });
  return new NextResponse(upstream.body, { headers: { 'Content-Type': upstream.headers.get('content-type') || 'image/jpeg', 'Cache-Control': 'public, max-age=86400' } });
}
