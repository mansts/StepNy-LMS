import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const isAuth = request.cookies.get('stepny_auth')?.value === '1';
  const role = request.cookies.get('stepny_role')?.value;
  const { pathname } = request.nextUrl;

  // Если уже вошёл и открыл /login — сразу отправляем в свой кабинет
  if (pathname === '/login') {
    if (isAuth && role === 'tutor') {
      return NextResponse.redirect(new URL('/t', request.url));
    }
    if (isAuth && role === 'student') {
      return NextResponse.redirect(new URL('/p', request.url));
    }
    return NextResponse.next();
  }

  // Неавторизованных отправляем на /login
  if (!isAuth) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Ученика не пускаем в панель тьютора /t
  if (pathname.startsWith('/t') && role !== 'tutor') {
    return NextResponse.redirect(new URL('/p', request.url));
  }

  // Тьютора не пускаем в ученические разделы /p (переводим на /t)
  if (pathname.startsWith('/p') && role === 'tutor') {
    return NextResponse.redirect(new URL('/t', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/login', '/p', '/p/:path*', '/t', '/t/:path*'],
};
