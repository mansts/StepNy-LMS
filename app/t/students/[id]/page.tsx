'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import '@/styles/stepny-tutor.css';
import '@/styles/stepny-students.css';
import { STUDENTS_TEXTS, type StudentRecord } from '@/config/students';
import { useLanguage } from '@/context/LanguageContext';

export default function StudentDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { lang } = useLanguage();
  const t = STUDENTS_TEXTS[lang];

  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`/api/students/${params.id}`);
        if (res.ok) {
          const data = await res.json();
          setStudent(data.student);
        }
      } finally {
        setLoading(false);
      }
    };
    if (params.id) load();
  }, [params.id]);

  const handleCopy = async () => {
    if (!student) return;
    await navigator.clipboard.writeText(
      `LMS - StepNy\nЛогин: ${student.login}\nПароль: ${student.password}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDelete = async () => {
    if (!student || !window.confirm(t.deleteConfirm)) return;
    const res = await fetch(`/api/students/${student.id}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/t/students');
    }
  };

  if (loading) {
    return (
      <section className="stepny-students-section">
        <div className="stepny-students-empty">{t.loading}</div>
      </section>
    );
  }

  if (!student) {
    return (
      <section className="stepny-students-section">
        <Link href="/t/students" className="stepny-back-link">
          {t.backToList}
        </Link>
        <div className="stepny-students-empty">404</div>
      </section>
    );
  }

  return (
    <section className="stepny-students-section">
      <Link href="/t/students" className="stepny-back-link">
        {t.backToList}
      </Link>

      <div className="stepny-students-head">
        <div>
          <span className="stepny-tutor-badge">{t.profile.badge}</span>
          <h1 className="stepny-students-title" style={{ marginTop: 8 }}>
            {student.last_name} {student.first_name}
          </h1>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="stepny-btn-outline" onClick={handleCopy}>
            {copied ? t.copied : t.copyAccess}
          </button>
          <button type="button" className="stepny-btn-danger" onClick={handleDelete}>
            {t.delete}
          </button>
        </div>
      </div>

      <div className="stepny-detail-grid">
        <div className="stepny-detail-card">
          <h2>{t.profile.contactsTitle}</h2>
          <div className="stepny-info-list">
            <div className="stepny-info-row">
              <span>{t.fields.grade}</span>
              <strong>{student.grade || t.profile.notSpecified}</strong>
            </div>
            <div className="stepny-info-row">
              <span>{t.fields.birth_year}</span>
              <strong>{student.birth_year || t.profile.notSpecified}</strong>
            </div>
            <div className="stepny-info-row">
              <span>{t.fields.email}</span>
              <strong>{student.email || t.profile.notSpecified}</strong>
            </div>
            <div className="stepny-info-row">
              <span>{t.fields.phone}</span>
              <strong>{student.phone || t.profile.notSpecified}</strong>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="stepny-detail-card">
            <h2>{t.profile.accessTitle}</h2>
            <div className="stepny-info-list">
              <div className="stepny-info-row">
                <span>{t.fields.login}</span>
                <strong>{student.login}</strong>
              </div>
              <div className="stepny-info-row">
                <span>{t.fields.password}</span>
                <strong>{student.password}</strong>
              </div>
            </div>
          </div>

          <div className="stepny-detail-card">
            <h2>{t.profile.liveScreenTitle}</h2>
            <p style={{ margin: '0 0 14px', fontSize: 14, color: '#475569', lineHeight: 1.5 }}>
              {t.profile.liveScreenDesc}
            </p>
            <button type="button" className="stepny-btn-outline" disabled>
              {t.profile.liveScreenBtn}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
