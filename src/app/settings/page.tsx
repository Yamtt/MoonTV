'use client';

import { useEffect, useState , ,Suspense} from 'react';

import PageLayout from '@/components/PageLayout';

function readBool(key: string, fallback: boolean): boolean {
  const v = localStorage.getItem(key);
  return v === null ? fallback : v === 'true';
}

export default function SettingsPage() {
  const [siteName, setSiteName] = useState('MoonTV');
  const [aggregate, setAggregate] = useState(false);
  const [blockAd, setBlockAd] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSiteName(localStorage.getItem('site_name') || 'MoonTV');
    setAggregate(readBool('aggregate_search_result', process.env.NEXT_PUBLIC_AGGREGATE_SEARCH_RESULT === 'true'));
    setBlockAd(readBool('enable_blockad', process.env.NEXT_PUBLIC_ENABLE_BLOCKAD !== 'false'));
  }, []);

  const save = () => {
    localStorage.setItem('site_name', siteName.trim() || 'MoonTV');
    localStorage.setItem('aggregate_search_result', String(aggregate));
    localStorage.setItem('enable_blockad', String(blockAd));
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
    setSaved(false);
  };

  const row = 'flex items-start justify-between gap-6 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900';
  const desc = 'mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400';
  const title = 'font-medium text-gray-900 dark:text-white';

  return (
    <Suspense><PageLayout activePath='/settings'>
      <div className='mx-auto max-w-3xl px-4 py-8 sm:px-8'>
        <h1 className='text-2xl font-bold text-gray-900 dark:text-white'>设置</h1>
        <p className='mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400'>以下设置保存在本机浏览器（localStorage），只影响当前设备，不会修改部署环境变量，也不会修改访问密码。</p>
        <div className='mt-6 space-y-4'>
          <div className={row}>
            <div className='flex-1'>
              <label htmlFor='site-name' className={title}>站点名</label>
              <p className={desc}>显示在侧边栏与浏览器标题中。代码中原为写死的 MoonTV，无对应环境变量；此处本地保存。</p>
              <input id='site-name' value={siteName} onChange={(e) => { setSiteName(e.target.value); setSaved(false); }} className='mt-3 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white' placeholder='MoonTV' />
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
            <div>
              <div className={title}>部署变量说明（只读）</div>
              <p className={desc}>SEARCH_MAX_PAGE（搜索最大页数，默认 5）、STORAGE_TYPE（存储方式）、PASSWORD（访问密码）由服务端/部署平台读取，网页内改动不生效，需在 Cloudflare Pages 环境变量中修改后重新部署。本页不提供改密码功能。</p>
            </div>
          </div>
        </div>
        <div className='mt-6 flex items-center gap-3'>
          <button onClick={save} className='rounded-lg bg-green-600 px-5 py-2 font-medium text-white hover:bg-green-700'>保存设置</button>
          <button onClick={reset} className='rounded-lg border border-gray-300 px-5 py-2 text-gray-700 dark:border-gray-700 dark:text-gray-200'>恢复默认</button>
          {saved && <span className='text-sm text-green-600'>已保存到本地</span>}
        </div>
      </div>
    </PageLayout></Suspense>
  );
}
