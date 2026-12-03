import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { hashPasswordArgon2id } from '@/lib/security';

const SAFE_FIELDS =
  'id, first_name, last_name, grade, birth_year, email, phone, login, created_at';

function isTutor(request: NextRequest): boolean {
  return (
    request.cookies.get('stepny_auth')?.value === '1' &&
    request.cookies.get('stepny_role')?.value === 'tutor'
  );
}

export async function GET(request: NextRequest) {
  if (!isTutor(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('students')
      .select(SAFE_FIELDS)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ students: data ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isTutor(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const first_name = String(body.first_name || '').trim();
    const last_name = String(body.last_name || '').trim();
    const grade = String(body.grade || '').trim();
    const birth_year = String(body.birth_year || '').trim();
    const email = String(body.email || '').trim();
    const phone = String(body.phone || '').trim();
    const login = String(body.login || '').trim();
    const password = String(body.password || '').trim();

    if (!first_name || !last_name || !login || !password) {
      return NextResponse.json(
        { error: 'Заполните имя, фамилию, логин и пароль' },
        { status: 400 }
      );
    }

    if (login.toLowerCase() === 'tutor') {
      return NextResponse.json(
        { error: 'Логин tutor зарезервирован' },
        { status: 400 }
      );
    }

    const password_hash = await hashPasswordArgon2id(password);

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('students')
      .insert({
        first_name,
        last_name,
        grade,
        birth_year,
        email,
        phone,
        login,
        password_hash,
      })
      .select(SAFE_FIELDS)
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'Ученик с таким логином уже существует' },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ student: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
