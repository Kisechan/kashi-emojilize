import { createI18n } from 'vue-i18n';
import zhCnElement from 'element-plus/es/locale/lang/zh-cn';
import zhTwElement from 'element-plus/es/locale/lang/zh-tw';
import enElement from 'element-plus/es/locale/lang/en';
import jaElement from 'element-plus/es/locale/lang/ja';
import type { Language } from 'element-plus/es/locale';
import { zhCN, type MessageSchema } from './locales/zh-CN';
import { zhTW } from './locales/zh-TW';
import { en } from './locales/en';
import { ja } from './locales/ja';

export const SUPPORTED_LOCALES = ['zh-CN', 'zh-TW', 'en', 'ja'] as const;
export type LocaleCode = (typeof SUPPORTED_LOCALES)[number];

export const LOCALE_STORAGE_KEY = 'kashi-locale';

export const LOCALE_OPTIONS: ReadonlyArray<{ code: LocaleCode; label: string }> = [
  { code: 'zh-CN', label: '简体中文' },
  { code: 'zh-TW', label: '繁體中文' },
  { code: 'en', label: 'English' },
  { code: 'ja', label: '日本語' },
];

export const ELEMENT_LOCALES: Record<LocaleCode, Language> = {
  'zh-CN': zhCnElement,
  'zh-TW': zhTwElement,
  en: enElement,
  ja: jaElement,
};

export const TURNSTILE_LOCALES: Record<LocaleCode, string> = {
  'zh-CN': 'zh-cn',
  'zh-TW': 'zh-tw',
  en: 'en',
  ja: 'ja',
};

function isSupportedLocale(value: string | null): value is LocaleCode {
  return value !== null && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

function mapBrowserLanguage(lang: string): LocaleCode | null {
  const normalized = lang.toLowerCase();
  if (
    normalized === 'zh-tw' ||
    normalized === 'zh-hk' ||
    normalized === 'zh-mo' ||
    normalized.startsWith('zh-hant')
  ) {
    return 'zh-TW';
  }
  if (normalized.startsWith('zh')) {
    return 'zh-CN';
  }
  if (normalized.startsWith('ja')) {
    return 'ja';
  }
  if (normalized.startsWith('en')) {
    return 'en';
  }
  return null;
}

export function detectInitialLocale(): LocaleCode {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isSupportedLocale(saved)) {
      return saved;
    }

    const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const lang of candidates) {
      if (!lang) continue;
      const mapped = mapBrowserLanguage(lang);
      if (mapped) return mapped;
    }
  }

  return 'zh-CN';
}

export const i18n = createI18n<[MessageSchema], LocaleCode, false>({
  legacy: false,
  locale: detectInitialLocale(),
  fallbackLocale: 'zh-CN',
  messages: {
    'zh-CN': zhCN,
    'zh-TW': zhTW,
    en,
    ja,
  },
});

export function syncDocumentMeta(locale: LocaleCode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
  const messages = i18n.global.getLocaleMessage(locale) as MessageSchema;
  if (messages?.meta?.title) {
    document.title = messages.meta.title;
  }
  const descEl = document.querySelector('meta[name="description"]');
  if (descEl && messages?.meta?.description) {
    descEl.setAttribute('content', messages.meta.description);
  }
}

export function setLocale(locale: LocaleCode): void {
  i18n.global.locale.value = locale;
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }
  syncDocumentMeta(locale);
}
