'use client';

import { useLanguage } from '@/context/LanguageContext';

const HOME_TEXT = {
  ru: {
    title: 'Добро пожаловать в LMS - StepNy',
    sub: 'Выберите курс и начните обучение.',
  },
  kk: {
    title: 'LMS - StepNy платформасына қош келдіңіз',
    sub: 'Курсты таңдап, оқуды бастаңыз.',
  },
  en: {
    title: 'Welcome to LMS - StepNy',
    sub: 'Choose a course and start learning.',
  },
};

export default function HomePage() {
  const { lang } = useLanguage();
  const t = HOME_TEXT[lang];

  return (
    <section style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px' }}>
      <h1>{t.title}</h1>
      <p>{t.sub}</p>
    </section>
  );
}
