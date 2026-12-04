'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [topics, setTopics] = useState<TopicItem[]>([]);
  const [access, setAccess] = useState<AccessItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [isFullscreen, setIsFullscreen] = useState(false);

  // Состояния раскрытия аккордеонов (предметы, разделы, темы)
  const [openSubjects, setOpenSubjects] = useState<Record<string, boolean>>({});
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [openTopics, setOpenTopics] = useState<Record<string, boolean>>({});

  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [activeMode, setActiveMode] = useState<'with' | 'solo'>('with');
  const [soloBlock, setSoloBlock] = useState<'classwork' | 'solo_test'>('classwork');
  const [soloVariant, setSoloVariant] = useState<number>(1);

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [boardsMap, setBoardsMap] = useState<Record<string, Record<number, DeskStroke[]>>>({});
  const [studentAnswers, setStudentAnswers] = useState<Record<string, string>>({});

  const pickLang = (ru: string, kk: string, en: string) => {
    if (lang === 'kk' && kk) return kk;
    if (lang === 'en' && en) return en;
    return ru || kk || en;
  };

  // Приоритет: Математика всегда первая
  const sortedSubjects = useMemo(() => {
    return [...subjects].sort((a, b) => {
      const aMath = a.title_ru.toLowerCase().includes('матем') ? 0 : 1;
      const bMath = b.title_ru.toLowerCase().includes('матем') ? 0 : 1;
      return aMath - bMath;
    });
  }, [subjects]);

  const getTopicPermissions = useCallback(
    (topic: TopicItem) => {
      const sec = sections.find((s) => s.id === topic.section_id) || null;
      const perms = access.filter((a) => {
        if (a.topic_id && a.topic_id === topic.id) return true;
        if (a.section_id && a.section_id === topic.section_id) return true;
        if (a.subject_id && a.grade && sec) {
          return a.subject_id === sec.subject_id && a.grade === sec.grade;
        }
        if (a.subject_id && !a.grade && sec) {
          return a.subject_id === sec.subject_id;
        }
        if (a.grade && !a.subject_id && sec) {
          return a.grade === sec.grade;
        }
        return false;
      });
      return {
        canWith: perms.some((a) => a.allow_with),
        canSolo: perms.some((a) => a.allow_solo),
      };
    },
    [access, sections]
  );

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

        // Если предмет 1 — открываем его сразу; если 2+ — открываем первый (Математику)
        if (loadedSubjects.length > 0) {
          const sorted = [...loadedSubjects].sort((a, b) =>
            a.title_ru.toLowerCase().includes('матем') ? -1 : b.title_ru.toLowerCase().includes('матем') ? 1 : 0
          );
          setOpenSubjects({ [sorted[0].id]: true });
        }
        if (loadedSections.length > 0) {
          setOpenSections({ [loadedSections[0].id]: true });
        }
        if (loadedTopics.length > 0) {
          setOpenTopics({ [loadedTopics[0].id]: true });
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

  const selectedTopic = topics.find((t) => t.id === selectedTopicId) || null;

  const handleOpenTopicMode = (topicId: string, mode: 'with' | 'solo') => {
    setSelectedTopicId(topicId);
    setActiveMode(mode);
  };

  const renderWithBlock = (
    title: string,
    blockType: 'classwork' | 'test1' | 'test2' | 'homework'
  ) => {
    const blockTasks = tasks.filter((t) => t.mode === 'with' && t.block_type === blockType);
    if (blockTasks.length === 0) return null;

    return (
      <div style={{ marginTop: 36 }}>
        <h3
          style={{
            textAlign: 'center',
            fontSize: 22,
            fontWeight: 700,
            color: '#0f172a',
            margin: '0 0 18px',
          }}
        >
          {title}
        </h3>

        <div className="stepny-task-list">
          {blockTasks.map((task, idx) => (
            <div key={task.id} className="stepny-task-card">
              <div className="stepny-task-card-top">
                <span className="stepny-task-num">Задание #{idx + 1}</span>
              </div>

              {/* Увеличенный шрифт вопроса */}
              <div
                className="stepny-task-body"
                style={{ fontSize: 18, lineHeight: 1.55, marginBottom: 14 }}
              >
                <MathRenderer
                  text={pickLang(task.question_ru, task.question_kk, task.question_en)}
                />
              </div>

              {/* Чистая доска на 1 страницу без названия */}
              <InteractiveDesk
                topicId={selectedTopic!.id}
                taskId={task.id}
                initialPages={boardsMap[task.id]}
                maxPages={1}
                height={340}
              />

              {/* Ответ в конце */}
              <div style={{ maxWidth: 280, marginTop: 14 }}>
                <input
                  className="stepny-st-input"
                  placeholder="Ваш ответ..."
                  value={studentAnswers[task.id] || ''}
                  onChange={(e) =>
                    setStudentAnswers((prev) => ({ ...prev, [task.id]: e.target.value }))
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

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

  const soloTasks = tasks.filter((task) => {
    if (task.mode !== 'solo' || task.block_type !== soloBlock) return false;
    if (soloBlock === 'solo_test') return task.variant_number === soloVariant;
    return true;
  });

  return (
    <section className="stepny-lessons-wrap">
      {/* Шапка: только «Мои уроки» + кнопка полноэкранного режима */}
      <div className="stepny-lessons-head stepny-no-print">
        <h1 className="stepny-lessons-title">Мои уроки</h1>
        <button
          type="button"
          className="stepny-btn-outline"
          onClick={() => setIsFullscreen((v) => !v)}
        >
          {isFullscreen ? '☰ Показать меню' : '⛶ На весь экран'}
        </button>
      </div>

      <div
        className="stepny-lessons-layout"
        style={isFullscreen ? { gridTemplateColumns: '1fr' } : undefined}
      >
        {/* Левое меню: Предметы -> Разделы -> Темы -> With / Solo */}
        {!isFullscreen && (
          <aside className="stepny-tree-panel stepny-no-print">
            {sortedSubjects.map((sub) => {
              const subSections = sections.filter((s) => s.subject_id === sub.id);
              const isMulti = sortedSubjects.length >= 2;
              const isSubOpen = isMulti ? !!openSubjects[sub.id] : true;

              return (
                <div key={sub.id} style={{ marginBottom: 14 }}>
                  {/* Заголовок предмета */}
                  <button
                    type="button"
                    onClick={() =>
                      isMulti &&
                      setOpenSubjects((prev) => ({ ...prev, [sub.id]: !prev[sub.id] }))
                    }
                    style={{
                      width: '100%',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: 'none',
                      border: 'none',
                      padding: '6px 2px',
                      fontSize: 17,
                      fontWeight: 700,
                      color: '#0f172a',
                      cursor: isMulti ? 'pointer' : 'default',
                      textAlign: 'left',
                    }}
                  >
                    <span>{pickLang(sub.title_ru, sub.title_kk, sub.title_en)}</span>
                    {isMulti && <span style={{ fontSize: 12 }}>{isSubOpen ? '▼' : '▶'}</span>}
                  </button>

                  {isSubOpen &&
                    subSections.map((sec) => {
                      const secTopics = topics.filter((t) => t.section_id === sec.id);
                      const isSecOpen = !!openSections[sec.id];

                      return (
                        <div key={sec.id} className="stepny-section-box" style={{ marginTop: 8 }}>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSections((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))
                            }
                            style={{
                              width: '100%',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              cursor: 'pointer',
                              textAlign: 'left',
                            }}
                          >
                            <span className="stepny-section-name">
                              {sec.grade} кл. • Раздел {sec.section_number}.{' '}
                              {pickLang(sec.title_ru, sec.title_kk, sec.title_en)}
                            </span>
                            <span style={{ fontSize: 11, color: '#64748b' }}>
                              {isSecOpen ? '▼' : '▶'}
                            </span>
                          </button>

                          {isSecOpen && (
                            <div className="stepny-topics-list" style={{ marginTop: 8 }}>
                              {secTopics.map((top) => {
                                const isTopOpen = !!openTopics[top.id];
                                const { canWith, canSolo } = getTopicPermissions(top);

                                return (
                                  <div key={top.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    <button
                                      type="button"
                                      className={`stepny-topic-item ${selectedTopicId === top.id ? 'is-active' : ''}`}
                                      onClick={() =>
                                        setOpenTopics((prev) => ({
                                          ...prev,
                                          [top.id]: !prev[top.id],
                                        }))
                                      }
                                      style={{ justifyContent: 'space-between' }}
                                    >
                                      <span className="stepny-topic-label">
                                        {top.topic_number}.{' '}
                                        {pickLang(top.title_ru, top.title_kk, top.title_en)}
                                      </span>
                                      <span style={{ fontSize: 10 }}>{isTopOpen ? '▼' : '▶'}</span>
                                    </button>

                                    {isTopOpen && (
                                      <div style={{ display: 'flex', gap: 6, paddingLeft: 10, paddingBottom: 4 }}>
                                        {canWith && (
                                          <button
                                            type="button"
                                            className="stepny-tiny-btn"
                                            style={
                                              selectedTopicId === top.id && activeMode === 'with'
                                                ? { backgroundColor: '#171c2b', color: '#fff', borderColor: '#171c2b' }
                                                : undefined
                                            }
                                            onClick={() => handleOpenTopicMode(top.id, 'with')}
                                          >
                                            With
                                          </button>
                                        )}
                                        {canSolo && (
                                          <button
                                            type="button"
                                            className="stepny-tiny-btn"
                                            style={
                                              selectedTopicId === top.id && activeMode === 'solo'
                                                ? { backgroundColor: '#171c2b', color: '#fff', borderColor: '#171c2b' }
                                                : undefined
                                            }
                                            onClick={() => handleOpenTopicMode(top.id, 'solo')}
                                          >
                                            Solo
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              );
            })}
          </aside>
        )}

        {/* Рабочая область выбранной темы */}
        <div className="stepny-workspace">
          {selectedTopic && (
            <>
              <div className="stepny-topic-header">
                <h2 className="stepny-topic-title">
                  Тема {selectedTopic.topic_number}:{' '}
                  {pickLang(selectedTopic.title_ru, selectedTopic.title_kk, selectedTopic.title_en)}
                </h2>
              </div>

              {activeMode === 'with' ? (
                <>
                  {/* Главная доска (без заголовка, чистая клетка, до 5 стр.) */}
                  <InteractiveDesk
                    topicId={selectedTopic.id}
                    taskId={null}
                    initialPages={boardsMap['main']}
                    maxPages={5}
                    height={460}
                  />

                  {/* Последовательные блоки посередине */}
                  {renderWithBlock('Classwork', 'classwork')}
                  {renderWithBlock('Test #1', 'test1')}
                  {renderWithBlock('Test #2', 'test2')}
                  {renderWithBlock('Homework', 'homework')}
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

                  <div className="stepny-task-list">
                    {soloTasks.length === 0 ? (
                      <div className="stepny-empty-box" style={{ padding: 24 }}>
                        В этом разделе пока нет заданий
                      </div>
                    ) : (
                      soloTasks.map((task, idx) => (
                        <div key={task.id} className="stepny-task-card">
                          <div className="stepny-task-card-top">
                            <span className="stepny-task-num">Задание #{idx + 1}</span>
                          </div>
                          <div
                            className="stepny-task-body"
                            style={{ fontSize: 18, lineHeight: 1.55, marginBottom: 14 }}
                          >
                            <MathRenderer
                              text={pickLang(task.question_ru, task.question_kk, task.question_en)}
                            />
                          </div>
                          <InteractiveDesk
                            topicId={selectedTopic.id}
                            taskId={task.id}
                            initialPages={boardsMap[task.id]}
                            maxPages={1}
                            height={340}
                          />
                          <div style={{ maxWidth: 280, marginTop: 14 }}>
                            <input
                              className="stepny-st-input"
                              placeholder="Ваш ответ..."
                              value={studentAnswers[task.id] || ''}
                              onChange={(e) =>
                                setStudentAnswers((prev) => ({
                                  ...prev,
                                  [task.id]: e.target.value,
                                }))
                              }
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {/* В конце: Загрузить конспект */}
              <LessonNotes topicId={selectedTopic.id} />

              {/* И в самом конце: Скачать всю тему в PDF */}
              <div className="stepny-no-print" style={{ marginTop: 20, display: 'flex', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="stepny-btn-primary"
                  onClick={() => window.print()}
                >
                  Скачать всю тему в PDF
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
