import { useAppStore } from '../store';
import en from './en.json';
import hi from './hi.json';

const dictionaries: Record<'en' | 'hi', Record<string, unknown>> = {
  en,
  hi,
};

/**
 * Lightweight, robust translation function supporting dot-notation keys
 * and {{variable}} interpolation.
 */
export function getTranslation(lang: 'en' | 'hi', path: string, params?: Record<string, string | number>): string {
  const dict = dictionaries[lang] || dictionaries.en;
  const keys = path.split('.');

  let current: unknown = dict;
  for (const k of keys) {
    if (current && typeof current === 'object' && k in current) {
      current = (current as Record<string, unknown>)[k];
    } else {
      // Fallback to English if key missing in target language
      let fallbackCurrent: unknown = dictionaries.en;
      for (const fk of keys) {
        if (fallbackCurrent && typeof fallbackCurrent === 'object' && fk in fallbackCurrent) {
          fallbackCurrent = (fallbackCurrent as Record<string, unknown>)[fk];
        } else {
          return path;
        }
      }
      current = fallbackCurrent;
      break;
    }
  }

  if (typeof current !== 'string') {
    return path;
  }

  let result = current;
  if (params) {
    for (const [key, val] of Object.entries(params)) {
      result = result.replace(new RegExp(`{{${key}}}`, 'g'), String(val));
    }
  }

  return result;
}

/**
 * Reactive translation hook for React Native components.
 */
export function useTranslation() {
  const language = useAppStore((state) => state.language);
  const setLanguage = useAppStore((state) => state.setLanguage);

  const t = (path: string, params?: Record<string, string | number>) => {
    return getTranslation(language, path, params);
  };

  return { t, language, setLanguage };
}
