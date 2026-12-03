'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import '@/styles/stepny-login.css';
import { LOGIN_CONFIG, LOGIN_TEXTS } from '@/config/login';
import { useLanguage } from '@/context/LanguageContext';

const GUARD_STORAGE_KEY = 'stepny_login_guard';
const STUDENTS_STORAGE_KEY = 'stepny_students';

interface GuardState {
  attempts: number;
  lockedUntil: number | null;
}

interface StoredStudent {
  id: string;
  login: string;
  password: string;
}

type UserRole = 'tutor' | 'student';

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function LoginPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = LOGIN_TEXTS[lang];

  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [tutorModalOpen, setTutorModalOpen] = useState(false);

  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [errorType, setErrorType] = useState<'empty' | 'invalid' | null>(null);

  const isLocked = remainingSeconds > 0;

  // Восстанавливаем счётчик попыток из localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(GUARD_STORAGE_KEY);
      if (!raw) return;
      const parsed: GuardState = JSON.parse(raw);

      if (parsed.lockedUntil && parsed.lockedUntil > Date.now()) {
        setAttempts(LOGIN_CONFIG.maxAttempts);
        setLockedUntil(parsed.lockedUntil);
        setRemainingSeconds(Math.ceil((parsed.lockedUntil - Date.now()) / 1000));
      } else if (parsed.lockedUntil && parsed.lockedUntil <= Date.now()) {
        window.localStorage.removeItem(GUARD_STORAGE_KEY);
      } else if (parsed.attempts > 0) {
        setAttempts(parsed.attempts);
      }
    } catch {
      window.localStorage.removeItem(GUARD_STORAGE_KEY);
    }
  }, []);

  // Таймер блокировки
  useEffect(() => {
    if (!lockedUntil) return;

    const tick = () => {
      const diff = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (diff <= 0) {
        setLockedUntil(null);
        setRemainingSeconds(0);
        setAttempts(0);
        setErrorType(null);
        window.localStorage.removeItem(GUARD_STORAGE_KEY);
      } else {
        setRemainingSeconds(diff);
      }
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [lockedUntil]);

  // Закрытие окна Тьютора по Esc
  useEffect(() => {
    if (!tutorModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTutorModalOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [tutorModalOpen]);

  const registerFailedAttempt = () => {
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setErrorType('invalid');

    if (nextAttempts >= LOGIN_CONFIG.maxAttempts) {
      const unlockAt = Date.now() + LOGIN_CONFIG.lockoutSeconds * 1000;
      setLockedUntil(unlockAt);
      setRemainingSeconds(LOGIN_CONFIG.lockoutSeconds);
      window.localStorage.setItem(
        GUARD_STORAGE_KEY,
        JSON.stringify({ attempts: nextAttempts, lockedUntil: unlockAt } satisfies GuardState)
      );
    } else {
      window.localStorage.setItem(
        GUARD_STORAGE_KEY,
        JSON.stringify({ attempts: nextAttempts, lockedUntil: null } satisfies GuardState)
      );
    }
  };

  // Временная проверка (позже перенесём на сервер + БД)
  const verifyCredentials = async (
    userLogin: string,
    userPassword: string
  ): Promise<{ role: UserRole; userId?: string } | null> => {
    await new Promise((resolve) => setTimeout(resolve, 400));

    if (userLogin === 'tutor' && userPassword === 'stepnu') {
      return { role: 'tutor' };
    }

    if (userLogin === 'student' && userPassword === 'stepny') {
      return { role: 'student', userId: 'demo-student' };
    }

    // Проверяем учеников, добавленных тьютором в localStorage
    try {
      const rawStudents = window.localStorage.getItem(STUDENTS_STORAGE_KEY);
      if (rawStudents) {
        const list: StoredStudent[] = JSON.parse(rawStudents);
        const found = list.find(
          (s) => s.login === userLogin && s.password === userPassword
        );
        if (found) {
          return { role: 'student', userId: found.id };
        }
      }
    } catch {
      // Игнорируем повреждённые данные
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLocked || isLoading) return;

    const trimmedLogin = login.trim();
    if (!trimmedLogin || !password) {
      setErrorType('empty');
      return;
    }

    setErrorType(null);
    setIsLoading(true);

    try {
      const result = await verifyCredentials(trimmedLogin, password);

      if (!result) {
        registerFailedAttempt();
        return;
      }

      window.localStorage.removeItem(GUARD_STORAGE_KEY);
      setAttempts(0);

      const maxAge = remember ? '; max-age=2592000' : '';
      document.cookie = `stepny_auth=1; path=/; SameSite=Lax${maxAge}`;
      document.cookie = `stepny_role=${result.role}; path=/; SameSite=Lax${maxAge}`;

      if (result.userId) {
        document.cookie = `stepny_uid=${encodeURIComponent(result.userId)}; path=/; SameSite=Lax${maxAge}`;
      }

      const targetRoute = result.role === 'tutor' ? '/t' : LOGIN_CONFIG.afterLoginRoute;
      router.push(targetRoute);
      router.refresh();
    } finally {
      setIsLoading(false);
    }
  };

  const attemptsLeft = Math.max(0, LOGIN_CONFIG.maxAttempts - attempts);

  return (
    <section className="stepny-login-section">
      <div className="stepny-login-card">
        <div className="stepny-login-head">
          <h1 className="stepny-login-title">{t.title}</h1>
          <p className="stepny-login-subtitle">{t.subtitle}</p>
        </div>

        <form className="stepny-login-form" onSubmit={handleSubmit} noValidate>
          <div className="stepny-field">
            <label htmlFor="stepny-login" className="stepny-label">
              {t.loginLabel}
            </label>
            <div className="stepny-input-wrap">
              <input
                id="stepny-login"
                type="text"
                autoComplete="username"
                className="stepny-input"
                placeholder={t.loginPlaceholder}
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                disabled={isLoading || isLocked}
              />
            </div>
          </div>

          <div className="stepny-field">
            <label htmlFor="stepny-password" className="stepny-label">
              {t.passwordLabel}
            </label>
            <div className="stepny-input-wrap">
              <input
                id="stepny-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="stepny-input has-toggle"
                placeholder={t.passwordPlaceholder}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading || isLocked}
              />
              <button
                type="button"
                className="stepny-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? t.hidePassword : t.showPassword}
                disabled={isLoading || isLocked}
              >
                {showPassword ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <label className="stepny-checkbox-label">
            <input
              type="checkbox"
              className="stepny-checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              disabled={isLoading || isLocked}
            />
            <span>{t.rememberMe}</span>
          </label>

          {isLocked ? (
            <div className="stepny-error-box" role="alert">
              {t.errors.lockedMessage(formatTimer(remainingSeconds))}
            </div>
          ) : errorType === 'empty' ? (
            <div className="stepny-error-box" role="alert">
              {t.errors.emptyFields}
            </div>
          ) : errorType === 'invalid' ? (
            <div className="stepny-error-box" role="alert">
              {t.errors.invalidCredentials} {t.errors.attemptsLeft(attemptsLeft)}
            </div>
          ) : null}

          <button
            type="submit"
            className="stepny-submit-btn"
            disabled={isLoading || isLocked}
          >
            {isLocked
              ? `${t.lockedButton} (${formatTimer(remainingSeconds)})`
              : isLoading
                ? t.loadingButton
                : t.submitButton}
          </button>
        </form>

        <div className="stepny-login-footer">
          <button
            type="button"
            className="stepny-no-account-btn"
            onClick={() => setTutorModalOpen(true)}
          >
            {t.noAccountButton}
          </button>
        </div>
      </div>

      {tutorModalOpen && (
        <div
          className="stepny-modal-backdrop"
          onClick={() => setTutorModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="stepny-tutor-title"
        >
          <div className="stepny-modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 id="stepny-tutor-title" className="stepny-modal-title">
              {t.tutorModalTitle}
            </h2>
            <p className="stepny-modal-text">{t.tutorModalText}</p>
            <button
              type="button"
              className="stepny-modal-close-btn"
              onClick={() => setTutorModalOpen(false)}
            >
              {t.tutorModalClose}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
