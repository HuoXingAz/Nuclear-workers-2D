import { DISPOSAL_METHODS } from '../config/gameConfig';
import { useHoldAction } from '../hooks/useHoldAction';
import { t } from '../i18n';
import { formatNumber } from '../utils/format';

const THEME_MAP = {
  emerald: {
    card: 'border-emerald-500/35 hover:border-emerald-400/70',
    tag: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    btn: 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/50',
    effect: 'text-emerald-300',
  },
  amber: {
    card: 'border-amber-500/35 hover:border-amber-400/70',
    tag: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    btn: 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-950/50',
    effect: 'text-rose-300',
  },
  lime: {
    card: 'border-lime-400/35 hover:border-lime-300/70',
    tag: 'bg-lime-400/15 text-lime-300 border-lime-400/30',
    btn: 'bg-lime-400 hover:bg-lime-300 text-slate-950 shadow-lime-950/50',
    effect: 'text-lime-300',
  },
};

export default function ActionPanel({
  wastewater,
  derived,
  dumpAutoMode,
  shutdownRemainingSec,
  isStarted,
  cooldowns,
  nowMs,
  onDispose,
  onSetDumpAutoMode,
  onToggleCleanAuto,
  onToggleDrinkAuto,
}) {
  const isEmpty = wastewater < 0.05;
  const {
    rewardPerUnit,
    methodStats,
    clock,
    hasHoldToClick,
    isShutdown,
    activeAutoCleanPerSec,
    activeAutoDumpPerSec,
    activeAutoDrinkPerSec,
    cleanAutoEnabled,
    drinkAutoEnabled,
    isAutoDumpOff,
    isAutoDumpPausedByDay,
  } = derived;
  const { getHoldProps } = useHoldAction(hasHoldToClick && isStarted && !isShutdown);

  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-slate-300">
        {t('actions.sectionTitle')}
      </h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {DISPOSAL_METHODS.map((method) => {
          const theme = THEME_MAP[method.theme] || THEME_MAP.emerald;
          const liveStats = methodStats[method.id];
          const cooldownEnd = cooldowns[method.id] || 0;
          const remainingMs = Math.max(0, cooldownEnd - nowMs);
          const isCoolingDown = remainingMs > 0;
          const disabled = !isStarted || isShutdown || isEmpty || isCoolingDown;

          const actualAmount = Math.min(wastewater, liveStats.clickAmount);
          const fullReward =
            liveStats.clickAmount * rewardPerUnit * liveStats.effectiveRewardMultiplier;
          const actualReward =
            actualAmount * rewardPerUnit * liveStats.effectiveRewardMultiplier;

          const effectValue =
            method.id === 'clean'
              ? liveStats.reputationDelta
              : method.id === 'dump'
                ? liveStats.alertDelta
                : liveStats.mutationDelta;

          const cooldownRatio =
            liveStats.cooldownMs > 0
              ? Math.min(100, (remainingMs / liveStats.cooldownMs) * 100)
              : 0;

          return (
            <div
              key={method.id}
              className={`flex flex-col justify-between rounded-2xl border bg-slate-900/90 p-4 transition ${theme.card}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-100">{t(method.nameKey)}</h3>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${theme.tag}`}
                  >
                    {t(method.tagKey)}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {t(method.descKey)}
                </p>

                <div className="mt-3 space-y-1.5 rounded-xl bg-slate-950/70 p-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('actions.perClickLabel')}</span>
                    <span className="font-mono font-semibold text-slate-200">
                      -{formatNumber(liveStats.clickAmount)} {t('app.unitLiter')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('actions.estEarnLabel')}</span>
                    <span className="font-mono font-semibold text-emerald-300">
                      +{t('app.currencySymbol')}
                      {formatNumber(isEmpty ? fullReward : actualReward)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('actions.autoRateLabel')}</span>
                    <span className="font-mono font-semibold text-cyan-300">
                      {method.id === 'dump' && isAutoDumpOff ? (
                        <span className="text-slate-400">
                          0.0 {t('app.unitLiter')}
                          {t('app.perSecond')} {t('actions.dump.autoPausedByOff')}
                        </span>
                      ) : method.id === 'dump' && isAutoDumpPausedByDay ? (
                        <span className="text-indigo-300">
                          0.0 {t('app.unitLiter')}
                          {t('app.perSecond')} {t('actions.dump.autoPausedByDay')}
                        </span>
                      ) : method.id === 'clean' && !cleanAutoEnabled ? (
                        <span className="text-slate-400">
                          0.0 {t('app.unitLiter')}
                          {t('app.perSecond')} {t('actions.autoPausedTag')}
                        </span>
                      ) : method.id === 'drink' && !drinkAutoEnabled ? (
                        <span className="text-slate-400">
                          0.0 {t('app.unitLiter')}
                          {t('app.perSecond')} {t('actions.autoPausedTag')}
                        </span>
                      ) : (
                        <>
                          {formatNumber(
                            method.id === 'dump'
                              ? activeAutoDumpPerSec
                              : method.id === 'clean'
                                ? activeAutoCleanPerSec
                                : activeAutoDrinkPerSec
                          )}{' '}
                          {t('app.unitLiter')}
                          {t('app.perSecond')}
                        </>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('actions.effectLabel')}</span>
                    <span className={`font-mono font-semibold ${theme.effect}`}>
                      {t(`actions.${method.id}.effectHint`, { value: effectValue })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('actions.paceLabel')}</span>
                    <span className="font-mono text-slate-300">
                      {liveStats.cooldownMs > 0
                        ? t(`actions.${method.id}.cooldownHint`, {
                            sec: (liveStats.cooldownMs / 1000).toFixed(2),
                          })
                        : t('actions.noCooldown')}
                    </span>
                  </div>
                  {(method.id === 'clean' || method.id === 'drink') && (
                    <button
                      type="button"
                      onClick={
                        method.id === 'clean' ? onToggleCleanAuto : onToggleDrinkAuto
                      }
                      className={`mt-1 w-full cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-semibold transition active:scale-95 ${
                        (method.id === 'clean' ? cleanAutoEnabled : drinkAutoEnabled)
                          ? method.id === 'clean'
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                            : 'border-lime-400/40 bg-lime-400/10 text-lime-200 hover:bg-lime-400/20'
                          : 'border-slate-600 bg-slate-800/80 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {(method.id === 'clean' ? cleanAutoEnabled : drinkAutoEnabled)
                        ? t('actions.autoRunning')
                        : t('actions.autoPausedBtn')}
                    </button>
                  )}
                  {method.id === 'dump' && (
                    <div className="mt-1 space-y-1.5">
                      <div
                        className={`rounded-lg border px-2 py-1 text-center text-[11px] font-semibold ${
                          clock.isDay
                            ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                            : 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200'
                        }`}
                      >
                        {clock.isDay
                          ? t('actions.dump.dayWarning', {
                              mult: clock.dumpAlertMultiplier.toFixed(1),
                            })
                          : t('actions.dump.nightCover')}
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {[
                          {
                            id: 'all',
                            label: t('actions.dump.modeAll'),
                            activeCls:
                              'border-amber-400 bg-amber-500/25 text-amber-200',
                          },
                          {
                            id: 'night',
                            label: t('actions.dump.modeNight'),
                            activeCls:
                              'border-indigo-400 bg-indigo-500/25 text-indigo-200',
                          },
                          {
                            id: 'off',
                            label: t('actions.dump.modeOff'),
                            activeCls:
                              'border-slate-400 bg-slate-700/70 text-slate-100',
                          },
                        ].map((opt) => {
                          const isActive = dumpAutoMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onSetDumpAutoMode(opt.id)}
                              className={`cursor-pointer rounded-lg border px-1.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
                                isActive
                                  ? opt.activeCls
                                  : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <button
                  type="button"
                  disabled={!isStarted || isShutdown || (!hasHoldToClick && disabled)}
                  aria-disabled={disabled}
                  {...getHoldProps(
                    (coords) => onDispose(method.id, coords),
                    !isStarted || isShutdown
                  )}
                  className={`relative w-full select-none overflow-hidden rounded-xl px-4 py-3 text-sm font-bold shadow-md transition ${
                    disabled
                      ? 'cursor-not-allowed bg-slate-800 text-slate-500 shadow-none'
                      : `cursor-pointer active:scale-[0.98] ${theme.btn}`
                  }`}
                >
                  {isCoolingDown && (
                    <span
                      className="absolute inset-y-0 left-0 bg-white/15 transition-all duration-75"
                      style={{ width: `${cooldownRatio}%` }}
                    />
                  )}
                  <span className="relative z-10">
                    {!isStarted
                      ? t('actions.notStartedDisabled')
                      : isShutdown
                        ? t('crisis.shutdownDisabledBtn', {
                            sec: (shutdownRemainingSec || 0).toFixed(1),
                          })
                        : isCoolingDown
                          ? `${t('actions.coolingDown')} (${(remainingMs / 1000).toFixed(1)}s)`
                          : isEmpty
                            ? t('actions.emptyDisabled')
                            : hasHoldToClick
                              ? t('actions.holdExecuteBtn', { name: t(method.nameKey) })
                              : t('actions.executeBtn', { name: t(method.nameKey) })}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
