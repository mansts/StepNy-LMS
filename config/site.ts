export type LanguageCode = 'ru' | 'kk' | 'en';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  short: string;
}

export interface NavLinkItem {
  id: string;
  href: string;
  labels: Record<LanguageCode, string>;
}

export interface SocialItem {
  id: string;
  label: string;
  value: string;
  href: string;
}

export const SITE_BRAND = 'LMS - StepNy';

export const LANGUAGES: LanguageOption[] = [
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'kk', label: 'Қазақша', short: 'KZ' },
  { code: 'en', label: 'English', short: 'EN' },
];

export const HEADER_MENU_ITEMS: NavLinkItem[] = [
  {
    id: 'home',
    href: '/p/g',
    labels: { ru: 'Главная', kk: 'Басты бет', en: 'Home' },
  },
  {
    id: 'course',
    href: '/p/c',
    labels: { ru: 'Курс', kk: 'Курс', en: 'Course' },
  },
  {
    id: 'profile',
    href: '/p',
    labels: { ru: 'Личный кабинет', kk: 'Жеке кабинет', en: 'Dashboard' },
  },
  {
    id: 'settings',
    href: '/p/settings',
    labels: { ru: 'Настройки', kk: 'Баптаулар', en: 'Settings' },
  },
];

export const FOOTER_TEXTS: Record<
  LanguageCode,
  { tagline: string; socialsTitle: string }
> = {
  ru: {
    tagline: 'Создано для вашего следующего шага',
    socialsTitle: 'Наши социальные сети',
  },
  kk: {
    tagline: 'Келесі қадамыңыз үшін жасалған',
    socialsTitle: 'Біздің әлеуметтік желілер',
  },
  en: {
    tagline: 'Built for your next step',
    socialsTitle: 'Our social media',
  },
};

export const FOOTER_LINKS: NavLinkItem[] = [
  {
    id: 'documents',
    href: '/documents',
    labels: { ru: 'Документы', kk: 'Құжаттар', en: 'Documents' },
  },
  {
    id: 'about',
    href: '/about',
    labels: { ru: 'О проекте', kk: 'Жоба туралы', en: 'About' },
  },
  {
    id: 'faq',
    href: '/faq',
    labels: { ru: 'FAQ', kk: 'FAQ', en: 'FAQ' },
  },
  {
    id: 'contacts',
    href: '/contacts',
    labels: { ru: 'Контакты', kk: 'Байланыс', en: 'Contacts' },
  },
];

// Подставь сюда свои реальные ссылки и контакты
export const SOCIAL_LINKS: SocialItem[] = [
  {
    id: 'instagram',
    label: 'Instagram:',
    value: '@lms.stepny',
    href: 'https://instagram.com/lms.stepny',
  },
  {
    id: 'tiktok',
    label: 'TikTok:',
    value: '@lms.stepny',
    href: 'https://tiktok.com/@lms.stepny',
  },
  {
    id: 'telegram',
    label: 'Telegram:',
    value: '@lms_stepny',
    href: 'https://t.me/lms_stepny',
  },
  {
    id: 'telegram-channel',
    label: 'Telegram channel:',
    value: '@lms_stepny_channel',
    href: 'https://t.me/lms_stepny_channel',
  },
  {
    id: 'email',
    label: 'Email:',
    value: 'support@stepny.kz',
    href: 'mailto:support@stepny.kz',
  },
];
