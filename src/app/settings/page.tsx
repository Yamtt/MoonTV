'use client';

import { Suspense, useEffect, useState } from 'react';

import PageLayout from '@/components/PageLayout';
import {
  CUSTOM_SOURCES_COOKIE,
  CUSTOM_SOURCES_STORAGE_KEY,
  CUSTOM_SUBSCRIPTION_URL_KEY,
  parseCustomApiSites,
  type CustomApiSite,
} from '@/lib/custom-sources';

function readBool(key: string, fallback: boolean): boolean {
  const v = localStorage.getItem(key);
  return v === null ? fallback : v === 'true';
}

function persistCustomSites(sites: CustomApiSite[]): number {
  localStorage.setItem(CUSTOM_SOURCES_STORAGE_KEY, JSON.stringify(sites));
  // 同步到 Cookie，服务端搜索/详情接口据此把自定义源与现有源合并。
  // Cookie 有大小上限，超限时只同步前面的源，本地仍保存全部。
  const compact: Array<{ key: string; name: string; api: string }> = [];
  for (const site of sites) {
    const next = [...compact, { key: site.key, name: site.name, api: site.api }];
    if (encodeURIComponent(JSON.stringify(next)).length > 3500) break;
    compact.push(next[next.length - 1]);
  }
  document.cookie = `${CUSTOM_SOURCES_COOKIE}=${encodeURIComponent(JSON.stringify(compact))}; path=/; max-age=31536000; SameSite=Lax`;
  return compact.length;
}

export default function SettingsPage() {
  const [siteName, setSiteName] = useState('MoonTV');
  const [aggregate, setAggregate] = useState(false);
  const [blockAd, setBlockAd] = useState(true);
  const [saved, setSaved] = useState(false);
  const [subscriptionUrl, setSubscriptionUrl] = useState('');
  const [customSites, setCustomSites] = useState<CustomApiSite[]>([]);
  const [sourceStatus, setSourceStatus] = useState('');
  const [sourceError, setSourceError] = useState('');
  const [loadingSources, setLoadingSources] = useState(false);

  useEffect(() => {
    setSiteName(localStorage.getItem('site_name') || 'MoonTV');
    setAggregate(readBool('aggregate_search_result', process.env.NEXT_PUBLIC_AGGREGATE_SEARCH_RESULT === 'true'));
    setBlockAd(readBool('enable_blockad', process.env.NEXT_PUBLIC_ENABLE_BLOCKAD !== 'false'));
    setSubscriptionUrl(localStorage.getItem(CUSTOM_SUBSCRIPTION_URL_KEY) || '');
    setCustomSites(parseCustomApiSites(localStorage.getItem(CUSTOM_SOURCES_STORAGE_KEY) || '[]'));
  }, []);

  const save = () => {
    localStorage.setItem('site_name', siteName.trim() || 'MoonTV');
    localStorage.setItem('aggregate_search_result', String(aggregate));
    localStorage.setItem('enable_blockad', String(blockAd));
    localStorage.setItem(CUSTOM_SUBSCRIPTION_URL_KEY, subscriptionUrl.trim());
    document.title = siteName.trim() || 'MoonTV';
    setSaved(true);
  };

  const reset = () => {
    localStorage.removeItem('site_name');
    localStorage.removeItem('aggregate_search_result');
    localStorage.removeItem('enable_blockad');
    setSiteName('MoonTV');
    setAggregate(process.env.NEXT_PUBLIC_AGGREGATE_SEARCH_RESULT === 'true');
    setBlockAd(process.env.NEXT_PUBLIC_ENABLE_BLOCKAD !== 'false');
    setSaved(true);
  };

  const fetchSubscription = async () => {
    const url = subscriptionUrl.trim();
    setSourceError('');
    setSourceStatus('');
    if (!/^https?:\/\//i.test(url)) {
      setSourceError('请填写 http/https 开头的订阅接口 URL');
      return;
    }
    setLoadingSources(true);
    try {
      localStorage.setItem(CUSTOM_SUBSCRIPTION_URL_KEY, url);
      const response = await fetch(`/api/source-subscription?url=${encodeURIComponent(url)}`);
      const data = (await response.json()) as { sites?: unknown; error?: string };
      if (!response.ok) throw new Error(data.error || '拉取订阅失败');
      const sites = parseCustomApiSites(data.sites);
      if (sites.length === 0) throw new Error('订阅内容中没有可用的视频源');
      const effectiveCount = persistCustomSites(sites);
      setCustomSites(sites);
      setSourceStatus(
        effectiveCount < sites.length
          ? `已拉取并保存 ${sites.length} 个视频源，其中 ${effectiveCount} 个已同步生效（Cookie 大小上限）。搜索时与现有源合并，不会删除现有源。`
          : `已拉取并保存 ${sites.length} 个视频源，已生效。搜索时与现有源合并，不会删除现有源。`
      );
    } catch (error) {
      setSourceError(error instanceof Error ? error.message : '拉取订阅失败');
    } finally {
      setLoadingSources(false);
    }
  };

  const clearCustomSources = () => {
    localStorage.removeItem(CUSTOM_SOURCES_STORAGE_KEY);
    document.cookie = `${CUSTOM_SOURCES_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
    setCustomSites([]);
    setSourceError('');
    setSourceStatus('已清除本地自定义视频源，现有源不受影响。');
  };

  const row = 'flex items-start justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900';
  const title = 'font-medium text-gray-900 dark:text-white';
  const desc = 'mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400';

  return (
    <Suspense>
      <PageLayout activePath='/settings'>
        <div className='mx-auto max-w-3xl px-4 py-8 sm:px-8'>
          <h1 className='text-2xl font-bold text-gray-900 dark:text-white'>设置</h1>
          <p className='mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400'>以下设置保存在本机浏览器（localStorage），只影响当前设备，不会修改部署环境变量，也不会修改访问密码。</p>
          <div className='mt-6 space-y-4'>
            <div className={row}>
              <div className='flex-1'>
                <label htmlFor='site-name' className={title}>站点名</label>
                <p className={desc}>显示在侧边栏与浏览器标题中。代码中原为写死的 MoonTV，无对应环境变量；此处本地保存。</p>
                <input id='site-name' value={siteName} onChange={(e) => { setSiteName(e.target.value); setSaved(false); }} className='mt-3 w-full rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-700 dark:bg-gray-800 dark:text-white' placeholder='MoonTV' />
              </div>
            </div>
            <div className={row}>
              <div>
                <div className={title}>聚合搜索结果</div>
                <p className={desc}>对应环境变量 AGGREGATE_SEARCH_RESULT（NEXT_PUBLIC_AGGREGATE_SEARCH_RESULT）。开启后搜索页默认按标题聚合多个来源的结果；本地开关优先于部署默认值。</p>
              </div>
              <input type='checkbox' aria-label='聚合搜索结果' checked={aggregate} onChange={(e) => { setAggregate(e.target.checked); setSaved(false); }} className='mt-1 h-5 w-5 shrink-0' />
            </div>
            <div className={row}>
              <div>
                <div className={title}>播放去广告</div>
                <p className={desc}>对应环境变量 ENABLE_BLOCKAD（NEXT_PUBLIC_ENABLE_BLOCKAD）。开启后播放页过滤 m3u8 中的广告片段；播放页原已读取本地 enable_blockad，此处统一管理。</p>
              </div>
              <input type='checkbox' aria-label='播放去广告' checked={blockAd} onChange={(e) => { setBlockAd(e.target.checked); setSaved(false); }} className='mt-1 h-5 w-5 shrink-0' />
            </div>
            <div className={row}>
              <div className='flex-1'>
                <label htmlFor='source-subscription-url' className={title}>视频源接口（订阅）</label>
                <p className={desc}>填写订阅接口 URL 后点击“拉取并生效”。支持 MoonTV 现有 config.json 格式（api_site 对象，含 api/name/detail），也支持 sites 数组或单个苹果 CMS 接口地址。拉取到的源保存在本地，并与部署中现有源合并用于搜索和播放，不会删除现有源。</p>
                <input id='source-subscription-url' type='url' value={subscriptionUrl} onChange={(e) => { setSubscriptionUrl(e.target.value); setSaved(false); }} className='mt-3 w-full rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-700 dark:bg-gray-800 dark:text-white' placeholder='https://example.com/config.json' />
                <div className='mt-3 flex flex-wrap items-center gap-3'>
                  <button onClick={fetchSubscription} disabled={loadingSources} className='rounded-lg bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-60'>{loadingSources ? '拉取中…' : '拉取并生效'}</button>
                  <button onClick={clearCustomSources} className='rounded-lg border border-gray-300 px-4 py-2 dark:border-gray-700 dark:text-gray-200'>清除自定义源</button>
                </div>
                {sourceStatus && <p className='mt-3 text-sm text-green-600'>{sourceStatus}</p>}
                {sourceError && <p className='mt-3 text-sm text-red-500'>{sourceError}</p>}
                {customSites.length > 0 && (
                  <p className='mt-3 text-sm leading-6 text-gray-500 dark:text-gray-400'>已保存 {customSites.length} 个自定义源：{customSites.map((site) => site.name).join('、')}</p>
                )}
              </div>
            </div>
            <div className={row}>
              <div>
                <div className={title}>部署变量说明（只读）</div>
                <p className={desc}>SEARCH_MAX_PAGE（搜索最大页数，默认 5）、STORAGE_TYPE（存储方式）、PASSWORD（访问密码）由服务端/部署平台读取，网页内改动不生效，需在 Cloudflare Pages 环境变量中修改后重新部署。本页不提供改密码功能。</p>
              </div>
            </div>
          </div>
          <div className='mt-6 flex items-center gap-3'>
            <button onClick={save} className='rounded-lg bg-green-600 px-5 py-2 font-medium text-white hover:bg-green-700'>保存设置</button>
            <button onClick={reset} className='rounded-lg border border-gray-300 px-5 py-2 dark:border-gray-700 dark:text-gray-200'>恢复默认</button>
            {saved && <span className='text-sm text-green-600'>已保存到本地</span>}
          </div>
        </div>
      </PageLayout>
    </Suspense>
  );
}
