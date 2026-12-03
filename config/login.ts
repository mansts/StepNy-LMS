import { type LanguageCode } from '@/config/site';

export const LOGIN_CONFIG = {
  afterLoginRoute: '/p',
  maxAttempts: 3,
  lockoutSeconds: 300, // Блокировка на 5 минут после 3 неверных попыток
};

export interface LoginTexts {
  title: string;
  subtitle: string;
  loginLabel: string;
  loginPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  rememberMe: string;
  submitButton: string;
  loadingButton: string;
  lockedButton: string;
  noAccountButton: string;
  tutorModalTitle: string;
  tutorModalText: string;
  tutorModalClose: string;
  showPassword: string;
  hidePassword: string;
  errors: {
    emptyFields: string;
    invalidCredentials: string;
    attemptsLeft: (count: number) => string;
    lockedMessage: (timeFormatted: string) => string;
  };
}

export const LOGIN_TEXTS: Record<LanguageCode, LoginTexts> = {
  ru: {
    title: 'Вход',
    subtitle: 'Войдите в LMS - StepNy, чтобы продолжить обучение',
    loginLabel: 'Логин',
    loginPlaceholder: 'Введите ваш логин',
    passwordLabel: 'Пароль',
    passwordPlaceholder: 'Введите пароль',
    rememberMe: 'Запомнить меня',
    submitButton: 'Войти',
    loadingButton: 'Входим...',
    lockedButton: 'Вход временно заблокирован',
    noAccountButton: 'Нет аккаунта?',
    tutorModalTitle: 'Нет доступа?',
    tutorModalText: 'Получите ваш Логин и Пароль у вашего Тьютора',
    tutorModalClose: 'Понятно',
    showPassword: 'Показать пароль',
    hidePassword: 'Скрыть пароль',
    errors: {
      emptyFields: 'Введите логин и пароль',
      invalidCredentials: 'Неверный логин или пароль.',
      attemptsLeft: (count) => `Осталось попыток: ${count}`,
      lockedMessage: (time) =>
        `Превышено количество попыток (3). Повторите попытку через ${time}.`,
    },
  },
  kk: {
    title: 'Кіру',
    subtitle: 'Оқуды жалғастыру үшін LMS - StepNy жүйесіне кіріңіз',
    loginLabel: 'Логин',
    loginPlaceholder: 'Логиніңізді енгізіңіз',
    passwordLabel: 'Құпиясөз',
    passwordPlaceholder: 'Құпиясөзді енгізіңіз',
    rememberMe: 'Мені есте сақтау',
    submitButton: 'Кіру',
    loadingButton: 'Кіруде...',
    lockedButton: 'Кіру уақытша бұғатталды',
    noAccountButton: 'Аккаунтыңыз жоқ па?',
    tutorModalTitle: 'Қолжетімділік жоқ па?',
    tutorModalText: 'Логин мен Құпиясөзіңізді Тьюторыңыздан алыңыз',
    tutorModalClose: 'Түсінікті',
    showPassword: 'Құпиясөзді көрсету',
    hidePassword: 'Құпиясөзді жасыру',
    errors: {
      emptyFields: 'Логин мен құпиясөзді енгізіңіз',
      invalidCredentials: 'Логин немесе құпиясөз қате.',
      attemptsLeft: (count) => `Қалған әрекеттер: ${count}`,
      lockedMessage: (time) =>
        `Әрекеттер саны асты (3). ${time} кейін қайталап көріңіз.`,
    },
  },
  en: {
    title: 'Sign in',
    subtitle: 'Sign in to LMS - StepNy to continue learning',
    loginLabel: 'Login',
    loginPlaceholder: 'Enter your login',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    rememberMe: 'Remember me',
    submitButton: 'Sign in',
    loadingButton: 'Signing in...',
    lockedButton: 'Sign in temporarily locked',
    noAccountButton: "Don't have an account?",
    tutorModalTitle: 'Need access?',
    tutorModalText: 'Get your Login and Password from your Tutor',
    tutorModalClose: 'Got it',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    errors: {
      emptyFields: 'Please enter your login and password',
      invalidCredentials: 'Incorrect login or password.',
      attemptsLeft: (count) => `Attempts left: ${count}`,
      lockedMessage: (time) =>
        `Too many failed attempts (3). Please try again in ${time}.`,
    },
  },
};
