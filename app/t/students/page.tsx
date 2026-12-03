'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import '@/styles/stepny-tutor.css';
import '@/styles/stepny-students.css';
import {
  EMPTY_STUDENT_FORM,
  STUDENTS_TEXTS,
  type StudentRecord,
} from '@/config/students';
import { useLanguage } from '@/context/LanguageContext';

function generatePassword(length = 8): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export default function TutorStudentsPage() {
  const { lang } = useLanguage();
  const t = STUDENTS_TEXTS[lang];

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_STUDENT_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Одноразовое окно с выданным паролем
  const [issuedAccess, setIssuedAccess] = useState<{
    name: string;
    login: string;
    password: string;
  } | null>(null);
  const [copiedIssued, setCopiedIssued] = useState(false);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/students', { credentials: 'same-origin' });
      if (res.ok) {
        const data = await res.json();
        setStudents(data.students || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_STUDENT_FORM, password: generatePassword() });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (st: StudentRecord) => {
    setEditingId(st.id);
    setForm({
      first_name: st.first_name,
      last_name: st.last_name,
      grade: st.grade || '',
      birth_year: st.birth_year || '',
      email: st.email || '',
      phone: st.phone || '',
      login: st.login,
      password: '', // Оставить пустым, чтобы не менять пароль
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    try {
      const url = editingId ? `/api/students/${editingId}` : '/api/students';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const rawText = await res.text();
      let data: { error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        setFormError(`Ошибка сервера (${res.status}): ${rawText.slice(0, 120)}`);
        return;
      }

      if (!res.ok) {
        setFormError(data.error || `Ошибка сохранения (${res.status})`);
        return;
      }

      const plainPassword = form.password.trim();
      const studentName = `${form.last_name} ${form.first_name}`.trim();
      const studentLogin = form.login.trim();

      setModalOpen(false);
      await loadStudents();

      // Показываем пароль один раз, если ученик создан или пароль был сброшен
      if (plainPassword) {
        setCopiedIssued(false);
        setIssuedAccess({
          name: studentName,
          login: studentLogin,
          password: plainPassword,
        });
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Ошибка сети');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t.deleteConfirm)) return;
    const res = await fetch(`/api/students/${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) {
      setStudents((prev) => prev.filter((s) => s.id !== id));
    }
  };

  const handleCopyIssued = async () => {
    if (!issuedAccess) return;
    const text = `LMS - StepNy\nЛогин: ${issuedAccess.login}\nПароль: ${issuedAccess.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIssued(true);
      setTimeout(() => setCopiedIssued(false), 1800);
    } catch {
      // Буфер недоступен
    }
  };

  const filtered = students.filter((st) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      st.first_name.toLowerCase().includes(q) ||
      st.last_name.toLowerCase().includes(q) ||
      st.login.toLowerCase().includes(q) ||
      (st.grade || '').toLowerCase().includes(q)
    );
  });

  return (
    <section className="stepny-students-section">
      <Link href="/t" className="stepny-back-link">
        {t.backToPanel}
      </Link>

      <div className="stepny-students-head">
        <div>
          <h1 className="stepny-students-title">{t.title}</h1>
          <p className="stepny-students-sub">{t.subtitle}</p>
        </div>

        <button
          type="button"
          className="stepny-btn-primary"
          onClick={openAddModal}
        >
          {t.addBtn}
        </button>
      </div>

      <input
        type="search"
        className="stepny-students-search"
        placeholder={t.searchPlaceholder}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading ? (
        <div className="stepny-students-empty">{t.loading}</div>
      ) : filtered.length === 0 ? (
        <div className="stepny-students-empty">{t.empty}</div>
      ) : (
        <div className="stepny-students-grid">
          {filtered.map((st) => {
            const initials = `${st.first_name[0] || ''}${st.last_name[0] || ''}`.toUpperCase();
            return (
              <div key={st.id} className="stepny-student-card">
                <div className="stepny-student-top">
                  <div className="stepny-student-avatar">{initials}</div>
                  <div>
                    <h2 className="stepny-student-name">
                      {st.last_name} {st.first_name}
                    </h2>
                    <div className="stepny-student-meta">
                      {[st.grade, st.phone].filter(Boolean).join(' • ') || st.login}
                    </div>
                  </div>
                </div>

                <div className="stepny-student-creds">
                  <span>
                    Login: <code>{st.login}</code>
                  </span>
                  <span>•</span>
                  <span>Пароль защищён (Argon2id)</span>
                </div>

                <div className="stepny-student-actions">
                  <Link
                    href={`/t/students/${st.id}`}
                    className="stepny-sm-btn is-primary"
                  >
                    {t.openPage}
                  </Link>
                  <button
                    type="button"
                    className="stepny-sm-btn"
                    onClick={() => openEditModal(st)}
                  >
                    {t.edit} / Сброс пароля
                  </button>
                  <button
                    type="button"
                    className="stepny-sm-btn is-danger"
                    onClick={() => handleDelete(st.id)}
                  >
                    {t.delete}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div
          className="stepny-st-backdrop"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="stepny-st-modal" onClick={(e) => e.stopPropagation()}>
            <div className="stepny-st-modal-head">
              <h2 className="stepny-st-modal-title">
                {editingId ? t.modalEditTitle : t.modalAddTitle}
              </h2>
              <button
                type="button"
                className="stepny-avatar-close-x"
                onClick={() => setModalOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="stepny-st-form-grid">
                <div className="stepny-st-field">
                  <label className="stepny-st-label">{t.fields.first_name}</label>
                  <input
                    className="stepny-st-input"
                    required
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  />
                </div>

                <div className="stepny-st-field">
                  <label className="stepny-st-label">{t.fields.last_name}</label>
                  <input
                    className="stepny-st-input"
                    required
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  />
                </div>

                <div className="stepny-st-field">
                  <label className="stepny-st-label">{t.fields.grade}</label>
                  <input
                    className="stepny-st-input"
                    placeholder="9 класс"
                    value={form.grade}
                    onChange={(e) => setForm({ ...form, grade: e.target.value })}
                  />
                </div>

                <div className="stepny-st-field">
                  <label className="stepny-st-label">{t.fields.birth_year}</label>
                  <input
                    className="stepny-st-input"
                    placeholder="2011"
                    value={form.birth_year}
                    onChange={(e) => setForm({ ...form, birth_year: e.target.value })}
                  />
                </div>

                <div className="stepny-st-field">
                  <label className="stepny-st-label">{t.fields.email}</label>
                  <input
                    type="email"
                    className="stepny-st-input"
                    placeholder="student@mail.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>

                <div className="stepny-st-field">
                  <label className="stepny-st-label">{t.fields.phone}</label>
                  <input
                    type="tel"
                    className="stepny-st-input"
                    placeholder="+7 777 000 00 00"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>

                <div className="stepny-st-field">
                  <label className="stepny-st-label">{t.fields.login}</label>
                  <input
                    className="stepny-st-input"
                    required
                    placeholder="alihan09"
                    value={form.login}
                    onChange={(e) => setForm({ ...form, login: e.target.value })}
                  />
                </div>

                <div className="stepny-st-field">
                  <label className="stepny-st-label">
                    {editingId ? 'Новый пароль (оставьте пустым, чтобы не менять)' : t.fields.password}
                  </label>
                  <div className="stepny-pass-row">
                    <input
                      className="stepny-st-input"
                      required={!editingId}
                      placeholder={editingId ? 'Не менять' : ''}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                    <button
                      type="button"
                      className="stepny-sm-btn"
                      onClick={() => setForm({ ...form, password: generatePassword() })}
                    >
                      {t.generatePass}
                    </button>
                  </div>
                </div>
              </div>

              {formError && <div className="stepny-st-error">{formError}</div>}

              <div className="stepny-st-modal-footer">
                <button
                  type="button"
                  className="stepny-btn-outline"
                  onClick={() => setModalOpen(false)}
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="stepny-btn-primary"
                  disabled={saving}
                >
                  {saving ? t.saving : t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {issuedAccess && (
        <div
          className="stepny-st-backdrop"
          onClick={() => setIssuedAccess(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="stepny-st-modal" onClick={(e) => e.stopPropagation()}>
            <div className="stepny-st-modal-head">
              <h2 className="stepny-st-modal-title">Доступ создан (сохраните сейчас)</h2>
              <button
                type="button"
                className="stepny-avatar-close-x"
                onClick={() => setIssuedAccess(null)}
              >
                ×
              </button>
            </div>

            <p style={{ margin: '0 0 12px', fontSize: 14, color: '#475569' }}>
              Пароль зашифрован в базе (Argon2id) и больше не будет показан. Скопируйте его и отправьте ученику <strong>{issuedAccess.name}</strong>.
            </p>

            <div className="stepny-student-creds" style={{ marginBottom: 16 }}>
              <span>Login: <code>{issuedAccess.login}</code></span>
              <span>•</span>
              <span>Pass: <code>{issuedAccess.password}</code></span>
            </div>

            <div className="stepny-st-modal-footer">
              <button
                type="button"
                className="stepny-btn-primary"
                onClick={handleCopyIssued}
              >
                {copiedIssued ? t.copied : t.copyAccess}
              </button>
              <button
                type="button"
                className="stepny-btn-outline"
                onClick={() => setIssuedAccess(null)}
              >
                Готово
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

