import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const isAuth = request.cookies.get('stepny_auth')?.value === '1';
  const role = request.cookies.get('stepny_role')?.value;
  const { pathname } = request.nextUrl;

  if (!isAuth) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Ученика не пускаем в панель тьютора /t
  if (pathname.startsWith('/t') && role !== 'tutor') {
    return NextResponse.redirect(new URL('/p', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/p', '/p/:path*', '/t', '/t/:path*'],
};
