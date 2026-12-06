import { NextResponse } from 'next/server';

export function middleware(request) {
  if (process.env.CONFIAR_PROXY === '1') return NextResponse.next();
  const cabecalhos = new Headers(request.headers);
  cabecalhos.delete('x-forwarded-for');
  cabecalhos.delete('x-real-ip');
  cabecalhos.delete('forwarded');
  return NextResponse.next({ request: { headers: cabecalhos } });
}

export const config = { matcher: '/api/:path*' };
