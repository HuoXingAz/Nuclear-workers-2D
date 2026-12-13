import { getLocale } from '../i18n';

/**
 * 增量游戏数值格式化工具
 * 简体中文使用「万 / 亿 / 兆」，英文使用「K / M / B / T」
 */
export function formatNumber(value, decimals = 1) {
  if (!Number.isFinite(value)) return '0';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const locale = getLocale();

  if (locale === 'en-US') {
    if (abs >= 1e12) {
      return `${sign}${(abs / 1e12).toFixed(2)}T`;
    }
    if (abs >= 1e9) {
      return `${sign}${(abs / 1e9).toFixed(2)}B`;
    }
    if (abs >= 1e6) {
      return `${sign}${(abs / 1e6).toFixed(2)}M`;
    }
    if (abs >= 1e4) {
      return `${sign}${(abs / 1e3).toFixed(1)}K`;
    }
    if (abs >= 1000) {
      return `${sign}${abs.toFixed(0)}`;
    }
    return `${sign}${abs.toFixed(decimals)}`;
  }

  if (abs >= 1e12) {
    return `${sign}${(abs / 1e12).toFixed(2)}兆`;
  }
  if (abs >= 1e8) {
    return `${sign}${(abs / 1e8).toFixed(2)}亿`;
  }
  if (abs >= 1e4) {
    return `${sign}${(abs / 1e4).toFixed(2)}万`;
  }
  if (abs >= 1000) {
    return `${sign}${abs.toFixed(0)}`;
  }
  return `${sign}${abs.toFixed(decimals)}`;
}

export function formatInteger(value) {
  if (!Number.isFinite(value)) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e4) {
    return formatNumber(value, 2);
  }
  const locale = getLocale();
  return Math.floor(value).toLocaleString(locale === 'en-US' ? 'en-US' : 'zh-CN');
}

export function formatDuration(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
