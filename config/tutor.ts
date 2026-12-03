import { type LanguageCode } from '@/config/site';

export interface TutorSectionCard {
  id: string;
  href: string;
  title: Record<LanguageCode, string>;
  description: Record<LanguageCode, string>;
}

export interface TutorProfileData {
  name: string;
  grade: string;
  subject: string;
  avatarUrl: string;
}

export const DEFAULT_TUTOR_PROFILE: TutorProfileData = {
  name: 'Тьютор StepNy',
  grade: '7–11 классы',
  subject: 'Математика',
  avatarUrl: '',
};

export const TUTOR_SECTIONS: TutorSectionCard[] = [
  {
    id: 'students',
    href: '/t/students',
    title: { ru: 'Ученики', kk: 'Оқушылар', en: 'Students' },
    description: {
      ru: 'Анкеты, логины и пароли, личные страницы и экран ученика',
      kk: 'Анкеталар, логин мен құпиясөздер, жеке парақшалар және экран',
      en: 'Profiles, logins & passwords, student pages and live screen',
    },
  },
  {
    id: 'lessons',
    href: '/t/lessons',
    title: { ru: 'Уроки', kk: 'Сабақтар', en: 'Lessons' },
    description: {
      ru: 'Классы 1–12, разделы, темы, With / Solo, доски, конспекты и доступ',
      kk: '1–12 сыныптар, бөлімдер, тақырыптар, With / Solo, тақталар және рұқсат',
      en: 'Grades 1–12, sections, topics, With / Solo, boards, notes and access',
    },
  },
  {
    id: 'bank',
    href: '/t/bank',
    title: { ru: 'Банк заданий', kk: 'Тапсырмалар банкі', en: 'Task Bank' },
    description: {
      ru: 'Отдельная база заданий категорий A / B / C с автопереводом',
      kk: 'Автоаудармасы бар A / B / C санатты тапсырмалар базасы',
      en: 'Standalone A / B / C task database with auto-translation',
    },
  },
  {
    id: 'schedule',
    href: '/t/schedule',
    title: { ru: 'Расписание', kk: 'Кесте', en: 'Schedule' },
    description: {
      ru: 'Календарь занятий с вашими учениками',
      kk: 'Оқушыларыңызбен сабақ күнтізбесі',
      en: 'Lesson calendar with your students',
    },
  },
  {
    id: 'settings',
    href: '/t/settings',
    title: { ru: 'Настройки', kk: 'Баптаулар', en: 'Settings' },
    description: {
      ru: 'Безопасность, доступ и параметры платформы',
      kk: 'Қауіпсіздік, рұқсат және платформа баптаулары',
      en: 'Security, access and platform preferences',
    },
  },
];

export const TUTOR_TEXTS: Record<
  LanguageCode,
  {
    badge: string;
    logout: string;
    open: string;
    editProfile: string;
    saveProfile: string;
    cancel: string;
    changeAvatar: string;
    fields: {
      name: string;
      grade: string;
      subject: string;
    };
    avatarModal: {
      title: string;
      tabFile: string;
      tabUrl: string;
      pickMedia: string;
      pickMediaHint: string;
      urlLabel: string;
      urlPlaceholder: string;
      applyUrl: string;
      removeAvatar: string;
      invalidUrl: string;
    };
    stats: {
      students: string;
      lessons: string;
      schedule: string;
    };
  }
> = {
  ru: {
    badge: 'Тьютор-администратор',
    logout: 'Выйти',
    open: 'Открыть',
    editProfile: 'Редактировать',
    saveProfile: 'Сохранить',
    cancel: 'Отмена',
    changeAvatar: 'Изменить фото',
    fields: {
      name: 'Имя',
      grade: 'Класс',
      subject: 'Предмет',
    },
    avatarModal: {
      title: 'Аватар профиля',
      tabFile: 'Медиа и файлы',
      tabUrl: 'Из интернета',
      pickMedia: 'Выбрать фото с устройства',
      pickMediaHint: 'PNG, JPG, WebP — фото автоматически сожмётся для быстрой загрузки',
      urlLabel: 'Прямая ссылка на изображение',
      urlPlaceholder: 'https://example.com/avatar.jpg',
      applyUrl: 'Установить по ссылке',
      removeAvatar: 'Удалить аватар',
      invalidUrl: 'Введите корректную ссылку, начинающуюся с http:// или https://',
    },
    stats: {
      students: 'Учеников',
      lessons: 'Разделов / тем',
      schedule: 'Занятий в календаре',
    },
  },
  kk: {
    badge: 'Тьютор-әкімші',
    logout: 'Шығу',
    open: 'Ашу',
    editProfile: 'Өңдеу',
    saveProfile: 'Сақтау',
    cancel: 'Болдырмау',
    changeAvatar: 'Фотоны өзгерту',
    fields: {
      name: 'Аты',
      grade: 'Сынып',
      subject: 'Пән',
    },
    avatarModal: {
      title: 'Профиль аватары',
      tabFile: 'Медиа және файлдар',
      tabUrl: 'Интернеттен',
      pickMedia: 'Құрылғыдан фото таңдау',
      pickMediaHint: 'PNG, JPG, WebP — жылдам жүктелу үшін автоматты түрде кішірейтіледі',
      urlLabel: 'Суретке тікелей сілтеме',
      urlPlaceholder: 'https://example.com/avatar.jpg',
      applyUrl: 'Сілтеме арқылы орнату',
      removeAvatar: 'Аватарды өшіру',
      invalidUrl: 'http:// немесе https:// басталатын дұрыс сілтеме енгізіңіз',
    },
    stats: {
      students: 'Оқушылар',
      lessons: 'Бөлімдер / тақырыптар',
      schedule: 'Күнтізбедегі сабақтар',
    },
  },
  en: {
    badge: 'Tutor Admin',
    logout: 'Log out',
    open: 'Open',
    editProfile: 'Edit profile',
    saveProfile: 'Save',
    cancel: 'Cancel',
    changeAvatar: 'Change photo',
    fields: {
      name: 'Name',
      grade: 'Grade',
      subject: 'Subject',
    },
    avatarModal: {
      title: 'Profile Avatar',
      tabFile: 'Media & Files',
      tabUrl: 'From URL',
      pickMedia: 'Choose image from device',
      pickMediaHint: 'PNG, JPG, WebP — automatically resized for fast loading',
      urlLabel: 'Direct image URL',
      urlPlaceholder: 'https://example.com/avatar.jpg',
      applyUrl: 'Apply URL',
      removeAvatar: 'Remove avatar',
      invalidUrl: 'Please enter a valid URL starting with http:// or https://',
    },
    stats: {
      students: 'Students',
      lessons: 'Sections / Topics',
      schedule: 'Scheduled lessons',
    },
  },
};
