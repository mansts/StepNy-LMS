'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import '@/styles/stepny-tutor.css';
import '@/styles/stepny-students.css';
import '@/styles/stepny-lessons.css';
import { MathRenderer, MATH_TOOLBAR_BUTTONS } from '@/components/MathRenderer';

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
  answer_value: string;
}

interface AccessItem {
  id: string;
  student_id: string;
  subject_id?: string | null;
  grade: number | null;
  section_id: string | null;
  topic_id: string | null;
  allow_with: boolean;
  allow_solo: boolean;
}

interface StudentShort {
  id: string;
  first_name: string;
  last_name: string;
  grade: string;
  login: string;
}

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export default function TutorLessonsPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedGrade, setSelectedGrade] = useState<number>(7);
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [topics, setTopics] = useState<TopicItem[]>([]);
  const [accessList, setAccessList] = useState<AccessItem[]>([]);
  const [students, setStudents] = useState<StudentShort[]>([]);
  const [treeSearch, setTreeSearch] = useState('');
  const [loadingTree, setLoadingTree] = useState(true);

  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  // Режим и вкладки внутри темы
  const [activeMode, setActiveMode] = useState<'with' | 'solo'>('with');
  const [withBlock, setWithBlock] = useState<'classwork' | 'test1' | 'test2' | 'homework'>('classwork');
  const [soloBlock, setSoloBlock] = useState<'classwork' | 'solo_test'>('classwork');
  const [soloVariant, setSoloVariant] = useState<number>(1);

  // Редактор задания
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [qRu, setQRu] = useState('');
  const [qKk, setQKk] = useState('');
  const [qEn, setQEn] = useState('');
  const [ansVal, setAnsVal] = useState('');
  const [translating, setTranslating] = useState(false);
  const [savingTask, setSavingTask] = useState(false);
  const questionInputRef = useRef<HTMLTextAreaElement | null>(null);

  // Модалка предмета
  const [subModal, setSubModal] = useState(false);
  const [editSubId, setEditSubId] = useState<string | null>(null);
  const [subForm, setSubForm] = useState({ title_ru: '', title_kk: '', title_en: '' });

  // Модалка раздела
  const [secModal, setSecModal] = useState(false);
  const [editSecId, setEditSecId] = useState<string | null>(null);
  const [secForm, setSecForm] = useState({ section_number: 1, title_ru: '', title_kk: '', title_en: '' });

  // Модалка темы
  const [topModal, setTopModal] = useState(false);
  const [editTopId, setEditTopId] = useState<string | null>(null);
  const [topSectionId, setTopSectionId] = useState<string>('');
  const [topForm, setTopForm] = useState({
    topic_number: 1,
    title_ru: '',
    title_kk: '',
    title_en: '',
    solo_video_url: '',
  });

  // Модалка доступа учеников
  const [accessModal, setAccessModal] = useState(false);
  const [accStudentId, setAccStudentId] = useState('');
  const [accScope, setAccScope] = useState<'subject' | 'grade' | 'section' | 'topic'>('grade');
  const [accSectionId, setAccSectionId] = useState('');
  const [accTopicId, setAccTopicId] = useState('');
  const [accWith, setAccWith] = useState(true);
  const [accSolo, setAccSolo] = useState(true);

  const [statusMsg, setStatusMsg] = useState('');

  const loadStructure = useCallback(async () => {
    setLoadingTree(true);
    try {
      const qs = new URLSearchParams({ grade: String(selectedGrade) });
      if (selectedSubjectId) qs.set('subject_id', selectedSubjectId);

      const [lessRes, stRes] = await Promise.all([
        fetch(`/api/lessons?${qs.toString()}`, { credentials: 'same-origin' }),
        fetch('/api/students', { credentials: 'same-origin' }),
      ]);

      if (lessRes.ok) {
        const data = await lessRes.json();
        const loadedSubjects: SubjectItem[] = data.subjects || [];
        setSubjects(loadedSubjects);
        setSections(data.sections || []);
        setTopics(data.topics || []);
        setAccessList(data.access || []);

        if (!selectedSubjectId && loadedSubjects.length > 0) {
          setSelectedSubjectId(loadedSubjects[0].id);
        }
      }
      if (stRes.ok) {
        const stData = await stRes.json();
        setStudents(stData.students || []);
      }
    } finally {
      setLoadingTree(false);
    }
  }, [selectedGrade, selectedSubjectId]);

  useEffect(() => {
    setSelectedTopicId(null);
    loadStructure();
  }, [loadStructure]);

  const loadTasks = useCallback(async (topicId: string) => {
    setLoadingTasks(true);
    try {
      const res = await fetch(`/api/lessons?topic_id=${topicId}`, { credentials: 'same-origin' });
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks || []);
      }
    } finally {
      setLoadingTasks(false);
    }
  }, []);

  useEffect(() => {
    if (selectedTopicId) {
      loadTasks(selectedTopicId);
    } else {
      setTasks([]);
    }
  }, [selectedTopicId, loadTasks]);

  const currentSubject = subjects.find((s) => s.id === selectedSubjectId) || null;
  const visibleSections = selectedSubjectId
    ? sections.filter((s) => s.subject_id === selectedSubjectId)
    : sections;

  const selectedTopic = topics.find((t) => t.id === selectedTopicId) || null;
  const currentBlockType = activeMode === 'with' ? withBlock : soloBlock;

  const visibleTasks = tasks.filter((task) => {
    if (task.mode !== activeMode) return false;
    if (task.block_type !== currentBlockType) return false;
    if (activeMode === 'solo' && soloBlock === 'solo_test') {
      return task.variant_number === soloVariant;
    }
    return true;
  });

  const countByBlock = (mode: 'with' | 'solo', block: TaskItem['block_type']) =>
    tasks.filter((t) => t.mode === mode && t.block_type === block).length;

  // Вставка математического символа
  const insertMathSnippet = (snippet: string) => {
    const el = questionInputRef.current;
    if (!el) {
      setQRu((prev) => prev + snippet);
      return;
    }
    const start = el.selectionStart ?? qRu.length;
    const end = el.selectionEnd ?? qRu.length;
    const next = qRu.slice(0, start) + snippet + qRu.slice(end);
    setQRu(next);
    setTimeout(() => {
      el.focus();
      const bracePos = snippet.indexOf('{}');
      const pos = bracePos >= 0 ? start + bracePos + 1 : start + snippet.length;
      el.setSelectionRange(pos, pos);
    }, 0);
  };

  // Автоперевод RU / KZ / EN
  const handleAutoTranslate = async () => {
    const from: 'ru' | 'kk' | 'en' = qRu.trim() ? 'ru' : qKk.trim() ? 'kk' : 'en';
    const sourceText = from === 'ru' ? qRu : from === 'kk' ? qKk : qEn;
    if (!sourceText.trim()) return;

    setTranslating(true);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sourceText, from }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.ru) setQRu(data.ru);
        if (data.kk) setQKk(data.kk);
        if (data.en) setQEn(data.en);
      }
    } finally {
      setTranslating(false);
    }
  };

  // Сохранение / обновление задания
  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopicId || (!qRu.trim() && !qKk.trim() && !qEn.trim())) return;

    setSavingTask(true);
    try {
      const payload = editingTaskId
        ? {
            entity: 'task',
            id: editingTaskId,
            question_ru: qRu.trim(),
            question_kk: qKk.trim(),
            question_en: qEn.trim(),
            answer_value: ansVal.trim(),
          }
        : {
            entity: 'task',
            topic_id: selectedTopicId,
            mode: activeMode,
            block_type: currentBlockType,
            variant_number: activeMode === 'solo' && soloBlock === 'solo_test' ? soloVariant : 1,
            order_index: visibleTasks.length + 1,
            question_ru: qRu.trim(),
            question_kk: qKk.trim(),
            question_en: qEn.trim(),
            answer_value: ansVal.trim(),
          };

      const res = await fetch('/api/lessons', {
        method: editingTaskId ? 'PATCH' : 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setEditingTaskId(null);
        setQRu('');
        setQKk('');
        setQEn('');
        setAnsVal('');
        await loadTasks(selectedTopicId);
      }
    } finally {
      setSavingTask(false);
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm('Удалить это задание?')) return;
    const res = await fetch(`/api/lessons?entity=task&id=${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok && selectedTopicId) {
      await loadTasks(selectedTopicId);
    }
  };

  // CRUD Предмета
  const openAddSubject = () => {
    setEditSubId(null);
    setSubForm({ title_ru: '', title_kk: '', title_en: '' });
    setSubModal(true);
  };

  const openEditSubject = (sub: SubjectItem) => {
    setEditSubId(sub.id);
    setSubForm({ title_ru: sub.title_ru, title_kk: sub.title_kk, title_en: sub.title_en });
    setSubModal(true);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/lessons', {
      method: editSubId ? 'PATCH' : 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        editSubId
          ? { entity: 'subject', id: editSubId, ...subForm }
          : { entity: 'subject', ...subForm }
      ),
    });
    if (res.ok) {
      const data = await res.json();
      setSubModal(false);
      if (!editSubId && data.subject?.id) {
        setSelectedSubjectId(data.subject.id);
      } else {
        await loadStructure();
      }
    }
  };

  const handleDeleteSubject = async (id: string) => {
    if (!window.confirm('Удалить этот предмет вместе со всеми его разделами и темами?')) return;
    const res = await fetch(`/api/lessons?entity=subject&id=${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) {
      if (selectedSubjectId === id) {
        const rest = subjects.filter((s) => s.id !== id);
        setSelectedSubjectId(rest[0]?.id || '');
      } else {
        await loadStructure();
      }
    }
  };

  // CRUD Раздела
  const openAddSection = () => {
    if (!selectedSubjectId) {
      openAddSubject();
      return;
    }
    setEditSecId(null);
    setSecForm({
      section_number: visibleSections.length + 1,
      title_ru: '',
      title_kk: '',
      title_en: '',
    });
    setSecModal(true);
  };

  const openEditSection = (sec: SectionItem) => {
    setEditSecId(sec.id);
    setSecForm({
      section_number: sec.section_number,
      title_ru: sec.title_ru,
      title_kk: sec.title_kk,
      title_en: sec.title_en,
    });
    setSecModal(true);
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/lessons', {
      method: editSecId ? 'PATCH' : 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        editSecId
          ? { entity: 'section', id: editSecId, ...secForm }
          : { entity: 'section', subject_id: selectedSubjectId, grade: selectedGrade, ...secForm }
      ),
    });
    if (res.ok) {
      setSecModal(false);
      await loadStructure();
    }
  };

  const handleDeleteSection = async (id: string) => {
    if (!window.confirm('Удалить раздел вместе со всеми его темами и заданиями?')) return;
    const res = await fetch(`/api/lessons?entity=section&id=${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) {
      if (selectedTopic?.section_id === id) setSelectedTopicId(null);
      await loadStructure();
    }
  };

  // CRUD Темы
  const openAddTopic = (sectionId: string) => {
    const count = topics.filter((t) => t.section_id === sectionId).length;
    setEditTopId(null);
    setTopSectionId(sectionId);
    setTopForm({
      topic_number: count + 1,
      title_ru: '',
      title_kk: '',
      title_en: '',
      solo_video_url: '',
    });
    setTopModal(true);
  };

  const openEditTopic = (top: TopicItem) => {
    setEditTopId(top.id);
    setTopSectionId(top.section_id);
    setTopForm({
      topic_number: top.topic_number,
      title_ru: top.title_ru,
      title_kk: top.title_kk,
      title_en: top.title_en,
      solo_video_url: top.solo_video_url || '',
    });
    setTopModal(true);
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/lessons', {
      method: editTopId ? 'PATCH' : 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        editTopId
          ? { entity: 'topic', id: editTopId, ...topForm }
          : { entity: 'topic', section_id: topSectionId, ...topForm }
      ),
    });
    if (res.ok) {
      setTopModal(false);
      await loadStructure();
    }
  };

  const handleDeleteTopic = async (id: string) => {
    if (!window.confirm('Удалить эту тему и все её задания?')) return;
    const res = await fetch(`/api/lessons?entity=topic&id=${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) {
      if (selectedTopicId === id) setSelectedTopicId(null);
      await loadStructure();
    }
  };

  // Выдача доступа ученику
  const handleGrantAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accStudentId) return;

    const payload = {
      entity: 'access',
      student_id: accStudentId,
      subject_id: accScope === 'subject' || accScope === 'grade' ? selectedSubjectId || null : null,
      grade: accScope === 'grade' ? selectedGrade : null,
      section_id: accScope === 'section' ? accSectionId || null : null,
      topic_id: accScope === 'topic' ? accTopicId || null : null,
      allow_with: accWith,
      allow_solo: accSolo,
    };

    const res = await fetch('/api/lessons', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      setStatusMsg('Доступ выдан');
      setTimeout(() => setStatusMsg(''), 2000);
      await loadStructure();
    }
  };

  const handleRevokeAccess = async (id: string) => {
    const res = await fetch(`/api/lessons?entity=access&id=${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) {
      await loadStructure();
    }
  };

  const filteredSections = visibleSections.filter((sec) => {
    const q = treeSearch.trim().toLowerCase();
    if (!q) return true;
    if (sec.title_ru.toLowerCase().includes(q)) return true;
    return topics.some(
      (t) => t.section_id === sec.id && t.title_ru.toLowerCase().includes(q)
    );
  });

  const visibleSectionIds = new Set(visibleSections.map((s) => s.id));
  const currentGradeTopics = topics.filter((t) => visibleSectionIds.has(t.section_id));
  const studentAccessItems = accessList.filter((a) => a.student_id === accStudentId);

  return (
    <section className="stepny-lessons-wrap">
      <Link href="/t" className="stepny-back-link">
        ← В панель тьютора
      </Link>

      <div className="stepny-lessons-head">
        <div>
          <h1 className="stepny-lessons-title">Уроки</h1>
          <p className="stepny-lessons-sub">
            Предметы, классы 1–12, разделы, темы, режимы With / Solo и доступ учеников
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href="/t/lessons/review" className="stepny-btn-outline" style={{ textDecoration: 'none' }}>
            Доски учеников
          </Link>
          <button
            type="button"
            className="stepny-btn-outline"
            onClick={() => {
              if (!accStudentId && students.length > 0) setAccStudentId(students[0].id);
              setAccessModal(true);
            }}
          >
            Доступ ({accessList.length})
          </button>
          <button type="button" className="stepny-btn-primary" onClick={openAddSection}>
            + Раздел ({selectedGrade} кл.)
          </button>
        </div>
      </div>

      {/* Выбор предмета + добавление новых предметов */}
      <div className="stepny-grades-bar" style={{ alignItems: 'center', marginBottom: 12 }}>
        {subjects.map((sub) => (
          <div key={sub.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
            <button
              type="button"
              className={`stepny-grade-pill ${selectedSubjectId === sub.id ? 'is-active' : ''}`}
              onClick={() => setSelectedSubjectId(sub.id)}
            >
              {sub.title_ru}
            </button>
            {selectedSubjectId === sub.id && (
              <>
                <button
                  type="button"
                  className="stepny-tiny-btn"
                  title="Изменить предмет"
                  onClick={() => openEditSubject(sub)}
                >
                  ✎
                </button>
                {subjects.length > 1 && (
                  <button
                    type="button"
                    className="stepny-tiny-btn is-danger"
                    title="Удалить предмет"
                    onClick={() => handleDeleteSubject(sub.id)}
                  >
                    ×
                  </button>
                )}
              </>
            )}
          </div>
        ))}
        <button type="button" className="stepny-grade-pill" onClick={openAddSubject}>
          + Добавить предмет
        </button>
      </div>

      {/* Выбор класса 1–12 */}
      <div className="stepny-grades-bar">
        {GRADES.map((g) => (
          <button
            key={g}
            type="button"
            className={`stepny-grade-pill ${selectedGrade === g ? 'is-active' : ''}`}
            onClick={() => setSelectedGrade(g)}
          >
            {g} класс
          </button>
        ))}
      </div>

      <div className="stepny-lessons-layout">
        {/* Левая колонка: дерево разделов и тем */}
        <aside className="stepny-tree-panel">
          <div className="stepny-tree-head">
            <h2 className="stepny-tree-title">
              {currentSubject ? `${currentSubject.title_ru} • ` : ''}
              {selectedGrade} кл.
            </h2>
            <button type="button" className="stepny-tiny-btn" onClick={openAddSection}>
              + Раздел
            </button>
          </div>

          <input
            type="search"
            className="stepny-tree-search"
            placeholder="Поиск раздела или темы..."
            value={treeSearch}
            onChange={(e) => setTreeSearch(e.target.value)}
          />

          {loadingTree ? (
            <div className="stepny-empty-box" style={{ padding: 24 }}>Загрузка...</div>
          ) : filteredSections.length === 0 ? (
            <div className="stepny-empty-box" style={{ padding: 24 }}>
              В предмете «{currentSubject?.title_ru || '—'}» ({selectedGrade} класс) пока нет разделов
            </div>
          ) : (
            filteredSections.map((sec) => {
              const secTopics = topics.filter((t) => t.section_id === sec.id);
              return (
                <div key={sec.id} className="stepny-section-box">
                  <div className="stepny-section-row">
                    <div className="stepny-section-name">
                      Раздел {sec.section_number}. {sec.title_ru}
                    </div>
                    <div className="stepny-icon-actions">
                      <button
                        type="button"
                        className="stepny-tiny-btn"
                        title="Добавить тему"
                        onClick={() => openAddTopic(sec.id)}
                      >
                        + Тема
                      </button>
                      <button
                        type="button"
                        className="stepny-tiny-btn"
                        title="Изменить раздел"
                        onClick={() => openEditSection(sec)}
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        className="stepny-tiny-btn is-danger"
                        title="Удалить раздел"
                        onClick={() => handleDeleteSection(sec.id)}
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  <div className="stepny-topics-list">
                    {secTopics.length === 0 ? (
                      <div style={{ fontSize: 12.5, color: '#94a3b8', padding: '4px 2px' }}>
                        Тем пока нет
                      </div>
                    ) : (
                      secTopics.map((top) => (
                        <div
                          key={top.id}
                          className={`stepny-topic-item ${selectedTopicId === top.id ? 'is-active' : ''}`}
                          onClick={() => setSelectedTopicId(top.id)}
                          role="button"
                          tabIndex={0}
                        >
                          <span className="stepny-topic-label">
                            {top.topic_number}. {top.title_ru}
                          </span>
                          <div
                            className="stepny-icon-actions"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              className="stepny-tiny-btn"
                              onClick={() => openEditTopic(top)}
                            >
                              ✎
                            </button>
                            <button
                              type="button"
                              className="stepny-tiny-btn is-danger"
                              onClick={() => handleDeleteTopic(top.id)}
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })
          )}
        </aside>

        {/* Правая колонка: рабочая область выбранной темы */}
        <div className="stepny-workspace">
          {!selectedTopic ? (
            <div className="stepny-empty-box">
              Выберите тему слева (или создайте предмет, раздел и тему), чтобы наполнить задания для{' '}
              <strong>With</strong> и <strong>Solo</strong>.
            </div>
          ) : (
            <>
              <div className="stepny-topic-header">
                <div>
                  <h2 className="stepny-topic-title">
                    Тема {selectedTopic.topic_number}: {selectedTopic.title_ru}
                  </h2>
                  <div style={{ fontSize: 13, color: '#64748b' }}>
                    {currentSubject?.title_ru} • {selectedGrade} класс • Режимы With и Solo
                  </div>
                </div>
                <button
                  type="button"
                  className="stepny-sm-btn"
                  onClick={() => openEditTopic(selectedTopic)}
                >
                  Настройки темы / Видео Solo
                </button>
              </div>

              <div className="stepny-mode-tabs">
                <button
                  type="button"
                  className={`stepny-mode-tab ${activeMode === 'with' ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveMode('with');
                    setEditingTaskId(null);
                  }}
                >
                  With (с тьютором)
                </button>
                <button
                  type="button"
                  className={`stepny-mode-tab ${activeMode === 'solo' ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveMode('solo');
                    setEditingTaskId(null);
                  }}
                >
                  Solo (самостоятельно)
                </button>
              </div>

              {activeMode === 'with' ? (
                <>
                  <div className="stepny-info-banner">
                    <strong>Структура With:</strong> Главная доска → Classwork (15) → Test 1 (20) →
                    Test 2 (20) → Homework (15). Под каждым заданием работает Interactive Desk (до 3 страниц).
                  </div>
                  <div className="stepny-subtabs">
                    <button
                      type="button"
                      className={`stepny-subtab ${withBlock === 'classwork' ? 'is-active' : ''}`}
                      onClick={() => setWithBlock('classwork')}
                    >
                      Classwork ({countByBlock('with', 'classwork')}/15)
                    </button>
                    <button
                      type="button"
                      className={`stepny-subtab ${withBlock === 'test1' ? 'is-active' : ''}`}
                      onClick={() => setWithBlock('test1')}
                    >
                      Test 1 ({countByBlock('with', 'test1')}/20)
                    </button>
                    <button
                      type="button"
                      className={`stepny-subtab ${withBlock === 'test2' ? 'is-active' : ''}`}
                      onClick={() => setWithBlock('test2')}
                    >
                      Test 2 ({countByBlock('with', 'test2')}/20)
                    </button>
                    <button
                      type="button"
                      className={`stepny-subtab ${withBlock === 'homework' ? 'is-active' : ''}`}
                      onClick={() => setWithBlock('homework')}
                    >
                      Homework ({countByBlock('with', 'homework')}/15)
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="stepny-info-banner">
                    <strong>Структура Solo:</strong> Видеоурок (
                    {selectedTopic.solo_video_url ? 'ссылка указана' : 'ссылка не добавлена'}) →
                    отдельный Classwork → Тесты (1–30 вариантов).
                  </div>
                  <div className="stepny-subtabs">
                    <button
                      type="button"
                      className={`stepny-subtab ${soloBlock === 'classwork' ? 'is-active' : ''}`}
                      onClick={() => setSoloBlock('classwork')}
                    >
                      Solo Classwork ({countByBlock('solo', 'classwork')})
                    </button>
                    <button
                      type="button"
                      className={`stepny-subtab ${soloBlock === 'solo_test' ? 'is-active' : ''}`}
                      onClick={() => setSoloBlock('solo_test')}
                    >
                      Solo Тесты (всего: {countByBlock('solo', 'solo_test')})
                    </button>
                  </div>

                  {soloBlock === 'solo_test' && (
                    <div className="stepny-variant-bar">
                      <label className="stepny-st-label">Вариант теста (1–30):</label>
                      <select
                        className="stepny-st-input"
                        style={{ width: 150 }}
                        value={soloVariant}
                        onChange={(e) => setSoloVariant(Number(e.target.value))}
                      >
                        {Array.from({ length: 30 }, (_, idx) => idx + 1).map((v) => (
                          <option key={v} value={v}>
                            Вариант #{v}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}

              {/* Редактор задания */}
              <form className="stepny-task-editor" onSubmit={handleSaveTask}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 8,
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <strong style={{ fontSize: 14, color: '#0f172a' }}>
                    {editingTaskId ? 'Редактирование задания' : 'Добавить задание'}
                  </strong>
                  <button
                    type="button"
                    className="stepny-sm-btn"
                    onClick={handleAutoTranslate}
                    disabled={translating}
                  >
                    {translating ? 'Перевод...' : 'Автоперевод RU / KZ / EN'}
                  </button>
                </div>

                <div className="stepny-math-toolbar">
                  {MATH_TOOLBAR_BUTTONS.map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      className="stepny-math-btn"
                      title={btn.title}
                      onClick={() => insertMathSnippet(btn.insert)}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                <textarea
                  ref={questionInputRef}
                  className="stepny-textarea"
                  placeholder="Например: Вычислите \sqrt{16} + 2^{3} - \frac{10}{2}"
                  value={qRu}
                  onChange={(e) => setQRu(e.target.value)}
                />

                {qRu.trim() && (
                  <div className="stepny-math-preview">
                    <div style={{ fontSize: 11.5, color: '#64748b', marginBottom: 4 }}>
                      Предпросмотр формулы:
                    </div>
                    <MathRenderer text={qRu} />
                  </div>
                )}

                <div className="stepny-lang-grid">
                  <div>
                    <label className="stepny-st-label">Казахский (KZ)</label>
                    <input
                      className="stepny-st-input"
                      placeholder="Заполнится автопереводом или вручную"
                      value={qKk}
                      onChange={(e) => setQKk(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="stepny-st-label">Английский (EN)</label>
                    <input
                      className="stepny-st-input"
                      placeholder="Заполнится автопереводом или вручную"
                      value={qEn}
                      onChange={(e) => setQEn(e.target.value)}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: 10,
                    marginTop: 12,
                    alignItems: 'flex-end',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <label className="stepny-st-label">Правильный ответ</label>
                    <input
                      className="stepny-st-input"
                      placeholder="Например: 7 или -3.5"
                      value={ansVal}
                      onChange={(e) => setAnsVal(e.target.value)}
                    />
                  </div>

                  {editingTaskId && (
                    <button
                      type="button"
                      className="stepny-btn-outline"
                      onClick={() => {
                        setEditingTaskId(null);
                        setQRu('');
                        setQKk('');
                        setQEn('');
                        setAnsVal('');
                      }}
                    >
                      Отмена
                    </button>
                  )}

                  <button type="submit" className="stepny-btn-primary" disabled={savingTask}>
                    {savingTask ? 'Сохранение...' : editingTaskId ? 'Обновить' : '+ Добавить задание'}
                  </button>
                </div>
              </form>

              {/* Список заданий */}
              {loadingTasks ? (
                <div className="stepny-empty-box" style={{ padding: 24 }}>Загрузка заданий...</div>
              ) : visibleTasks.length === 0 ? (
                <div className="stepny-empty-box" style={{ padding: 24 }}>
                  В этом блоке пока нет заданий. Добавьте первое задание выше.
                </div>
              ) : (
                <div className="stepny-task-list">
                  {visibleTasks.map((task, idx) => (
                    <div key={task.id} className="stepny-task-card">
                      <div className="stepny-task-card-top">
                        <span className="stepny-task-num">Задание #{idx + 1}</span>
                        <div className="stepny-icon-actions">
                          <button
                            type="button"
                            className="stepny-tiny-btn"
                            onClick={() => {
                              setEditingTaskId(task.id);
                              setQRu(task.question_ru);
                              setQKk(task.question_kk);
                              setQEn(task.question_en);
                              setAnsVal(task.answer_value);
                            }}
                          >
                            Изменить
                          </button>
                          <button
                            type="button"
                            className="stepny-tiny-btn is-danger"
                            onClick={() => handleDeleteTask(task.id)}
                          >
                            Удалить
                          </button>
                        </div>
                      </div>

                      <div className="stepny-task-body">
                        <MathRenderer text={task.question_ru || task.question_kk || task.question_en} />
                      </div>

                      {(task.question_kk || task.question_en) && (
                        <div className="stepny-task-langs">
                          {task.question_kk && <span>KZ: {task.question_kk}</span>}
                          {task.question_en && <span>EN: {task.question_en}</span>}
                        </div>
                      )}

                      {task.answer_value && (
                        <span className="stepny-task-ans">Ответ: {task.answer_value}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Модальное окно: Предмет */}
      {subModal && (
        <div className="stepny-st-backdrop" onClick={() => setSubModal(false)}>
          <div className="stepny-st-modal" onClick={(e) => e.stopPropagation()}>
            <div className="stepny-st-modal-head">
              <h2 className="stepny-st-modal-title">
                {editSubId ? 'Редактировать предмет' : 'Новый предмет'}
              </h2>
              <button type="button" className="stepny-avatar-close-x" onClick={() => setSubModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSaveSubject} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Название предмета (RU) *</label>
                <input
                  className="stepny-st-input"
                  placeholder="Например: Физика, Химия, Английский, ЕНТ"
                  value={subForm.title_ru}
                  onChange={(e) => setSubForm({ ...subForm, title_ru: e.target.value })}
                  required
                />
              </div>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Название предмета (KZ)</label>
                <input
                  className="stepny-st-input"
                  placeholder="Физика"
                  value={subForm.title_kk}
                  onChange={(e) => setSubForm({ ...subForm, title_kk: e.target.value })}
                />
              </div>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Название предмета (EN)</label>
                <input
                  className="stepny-st-input"
                  placeholder="Physics"
                  value={subForm.title_en}
                  onChange={(e) => setSubForm({ ...subForm, title_en: e.target.value })}
                />
              </div>
              <div className="stepny-st-modal-footer">
                <button type="button" className="stepny-btn-outline" onClick={() => setSubModal(false)}>
                  Отмена
                </button>
                <button type="submit" className="stepny-btn-primary">
                  Сохранить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Модальное окно: Раздел */}
      {secModal && (
        <div className="stepny-st-backdrop" onClick={() => setSecModal(false)}>
          <div className="stepny-st-modal" onClick={(e) => e.stopPropagation()}>
            <div className="stepny-st-modal-head">
              <h2 className="stepny-st-modal-title">
                {editSecId
                  ? 'Редактировать раздел'
                  : `Новый раздел (${currentSubject?.title_ru || ''}, ${selectedGrade} кл.)`}
              </h2>
              <button type="button" className="stepny-avatar-close-x" onClick={() => setSecModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSaveSection} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Номер раздела</label>
                <input
                  type="number"
                  min={1}
                  className="stepny-st-input"
                  value={secForm.section_number}
                  onChange={(e) => setSecForm({ ...secForm, section_number: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Название раздела (RU) *</label>
                <input
                  className="stepny-st-input"
                  placeholder="Например: Квадратные корни"
                  value={secForm.title_ru}
                  onChange={(e) => setSecForm({ ...secForm, title_ru: e.target.value })}
                  required
                />
              </div>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Название раздела (KZ)</label>
                <input
                  className="stepny-st-input"
                  value={secForm.title_kk}
                  onChange={(e) => setSecForm({ ...secForm, title_kk: e.target.value })}
                />
              </div>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Название раздела (EN)</label>
                <input
                  className="stepny-st-input"
                  value={secForm.title_en}
                  onChange={(e) => setSecForm({ ...secForm, title_en: e.target.value })}
                />
              </div>
              <div className="stepny-st-modal-footer">
                <button type="button" className="stepny-btn-outline" onClick={() => setSecModal(false)}>
                  Отмена
                </button>
                <button type="submit" className="stepny-btn-primary">
                  Сохранить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Модальное окно: Тема */}
      {topModal && (
        <div className="stepny-st-backdrop" onClick={() => setTopModal(false)}>
          <div className="stepny-st-modal" onClick={(e) => e.stopPropagation()}>
            <div className="stepny-st-modal-head">
              <h2 className="stepny-st-modal-title">
                {editTopId ? 'Редактировать тему' : 'Новая тема'}
              </h2>
              <button type="button" className="stepny-avatar-close-x" onClick={() => setTopModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSaveTopic} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Номер темы</label>
                <input
                  type="number"
                  min={1}
                  className="stepny-st-input"
                  value={topForm.topic_number}
                  onChange={(e) => setTopForm({ ...topForm, topic_number: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Название темы (RU) *</label>
                <input
                  className="stepny-st-input"
                  placeholder="Например: Свойства арифметического корня"
                  value={topForm.title_ru}
                  onChange={(e) => setTopForm({ ...topForm, title_ru: e.target.value })}
                  required
                />
              </div>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Название темы (KZ)</label>
                <input
                  className="stepny-st-input"
                  value={topForm.title_kk}
                  onChange={(e) => setTopForm({ ...topForm, title_kk: e.target.value })}
                />
              </div>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Название темы (EN)</label>
                <input
                  className="stepny-st-input"
                  value={topForm.title_en}
                  onChange={(e) => setTopForm({ ...topForm, title_en: e.target.value })}
                />
              </div>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Ссылка на видеоурок (для Solo)</label>
                <input
                  type="url"
                  className="stepny-st-input"
                  placeholder="https://youtube.com/watch?v=..."
                  value={topForm.solo_video_url}
                  onChange={(e) => setTopForm({ ...topForm, solo_video_url: e.target.value })}
                />
              </div>
              <div className="stepny-st-modal-footer">
                <button type="button" className="stepny-btn-outline" onClick={() => setTopModal(false)}>
                  Отмена
                </button>
                <button type="submit" className="stepny-btn-primary">
                  Сохранить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Модальное окно: Доступ учеников */}
      {accessModal && (
        <div className="stepny-st-backdrop" onClick={() => setAccessModal(false)}>
          <div className="stepny-st-modal" onClick={(e) => e.stopPropagation()}>
            <div className="stepny-st-modal-head">
              <h2 className="stepny-st-modal-title">Доступ учеников к урокам</h2>
              <button type="button" className="stepny-avatar-close-x" onClick={() => setAccessModal(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleGrantAccess} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="stepny-st-field">
                <label className="stepny-st-label">Выберите ученика</label>
                <select
                  className="stepny-st-input"
                  value={accStudentId}
                  onChange={(e) => setAccStudentId(e.target.value)}
                  required
                >
                  <option value="">— Выберите ученика —</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.last_name} {s.first_name} ({s.grade || s.login})
                    </option>
                  ))}
                </select>
              </div>

              <div className="stepny-st-field">
                <label className="stepny-st-label">На что открыть доступ</label>
                <select
                  className="stepny-st-input"
                  value={accScope}
                  onChange={(e) =>
                    setAccScope(e.target.value as 'subject' | 'grade' | 'section' | 'topic')
                  }
                >
                  <option value="subject">
                    Весь предмет «{currentSubject?.title_ru || '—'}» (все классы)
                  </option>
                  <option value="grade">
                    {currentSubject?.title_ru || 'Предмет'} — {selectedGrade} класс
                  </option>
                  <option value="section">Конкретный раздел ({selectedGrade} кл.)</option>
                  <option value="topic">Конкретная тема</option>
                </select>
              </div>

              {accScope === 'section' && (
                <div className="stepny-st-field">
                  <label className="stepny-st-label">Раздел</label>
                  <select
                    className="stepny-st-input"
                    value={accSectionId}
                    onChange={(e) => setAccSectionId(e.target.value)}
                    required
                  >
                    <option value="">— Выберите раздел —</option>
                    {visibleSections.map((s) => (
                      <option key={s.id} value={s.id}>
                        Раздел {s.section_number}. {s.title_ru}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {accScope === 'topic' && (
                <div className="stepny-st-field">
                  <label className="stepny-st-label">Тема</label>
                  <select
                    className="stepny-st-input"
                    value={accTopicId}
                    onChange={(e) => setAccTopicId(e.target.value)}
                    required
                  >
                    <option value="">— Выберите тему —</option>
                    {currentGradeTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        Тема {t.topic_number}. {t.title_ru}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ display: 'flex', gap: 16 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                  <input type="checkbox" checked={accWith} onChange={(e) => setAccWith(e.target.checked)} />
                  Режим With
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                  <input type="checkbox" checked={accSolo} onChange={(e) => setAccSolo(e.target.checked)} />
                  Режим Solo
                </label>
              </div>

              <button type="submit" className="stepny-btn-primary">
                + Разрешить доступ
              </button>
              {statusMsg && <div style={{ fontSize: 13, color: '#15803d', fontWeight: 600 }}>{statusMsg}</div>}
            </form>

            {accStudentId && (
              <div className="stepny-access-list">
                <strong style={{ fontSize: 13, color: '#334155' }}>
                  Открытые доступы выбранного ученика ({studentAccessItems.length}):
                </strong>
                {studentAccessItems.length === 0 ? (
                  <div style={{ fontSize: 13, color: '#94a3b8' }}>Пока ничего не открыто</div>
                ) : (
                  studentAccessItems.map((acc) => {
                    const sub = subjects.find((s) => s.id === acc.subject_id);
                    const sec = sections.find((s) => s.id === acc.section_id);
                    const top = topics.find((t) => t.id === acc.topic_id);
                    const targetLabel =
                      acc.subject_id && acc.grade
                        ? `${sub?.title_ru || 'Предмет'} • ${acc.grade} класс`
                        : acc.subject_id
                        ? `Предмет: ${sub?.title_ru || '—'} (все классы)`
                        : acc.grade
                        ? `${acc.grade} класс целиком`
                        : sec
                        ? `Раздел ${sec.section_number}. ${sec.title_ru}`
                        : top
                        ? `Тема ${top.topic_number}. ${top.title_ru}`
                        : 'Доступ к разделу/теме';

                    return (
                      <div key={acc.id} className="stepny-access-row">
                        <div>
                          <div style={{ fontWeight: 600, color: '#0f172a' }}>{targetLabel}</div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            {[acc.allow_with ? 'With' : '', acc.allow_solo ? 'Solo' : '']
                              .filter(Boolean)
                              .join(' + ')}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="stepny-tiny-btn is-danger"
                          onClick={() => handleRevokeAccess(acc.id)}
                        >
                          Убрать
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
