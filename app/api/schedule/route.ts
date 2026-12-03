import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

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
      .from('schedule_events')
      .select('*')
      .order('event_date', { ascending: true })
      .order('start_time', { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ events: data ?? [] });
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
    const payload = {
      student_id: body.student_id || null,
      student_name: String(body.student_name || '').trim(),
      title: String(body.title || '').trim() || 'Занятие',
      event_date: String(body.event_date || '').trim(),
      start_time: String(body.start_time || '').trim(),
      end_time: String(body.end_time || '').trim(),
      status: String(body.status || 'planned'),
      is_paid: Boolean(body.is_paid),
      comment: String(body.comment || '').trim(),
    };

    if (!payload.event_date || !payload.start_time) {
      return NextResponse.json({ error: 'Укажите дату и время' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('schedule_events')
      .insert(payload)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ event: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!isTutor(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = String(body.id || '');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const payload = {
      student_id: body.student_id || null,
      student_name: String(body.student_name || '').trim(),
      title: String(body.title || '').trim() || 'Занятие',
      event_date: String(body.event_date || '').trim(),
      start_time: String(body.start_time || '').trim(),
      end_time: String(body.end_time || '').trim(),
      status: String(body.status || 'planned'),
      is_paid: Boolean(body.is_paid),
      comment: String(body.comment || '').trim(),
    };

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('schedule_events')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ event: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!isTutor(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('schedule_events').delete().eq('id', id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
