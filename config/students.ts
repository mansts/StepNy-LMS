import { type LanguageCode } from '@/config/site';

export interface StudentRecord {
  id: string;
  first_name: string;
  last_name: string;
  grade: string;
  birth_year: string;
  email: string;
  phone: string;
  login: string;
  password: string;
  created_at?: string;
}

export const EMPTY_STUDENT_FORM = {
  first_name: '',
  last_name: '',
  grade: '',
  birth_year: '',
  email: '',
  phone: '',
  login: '',
  password: '',
};

export const STUDENTS_TEXTS: Record<
  LanguageCode,
  {
    backToPanel: string;
    backToList: string;
    title: string;
    subtitle: string;
    addBtn: string;
    searchPlaceholder: string;
    loading: string;
    empty: string;
    openPage: string;
    edit: string;
    delete: string;
    deleteConfirm: string;
    copyAccess: string;
    copied: string;
    generatePass: string;
    modalAddTitle: string;
    modalEditTitle: string;
    save: string;
    saving: string;
    cancel: string;
    fields: {
      first_name: string;
      last_name: string;
      grade: string;
      birth_year: string;
      email: string;
      phone: string;
      login: string;
      password: string;
    };
    profile: {
      badge: string;
      contactsTitle: string;
      accessTitle: string;
      liveScreenTitle: string;
      liveScreenDesc: string;
      liveScreenBtn: string;
      notSpecified: string;
    };
  }
> = {
  ru: {
    backToPanel: '← В панель тьютора',
    backToList: '← Ко всем ученикам',
    title: 'Ученики',
    subtitle: 'Добавляйте учеников, выдавайте логины и пароли, открывайте их личные страницы',
    addBtn: '+ Добавить ученика',
    searchPlaceholder: 'Поиск по имени, фамилии, классу или логину...',
    loading: 'Загрузка из базы...',
    empty: 'Пока нет добавленных учеников',
    openPage: 'Открыть страницу',
    edit: 'Изменить',
    delete: 'Удалить',
    deleteConfirm: 'Удалить этого ученика из базы данных?',
    copyAccess: 'Скопировать доступ',
    copied: 'Скопировано!',
    generatePass: 'Сгенерировать',
    modalAddTitle: 'Новый ученик',
    modalEditTitle: 'Редактировать ученика',
    save: 'Сохранить',
    saving: 'Сохранение...',
    cancel: 'Отмена',
    fields: {
      first_name: 'Имя *',
      last_name: 'Фамилия *',
      grade: 'Класс',
      birth_year: 'Год рождения',
      email: 'Почта (Email)',
      phone: 'Номер телефона',
      login: 'Логин для входа *',
      password: 'Пароль для входа *',
    },
    profile: {
      badge: 'Карточка ученика',
      contactsTitle: 'Личные данные и контакты',
      accessTitle: 'Доступ к платформе',
      liveScreenTitle: 'Экран ученика и доска (With)',
      liveScreenDesc: 'Здесь будет подключение к экрану ученика и совместная математическая доска в реальном времени.',
      liveScreenBtn: 'Скоро: Открыть экран ученика',
      notSpecified: 'Не указано',
    },
  },
  kk: {
    backToPanel: '← Тьютор панеліне',
    backToList: '← Барлық оқушыларға',
    title: 'Оқушылар',
    subtitle: 'Оқушыларды қосыңыз, логин мен құпиясөз беріңіз, жеке парақшаларын ашыңыз',
    addBtn: '+ Оқушы қосу',
    searchPlaceholder: 'Аты, тегі, сыныбы немесе логині бойынша іздеу...',
    loading: 'Дерекқордан жүктелуде...',
    empty: 'Әзірге қосылған оқушылар жоқ',
    openPage: 'Парақшаны ашу',
    edit: 'Өңдеу',
    delete: 'Өшіру',
    deleteConfirm: 'Осы оқушыны дерекқордан өшіру керек пе?',
    copyAccess: 'Кіру деректерін көшіру',
    copied: 'Көшірілді!',
    generatePass: 'Жасау',
    modalAddTitle: 'Жаңа оқушы',
    modalEditTitle: 'Оқушыны өңдеу',
    save: 'Сақтау',
    saving: 'Сақталуда...',
    cancel: 'Болдырмау',
    fields: {
      first_name: 'Аты *',
      last_name: 'Тегі *',
      grade: 'Сынып',
      birth_year: 'Туған жылы',
      email: 'Пошта (Email)',
      phone: 'Телефон нөмірі',
      login: 'Кіру логині *',
      password: 'Кіру құпиясөзі *',
    },
    profile: {
      badge: 'Оқушы картасы',
      contactsTitle: 'Жеке деректер және байланыс',
      accessTitle: 'Платформаға кіру',
      liveScreenTitle: 'Оқушы экраны және тақта (With)',
      liveScreenDesc: 'Мұнда оқушының экранына қосылу және нақты уақыттағы ортақ математикалық тақта болады.',
      liveScreenBtn: 'Жақында: Оқушы экранын ашу',
      notSpecified: 'Көрсетілмеген',
    },
  },
  en: {
    backToPanel: '← Back to Tutor Panel',
    backToList: '← All Students',
    title: 'Students',
    subtitle: 'Create student accounts, issue logins and passwords, and manage their pages',
    addBtn: '+ Add Student',
    searchPlaceholder: 'Search by name, grade or login...',
    loading: 'Loading from database...',
    empty: 'No students added yet',
    openPage: 'Open page',
    edit: 'Edit',
    delete: 'Delete',
    deleteConfirm: 'Delete this student from the database?',
    copyAccess: 'Copy credentials',
    copied: 'Copied!',
    generatePass: 'Generate',
    modalAddTitle: 'New Student',
    modalEditTitle: 'Edit Student',
    save: 'Save',
    saving: 'Saving...',
    cancel: 'Cancel',
    fields: {
      first_name: 'First name *',
      last_name: 'Last name *',
      grade: 'Grade',
      birth_year: 'Birth year',
      email: 'Email',
      phone: 'Phone number',
      login: 'Login *',
      password: 'Password *',
    },
    profile: {
      badge: 'Student Profile',
      contactsTitle: 'Personal Info & Contacts',
      accessTitle: 'Platform Credentials',
      liveScreenTitle: 'Student Live Screen & Board (With)',
      liveScreenDesc: 'Real-time student screen viewing and shared math whiteboard will connect here.',
      liveScreenBtn: 'Coming soon: Open Live Screen',
      notSpecified: 'Not specified',
    },
  },
};
