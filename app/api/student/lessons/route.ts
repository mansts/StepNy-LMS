import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const isAuth = request.cookies.get('stepny_auth')?.value === '1';
  const role = request.cookies.get('stepny_role')?.value;
  const studentId = request.cookies.get('stepny_uid')?.value || '';

  if (!isAuth || role !== 'student' || !studentId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { searchParams } = new URL(request.url);
    const topicId = searchParams.get('topic_id');

    const { data: accessRows, error: accErr } = await supabase
      .from('lesson_access')
      .select('*')
      .eq('student_id', studentId);

    if (accErr) return NextResponse.json({ error: accErr.message }, { status: 500 });
    const access = accessRows ?? [];

    if (access.length === 0) {
      return NextResponse.json({ subjects: [], sections: [], topics: [], access: [], tasks: [] });
    }

    const [subRes, secRes, topRes] = await Promise.all([
      supabase.from('lesson_subjects').select('*').order('created_at', { ascending: true }),
      supabase
        .from('lesson_sections')
        .select('*')
        .order('grade', { ascending: true })
        .order('section_number', { ascending: true }),
      supabase.from('lesson_topics').select('*').order('topic_number', { ascending: true }),
    ]);

    if (subRes.error) return NextResponse.json({ error: subRes.error.message }, { status: 500 });
    if (secRes.error) return NextResponse.json({ error: secRes.error.message }, { status: 500 });
    if (topRes.error) return NextResponse.json({ error: topRes.error.message }, { status: 500 });

    const allSubjects = subRes.data ?? [];
    const allSections = secRes.data ?? [];
    const allTopics = topRes.data ?? [];

    const allowedTopics = allTopics.filter((topic) => {
      const parentSec = allSections.find((s) => s.id === topic.section_id);
      return access.some((a) => {
        if (a.topic_id && a.topic_id === topic.id) return true;
        if (a.section_id && a.section_id === topic.section_id) return true;
        if (a.subject_id && a.grade && parentSec) {
          return a.subject_id === parentSec.subject_id && a.grade === parentSec.grade;
        }
        if (a.subject_id && !a.grade && parentSec) {
          return a.subject_id === parentSec.subject_id;
        }
        if (a.grade && !a.subject_id && parentSec) {
          return a.grade === parentSec.grade;
        }
        return false;
      });
    });

    const allowedSectionIds = new Set(allowedTopics.map((t) => t.section_id));
    const allowedSections = allSections.filter((s) => allowedSectionIds.has(s.id));

    const allowedSubjectIds = new Set(allowedSections.map((s) => s.subject_id).filter(Boolean));
    const allowedSubjects = allSubjects.filter((sub) => allowedSubjectIds.has(sub.id));

    if (topicId) {
      const hasTopicAccess = allowedTopics.some((t) => t.id === topicId);
      if (!hasTopicAccess) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }

      const { data: tasks, error: taskErr } = await supabase
        .from('lesson_tasks')
        .select('id, topic_id, mode, block_type, variant_number, order_index, question_ru, question_kk, question_en')
        .eq('topic_id', topicId)
        .order('block_type', { ascending: true })
        .order('variant_number', { ascending: true })
        .order('order_index', { ascending: true });

      if (taskErr) return NextResponse.json({ error: taskErr.message }, { status: 500 });
      return NextResponse.json({ tasks: tasks ?? [] });
    }

    return NextResponse.json({
      subjects: allowedSubjects,
      sections: allowedSections,
      topics: allowedTopics,
      access,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
