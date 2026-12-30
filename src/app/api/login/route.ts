import { NextRequest, NextResponse } from 'next/server';
export const runtime = 'edge';
export async function POST(req: NextRequest) {
  const expectedPassword = process.env.PASSWORD;
  if (!expectedPassword) {
    return NextResponse.json({ ok: true });
  }
  const body = await req.json().catch(() => null);
  const username = body && typeof body.username === 'string' ? body.username.trim() : '';
  const password = body && typeof body.password === 'string' ? body.password : '';
  const expectedUsername = (process.env.USERNAME || 'admin').trim();
  if (!username || !password) {
    return NextResponse.json({ ok: false, error: '账号和密码不能为空' }, { status: 400 });
  }
  if (username !== expectedUsername || password !== expectedPassword) {
    return NextResponse.json({ ok: false, error: '账号或密码错误' }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}
