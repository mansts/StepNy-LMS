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
    const { searchParams } = new URL(request.url);
    const subjectId = searchParams.get('subject_id');
    const gradeParam = searchParams.get('grade');
    const topicId = searchParams.get('topic_id');

    if (topicId) {
      const { data: tasks, error } = await supabase
        .from('lesson_tasks')
        .select('*')
        .eq('topic_id', topicId)
        .order('block_type', { ascending: true })
        .order('variant_number', { ascending: true })
        .order('order_index', { ascending: true });

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ tasks: tasks ?? [] });
    }

    let secQuery = supabase
      .from('lesson_sections')
      .select('*')
      .order('grade', { ascending: true })
      .order('section_number', { ascending: true });

    if (subjectId) {
      secQuery = secQuery.eq('subject_id', subjectId);
    }
    if (gradeParam) {
      secQuery = secQuery.eq('grade', Number(gradeParam));
    }

    const [subRes, secRes, topRes, accRes] = await Promise.all([
      supabase
        .from('lesson_subjects')
        .select('*')
        .order('created_at', { ascending: true }),
      secQuery,
      supabase
        .from('lesson_topics')
        .select('*')
        .order('topic_number', { ascending: true }),
      supabase.from('lesson_access').select('*'),
    ]);

    if (subRes.error) return NextResponse.json({ error: subRes.error.message }, { status: 500 });
    if (secRes.error) return NextResponse.json({ error: secRes.error.message }, { status: 500 });
    if (topRes.error) return NextResponse.json({ error: topRes.error.message }, { status: 500 });
    if (accRes.error) return NextResponse.json({ error: accRes.error.message }, { status: 500 });

    return NextResponse.json({
      subjects: subRes.data ?? [],
      sections: secRes.data ?? [],
      topics: topRes.data ?? [],
      access: accRes.data ?? [],
    });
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
    const supabase = getSupabaseAdmin();
    const body = await request.json();
    const entity = String(body.entity || '');

    if (entity === 'subject') {
      const title_ru = String(body.title_ru || '').trim();
      const title_kk = String(body.title_kk || '').trim();
      const title_en = String(body.title_en || '').trim();

      if (!title_ru) {
        return NextResponse.json({ error: 'Введите название предмета' }, { status: 400 });
      }

      const { data, error } = await supabase
        .from('lesson_subjects')
        .insert({ title_ru, title_kk, title_en })
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ subject: data }, { status: 201 });
    }

    if (entity === 'section') {
      const subject_id = String(body.subject_id || '');
      const grade = Number(body.grade);
      const section_number = Number(body.section_number || 1);
      const title_ru = String(body.title_ru || '').trim();
      const title_kk = String(body.title_kk || '').trim();
      const title_en = String(body.title_en || '').trim();

      if (!subject_id || !grade || grade < 1 || grade > 12 || !title_ru) {
        return NextResponse.json(
          { error: 'Выберите предмет, класс (1–12) и название раздела' },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from('lesson_sections')
        .insert({ subject_id, grade, section_number, title_ru, title_kk, title_en })
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ section: data }, { status: 201 });
    }

    if (entity === 'topic') {
      const section_id = String(body.section_id || '');
      const topic_number = Number(body.topic_number || 1);
      const title_ru = String(body.title_ru || '').trim();
      const title_kk = String(body.title_kk || '').trim();
      const title_en = String(body.title_en || '').trim();
      const solo_video_url = String(body.solo_video_url || '').trim();

      if (!section_id || !title_ru) {
        return NextResponse.json({ error: 'Выберите раздел и введите название темы' }, { status: 400 });
      }

      const { data, error } = await supabase
        .from('lesson_topics')
        .insert({ section_id, topic_number, title_ru, title_kk, title_en, solo_video_url })
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ topic: data }, { status: 201 });
    }

    if (entity === 'task') {
      const topic_id = String(body.topic_id || '');
      const mode = body.mode === 'solo' ? 'solo' : 'with';
      const block_type = String(body.block_type || 'classwork');
      const variant_number = Number(body.variant_number || 1);
      const order_index = Number(body.order_index || 1);
      const question_ru = String(body.question_ru || '').trim();
      const question_kk = String(body.question_kk || '').trim();
      const question_en = String(body.question_en || '').trim();
      const answer_value = String(body.answer_value || '').trim();

      if (!topic_id || (!question_ru && !question_kk && !question_en)) {
        return NextResponse.json({ error: 'Введите текст задания' }, { status: 400 });
      }

      const { data, error } = await supabase
        .from('lesson_tasks')
        .insert({
          topic_id,
          mode,
          block_type,
          variant_number,
          order_index,
          question_ru,
          question_kk,
          question_en,
          answer_value,
        })
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ task: data }, { status: 201 });
    }

    if (entity === 'access') {
      const student_id = String(body.student_id || '');
      const subject_id = body.subject_id || null;
      const grade = body.grade ? Number(body.grade) : null;
      const section_id = body.section_id || null;
      const topic_id = body.topic_id || null;
      const allow_with = body.allow_with !== false;
      const allow_solo = body.allow_solo !== false;

      if (!student_id) {
        return NextResponse.json({ error: 'Выберите ученика' }, { status: 400 });
      }

      const { data, error } = await supabase
        .from('lesson_access')
        .insert({ student_id, subject_id, grade, section_id, topic_id, allow_with, allow_solo })
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ access: data }, { status: 201 });
    }

    return NextResponse.json({ error: 'Unknown entity' }, { status: 400 });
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
    const supabase = getSupabaseAdmin();
    const body = await request.json();
    const entity = String(body.entity || '');
    const id = String(body.id || '');

    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const tableMap: Record<string, string> = {
      subject: 'lesson_subjects',
      section: 'lesson_sections',
      topic: 'lesson_topics',
      task: 'lesson_tasks',
      access: 'lesson_access',
    };

    const table = tableMap[entity];
    if (!table) return NextResponse.json({ error: 'Unknown entity' }, { status: 400 });

    const { entity: _e, id: _i, ...fields } = body;
    const { data, error } = await supabase
      .from(table)
      .update(fields)
      .eq('id', id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ item: data });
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
    const supabase = getSupabaseAdmin();
    const { searchParams } = new URL(request.url);
    const entity = String(searchParams.get('entity') || '');
    const id = String(searchParams.get('id') || '');

    const tableMap: Record<string, string> = {
      subject: 'lesson_subjects',
      section: 'lesson_sections',
      topic: 'lesson_topics',
      task: 'lesson_tasks',
      access: 'lesson_access',
    };

    const table = tableMap[entity];
    if (!table || !id) {
      return NextResponse.json({ error: 'Invalid params' }, { status: 400 });
    }

    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
