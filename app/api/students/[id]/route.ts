import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { hashPasswordArgon2id } from '@/lib/security';

function isTutor(request: NextRequest): boolean {
  return (
    request.cookies.get('stepny_auth')?.value === '1' &&
    request.cookies.get('stepny_role')?.value === 'tutor'
  );
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isTutor(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ student: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isTutor(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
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

    const password_hash = await hashPasswordArgon2id(password);

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('students')
      .update({
        first_name,
        last_name,
        grade,
        birth_year,
        email,
        phone,
        login,
        password,
        password_hash,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'Этот логин уже занят другим учеником' },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ student: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isTutor(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('students').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
