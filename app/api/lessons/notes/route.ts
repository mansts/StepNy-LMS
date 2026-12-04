import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

const MAX_NOTE_IMAGES = 5;
const MAX_IMAGE_DATA_LENGTH = 450_000; // ~330 КБ в base64 после сжатия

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
      return NextResponse.json({ error: 'Missing params' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('lesson_notes')
      .select('id, content, images_json, updated_at')
      .eq('student_id', studentId)
      .eq('topic_id', topicId)
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({
      note: data || { content: '', images_json: [] },
    });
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
    const content = String(body.content || '');
    const images = Array.isArray(body.images) ? body.images : [];
    const studentId = role === 'tutor' ? String(body.student_id || '') : uid;

    if (!topicId || !studentId) {
      return NextResponse.json({ error: 'Missing params' }, { status: 400 });
    }

    if (images.length > MAX_NOTE_IMAGES) {
      return NextResponse.json(
        { error: `Можно прикрепить максимум ${MAX_NOTE_IMAGES} изображений в конспект` },
        { status: 400 }
      );
    }

    const cleanImages: string[] = [];
    for (const img of images) {
      if (typeof img !== 'string' || !img.startsWith('data:image/')) {
        return NextResponse.json({ error: 'Недопустимый формат изображения' }, { status: 400 });
      }
      if (img.length > MAX_IMAGE_DATA_LENGTH) {
        return NextResponse.json(
          { error: 'Одно из изображений слишком большое' },
          { status: 400 }
        );
      }
      cleanImages.push(img);
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('lesson_notes')
      .upsert(
        {
          student_id: studentId,
          topic_id: topicId,
          content,
          images_json: cleanImages,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'student_id,topic_id' }
      )
      .select('id, updated_at')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, note: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
