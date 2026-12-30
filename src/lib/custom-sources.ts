export interface CustomApiSite {
  key: string;
  name: string;
  api: string;
  detail?: string;
}

export const CUSTOM_SOURCES_COOKIE = 'custom_api_sites';
export const CUSTOM_SOURCES_STORAGE_KEY = 'custom_api_sites';
export const CUSTOM_SUBSCRIPTION_URL_KEY = 'custom_source_subscription_url';

const MAX_CUSTOM_SOURCES = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cleanKey(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_').replace(/^_+|_+$/g, '');
  const base = cleaned || fallback;
  return base.startsWith('custom_') ? base : `custom_${base}`;
}

function normalizeSite(raw: unknown, keyHint: string): CustomApiSite | null {
  if (!isRecord(raw)) return null;
  const apiValue = raw.api ?? raw.url;
  if (typeof apiValue !== 'string') return null;
  const api = apiValue.trim();
  if (!/^https?:\/\//i.test(api)) return null;
  const typeValue = raw.type;
  if (typeof typeValue === 'number' && typeValue !== 0 && typeValue !== 1) return null;
  const keyRaw = typeof raw.key === 'string' && raw.key.trim() ? raw.key : keyHint;
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : keyRaw;
  const detail = typeof raw.detail === 'string' && /^https?:\/\//i.test(raw.detail.trim()) ? raw.detail.trim() : undefined;
  return { key: cleanKey(keyRaw, 'source'), name, api, ...(detail ? { detail } : {}) };
}

/**
 * 解析视频源订阅内容，兼容 MoonTV 现有 config.json 格式
 * { api_site: { key: { api, name, detail } } }，
 * 也兼容 { sites: [{ key, name, api }] }、数组和单个 { api, name }。
 */
export function parseCustomApiSites(input: unknown): CustomApiSite[] {
  let value: unknown = input;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return [];
    }
  }
  let candidates: CustomApiSite[] = [];
  if (Array.isArray(value)) {
    candidates = value.map((item, index) => normalizeSite(item, `source_${index + 1}`)).filter((s): s is CustomApiSite => s !== null);
  } else if (isRecord(value)) {
    if (isRecord(value.api_site)) {
      candidates = Object.entries(value.api_site).map(([key, site]) => normalizeSite(site, key)).filter((s): s is CustomApiSite => s !== null);
    } else if (Array.isArray(value.api_site)) {
      candidates = value.api_site.map((item, index) => normalizeSite(item, `source_${index + 1}`)).filter((s): s is CustomApiSite => s !== null);
    } else if (Array.isArray(value.sites)) {
      candidates = value.sites.map((item, index) => normalizeSite(item, `source_${index + 1}`)).filter((s): s is CustomApiSite => s !== null);
    } else {
      const single = normalizeSite(value, 'source');
      candidates = single ? [single] : [];
    }
  }
  const seenApi = new Set<string>();
  const seenKey = new Set<string>();
  const result: CustomApiSite[] = [];
  for (const site of candidates) {
    if (seenApi.has(site.api)) continue;
    let key = site.key;
    let suffix = 2;
    while (seenKey.has(key)) {
      key = `${site.key}_${suffix}`;
      suffix += 1;
    }
    seenApi.add(site.api);
    seenKey.add(key);
    result.push({ ...site, key });
    if (result.length >= MAX_CUSTOM_SOURCES) break;
  }
  return result;
}

export function parseCustomApiSitesFromCookie(cookieHeader: string | null): CustomApiSite[] {
  if (!cookieHeader) return [];
  const prefix = `${CUSTOM_SOURCES_COOKIE}=`;
  const part = cookieHeader.split(';').map((item) => item.trim()).find((item) => item.startsWith(prefix));
  if (!part) return [];
  try {
    return parseCustomApiSites(decodeURIComponent(part.slice(prefix.length)));
  } catch {
    return [];
  }
}

/** 在现有源之后追加自定义源，不删除、不覆盖现有源。 */
export function mergeApiSites<T extends CustomApiSite>(base: T[], custom: CustomApiSite[]): T[] {
  const keys = new Set(base.map((site) => site.key));
  const apis = new Set(base.map((site) => site.api));
  const extra = custom.filter((site) => !keys.has(site.key) && !apis.has(site.api));
  return [...base, ...(extra as T[])];
}
