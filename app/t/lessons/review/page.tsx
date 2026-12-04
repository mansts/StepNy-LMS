'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import '@/styles/stepny-tutor.css';
import '@/styles/stepny-lessons.css';
import '@/styles/stepny-desk.css';
import { MathRenderer } from '@/components/MathRenderer';
import { InteractiveDesk, type DeskStroke } from '@/components/InteractiveDesk';
import { LessonNotes } from '@/components/LessonNotes';

interface StudentShort {
  id: string;
  first_name: string;
  last_name: string;
  grade: string;
}

interface TopicShort {
  id: string;
  topic_number: number;
  title_ru: string;
}

interface TaskItem {
  id: string;
  mode: string;
  block_type: string;
  question_ru: string;
  answer_value: string;
}

interface BoardRow {
  task_id: string | null;
  board_index: number;
  strokes_json: DeskStroke[];
}

export default function TutorReviewBoardsPage() {
  const [students, setStudents] = useState<StudentShort[]>([]);
  const [topics, setTopics] = useState<TopicShort[]>([]);
  const [studentId, setStudentId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [boardsMap, setBoardsMap] = useState<Record<string, Record<number, DeskStroke[]>>>({});

  useEffect(() => {
    Promise.all([
      fetch('/api/students', { credentials: 'same-origin' }),
      fetch('/api/lessons', { credentials: 'same-origin' }),
    ]).then(async ([stRes, lessRes]) => {
      if (stRes.ok) {
        const d = await stRes.json();
        setStudents(d.students || []);
        if (d.students?.[0]) setStudentId(d.students[0].id);
      }
      if (lessRes.ok) {
        const d = await lessRes.json();
        setTopics(d.topics || []);
        if (d.topics?.[0]) setTopicId(d.topics[0].id);
      }
    });
  }, []);

  const loadReview = useCallback(async () => {
    if (!studentId || !topicId) return;
    const [tRes, bRes] = await Promise.all([
      fetch(`/api/lessons?topic_id=${topicId}`, { credentials: 'same-origin' }),
      fetch(`/api/lessons/boards?topic_id=${topicId}&student_id=${studentId}`, {
        credentials: 'same-origin',
      }),
    ]);

    if (tRes.ok) {
      const td = await tRes.json();
      setTasks(td.tasks || []);
    }

    if (bRes.ok) {
      const bd = await bRes.json();
      const map: Record<string, Record<number, DeskStroke[]>> = {};
      for (const row of (bd.boards || []) as BoardRow[]) {
        const key = row.task_id || 'main';
        if (!map[key]) map[key] = {};
        map[key][row.board_index] = Array.isArray(row.strokes_json) ? row.strokes_json : [];
      }
      setBoardsMap(map);
    }
  }, [studentId, topicId]);

  useEffect(() => {
    loadReview();
  }, [loadReview]);

  return (
    <section className="stepny-lessons-wrap">
      <Link href="/t/lessons" className="stepny-back-link">
        ← Назад к конструктору уроков
      </Link>

      <div className="stepny-lessons-head">
        <div>
          <h1 className="stepny-lessons-title">Доски и конспекты учеников</h1>
          <p className="stepny-lessons-sub">
            Просмотр работ, конспектов и совместное рисование на доске ученика
          </p>
        </div>
      </div>

      <div className="stepny-info-banner" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <label className="stepny-st-label">Ученик</label>
          <select
            className="stepny-st-input"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.last_name} {s.first_name} ({s.grade || '—'})
              </option>
            ))}
          </select>
        </div>

        <div style={{ flex: 1, minWidth: 220 }}>
          <label className="stepny-st-label">Тема урока</label>
          <select
            className="stepny-st-input"
            value={topicId}
            onChange={(e) => setTopicId(e.target.value)}
          >
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                Тема {t.topic_number}. {t.title_ru}
              </option>
            ))}
          </select>
        </div>
      </div>

      {studentId && topicId && (
        <>
          <LessonNotes topicId={topicId} studentId={studentId} readOnly />

          <InteractiveDesk
            topicId={topicId}
            taskId={null}
            studentId={studentId}
            title="Главная доска ученика (вы можете дописывать)"
            initialPages={boardsMap['main']}
          />

          <div className="stepny-task-list" style={{ marginTop: 18 }}>
            {tasks.map((task, idx) => (
              <div key={task.id} className="stepny-task-card">
                <div className="stepny-task-card-top">
                  <span className="stepny-task-num">
                    {task.mode.toUpperCase()} / {task.block_type} • Задание #{idx + 1}
                  </span>
                  {task.answer_value && (
                    <span className="stepny-task-ans">Ответ: {task.answer_value}</span>
                  )}
                </div>
                <div className="stepny-task-body">
                  <MathRenderer text={task.question_ru} />
                </div>
                <InteractiveDesk
                  topicId={topicId}
                  taskId={task.id}
                  studentId={studentId}
                  title={`Доска ученика — Задание #${idx + 1}`}
                  initialPages={boardsMap[task.id]}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
