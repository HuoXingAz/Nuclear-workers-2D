import {
  OCEAN_POLLUTION_CONFIG,
  PUBLIC_RELATIONS_CONFIG,
  STATUS_METERS,
} from '../config/gameConfig';
import { t } from '../i18n';
import { formatInteger, formatNumber } from '../utils/format';

function getStageLabel(meterConfig, value) {
  let matched = meterConfig.stages[0];
  for (const stage of meterConfig.stages) {
    if (value >= stage.min) {
      matched = stage;
    }
  }
  return t(matched.labelKey);
}

const METER_STYLES = {
  reputation: {
    border: 'border-emerald-500/30',
    title: 'text-emerald-300',
    bar: 'bg-emerald-400',
    badge: 'bg-emerald-500/10 text-emerald-200 border-emerald-500/30',
    unit: '',
  },
  alert: {
    border: 'border-rose-500/30',
    title: 'text-rose-300',
    bar: 'bg-rose-500',
    badge: 'bg-rose-500/10 text-rose-200 border-rose-500/30',
    unit: '%',
  },
  pollution: {
    border: 'border-teal-400/35',
    title: 'text-teal-300',
    bar: 'bg-gradient-to-r from-cyan-400 via-teal-400 to-lime-400',
    badge: 'bg-teal-500/10 text-teal-200 border-teal-400/30',
    unit: '%',
  },
  mutation: {
    border: 'border-lime-400/30',
    title: 'text-lime-300',
    bar: 'bg-lime-400',
    badge: 'bg-lime-400/10 text-lime-200 border-lime-400/30',
    unit: '',
  },
};

export default function StatusMeters({
  gameState,
  derived,
  isStarted,
  cooldowns,
  nowMs,
  onBowPress,
  onRepShield,
  onRepSubsidy,
}) {
  const { money, reputation, alert, mutation, totalDumpDisposed } = gameState;
  const {
    oceanPollution,
    bowPressCost,
    bowPressDrop,
    repShieldCost,
    repShieldDrop,
    prPollutionCostMultiplier,
    subsidyPollutionMultiplier,
    repSubsidy,
    greenAuraBonus,
    mutationHasteRatio,
    mutationAlertPerSec,
  } = derived;

  const bowCdRemaining = Math.max(
    0,
    (cooldowns[PUBLIC_RELATIONS_CONFIG.bowPress.id] || 0) - nowMs
  );
  const shieldCdRemaining = Math.max(
    0,
    (cooldowns[PUBLIC_RELATIONS_CONFIG.repShield.id] || 0) - nowMs
  );
  const subsidyCdRemaining = Math.max(
    0,
    (cooldowns[PUBLIC_RELATIONS_CONFIG.repSubsidy.id] || 0) - nowMs
  );

  const canBowPress =
    isStarted && alert >= 0.1 && bowCdRemaining <= 0 && money >= bowPressCost;
  const canRepShield =
    isStarted &&
    alert >= 0.1 &&
    shieldCdRemaining <= 0 &&
    reputation >= repShieldCost;
  const canRepSubsidy =
    isStarted && subsidyCdRemaining <= 0 && reputation >= repSubsidy.repCost;

  const items = [
    {
      key: 'reputation',
      value: reputation,
      rate: derived.effectiveAutoReputationPerSec,
      config: STATUS_METERS.reputation,
    },
    {
      key: 'alert',
      value: alert,
      rate:
        alert <= 0.01 && derived.effectiveNetAlertPerSec < 0
          ? 0
          : derived.effectiveNetAlertPerSec,
      config: STATUS_METERS.alert,
    },
    {
      key: 'pollution',
      value: oceanPollution,
      rate: 0,
      config: STATUS_METERS.pollution,
    },
    {
      key: 'mutation',
      value: mutation,
      rate: derived.effectiveAutoMutationPerSec,
      config: STATUS_METERS.mutation,
    },
  ];

  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-slate-300">
        {t('status.sectionTitle')}
      </h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map(({ key, value, rate, config }) => {
          const style = METER_STYLES[key];
          const ratio = Math.min(100, (value / config.maxDisplay) * 100);
          const isAlertHigh = key === 'alert' && value >= 70;
          const showRate = isStarted && Math.abs(rate) >= 0.05;

          return (
            <div
              key={key}
              className={`rounded-2xl border bg-slate-900/90 p-4 ${
                isAlertHigh ? 'border-rose-500 shadow-md shadow-rose-950/40' : style.border
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className={`text-sm font-bold ${style.title}`}>
                    {t(`status.${key}.name`)}
                  </h3>
                  {showRate && (
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        key === 'alert'
                          ? rate > 0
                            ? 'text-rose-400'
                            : 'text-emerald-400'
                          : 'text-slate-300'
                      }`}
                    >
                      {rate > 0 ? '+' : ''}
                      {formatNumber(rate)}
                      {style.unit}
                      {t('app.perSecond')}
                    </span>
                  )}
                </div>

                <span className="font-mono text-lg font-bold text-slate-100">
                  {formatNumber(value)}
                  {style.unit}
                  {config.clampToMax && (
                    <span className="text-xs font-normal text-slate-400">
                      {' '}
                      / {config.maxDisplay}
                      {style.unit}
                    </span>
                  )}
                </span>
              </div>

              <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-slate-950 p-0.5">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${style.bar}`}
                  style={{ width: `${ratio}%` }}
                />
              </div>

              <div
                className={`mt-3 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${style.badge}`}
              >
                {getStageLabel(config, value)}
              </div>

              {key === 'reputation' && (
                <div className="mt-3 space-y-2">
                  <button
                    type="button"
                    disabled={!canRepSubsidy}
                    onClick={onRepSubsidy}
                    className={`w-full rounded-xl border px-3 py-2 text-[11px] font-bold transition ${
                      canRepSubsidy
                        ? 'cursor-pointer border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30 active:scale-95'
                        : 'cursor-not-allowed border-slate-800 bg-slate-950/70 text-slate-500'
                    }`}
                  >
                    {subsidyCdRemaining > 0
                      ? t('status.alert.prCooldown', {
                          sec: (subsidyCdRemaining / 1000).toFixed(1),
                        })
                      : t('status.reputation.subsidyBtn', {
                          rep: formatInteger(repSubsidy.repCost),
                          money: formatInteger(repSubsidy.moneyGain),
                        })}
                  </button>
                  {oceanPollution >= 1 && (
                    <div className="font-mono text-[11px] text-amber-300/90">
                      {t('status.reputation.subsidyPollutionPenalty', {
                        pct: Math.round(subsidyPollutionMultiplier * 100),
                      })}
                    </div>
                  )}
                  {greenAuraBonus > 0 && (
                    <div className="font-mono text-[11px] text-emerald-300/90">
                      ✦{' '}
                      {t('status.reputation.auraActive', {
                        pct: (greenAuraBonus * 100).toFixed(1),
                      })}
                    </div>
                  )}
                </div>
              )}

              {key === 'pollution' && (
                <div className="mt-2 font-mono text-[11px] text-teal-300/90">
                  {t('status.pollution.dumpProgress', {
                    current: formatNumber(totalDumpDisposed),
                    target: formatNumber(OCEAN_POLLUTION_CONFIG.targetDumpLiters, 0),
                  })}
                </div>
              )}

              {key === 'mutation' && (mutationHasteRatio > 0 || mutationAlertPerSec > 0) && (
                <div className="mt-2 space-y-1 font-mono text-[11px]">
                  {mutationHasteRatio > 0 && (
                    <div className="text-lime-300/90">
                      ⚡{' '}
                      {t('status.mutation.hasteActive', {
                        pct: (mutationHasteRatio * 100).toFixed(1),
                      })}
                    </div>
                  )}
                  {mutationAlertPerSec > 0 && (
                    <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-rose-300">
                      {t('status.mutation.sightingAlert', {
                        rate: mutationAlertPerSec.toFixed(2),
                      })}
                    </div>
                  )}
                </div>
              )}

              {key === 'alert' && (
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={!canBowPress}
                    onClick={onBowPress}
                    className={`rounded-xl border px-3 py-2 text-[11px] font-bold transition ${
                      canBowPress
                        ? 'cursor-pointer border-amber-400/60 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 active:scale-95'
                        : 'cursor-not-allowed border-slate-800 bg-slate-950/70 text-slate-500'
                    }`}
                  >
                    {bowCdRemaining > 0
                      ? t('status.alert.prCooldown', {
                          sec: (bowCdRemaining / 1000).toFixed(1),
                        })
                      : t('status.alert.bowPressBtn', {
                          cost: formatInteger(bowPressCost),
                          drop: bowPressDrop,
                        })}
                  </button>

                  <button
                    type="button"
                    disabled={!canRepShield}
                    onClick={onRepShield}
                    className={`rounded-xl border px-3 py-2 text-[11px] font-bold transition ${
                      canRepShield
                        ? 'cursor-pointer border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30 active:scale-95'
                        : 'cursor-not-allowed border-slate-800 bg-slate-950/70 text-slate-500'
                    }`}
                  >
                    {shieldCdRemaining > 0
                      ? t('status.alert.prCooldown', {
                          sec: (shieldCdRemaining / 1000).toFixed(1),
                        })
                      : t('status.alert.repShieldBtn', {
                          rep: formatInteger(repShieldCost),
                          drop: repShieldDrop,
                        })}
                  </button>
                  {oceanPollution >= 1 && (
                    <div className="font-mono text-[11px] text-amber-300/90 sm:col-span-2">
                      {t('status.alert.prPollutionPenalty', {
                        mult: prPollutionCostMultiplier.toFixed(2),
                      })}
                    </div>
                  )}
                </div>
              )}

              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                {t(`status.${key}.desc`)}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
