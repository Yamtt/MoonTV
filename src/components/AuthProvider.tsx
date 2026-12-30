'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
interface Props { children: React.ReactNode; }
export default function AuthProvider({ children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (pathname.startsWith('/login')) return;
    const username = localStorage.getItem('username');
    const password = localStorage.getItem('password');
    const fullPath = window.location.pathname + window.location.search;
    fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) }).then((res) => {
      if (!res.ok) {
        localStorage.removeItem('username');
        localStorage.removeItem('password');
        router.replace(`/login?redirect=${encodeURIComponent(fullPath)}`);
      }
    }).catch(() => {
      router.replace(`/login?redirect=${encodeURIComponent(fullPath)}`);
    });
  }, [pathname, router]);
  return <>{children}</>;
}
