'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import '@/styles/stepny-tutor.css';
import {
  DEFAULT_TUTOR_PROFILE,
  TUTOR_SECTIONS,
  TUTOR_TEXTS,
  type TutorProfileData,
} from '@/config/tutor';
import { useLanguage } from '@/context/LanguageContext';

const PROFILE_STORAGE_KEY = 'stepny_tutor_profile';
const STUDENTS_STORAGE_KEY = 'stepny_students';
const LESSONS_STORAGE_KEY = 'stepny_lessons';
const SCHEDULE_STORAGE_KEY = 'stepny_schedule';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'T';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

// Сжатие фото с устройства до 256x256, чтобы легко сохранялось в localStorage
function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Read error'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Image load error'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function TutorDashboardPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = TUTOR_TEXTS[lang];

  const [profile, setProfile] = useState<TutorProfileData>(DEFAULT_TUTOR_PROFILE);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<TutorProfileData>(DEFAULT_TUTOR_PROFILE);

  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarTab, setAvatarTab] = useState<'file' | 'url'>('file');
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [counts, setCounts] = useState({ students: 0, lessons: 0, schedule: 0 });

  useEffect(() => {
    try {
      const rawProfile = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile) as TutorProfileData;
        setProfile(parsed);
        setDraft(parsed);
      }

      const students = JSON.parse(window.localStorage.getItem(STUDENTS_STORAGE_KEY) || '[]');
      const lessons = JSON.parse(window.localStorage.getItem(LESSONS_STORAGE_KEY) || '[]');
      const schedule = JSON.parse(window.localStorage.getItem(SCHEDULE_STORAGE_KEY) || '[]');

      setCounts({
        students: Array.isArray(students) ? students.length : 0,
        lessons: Array.isArray(lessons) ? lessons.length : 0,
        schedule: Array.isArray(schedule) ? schedule.length : 0,
      });
    } catch {
      // Используем значения по умолчанию
    }
  }, []);

  const persistProfile = (next: TutorProfileData) => {
    setProfile(next);
    setDraft(next);
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
  };

  const handleSaveProfile = () => {
    persistProfile({
      ...profile,
      name: draft.name.trim() || DEFAULT_TUTOR_PROFILE.name,
      grade: draft.grade.trim() || DEFAULT_TUTOR_PROFILE.grade,
      subject: draft.subject.trim() || DEFAULT_TUTOR_PROFILE.subject,
    });
    setIsEditing(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      persistProfile({ ...profile, avatarUrl: dataUrl });
      setAvatarModalOpen(false);
    } catch {
      // Игнорируем ошибку чтения
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyUrl = () => {
    const trimmed = urlInput.trim();
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      setUrlError(t.avatarModal.invalidUrl);
      return;
    }
    setUrlError('');
    persistProfile({ ...profile, avatarUrl: trimmed });
    setUrlInput('');
    setAvatarModalOpen(false);
  };

  const handleRemoveAvatar = () => {
    persistProfile({ ...profile, avatarUrl: '' });
    setAvatarModalOpen(false);
  };

  const handleLogout = () => {
    document.cookie = 'stepny_auth=; path=/; max-age=0; SameSite=Lax';
    document.cookie = 'stepny_role=; path=/; max-age=0; SameSite=Lax';
    document.cookie = 'stepny_uid=; path=/; max-age=0; SameSite=Lax';
    router.push('/login');
    router.refresh();
  };

  return (
    <section className="stepny-tutor-section">
      {/* Карточка профиля тьютора */}
      <div className="stepny-profile-card">
        <div className="stepny-profile-left">
          <button
            type="button"
            className="stepny-avatar-btn"
            onClick={() => {
              setUrlError('');
              setAvatarModalOpen(true);
            }}
            aria-label={t.changeAvatar}
            title={t.changeAvatar}
          >
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className="stepny-avatar-img"
              />
            ) : (
              <span className="stepny-avatar-initials">{getInitials(profile.name)}</span>
            )}
            <span className="stepny-avatar-overlay" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            </span>
          </button>

          <div className="stepny-profile-info">
            <span className="stepny-tutor-badge">{t.badge}</span>

            {isEditing ? (
              <div className="stepny-edit-grid">
                <div className="stepny-tutor-field">
                  <label className="stepny-tutor-label">{t.fields.name}</label>
                  <input
                    type="text"
                    className="stepny-tutor-input"
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  />
                </div>
                <div className="stepny-tutor-field">
                  <label className="stepny-tutor-label">{t.fields.grade}</label>
                  <input
                    type="text"
                    className="stepny-tutor-input"
                    value={draft.grade}
                    onChange={(e) => setDraft({ ...draft, grade: e.target.value })}
                  />
                </div>
                <div className="stepny-tutor-field">
                  <label className="stepny-tutor-label">{t.fields.subject}</label>
                  <input
                    type="text"
                    className="stepny-tutor-input"
                    value={draft.subject}
                    onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                  />
                </div>
              </div>
            ) : (
              <>
                <h1 className="stepny-profile-name">{profile.name}</h1>
                <div className="stepny-profile-meta">
                  <span className="stepny-meta-pill">
                    {t.fields.subject}: <strong>{profile.subject}</strong>
                  </span>
                  <span className="stepny-meta-pill">
                    {t.fields.grade}: <strong>{profile.grade}</strong>
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="stepny-profile-actions">
          {isEditing ? (
            <>
              <button
                type="button"
                className="stepny-btn-primary"
                onClick={handleSaveProfile}
              >
                {t.saveProfile}
              </button>
              <button
                type="button"
                className="stepny-btn-outline"
                onClick={() => {
                  setDraft(profile);
                  setIsEditing(false);
                }}
              >
                {t.cancel}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="stepny-btn-outline"
              onClick={() => setIsEditing(true)}
            >
              {t.editProfile}
            </button>
          )}

          <button
            type="button"
            className="stepny-btn-outline"
            onClick={handleLogout}
          >
            {t.logout}
          </button>
        </div>
      </div>

      {/* Счётчики */}
      <div className="stepny-tutor-stats">
        <div className="stepny-stat-card">
          <div className="stepny-stat-value">{counts.students}</div>
          <div className="stepny-stat-label">{t.stats.students}</div>
        </div>
        <div className="stepny-stat-card">
          <div className="stepny-stat-value">{counts.lessons}</div>
          <div className="stepny-stat-label">{t.stats.lessons}</div>
        </div>
        <div className="stepny-stat-card">
          <div className="stepny-stat-value">{counts.schedule}</div>
          <div className="stepny-stat-label">{t.stats.schedule}</div>
        </div>
      </div>

      {/* Разделы панели тьютора */}
      <div className="stepny-tutor-grid">
        {TUTOR_SECTIONS.map((item) => (
          <Link key={item.id} href={item.href} className="stepny-tutor-card">
            <div>
              <h2 className="stepny-tutor-card-title">{item.title[lang]}</h2>
              <p className="stepny-tutor-card-desc">{item.description[lang]}</p>
            </div>
            <span className="stepny-tutor-card-action">{t.open} →</span>
          </Link>
        ))}
      </div>

      {/* Модальное окно загрузки аватара */}
      {avatarModalOpen && (
        <div
          className="stepny-avatar-backdrop"
          onClick={() => setAvatarModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="stepny-avatar-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="stepny-avatar-modal-head">
              <h2 className="stepny-avatar-modal-title">{t.avatarModal.title}</h2>
              <button
                type="button"
                className="stepny-avatar-close-x"
                onClick={() => setAvatarModalOpen(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="stepny-avatar-tabs">
              <button
                type="button"
                className={`stepny-avatar-tab ${avatarTab === 'file' ? 'is-active' : ''}`}
                onClick={() => setAvatarTab('file')}
              >
                {t.avatarModal.tabFile}
              </button>
              <button
                type="button"
                className={`stepny-avatar-tab ${avatarTab === 'url' ? 'is-active' : ''}`}
                onClick={() => setAvatarTab('url')}
              >
                {t.avatarModal.tabUrl}
              </button>
            </div>

            {avatarTab === 'file' ? (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
                <div
                  className="stepny-upload-zone"
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                  }}
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#171C2B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <strong style={{ fontSize: 14.5, color: '#0f172a' }}>
                    {t.avatarModal.pickMedia}
                  </strong>
                  <p className="stepny-upload-hint">{t.avatarModal.pickMediaHint}</p>
                </div>
              </div>
            ) : (
              <div className="stepny-tutor-field" style={{ gap: 10 }}>
                <label className="stepny-tutor-label">{t.avatarModal.urlLabel}</label>
                <input
                  type="url"
                  className="stepny-tutor-input"
                  placeholder={t.avatarModal.urlPlaceholder}
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                />
                {urlError && <div className="stepny-url-error">{urlError}</div>}
                <button
                  type="button"
                  className="stepny-btn-primary"
                  onClick={handleApplyUrl}
                >
                  {t.avatarModal.applyUrl}
                </button>
              </div>
            )}

            <div className="stepny-avatar-modal-footer">
              {profile.avatarUrl ? (
                <button
                  type="button"
                  className="stepny-btn-danger"
                  onClick={handleRemoveAvatar}
                >
                  {t.avatarModal.removeAvatar}
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                className="stepny-btn-outline"
                onClick={() => setAvatarModalOpen(false)}
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
