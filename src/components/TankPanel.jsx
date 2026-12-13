import { t } from '../i18n';
import { useHoldAction } from '../hooks/useHoldAction';
import { formatInteger, formatNumber } from '../utils/format';

export default function TankPanel({
  wastewater,
  derived,
  isStarted,
  hasSavedProgress,
  overflowCount,
  shutdownRemainingSec,
  lastOverflowFlashAt,
  overflowCooldownUntil,
  cooldowns,
  nowMs,
  onStartGame,
  onManualReact,
}) {
  const {
    tankCapacity,
    wastewaterPerSecond,
    manualReactorAmount,
    manualReactorCooldownMs,
    rewardPerUnit,
    critChance,
    critMultiplier,
    hasHoldToClick,
    totalAutoDisposePerSec,
    netWastewaterPerSec,
    overflowIntervalSec,
    overflowMoneyPenalty,
    overflowAlertPenalty,
    fillRatio,
    isWarning,
    isOverflowing,
    isShutdown,
  } = derived;

  const percent = Math.min(100, fillRatio * 100);
  const isFlashing = isStarted && isOverflowing && nowMs - lastOverflowFlashAt < 450;
  const overflowCdRemainingMs = Math.max(0, (overflowCooldownUntil || 0) - nowMs);

  const reactCdRemaining = Math.max(0, (cooldowns.manual_react || 0) - nowMs);
  const isReactCooling = reactCdRemaining > 0;
  const reactCdRatio =
    manualReactorCooldownMs > 0
      ? Math.min(100, (reactCdRemaining / manualReactorCooldownMs) * 100)
      : 0;
  const manualReactDisabled = !isStarted || isShutdown || isOverflowing || isReactCooling;
  const { getHoldProps } = useHoldAction(hasHoldToClick && isStarted && !isShutdown);

  let barClass = 'from-cyan-400 via-lime-400 to-emerald-400';
  let statusBadgeClass = 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
  let statusText = t('tank.statusNormal');

  if (!isStarted) {
    barClass = 'from-slate-500 via-slate-400 to-slate-500';
    statusBadgeClass = 'border-amber-500/40 bg-amber-500/10 text-amber-200';
    statusText = t('tank.statusStandby');
  } else if (isOverflowing) {
    barClass = 'from-rose-600 via-red-500 to-amber-400';
    statusBadgeClass = 'border-rose-500/60 bg-rose-500/20 text-rose-200 animate-pulse';
    statusText = t('tank.statusOverflow');
  } else if (isWarning) {
    barClass = 'from-amber-400 via-orange-500 to-rose-500';
    statusBadgeClass = 'border-amber-500/40 bg-amber-500/15 text-amber-200';
    statusText = t('tank.statusWarning');
  } else if (wastewaterPerSecond <= 0) {
    statusBadgeClass = 'border-cyan-500/35 bg-cyan-500/10 text-cyan-200';
    statusText = t('tank.statusManualStart');
  } else if (totalAutoDisposePerSec >= wastewaterPerSecond && totalAutoDisposePerSec > 0) {
    statusText = t('tank.netRateBalanced');
  } else if (wastewater < 0.05) {
    statusText = t('tank.emptyHint');
  }

  return (
    <section
      className={`rounded-2xl border p-5 transition-colors duration-200 ${
        isFlashing
          ? 'animate-panel-shake border-rose-400 bg-rose-950/50 shadow-lg shadow-rose-900/40'
          : isStarted && isOverflowing
            ? 'border-rose-500/80 bg-slate-900/95 shadow-lg shadow-rose-950/40'
            : 'border-slate-800 bg-slate-900/90'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-100">{t('tank.title')}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
            <span>
              {t('tank.productionLabel')}
              {t('app.colon')}
              {!isStarted ? (
                <span className="font-mono font-semibold text-amber-300">
                  {t('tank.productionStandby', {
                    rate: formatNumber(wastewaterPerSecond),
                  })}
                </span>
              ) : wastewaterPerSecond <= 0 ? (
                <span className="font-mono font-semibold text-cyan-300">
                  {t('tank.productionManualOnly')}
                </span>
              ) : (
                <span className="font-mono font-semibold text-lime-300">
                  +{formatNumber(wastewaterPerSecond)} {t('app.unitLiter')}
                  {t('app.perSecond')}
                </span>
              )}
            </span>

            <span>
              {t('tank.unitRewardLabel')}
              {t('app.colon')}
              <span className="font-mono font-semibold text-emerald-300">
                {t('app.currencySymbol')}
                {formatNumber(rewardPerUnit, 2)}/{t('app.unitLiter')}
              </span>
            </span>

            {totalAutoDisposePerSec > 0 && (
              <span>
                {t('tank.autoDisposeLabel')}
                {t('app.colon')}
                <span className="font-mono font-semibold text-cyan-300">
                  -{formatNumber(totalAutoDisposePerSec)} {t('app.unitLiter')}
                  {t('app.perSecond')}
                </span>
              </span>
            )}

            {isStarted &&
              wastewaterPerSecond > 0 &&
              totalAutoDisposePerSec > 0 &&
              netWastewaterPerSec > 0.05 && (
                <span className="font-mono text-amber-300">
                  ({t('tank.netRateRising', { rate: formatNumber(netWastewaterPerSec) })})
                </span>
              )}
          </div>
        </div>

        <div className="text-left sm:text-right">
          <div className="text-xs text-slate-400">{t('tank.capacityLabel')}</div>
          <div className="font-mono text-2xl font-bold text-slate-100">
            <span className={isStarted && isOverflowing ? 'text-rose-400' : 'text-lime-300'}>
              {formatNumber(wastewater)}
            </span>
            <span className="text-base font-normal text-slate-400">
              {' '}
              / {formatInteger(tankCapacity)} {t('app.unitLiter')} ({percent.toFixed(0)}%)
            </span>
          </div>
        </div>
      </div>

      {/* 液位进度条 */}
      <div className="mt-4 h-7 w-full overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950 p-1">
        <div
          className={`h-full rounded-lg bg-gradient-to-r transition-all duration-100 ${barClass}`}
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* 状态提示条 + 手动核反应 / 开始游戏按钮 */}
      <div className={`mt-3 rounded-xl border px-4 py-3 text-xs font-medium ${statusBadgeClass}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div>
              <span>{statusText}</span>
              {overflowCount > 0 && (
                <span className="ml-3 font-mono text-[11px] opacity-90">
                  {t('tank.overflowCount', { count: overflowCount })}
                </span>
              )}
            </div>

            {isStarted && hasHoldToClick && (
              <div className="font-mono text-[11px] text-cyan-300">
                🖱 {t('tank.holdClickHint')}
              </div>
            )}

            {isStarted && critChance > 0 && (
              <div className="font-mono text-[11px] text-amber-300">
                ⚡{' '}
                {t('tank.critHint', {
                  chance: Math.round(critChance * 100),
                  mult: critMultiplier.toFixed(1),
                })}
              </div>
            )}

            {isStarted && isOverflowing && (
              <p className="text-[11px] font-normal text-rose-100/90">
                {t('tank.overflowPenaltyDesc', {
                  sec: overflowIntervalSec.toFixed(1),
                  money: formatInteger(overflowMoneyPenalty),
                  alert: overflowAlertPenalty.toFixed(1),
                })}
                {overflowCdRemainingMs > 0 && (
                  <span className="ml-2 font-mono font-semibold text-amber-200">
                    ({t('tank.overflowCooldownHint', {
                      sec: (overflowCdRemainingMs / 1000).toFixed(1),
                    })})
                  </span>
                )}
              </p>
            )}
          </div>

          {!isStarted ? (
            <button
              type="button"
              onClick={onStartGame}
              className="shrink-0 cursor-pointer rounded-xl bg-lime-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-lime-500/25 transition hover:bg-lime-300 active:scale-95"
            >
              ▶ {hasSavedProgress ? t('app.resumeGameBtn') : t('app.startGameBtn')}
            </button>
          ) : (
            <button
              type="button"
              disabled={!isStarted || isShutdown || (!hasHoldToClick && manualReactDisabled)}
              aria-disabled={manualReactDisabled}
              {...getHoldProps((coords) => onManualReact(coords), !isStarted || isShutdown)}
              className={`relative shrink-0 select-none overflow-hidden rounded-xl px-5 py-3 text-sm font-bold transition ${
                manualReactDisabled
                  ? 'cursor-not-allowed border border-slate-700 bg-slate-800 text-slate-400'
                  : 'cursor-pointer bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/25 hover:bg-cyan-300 active:scale-95'
              }`}
            >
              {isReactCooling && (
                <span
                  className="absolute inset-y-0 left-0 bg-cyan-400/25 transition-all duration-75"
                  style={{ width: `${reactCdRatio}%` }}
                />
              )}
              <span className="relative z-10">
                {isShutdown
                  ? t('crisis.shutdownDisabledBtn', {
                      sec: (shutdownRemainingSec || 0).toFixed(1),
                    })
                  : isOverflowing
                    ? t('tank.manualReactFull')
                    : isReactCooling
                      ? t('tank.manualReactCooldown', {
                          sec: (reactCdRemaining / 1000).toFixed(2),
                        })
                      : t('tank.manualReactBtn', {
                          amount: formatNumber(manualReactorAmount),
                        })}
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
