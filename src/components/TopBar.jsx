import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { formatDuration, formatNumber } from '../utils/format';

export default function TopBar({
  money,
  autoIncomePerSec,
  totalDisposed,
  clock,
  elapsedRealSec,
  isStarted,
  hasSavedProgress,
  isMuted,
  locale,
  adminMode,
  adminForceUpgrade,
  onStartGame,
  onPauseGame,
  onToggleMute,
  onChangeLocale,
  onToggleAdminMode,
  onToggleForceUpgrade,
  onAdminGrant,
  onAdminTriggerRandomEvent,
  onAdminTriggerCrisis,
  onAdminPreviewEnding,
  onReset,
}) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const logoClickCountRef = useRef(0);
  const logoClickTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (logoClickTimerRef.current) {
        window.clearTimeout(logoClickTimerRef.current);
      }
    };
  }, []);

  // 连续点击 5 次 ☢ 图标开启/关闭隐藏管理员测试模式
  const handleLogoClick = () => {
    logoClickCountRef.current += 1;
    if (logoClickTimerRef.current) {
      window.clearTimeout(logoClickTimerRef.current);
    }
    if (logoClickCountRef.current >= 5) {
      logoClickCountRef.current = 0;
      onToggleAdminMode();
      return;
    }
    logoClickTimerRef.current = window.setTimeout(() => {
      logoClickCountRef.current = 0;
    }, 2200);
  };

  useEffect(() => {
    if (!confirmingReset) return undefined;
    const timer = window.setTimeout(() => setConfirmingReset(false), 3500);
    return () => window.clearTimeout(timer);
  }, [confirmingReset]);

  const handleResetClick = () => {
    if (!confirmingReset) {
      setConfirmingReset(true);
      return;
    }
    setConfirmingReset(false);
    onReset();
  };

  return (
    <header className="rounded-2xl border border-slate-800 bg-slate-900/90 px-5 py-4 shadow-lg shadow-black/30">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleLogoClick}
            aria-label={t('app.plantName')}
            className={`flex h-11 w-11 shrink-0 cursor-pointer select-none items-center justify-center rounded-xl border text-2xl transition active:scale-90 ${
              adminMode
                ? 'border-fuchsia-400/70 bg-fuchsia-500/20 text-fuchsia-200 shadow-md shadow-fuchsia-900/40'
                : 'border-lime-400/40 bg-lime-400/10 text-lime-300 hover:border-lime-300/70'
            }`}
          >
            ☢
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold tracking-wide text-slate-100 sm:text-xl">
                {t('app.plantName')}
              </h1>
              <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-lime-300">
                {t('app.title')}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  isStarted
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                }`}
              >
                {isStarted
                  ? t('app.runningBadge')
                  : hasSavedProgress
                    ? t('app.pausedBadge')
                    : t('app.standbyBadge')}
              </span>
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
              <span>
                {t('app.subtitle')} · {t('app.autosaveHint')}
              </span>
              <a
                href="https://github.com/HuoXingAz/Nuclear-workers-2D/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/70 px-1.5 py-0.5 text-[11px] font-medium text-lime-300 transition hover:border-lime-400/60 hover:bg-lime-400/10 hover:text-lime-200"
              >
                💬 {t('app.feedbackShort')}
              </a>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* 昼夜时间与竞速计时器 */}
          <div
            className={`rounded-xl border px-3.5 py-2 transition-colors ${
              clock.isDay
                ? 'border-amber-400/35 bg-amber-500/10'
                : 'border-indigo-400/40 bg-indigo-950/60'
            }`}
          >
            <div className="flex items-center gap-1.5 font-mono text-xs font-bold">
              <span>{clock.isDay ? '☀' : '🌙'}</span>
              <span className={clock.isDay ? 'text-amber-200' : 'text-indigo-200'}>
                {t('app.dayLabel', { day: clock.day })} · {clock.timeText}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] ${
                  clock.isDay
                    ? 'bg-amber-400/20 text-amber-200'
                    : 'bg-indigo-400/20 text-indigo-200'
                }`}
              >
                {clock.isDay ? t('app.daytimeLabel') : t('app.nighttimeLabel')}
              </span>
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-slate-400">
              {t('app.speedrunLabel')}
              {t('app.colon')}
              {formatDuration(elapsedRealSec)}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-4 py-2">
            <div className="flex items-center justify-between gap-3 text-[11px] text-emerald-300/80">
              <span>{t('app.moneyLabel')}</span>
              {autoIncomePerSec > 0 && (
                <span className="font-mono font-semibold text-lime-300">
                  +{t('app.currencySymbol')}
                  {formatNumber(autoIncomePerSec)}
                  {t('app.perSecond')}
                </span>
              )}
            </div>
            <div className="font-mono text-xl font-bold text-emerald-300">
              {t('app.currencySymbol')}
              {formatNumber(money)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-700/80 bg-slate-800/60 px-4 py-2">
            <div className="text-[11px] text-slate-400">{t('app.totalDisposedLabel')}</div>
            <div className="font-mono text-lg font-semibold text-slate-200">
              {formatNumber(totalDisposed)} {t('app.unitLiter')}
            </div>
          </div>

          <button
            type="button"
            onClick={isStarted ? onPauseGame : onStartGame}
            className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-xs font-bold transition active:scale-95 ${
              isStarted
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                : 'border-lime-400/60 bg-lime-400 text-slate-950 hover:bg-lime-300'
            }`}
          >
            {isStarted
              ? `⏸ ${t('app.pauseGameBtn')}`
              : `▶ ${hasSavedProgress ? t('app.resumeGameBtn') : t('app.startGameBtn')}`}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-semibold transition active:scale-95 ${
              isMuted
                ? 'border-slate-700 bg-slate-800/80 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                : 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
            }`}
          >
            {isMuted ? `🔇 ${t('app.soundOffBtn')}` : `🔊 ${t('app.soundOnBtn')}`}
          </button>

          <div
            role="group"
            aria-label="Language"
            className="inline-flex overflow-hidden rounded-xl border border-slate-700 bg-slate-900/90 text-xs font-bold"
          >
            <button
              type="button"
              onClick={() => onChangeLocale('zh-CN')}
              className={`cursor-pointer px-2.5 py-2.5 transition ${
                locale === 'zh-CN'
                  ? 'bg-lime-400 text-slate-950'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              中文
            </button>
            <button
              type="button"
              onClick={() => onChangeLocale('en-US')}
              className={`cursor-pointer px-2.5 py-2.5 transition ${
                locale === 'en-US'
                  ? 'bg-lime-400 text-slate-950'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetClick}
            className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition active:scale-95 ${
              confirmingReset
                ? 'border-rose-400 bg-rose-600 text-white shadow-md shadow-rose-900/50'
                : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-rose-500/60 hover:text-rose-200'
            }`}
          >
            {confirmingReset ? t('app.resetConfirmBtn') : t('app.resetButton')}
          </button>
        </div>
      </div>

      {adminMode && (
        <div className="mt-3 space-y-2 rounded-xl border border-fuchsia-500/40 bg-fuchsia-950/30 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-fuchsia-200">
                🛠 {t('app.adminBanner')}
              </span>
              <button
                type="button"
                onClick={onToggleAdminMode}
                className="cursor-pointer rounded-md border border-fuchsia-400/40 bg-slate-900/80 px-2 py-0.5 text-[11px] text-fuchsia-200 hover:bg-fuchsia-500/25"
              >
                {t('app.adminCloseBtn')}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onAdminGrant({ money: 10000 })}
                className="cursor-pointer rounded-lg bg-fuchsia-400 px-3 py-1.5 font-mono text-xs font-bold text-slate-950 transition hover:bg-fuchsia-300 active:scale-95"
              >
                {t('app.adminAdd10k')}
              </button>
              <button
                type="button"
                onClick={() => onAdminGrant({ money: 1000000 })}
                className="cursor-pointer rounded-lg border border-fuchsia-400/50 bg-fuchsia-500/20 px-3 py-1.5 font-mono text-xs font-bold text-fuchsia-200 transition hover:bg-fuchsia-500/30 active:scale-95"
              >
                {t('app.adminAdd1m')}
              </button>
              <button
                type="button"
                onClick={() => onAdminGrant({ reputation: 50 })}
                className="cursor-pointer rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-1.5 font-mono text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 active:scale-95"
              >
                {t('app.adminAddRep')}
              </button>
              <button
                type="button"
                onClick={() => onAdminGrant({ mutation: 20000 })}
                className="cursor-pointer rounded-lg border border-lime-400/50 bg-lime-400/15 px-3 py-1.5 font-mono text-xs font-bold text-lime-200 transition hover:bg-lime-400/25 active:scale-95"
              >
                {t('app.adminAddMut')}
              </button>
              <button
                type="button"
                onClick={() => onAdminGrant({ dumpLiters: 500000 })}
                className="cursor-pointer rounded-lg border border-teal-400/50 bg-teal-500/15 px-3 py-1.5 font-mono text-xs font-bold text-teal-200 transition hover:bg-teal-500/25 active:scale-95"
              >
                {t('app.adminAddDump')}
              </button>
              <button
                type="button"
                onClick={() => onAdminGrant({ toggleDayNight: true })}
                className="cursor-pointer rounded-lg border border-indigo-400/50 bg-indigo-500/20 px-3 py-1.5 text-xs font-bold text-indigo-200 transition hover:bg-indigo-500/30 active:scale-95"
              >
                {t('app.adminToggleDayNight')}
              </button>
              <label
                className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  adminForceUpgrade
                    ? 'border-fuchsia-300 bg-fuchsia-400 text-slate-950'
                    : 'border-fuchsia-400/50 bg-slate-900/80 text-fuchsia-200 hover:bg-fuchsia-500/20'
                }`}
              >
                <input
                  type="checkbox"
                  checked={adminForceUpgrade}
                  onChange={onToggleForceUpgrade}
                  className="h-3.5 w-3.5 cursor-pointer accent-fuchsia-600"
                />
                <span>⚡ {t('app.adminForceUpgrade')}</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-fuchsia-500/25 pt-2">
            <span className="text-[11px] font-semibold text-fuchsia-300/90">
              🎬 {t('app.adminPhase4Label')}
            </span>
            <button
              type="button"
              onClick={onAdminTriggerRandomEvent}
              className="cursor-pointer rounded-lg border border-cyan-400/60 bg-cyan-500/20 px-2.5 py-1 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-500/35 active:scale-95"
            >
              {t('app.adminTestEvent')}
            </button>
            <button
              type="button"
              onClick={onAdminTriggerCrisis}
              className="cursor-pointer rounded-lg border border-rose-400/60 bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/35 active:scale-95"
            >
              {t('app.adminTestCrisis')}
            </button>
            <button
              type="button"
              onClick={() => onAdminPreviewEnding('utopia_true')}
              className="cursor-pointer rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 transition hover:bg-emerald-500/30 active:scale-95"
            >
              {t('app.adminTestUtopiaTrue')}
            </button>
            <button
              type="button"
              onClick={() => onAdminPreviewEnding('utopia_fake')}
              className="cursor-pointer rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500/30 active:scale-95"
            >
              {t('app.adminTestUtopiaFake')}
            </button>
            <button
              type="button"
              onClick={() => onAdminPreviewEnding('wasteland')}
              className="cursor-pointer rounded-lg border border-lime-400/50 bg-lime-400/15 px-2.5 py-1 text-[11px] font-bold text-lime-200 transition hover:bg-lime-400/30 active:scale-95"
            >
              {t('app.adminTestWasteland')}
            </button>
            <button
              type="button"
              onClick={() => onAdminPreviewEnding('ascension')}
              className="cursor-pointer rounded-lg border border-purple-400/50 bg-purple-500/20 px-2.5 py-1 text-[11px] font-bold text-purple-200 transition hover:bg-purple-500/35 active:scale-95"
            >
              {t('app.adminTestAscension')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
