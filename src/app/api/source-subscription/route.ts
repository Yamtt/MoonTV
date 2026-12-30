import { NextRequest, NextResponse } from 'next/server';

import { parseCustomApiSites } from '@/lib/custom-sources';

export const runtime = 'edge';

function isBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    /^169\.254\./.test(host)
  );
}

/**
 * 服务端拉取视频源订阅，避免浏览器跨域限制。
 * 兼容 MoonTV config.json 的 api_site 格式；若订阅地址本身是单个
 * 苹果 CMS 接口（返回内容无法解析为源列表），则按单个自定义源处理。
 */
export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get('url')?.trim();
  if (!rawUrl) {
    return NextResponse.json({ error: '缺少订阅接口 URL' }, { status: 400 });
  }
  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: '订阅接口 URL 格式不正确' }, { status: 400 });
  }
  if (!['http:', 'https:'].includes(target.protocol) || isBlockedHost(target.hostname)) {
    return NextResponse.json({ error: '只支持公网 http/https 订阅接口' }, { status: 400 });
  }
  try {
    const response = await fetch(target.toString(), {
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json,text/plain,*/*' },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      return NextResponse.json({ error: `拉取订阅失败（HTTP ${response.status}）` }, { status: 502 });
    }
    const text = (await response.text()).slice(0, 1024 * 1024);
    let sites = parseCustomApiSites(text);
    if (sites.length === 0) {
      const withoutComments = text.split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
      sites = parseCustomApiSites(withoutComments);
    }
    if (sites.length === 0) {
      sites = [{ key: 'custom_source', name: '自定义源', api: target.toString() }];
    }
    return NextResponse.json({ sites, count: sites.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : '拉取订阅失败';
    return NextResponse.json({ error: `拉取订阅失败：${message}` }, { status: 502 });
  }
}
