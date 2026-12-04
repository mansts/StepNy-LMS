import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

function getAuth(request: NextRequest) {
  const auth = request.cookies.get('stepny_auth')?.value === '1';
  const role = request.cookies.get('stepny_role')?.value || '';
  const uid = request.cookies.get('stepny_uid')?.value || '';
  return { auth, role, uid };
}

export async function GET(request: NextRequest) {
  const { auth, role, uid } = getAuth(request);
  if (!auth || (role !== 'tutor' && role !== 'student')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const topicId = searchParams.get('topic_id');
    const studentId = role === 'tutor' ? searchParams.get('student_id') : uid;

    if (!topicId || !studentId) {
      return NextResponse.json({ error: 'Missing topic_id or student_id' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('lesson_boards')
      .select('id, task_id, board_index, strokes_json, updated_at')
      .eq('student_id', studentId)
      .eq('topic_id', topicId)
      .order('board_index', { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ boards: data ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const { auth, role, uid } = getAuth(request);
  if (!auth || (role !== 'tutor' && role !== 'student')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const topicId = String(body.topic_id || '');
    const taskId = body.task_id ? String(body.task_id) : null;
    const pageIndex = Number(body.page_index || 1);
    const strokes = Array.isArray(body.strokes) ? body.strokes : [];
    const studentId = role === 'tutor' ? String(body.student_id || '') : uid;

    if (!topicId || !studentId || pageIndex < 1 || pageIndex > 3) {
      return NextResponse.json(
        { error: 'Неверные параметры (допускается от 1 до 3 страниц)' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Ищем существующую страницу
    let findQuery = supabase
      .from('lesson_boards')
      .select('id')
      .eq('student_id', studentId)
      .eq('topic_id', topicId)
      .eq('board_index', pageIndex);

    findQuery = taskId ? findQuery.eq('task_id', taskId) : findQuery.is('task_id', null);
    const { data: existing } = await findQuery.maybeSingle();

    // Пустую страницу не сохраняем (а если была — удаляем)
    if (strokes.length === 0) {
      if (existing?.id) {
        await supabase.from('lesson_boards').delete().eq('id', existing.id);
      }
      return NextResponse.json({ ok: true, deleted: true });
    }

    if (existing?.id) {
      const { error } = await supabase
        .from('lesson_boards')
        .update({
          strokes_json: strokes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, id: existing.id });
    } else {
      const { data, error } = await supabase
        .from('lesson_boards')
        .insert({
          student_id: studentId,
          topic_id: topicId,
          task_id: taskId,
          board_index: pageIndex,
          strokes_json: strokes,
        })
        .select('id')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, id: data?.id });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
