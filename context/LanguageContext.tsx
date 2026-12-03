'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { type LanguageCode } from '@/config/site';

const STORAGE_KEY = 'stepny_lang';
const VALID_LANGS: LanguageCode[] = ['ru', 'kk', 'en'];

interface LanguageContextValue {
  lang: LanguageCode;
  setLang: (code: LanguageCode) => void;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<LanguageCode>('ru');

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
    if (saved && VALID_LANGS.includes(saved)) {
      setLangState(saved);
      document.documentElement.lang = saved;
    }
  }, []);

  const setLang = (code: LanguageCode) => {
    setLangState(code);
    window.localStorage.setItem(STORAGE_KEY, code);
    document.documentElement.lang = code;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextValue => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage должен использоваться внутри <LanguageProvider>');
  }
  return context;
};
