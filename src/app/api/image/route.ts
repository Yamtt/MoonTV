import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

const CACHE = 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400, immutable';

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get('url');
  if (!raw) return new NextResponse('missing url', { status: 400 });
  let target: URL;
  try { target = new URL(raw); } catch { return new NextResponse('bad url', { status: 400 }); }
  if (!target.hostname.endsWith('.doubanio.com') && target.hostname !== 'doubanio.com') {
    return new NextResponse('host not allowed', { status: 403 });
  }
  target.protocol = 'https:';
  let upstream: Response;
  try {
    upstream = await fetch(target.toString(), {
      headers: {
        Referer: 'https://movie.douban.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36',
        Accept: 'image/avif,image/webp,image/*,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(8000),
      // @ts-expect-error Cloudflare edge cache hint
      cf: { cacheTtl: 604800, cacheEverything: true },
    });
  } catch {
    return new NextResponse('upstream timeout', { status: 504, headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60' } });
  }
  if (!upstream.ok) return new NextResponse('upstream ' + upstream.status, { status: 502 });
  const headers = new Headers({
    'Content-Type': upstream.headers.get('content-type') || 'image/jpeg',
    'Cache-Control': CACHE,
    'CDN-Cache-Control': CACHE,
  });
  const etag = upstream.headers.get('etag');
  if (etag) headers.set('ETag', etag);
  const len = upstream.headers.get('content-length');
  if (len) headers.set('Content-Length', len);
  return new NextResponse(upstream.body, { headers });
}
