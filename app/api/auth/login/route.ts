import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { hashPasswordArgon2id, verifyPasswordArgon2id } from '@/lib/security';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const login = String(body.login || '').trim();
    const password = String(body.password || '');
    const remember = Boolean(body.remember);

    if (!login || !password) {
      return NextResponse.json({ error: 'empty' }, { status: 400 });
    }

    let role: 'tutor' | 'student' | null = null;
    let userId = '';

    // Вход тьютора
    if (login === 'tutor' && password === 'stepnu') {
      role = 'tutor';
      userId = 'tutor-admin';
    } else {
      // Проверка ученика в базе Supabase
      const supabase = getSupabaseAdmin();
      const { data: student, error } = await supabase
        .from('students')
        .select('id, login, password, password_hash')
        .eq('login', login)
        .maybeSingle();

      if (error) {
        return NextResponse.json({ error: 'db_error' }, { status: 500 });
      }

      if (student) {
        let isValid = false;

        if (student.password_hash) {
          isValid = await verifyPasswordArgon2id(password, student.password_hash);
        } else if (student.password === password) {
          // Автоматически переводим старого ученика на Argon2id при входе
          isValid = true;
          const newHash = await hashPasswordArgon2id(password);
          await supabase
            .from('students')
            .update({ password_hash: newHash })
            .eq('id', student.id);
        }

        if (isValid) {
          role = 'student';
          userId = student.id;
        }
      }
    }

    if (!role) {
      return NextResponse.json({ error: 'invalid' }, { status: 401 });
    }

    const response = NextResponse.json({ ok: true, role, userId });
    const cookieOptions = {
      path: '/',
      sameSite: 'lax' as const,
      ...(remember ? { maxAge: 2592000 } : {}),
    };

    response.cookies.set('stepny_auth', '1', cookieOptions);
    response.cookies.set('stepny_role', role, cookieOptions);
    response.cookies.set('stepny_uid', userId, cookieOptions);

    return response;
  } catch {
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}
