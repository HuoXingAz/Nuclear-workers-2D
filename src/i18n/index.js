import { useSyncExternalStore } from 'react';
import zhCN from './zh-CN';
import enUS from './en-US';
import { GAME_META } from '../config/gameConfig';

const LOCALE_STORAGE_KEY = 'nuclear_workers_locale_v1';

const LOCALES = {
  'zh-CN': zhCN,
  'en-US': enUS,
};

function detectInitialLocale() {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved && LOCALES[saved]) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return GAME_META.defaultLocale;
}

let currentLocale =
  typeof window !== 'undefined' ? detectInitialLocale() : GAME_META.defaultLocale;

const listeners = new Set();

function syncDocumentMeta() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = currentLocale;
  const pageTitle = t('app.pageTitle');
  if (pageTitle && pageTitle !== 'app.pageTitle') {
    document.title = pageTitle;
  }
}

export function subscribeLocale(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * 切换语言并通知所有订阅的 React 组件刷新
 */
export function setLocale(locale) {
  if (!LOCALES[locale] || locale === currentLocale) return;
  currentLocale = locale;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // ignore storage errors
  }
  syncDocumentMeta();
  listeners.forEach((fn) => fn());
}

export function toggleLocale() {
  setLocale(currentLocale === 'zh-CN' ? 'en-US' : 'zh-CN');
}

export function getLocale() {
  return currentLocale;
}

export function getAvailableLocales() {
  return Object.keys(LOCALES);
}

export function useLocale() {
  return useSyncExternalStore(subscribeLocale, getLocale, () => GAME_META.defaultLocale);
}

/**
 * 根据点分路径获取文案，并支持 {param} 占位符替换
 */
export function t(key, params = {}) {
  const dict = LOCALES[currentLocale] || LOCALES['zh-CN'];
  const segments = key.split('.');
  let value = dict;

  for (const segment of segments) {
    if (value && typeof value === 'object' && segment in value) {
      value = value[segment];
    } else {
      return key;
    }
  }

  if (typeof value !== 'string') {
    return key;
  }

  return value.replace(/\{(\w+)\}/g, (_, token) =>
    token in params ? String(params[token]) : `{${token}}`
  );
}

export function getUpgradeName(upgrade) {
  if (!upgrade) return '';
  const key = `upgradeItems.${upgrade.id}.name`;
  const translated = t(key);
  return translated === key ? upgrade.name : translated;
}

export function getUpgradeDesc(upgrade) {
  if (!upgrade) return '';
  const key = `upgradeItems.${upgrade.id}.desc`;
  const translated = t(key);
  return translated === key ? upgrade.desc : translated;
}

syncDocumentMeta();
