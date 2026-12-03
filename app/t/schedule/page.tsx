'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import '@/styles/stepny-tutor.css';
import '@/styles/stepny-students.css';
import '@/styles/stepny-schedule.css';
import { type StudentRecord } from '@/config/students';

interface ScheduleEvent {
  id: string;
  student_id: string | null;
  student_name: string;
  title: string;
  event_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  end_time: string;
  status: 'planned' | 'done' | 'canceled';
  is_paid: boolean;
  comment: string;
}

interface TutorNote {
  id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  updated_at: string;
}

type ViewMode = 'month' | 'week' | 'day';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getMonthGrid(anchor: Date): { date: Date; iso: string; isCurrentMonth: boolean }[] {
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Пн = 0
  const startDate = new Date(year, month, 1 - startOffset);

  const cells: { date: Date; iso: string; isCurrentMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const cur = new Date(startDate);
    cur.setDate(startDate.getDate() + i);
    cells.push({
      date: cur,
      iso: toISODate(cur),
      isCurrentMonth: cur.getMonth() === month,
    });
  }
  return cells;
}

export default function TutorSchedulePage() {
  const todayIso = toISODate(new Date());

  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [filterStudentId, setFilterStudentId] = useState<string>('all');

  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [notes, setNotes] = useState<TutorNote[]>([]);
  const [loading, setLoading] = useState(true);

  // Модалка занятия
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [studentPickerOpen, setStudentPickerOpen] = useState(false);
  const [eventForm, setEventForm] = useState({
    student_id: '' as string,
    student_name: '',
    title: 'Индивидуальный урок',
    event_date: todayIso,
    start_time: '16:00',
    end_time: '17:00',
    status: 'planned' as 'planned' | 'done' | 'canceled',
    is_paid: false,
    comment: '',
  });
  const [savingEvent, setSavingEvent] = useState(false);

  // Модалка заметки
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteForm, setNoteForm] = useState({
    title: '',
    content: '',
    is_pinned: false,
  });
  const [savingNote, setSavingNote] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [evRes, stRes, ntRes] = await Promise.all([
        fetch('/api/schedule', { credentials: 'same-origin' }),
        fetch('/api/students', { credentials: 'same-origin' }),
        fetch('/api/notes', { credentials: 'same-origin' }),
      ]);
      if (evRes.ok) setEvents((await evRes.json()).events || []);
      if (stRes.ok) setStudents((await stRes.json()).students || []);
      if (ntRes.ok) setNotes((await ntRes.json()).notes || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredEvents = useMemo(() => {
    if (filterStudentId === 'all') return events;
    return events.filter((ev) => ev.student_id === filterStudentId);
  }, [events, filterStudentId]);

  const monthCells = useMemo(() => getMonthGrid(anchorDate), [anchorDate]);

  // События для режимов Неделя / День и для PDF
  const visibleRangeEvents = useMemo(() => {
    if (viewMode === 'day') {
      const iso = toISODate(anchorDate);
      return filteredEvents.filter((e) => e.event_date === iso);
    }
    if (viewMode === 'week') {
      const dayOfWeek = (anchorDate.getDay() + 6) % 7;
      const mon = new Date(anchorDate);
      mon.setDate(anchorDate.getDate() - dayOfWeek);
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);
      const from = toISODate(mon);
      const to = toISODate(sun);
      return filteredEvents.filter((e) => e.event_date >= from && e.event_date <= to);
    }
    const y = anchorDate.getFullYear();
    const m = String(anchorDate.getMonth() + 1).padStart(2, '0');
    const prefix = `${y}-${m}-`;
    return filteredEvents.filter((e) => e.event_date.startsWith(prefix));
  }, [filteredEvents, viewMode, anchorDate]);

  const shiftDate = (dir: -1 | 1) => {
    const next = new Date(anchorDate);
    if (viewMode === 'month') next.setMonth(next.getMonth() + dir);
    else if (viewMode === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setDate(next.getDate() + dir);
    setAnchorDate(next);
  };

  const periodTitle = useMemo(() => {
    if (viewMode === 'day') {
      return anchorDate.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }
    return anchorDate.toLocaleDateString('ru-RU', {
      month: 'long',
      year: 'numeric',
    });
  }, [anchorDate, viewMode]);

  const openNewEvent = (isoDate: string) => {
    setEditingEventId(null);
    setStudentPickerOpen(false);
    setEventForm({
      student_id: '',
      student_name: '',
      title: 'Индивидуальный урок',
      event_date: isoDate,
      start_time: '16:00',
      end_time: '17:00',
      status: 'planned',
      is_paid: false,
      comment: '',
    });
    setEventModalOpen(true);
  };

  const openEditEvent = (ev: ScheduleEvent) => {
    setEditingEventId(ev.id);
    setStudentPickerOpen(false);
    setEventForm({
      student_id: ev.student_id || '',
      student_name: ev.student_name || '',
      title: ev.title,
      event_date: ev.event_date,
      start_time: ev.start_time,
      end_time: ev.end_time || '',
      status: ev.status,
      is_paid: ev.is_paid,
      comment: ev.comment || '',
    });
    setEventModalOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEvent(true);
    try {
      const method = editingEventId ? 'PATCH' : 'POST';
      const body = editingEventId
        ? { id: editingEventId, ...eventForm }
        : eventForm;

      const res = await fetch('/api/schedule', {
        method,
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setEventModalOpen(false);
        await loadAll();
      }
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!editingEventId || !window.confirm('Удалить это занятие?')) return;
    const res = await fetch(`/api/schedule?id=${editingEventId}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) {
      setEventModalOpen(false);
      await loadAll();
    }
  };

  const openNewNote = () => {
    setEditingNoteId(null);
    setNoteForm({ title: '', content: '', is_pinned: false });
    setNoteModalOpen(true);
  };

  const openEditNote = (n: TutorNote) => {
    setEditingNoteId(n.id);
    setNoteForm({ title: n.title, content: n.content, is_pinned: n.is_pinned });
    setNoteModalOpen(true);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingNote(true);
    try {
      const method = editingNoteId ? 'PATCH' : 'POST';
      const body = editingNoteId ? { id: editingNoteId, ...noteForm } : noteForm;
      const res = await fetch('/api/notes', {
        method,
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setNoteModalOpen(false);
        await loadAll();
      }
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!window.confirm('Удалить заметку?')) return;
    const res = await fetch(`/api/notes?id=${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    }
  };

  const selectedStudentObj = students.find((s) => s.id === filterStudentId);

  return (
    <section className="stepny-sch-section">
      {/* Основной интерфейс (скрывается при печати PDF) */}
      <div className="stepny-no-print">
        <Link href="/t" className="stepny-back-link">
          ← В панель тьютора
        </Link>

        <div className="stepny-sch-top">
          <div>
            <h1 className="stepny-students-title">Расписание и заметки</h1>
            <p className="stepny-students-sub">
              Крупный календарь занятий, прикрепление учеников, PDF для родителей и заметки
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="stepny-btn-outline"
              onClick={() => window.print()}
            >
              📄 Скачать PDF
            </button>
            <button
              type="button"
              className="stepny-btn-primary"
              onClick={() => openNewEvent(todayIso)}
            >
              + Добавить занятие
            </button>
          </div>
        </div>

        {/* Панель управления календарём */}
        <div className="stepny-sch-controls">
          <div className="stepny-sch-nav">
            <button type="button" className="stepny-sm-btn" onClick={() => shiftDate(-1)}>
              ←
            </button>
            <span className="stepny-sch-month-label">{periodTitle}</span>
            <button type="button" className="stepny-sm-btn" onClick={() => shiftDate(1)}>
              →
            </button>
            <button
              type="button"
              className="stepny-sm-btn"
              onClick={() => setAnchorDate(new Date())}
            >
              Сегодня
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <select
              className="stepny-st-input"
              style={{ width: 'auto', minWidth: 180 }}
              value={filterStudentId}
              onChange={(e) => setFilterStudentId(e.target.value)}
            >
              <option value="all">Все ученики</option>
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.last_name} {st.first_name}
                </option>
              ))}
            </select>

            <div className="stepny-sch-views">
              {(['month', 'week', 'day'] as ViewMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`stepny-sch-view-btn ${viewMode === mode ? 'is-active' : ''}`}
                  onClick={() => setViewMode(mode)}
                >
                  {mode === 'month' ? 'Месяц' : mode === 'week' ? 'Неделя' : 'День'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="stepny-sch-layout">
          {/* Календарь */}
          <div className="stepny-cal-wrap">
            {loading ? (
              <div className="stepny-students-empty">Загрузка расписания...</div>
            ) : viewMode === 'month' ? (
              <>
                <div className="stepny-cal-weekdays">
                  {WEEKDAYS.map((day) => (
                    <div key={day} className="stepny-cal-weekday">
                      {day}
                    </div>
                  ))}
                </div>
                <div className="stepny-cal-grid">
                  {monthCells.map((cell) => {
                    const dayEvents = filteredEvents.filter(
                      (ev) => ev.event_date === cell.iso
                    );
                    return (
                      <div
                        key={cell.iso}
                        className={`stepny-cal-cell ${
                          !cell.isCurrentMonth ? 'is-other' : ''
                        } ${cell.iso === todayIso ? 'is-today' : ''}`}
                      >
                        <div className="stepny-cal-cell-head">
                          <span className="stepny-cal-day-num">
                            {cell.date.getDate()}
                          </span>
                          <button
                            type="button"
                            className="stepny-cal-add-mini"
                            onClick={() => openNewEvent(cell.iso)}
                            title="Добавить занятие"
                          >
                            +
                          </button>
                        </div>

                        {dayEvents.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            className={`stepny-ev-chip status-${ev.status}`}
                            onClick={() => openEditEvent(ev)}
                          >
                            <div className="stepny-ev-time">
                              <span>
                                {ev.start_time}
                                {ev.end_time ? `–${ev.end_time}` : ''}
                              </span>
                              <span>{ev.is_paid ? '₸' : ''}</span>
                            </div>
                            <div className="stepny-ev-student">
                              {ev.student_name || ev.title}
                            </div>
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="stepny-agenda-list">
                {visibleRangeEvents.length === 0 ? (
                  <div className="stepny-students-empty">
                    На этот период занятий нет
                  </div>
                ) : (
                  visibleRangeEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className={`stepny-agenda-card status-${ev.status}`}
                      onClick={() => openEditEvent(ev)}
                      role="button"
                      tabIndex={0}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
                          {ev.event_date} • {ev.start_time}
                          {ev.end_time ? `–${ev.end_time}` : ''}
                        </div>
                        <div style={{ fontSize: 14, color: '#334155', marginTop: 4 }}>
                          <strong>{ev.student_name || 'Без ученика'}</strong> — {ev.title}
                        </div>
                        {ev.comment && (
                          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
                            {ev.comment}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                        <span className="stepny-meta-pill">
                          {ev.status === 'done'
                            ? 'Проведён'
                            : ev.status === 'canceled'
                              ? 'Отменён'
                              : 'Запланирован'}
                        </span>
                        <span style={{ fontSize: 12.5, color: ev.is_paid ? '#16a34a' : '#64748b', fontWeight: 600 }}>
                          {ev.is_paid ? 'Оплачено' : 'Не оплачено'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Панель заметок (синхронизируется через Supabase) */}
          <aside className="stepny-notes-box">
            <div className="stepny-notes-head">
              <h2 className="stepny-notes-title">Заметки</h2>
              <button type="button" className="stepny-sm-btn is-primary" onClick={openNewNote}>
                + Заметка
              </button>
            </div>

            {notes.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>
                Заметок пока нет. Они сохраняются в базе и доступны с любого устройства.
              </p>
            ) : (
              notes.map((n) => (
                <div
                  key={n.id}
                  className={`stepny-note-item ${n.is_pinned ? 'is-pinned' : ''}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span className="stepny-note-item-title">
                      {n.is_pinned ? '📌 ' : ''}
                      {n.title}
                    </span>
                  </div>
                  {n.content && <p className="stepny-note-item-text">{n.content}</p>}
                  <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                    <button
                      type="button"
                      className="stepny-sm-btn"
                      onClick={() => openEditNote(n)}
                    >
                      Изменить
                    </button>
                    <button
                      type="button"
                      className="stepny-sm-btn is-danger"
                      onClick={() => handleDeleteNote(n.id)}
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              ))
            )}
          </aside>
        </div>
      </div>

      {/* Печатная версия для PDF (для отправки родителям и ученикам) */}
      <div className="stepny-print-only">
        <h1 style={{ margin: '0 0 6px', fontSize: 22 }}>LMS - StepNy — Расписание занятий</h1>
        <p style={{ margin: 0, color: '#475569', fontSize: 14 }}>
          Период: <strong>{periodTitle}</strong>
          {selectedStudentObj
            ? ` • Ученик: ${selectedStudentObj.last_name} ${selectedStudentObj.first_name}`
            : ' • Все ученики'}
        </p>

        <table className="stepny-print-table">
          <thead>
            <tr>
              <th>Дата</th>
              <th>Время</th>
              <th>Ученик</th>
              <th>Занятие</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
            {visibleRangeEvents.length === 0 ? (
              <tr>
                <td colSpan={5}>Занятий на выбранный период нет</td>
              </tr>
            ) : (
              visibleRangeEvents.map((ev) => (
                <tr key={ev.id}>
                  <td>{ev.event_date}</td>
                  <td>
                    {ev.start_time}
                    {ev.end_time ? ` – ${ev.end_time}` : ''}
                  </td>
                  <td>{ev.student_name || '—'}</td>
                  <td>{ev.title}</td>
                  <td>
                    {ev.status === 'done'
                      ? 'Проведён'
                      : ev.status === 'canceled'
                        ? 'Отменён'
                        : 'Запланирован'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Модальное окно создания / редактирования занятия */}
      {eventModalOpen && (
        <div
          className="stepny-st-backdrop stepny-no-print"
          onClick={() => setEventModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="stepny-st-modal" onClick={(e) => e.stopPropagation()}>
            <div className="stepny-st-modal-head">
              <h2 className="stepny-st-modal-title">
                {editingEventId ? 'Редактировать занятие' : 'Новое занятие'}
              </h2>
              <button
                type="button"
                className="stepny-avatar-close-x"
                onClick={() => setEventModalOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveEvent}>
              <div className="stepny-st-form-grid">
                <div className="stepny-st-field" style={{ gridColumn: '1 / -1' }}>
                  <label className="stepny-st-label">Ученик</label>
                  <div className="stepny-student-picker">
                    <div className="stepny-pass-row">
                      <input
                        className="stepny-st-input"
                        placeholder="Выберите ученика кнопкой +"
                        value={eventForm.student_name}
                        onChange={(e) =>
                          setEventForm({
                            ...eventForm,
                            student_id: '',
                            student_name: e.target.value,
                          })
                        }
                      />
                      <button
                        type="button"
                        className="stepny-sm-btn is-primary"
                        onClick={() => setStudentPickerOpen((v) => !v)}
                        title="Прикрепить ученика из базы"
                      >
                        +
                      </button>
                    </div>

                    {studentPickerOpen && (
                      <div className="stepny-picker-menu">
                        {students.length === 0 ? (
                          <div style={{ padding: 8, fontSize: 13, color: '#64748b' }}>
                            Нет учеников в базе
                          </div>
                        ) : (
                          students.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              className="stepny-picker-option"
                              onClick={() => {
                                setEventForm({
                                  ...eventForm,
                                  student_id: st.id,
                                  student_name: `${st.last_name} ${st.first_name}`,
                                });
                                setStudentPickerOpen(false);
                              }}
                            >
                              {st.last_name} {st.first_name} {st.grade ? `(${st.grade})` : ''}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="stepny-st-field" style={{ gridColumn: '1 / -1' }}>
                  <label className="stepny-st-label">Название / тема</label>
                  <input
                    className="stepny-st-input"
                    required
                    value={eventForm.title}
                    onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  />
                </div>

                <div className="stepny-st-field">
                  <label className="stepny-st-label">Дата</label>
                  <input
                    type="date"
                    className="stepny-st-input"
                    required
                    value={eventForm.event_date}
                    onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })}
                  />
                </div>

                <div className="stepny-st-field">
                  <label className="stepny-st-label">Статус</label>
                  <select
                    className="stepny-st-input"
                    value={eventForm.status}
                    onChange={(e) =>
                      setEventForm({
                        ...eventForm,
                        status: e.target.value as 'planned' | 'done' | 'canceled',
                      })
                    }
                  >
                    <option value="planned">Запланирован</option>
                    <option value="done">Проведён</option>
                    <option value="canceled">Отменён</option>
                  </select>
                </div>

                <div className="stepny-st-field">
                  <label className="stepny-st-label">Начало</label>
                  <input
                    type="time"
                    className="stepny-st-input"
                    required
                    value={eventForm.start_time}
                    onChange={(e) => setEventForm({ ...eventForm, start_time: e.target.value })}
                  />
                </div>

                <div className="stepny-st-field">
                  <label className="stepny-st-label">Конец</label>
                  <input
                    type="time"
                    className="stepny-st-input"
                    value={eventForm.end_time}
                    onChange={(e) => setEventForm({ ...eventForm, end_time: e.target.value })}
                  />
                </div>

                <div className="stepny-st-field" style={{ gridColumn: '1 / -1' }}>
                  <label className="stepny-checkbox-label">
                    <input
                      type="checkbox"
                      className="stepny-checkbox"
                      checked={eventForm.is_paid}
                      onChange={(e) => setEventForm({ ...eventForm, is_paid: e.target.checked })}
                    />
                    <span>Занятие оплачено</span>
                  </label>
                </div>

                <div className="stepny-st-field" style={{ gridColumn: '1 / -1' }}>
                  <label className="stepny-st-label">Комментарий</label>
                  <input
                    className="stepny-st-input"
                    placeholder="Домашнее задание или пометка..."
                    value={eventForm.comment}
                    onChange={(e) => setEventForm({ ...eventForm, comment: e.target.value })}
                  />
                </div>
              </div>

              <div className="stepny-st-modal-footer" style={{ justifyContent: 'space-between' }}>
                {editingEventId ? (
                  <button
                    type="button"
                    className="stepny-btn-danger"
                    onClick={handleDeleteEvent}
                  >
                    Удалить
                  </button>
                ) : (
                  <span />
                )}

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="stepny-btn-outline"
                    onClick={() => setEventModalOpen(false)}
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    className="stepny-btn-primary"
                    disabled={savingEvent}
                  >
                    {savingEvent ? 'Сохранение...' : 'Сохранить'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Модальное окно заметки */}
      {noteModalOpen && (
        <div
          className="stepny-st-backdrop stepny-no-print"
          onClick={() => setNoteModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="stepny-st-modal" onClick={(e) => e.stopPropagation()}>
            <div className="stepny-st-modal-head">
              <h2 className="stepny-st-modal-title">
                {editingNoteId ? 'Редактировать заметку' : 'Новая заметка'}
              </h2>
              <button
                type="button"
                className="stepny-avatar-close-x"
                onClick={() => setNoteModalOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveNote}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="stepny-st-field">
                  <label className="stepny-st-label">Заголовок</label>
                  <input
                    className="stepny-st-input"
                    required
                    value={noteForm.title}
                    onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
                  />
                </div>

                <div className="stepny-st-field">
                  <label className="stepny-st-label">Текст заметки</label>
                  <textarea
                    className="stepny-st-input"
                    rows={5}
                    value={noteForm.content}
                    onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
                  />
                </div>

                <label className="stepny-checkbox-label">
                  <input
                    type="checkbox"
                    className="stepny-checkbox"
                    checked={noteForm.is_pinned}
                    onChange={(e) => setNoteForm({ ...noteForm, is_pinned: e.target.checked })}
                  />
                  <span>Закрепить сверху</span>
                </label>
              </div>

              <div className="stepny-st-modal-footer">
                <button
                  type="button"
                  className="stepny-btn-outline"
                  onClick={() => setNoteModalOpen(false)}
                >
                  Отмена
                </button>
                <button type="submit" className="stepny-btn-primary" disabled={savingNote}>
                  {savingNote ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
