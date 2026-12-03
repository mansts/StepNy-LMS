'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  SITE_BRAND,
  LANGUAGES,
  HEADER_MENU_ITEMS,
  type LanguageCode,
} from '@/config/site';
import { useLanguage } from '@/context/LanguageContext';

export interface StepNyHeaderProps {
  className?: string;
}

export const StepNyHeader: React.FC<StepNyHeaderProps> = ({ className = '' }) => {
  const pathname = usePathname();
  const { lang, setLang } = useLanguage();
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);

    const handleClickOutside = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setLangOpen(false);
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLangOpen(false);
        setMenuOpen(false);
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelectLanguage = (code: LanguageCode) => {
    setLang(code);
    setLangOpen(false);
  };

  return (
    <header
      ref={headerRef}
      className={`stepny-header-wrap ${scrolled ? 'is-scrolled' : ''} ${className}`.trim()}
    >
      <div className="stepny-header-container">
        <div className="stepny-header-bar">
          <Link href="/" className="stepny-brand">
            {SITE_BRAND}
          </Link>

          <div className="stepny-actions">
            <button
              type="button"
              className="stepny-circle-btn"
              onClick={() => {
                setLangOpen((prev) => !prev);
                setMenuOpen(false);
              }}
              aria-label="Выбор языка"
              aria-expanded={langOpen}
              aria-haspopup="menu"
            >
              <svg
                className="stepny-globe-icon"
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
            </button>

            <button
              type="button"
              className="stepny-circle-btn"
              onClick={() => {
                setMenuOpen((prev) => !prev);
                setLangOpen(false);
              }}
              aria-label="Меню навигации"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              <span className={`stepny-hamburger ${menuOpen ? 'is-open' : ''}`} aria-hidden="true">
                <span className="stepny-hamburger-line" />
                <span className="stepny-hamburger-line" />
                <span className="stepny-hamburger-line" />
              </span>
            </button>
          </div>
        </div>

        {langOpen && (
          <div className="stepny-dropdown" role="menu" aria-label="Языки">
            {LANGUAGES.map((item) => {
              const isActive = item.code === lang;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  className={`stepny-dropdown-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleSelectLanguage(item.code)}
                >
                  <span>{item.label}</span>
                  <span className="stepny-lang-badge">{item.short}</span>
                </button>
              );
            })}
          </div>
        )}

        {menuOpen && (
          <nav className="stepny-dropdown" role="menu" aria-label="Навигация">
            {HEADER_MENU_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  role="menuitem"
                  className={`stepny-dropdown-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <span>{item.labels[lang]}</span>
                  {isActive && <span className="stepny-active-dot" aria-hidden="true" />}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
};

export default StepNyHeader;

