'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { ThemeToggle } from '@/components/ThemeToggle';
function LoginPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!username || !password) return;
    try {
      setLoading(true);
      const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: username.trim(), password }) });
      if (res.ok) {
        localStorage.setItem('username', username.trim());
        localStorage.setItem('password', password);
        document.cookie = `auth=${encodeURIComponent(password)}; path=/; max-age=${7 * 24 * 60 * 60}`;
        router.replace(searchParams.get('redirect') || '/');
      } else {
        setError('账号或密码错误，请重试');
      }
    } catch (error) {
      setError('网络错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className='relative min-h-screen flex items-center justify-center px-4 overflow-hidden'>
      <div className='absolute top-4 right-4 z-10'><ThemeToggle /></div>
      <div className='relative z-10 w-full max-w-md rounded-3xl bg-white/75 dark:bg-zinc-900/70 backdrop-blur-xl shadow-2xl p-8'>
        <h1 className='text-3xl font-bold text-center text-green-600 tracking-tight mb-8'>MoonTV</h1>
        <form onSubmit={handleSubmit} className='space-y-6'>
          <div>
            <label htmlFor='username' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>账号</label>
            <input id='username' type='text' autoComplete='username' value={username} onChange={(e) => setUsername(e.target.value)} className='w-full rounded-lg border border-gray-300/50 dark:border-gray-600/50 px-4 py-3 text-base text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white/50 dark:bg-zinc-800/50' placeholder='请输入账号' />
          </div>
          <div>
            <label htmlFor='password' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>密码</label>
            <input id='password' type='password' autoComplete='current-password' value={password} onChange={(e) => setPassword(e.target.value)} className='w-full rounded-lg border border-gray-300/50 dark:border-gray-600/50 px-4 py-3 text-base text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white/50 dark:bg-zinc-800/50' placeholder='请输入访问密码' />
          </div>
          {error && (<div className='rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 p-4'><p className='text-sm text-red-600 dark:text-red-400'>{error}</p></div>)}
          <button type='submit' disabled={!username || !password || loading} className='w-full rounded-lg bg-green-600 px-4 py-3 text-base font-semibold text-white shadow-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed'>{loading ? '登录中...' : '登录'}</button>
        </form>
      </div>
    </div>
  );
}
export default function LoginPage() { return (<Suspense><LoginPageClient /></Suspense>); }
