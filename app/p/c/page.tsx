'use client';

import React, { useState, useEffect, useCallback } from 'react';
import '@/styles/stepny-tutor.css';
import '@/styles/stepny-lessons.css';
import '@/styles/stepny-desk.css';
import { useLanguage } from '@/context/LanguageContext';
import { MathRenderer } from '@/components/MathRenderer';
import { InteractiveDesk, type DeskStroke } from '@/components/InteractiveDesk';
import { LessonNotes } from '@/components/LessonNotes';

interface SubjectItem {
  id: string;
  title_ru: string;
  title_kk: string;
  title_en: string;
}

interface SectionItem {
  id: string;
  subject_id?: string | null;
  grade: number;
  section_number: number;
  title_ru: string;
  title_kk: string;
  title_en: string;
}

interface TopicItem {
  id: string;
  section_id: string;
  topic_number: number;
  title_ru: string;
  title_kk: string;
  title_en: string;
  solo_video_url: string;
}

interface TaskItem {
  id: string;
  topic_id: string;
  mode: 'with' | 'solo';
  block_type: 'classwork' | 'test1' | 'test2' | 'homework' | 'solo_test';
  variant_number: number;
  order_index: number;
  question_ru: string;
  question_kk: string;
  question_en: string;
}

interface AccessItem {
  subject_id?: string | null;
  grade: number | null;
  section_id: string | null;
  topic_id: string | null;
  allow_with: boolean;
  allow_solo: boolean;
}

interface BoardRow {
  task_id: string | null;
  board_index: number;
  strokes_json: DeskStroke[];
}

export default function StudentCoursesPage() {
  const { lang } = useLanguage();

  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [topics, setTopics] = useState<TopicItem[]>([]);
  const [access, setAccess] = useState<AccessItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [boardsMap, setBoardsMap] = useState<Record<string, Record<number, DeskStroke[]>>>({});

  const [activeMode, setActiveMode] = useState<'with' | 'solo'>('with');
  const [withBlock, setWithBlock] = useState<'main' | 'classwork' | 'test1' | 'test2' | 'homework'>('main');
  const [soloBlock, setSoloBlock] = useState<'classwork' | 'solo_test'>('classwork');
  const [soloVariant, setSoloVariant] = useState<number>(1);
  const [studentAnswers, setStudentAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('/api/student/lessons', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        const loadedSubjects: SubjectItem[] = data.subjects || [];
        const loadedSections: SectionItem[] = data.sections || [];
        const loadedTopics: TopicItem[] = data.topics || [];

        setSubjects(loadedSubjects);
        setSections(loadedSections);
        setTopics(loadedTopics);
        setAccess(data.access || []);

        if (loadedSubjects.length > 0) {
          const firstSubId = loadedSubjects[0].id;
          setSelectedSubjectId(firstSubId);
          const firstSecIds = new Set(
            loadedSections.filter((s) => s.subject_id === firstSubId).map((s) => s.id)
          );
          const firstTop = loadedTopics.find((t) => firstSecIds.has(t.section_id));
          if (firstTop) setSelectedTopicId(firstTop.id);
        } else if (loadedTopics.length > 0) {
          setSelectedTopicId(loadedTopics[0].id);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const loadTopicData = useCallback(async (topicId: string) => {
    const [taskRes, boardRes] = await Promise.all([
      fetch(`/api/student/lessons?topic_id=${topicId}`, { credentials: 'same-origin' }),
      fetch(`/api/lessons/boards?topic_id=${topicId}`, { credentials: 'same-origin' }),
    ]);

    if (taskRes.ok) {
      const tData = await taskRes.json();
      setTasks(tData.tasks || []);
    }

    if (boardRes.ok) {
      const bData = await boardRes.json();
      const map: Record<string, Record<number, DeskStroke[]>> = {};
      for (const row of (bData.boards || []) as BoardRow[]) {
        const key = row.task_id || 'main';
        if (!map[key]) map[key] = {};
        map[key][row.board_index] = Array.isArray(row.strokes_json) ? row.strokes_json : [];
      }
      setBoardsMap(map);
    }
  }, []);

  useEffect(() => {
    if (selectedTopicId) {
      loadTopicData(selectedTopicId);
    }
  }, [selectedTopicId, loadTopicData]);

  const handleSelectSubject = (subId: string) => {
    setSelectedSubjectId(subId);
    const secIds = new Set(sections.filter((s) => s.subject_id === subId).map((s) => s.id));
    const firstTopic = topics.find((t) => secIds.has(t.section_id));
    setSelectedTopicId(firstTopic ? firstTopic.id : null);
  };

  const pickLang = (ru: string, kk: string, en: string) => {
    if (lang === 'kk' && kk) return kk;
    if (lang === 'en' && en) return en;
    return ru || kk || en;
  };

  const visibleSections = selectedSubjectId
    ? sections.filter((s) => s.subject_id === selectedSubjectId)
    : sections;

  const selectedTopic = topics.find((t) => t.id === selectedTopicId) || null;
  const selectedSection = selectedTopic
    ? sections.find((s) => s.id === selectedTopic.section_id) || null
    : null;

  const topicPermissions = selectedTopic
    ? access.filter((a) => {
        if (a.topic_id && a.topic_id === selectedTopic.id) return true;
        if (a.section_id && a.section_id === selectedTopic.section_id) return true;
        if (a.subject_id && a.grade && selectedSection) {
          return a.subject_id === selectedSection.subject_id && a.grade === selectedSection.grade;
        }
        if (a.subject_id && !a.grade && selectedSection) {
          return a.subject_id === selectedSection.subject_id;
        }
        if (a.grade && !a.subject_id && selectedSection) {
          return a.grade === selectedSection.grade;
        }
        return false;
      })
    : [];

  const canWith = topicPermissions.some((a) => a.allow_with);
  const canSolo = topicPermissions.some((a) => a.allow_solo);

  useEffect(() => {
    if (activeMode === 'with' && !canWith && canSolo) setActiveMode('solo');
    if (activeMode === 'solo' && !canSolo && canWith) setActiveMode('with');
  }, [activeMode, canWith, canSolo]);

  const currentBlock = activeMode === 'with' ? withBlock : soloBlock;
  const visibleTasks = tasks.filter((task) => {
    if (task.mode !== activeMode) return false;
    if (currentBlock === 'main') return false;
    if (task.block_type !== currentBlock) return false;
    if (activeMode === 'solo' && soloBlock === 'solo_test') {
      return task.variant_number === soloVariant;
    }
    return true;
  });

  if (loading) {
    return (
      <section className="stepny-lessons-wrap">
        <div className="stepny-empty-box">Загрузка ваших уроков...</div>
      </section>
    );
  }

  if (topics.length === 0) {
    return (
      <section className="stepny-lessons-wrap">
        <div className="stepny-empty-box">
          У вас пока нет открытых уроков. Попросите тьютора открыть доступ к вашему предмету или теме.
        </div>
      </section>
    );
  }

  return (
    <section className="stepny-lessons-wrap">
      <div className="stepny-lessons-head stepny-no-print">
        <div>
          <h1 className="stepny-lessons-title">Мои уроки</h1>
          <p className="stepny-lessons-sub">
            Доступные предметы, интерактивная доска и ваши конспекты
          </p>
        </div>

        <button
          type="button"
          className="stepny-btn-primary"
          onClick={() => window.print()}
        >
          Скачать весь урок (PDF)
        </button>
      </div>

      {/* Полоса открытых предметов */}
      {subjects.length > 0 && (
        <div className="stepny-grades-bar stepny-no-print">
          {subjects.map((sub) => (
            <button
              key={sub.id}
              type="button"
              className={`stepny-grade-pill ${selectedSubjectId === sub.id ? 'is-active' : ''}`}
              onClick={() => handleSelectSubject(sub.id)}
            >
              {pickLang(sub.title_ru, sub.title_kk, sub.title_en)}
            </button>
          ))}
        </div>
      )}

      <div className="stepny-lessons-layout">
        {/* Левое меню разделов и тем */}
        <aside className="stepny-tree-panel stepny-no-print">
          <h2 className="stepny-tree-title" style={{ marginBottom: 12 }}>
            Открытые темы
          </h2>
          {visibleSections.map((sec) => {
            const secTopics = topics.filter((t) => t.section_id === sec.id);
            return (
              <div key={sec.id} className="stepny-section-box">
                <div className="stepny-section-name">
                  {sec.grade} кл. • Раздел {sec.section_number}.{' '}
                  {pickLang(sec.title_ru, sec.title_kk, sec.title_en)}
                </div>
                <div className="stepny-topics-list">
                  {secTopics.map((top) => (
                    <button
                      key={top.id}
                      type="button"
                      className={`stepny-topic-item ${selectedTopicId === top.id ? 'is-active' : ''}`}
                      onClick={() => setSelectedTopicId(top.id)}
                    >
                      <span className="stepny-topic-label">
                        {top.topic_number}. {pickLang(top.title_ru, top.title_kk, top.title_en)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </aside>

        {/* Рабочая область урока */}
        <div className="stepny-workspace">
          {selectedTopic && (
            <>
              <div className="stepny-topic-header">
                <div>
                  <h2 className="stepny-topic-title">
                    Тема {selectedTopic.topic_number}:{' '}
                    {pickLang(selectedTopic.title_ru, selectedTopic.title_kk, selectedTopic.title_en)}
                  </h2>
                </div>
              </div>

              <LessonNotes topicId={selectedTopic.id} />

              <div className="stepny-mode-tabs stepny-no-print">
                {canWith && (
                  <button
                    type="button"
                    className={`stepny-mode-tab ${activeMode === 'with' ? 'is-active' : ''}`}
                    onClick={() => setActiveMode('with')}
                  >
                    With (с тьютором)
                  </button>
                )}
                {canSolo && (
                  <button
                    type="button"
                    className={`stepny-mode-tab ${activeMode === 'solo' ? 'is-active' : ''}`}
                    onClick={() => setActiveMode('solo')}
                  >
                    Solo (самостоятельно)
                  </button>
                )}
              </div>

              {activeMode === 'with' ? (
                <>
                  <div className="stepny-subtabs stepny-no-print">
                    <button
                      type="button"
                      className={`stepny-subtab ${withBlock === 'main' ? 'is-active' : ''}`}
                      onClick={() => setWithBlock('main')}
                    >
                      Главная доска
                    </button>
                    <button
                      type="button"
                      className={`stepny-subtab ${withBlock === 'classwork' ? 'is-active' : ''}`}
                      onClick={() => setWithBlock('classwork')}
                    >
                      Classwork
                    </button>
                    <button
                      type="button"
                      className={`stepny-subtab ${withBlock === 'test1' ? 'is-active' : ''}`}
                      onClick={() => setWithBlock('test1')}
                    >
                      Test 1
                    </button>
                    <button
                      type="button"
                      className={`stepny-subtab ${withBlock === 'test2' ? 'is-active' : ''}`}
                      onClick={() => setWithBlock('test2')}
                    >
                      Test 2
                    </button>
                    <button
                      type="button"
                      className={`stepny-subtab ${withBlock === 'homework' ? 'is-active' : ''}`}
                      onClick={() => setWithBlock('homework')}
                    >
                      Homework
                    </button>
                  </div>

                  {withBlock === 'main' && (
                    <InteractiveDesk
                      topicId={selectedTopic.id}
                      taskId={null}
                      title="Главная доска объяснения темы"
                      initialPages={boardsMap['main']}
                    />
                  )}
                </>
              ) : (
                <>
                  {selectedTopic.solo_video_url && (
                    <div className="stepny-info-banner">
                      Видеоурок по теме:{' '}
                      <a
                        href={selectedTopic.solo_video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#171c2b', fontWeight: 700 }}
                      >
                        Открыть видео →
                      </a>
                    </div>
                  )}

                  <div className="stepny-subtabs stepny-no-print">
                    <button
                      type="button"
                      className={`stepny-subtab ${soloBlock === 'classwork' ? 'is-active' : ''}`}
                      onClick={() => setSoloBlock('classwork')}
                    >
                      Solo Classwork
                    </button>
                    <button
                      type="button"
                      className={`stepny-subtab ${soloBlock === 'solo_test' ? 'is-active' : ''}`}
                      onClick={() => setSoloBlock('solo_test')}
                    >
                      Solo Тесты
                    </button>
                  </div>

                  {soloBlock === 'solo_test' && (
                    <div className="stepny-variant-bar stepny-no-print">
                      <label className="stepny-st-label">Вариант теста:</label>
                      <select
                        className="stepny-st-input"
                        style={{ width: 150 }}
                        value={soloVariant}
                        onChange={(e) => setSoloVariant(Number(e.target.value))}
                      >
                        {Array.from({ length: 30 }, (_, i) => i + 1).map((v) => (
                          <option key={v} value={v}>
                            Вариант #{v}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}

              {currentBlock !== 'main' && (
                <div className="stepny-task-list">
                  {visibleTasks.length === 0 ? (
                    <div className="stepny-empty-box" style={{ padding: 24 }}>
                      В этом разделе пока нет заданий
                    </div>
                  ) : (
                    visibleTasks.map((task, idx) => (
                      <div key={task.id} className="stepny-task-card">
                        <div className="stepny-task-card-top">
                          <span className="stepny-task-num">Задание #{idx + 1}</span>
                        </div>
                        <div className="stepny-task-body">
                          <MathRenderer
                            text={pickLang(task.question_ru, task.question_kk, task.question_en)}
                          />
                        </div>

                        <div style={{ maxWidth: 260, marginBottom: 10 }}>
                          <input
                            className="stepny-st-input"
                            placeholder="Ваш ответ..."
                            value={studentAnswers[task.id] || ''}
                            onChange={(e) =>
                              setStudentAnswers((prev) => ({ ...prev, [task.id]: e.target.value }))
                            }
                          />
                        </div>

                        <InteractiveDesk
                          topicId={selectedTopic.id}
                          taskId={task.id}
                          title={`Доска задания #${idx + 1}`}
                          initialPages={boardsMap[task.id]}
                        />
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
