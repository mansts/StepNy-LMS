'use client';

import React from 'react';
import Link from 'next/link';
import {
  SITE_BRAND,
  FOOTER_TEXTS,
  FOOTER_LINKS,
  SOCIAL_LINKS,
} from '@/config/site';
import { useLanguage } from '@/context/LanguageContext';

export interface StepNyFooterProps {
  className?: string;
}

export const StepNyFooter: React.FC<StepNyFooterProps> = ({ className = '' }) => {
  const { lang } = useLanguage();
  const texts = FOOTER_TEXTS[lang];

  return (
    <footer className={`stepny-footer ${className}`.trim()}>
      <div className="stepny-footer-inner">
        <div className="stepny-footer-left">
          <div className="stepny-footer-brand-block">
            <div className="stepny-footer-copy">© {SITE_BRAND}</div>
            <p className="stepny-footer-tagline">{texts.tagline}</p>
          </div>

          <nav className="stepny-footer-nav" aria-label="Навигация в подвале">
            {FOOTER_LINKS.map((link) => (
              <Link key={link.id} href={link.href} className="stepny-footer-link">
                {link.labels[lang]}
              </Link>
            ))}
          </nav>
        </div>

        <div className="stepny-footer-right">
          <h3 className="stepny-footer-socials-title">{texts.socialsTitle}</h3>
          <ul className="stepny-footer-socials-list">
            {SOCIAL_LINKS.map((item) => {
              const isExternal = item.href.startsWith('http');
              return (
                <li key={item.id} className="stepny-footer-social-row">
                  <span className="stepny-footer-social-label">{item.label}</span>
                  <a
                    href={item.href}
                    className="stepny-footer-social-link"
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                  >
                    {item.value}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </footer>
  );
};

export default StepNyFooter;
