import { t } from '../i18n';
import { formatInteger, formatNumber } from '../utils/format';

const TONE_STYLES = {
  danger: {
    box: 'border-rose-500/70 bg-rose-950/40',
    badge: 'border-rose-400/40 bg-rose-500/20 text-rose-200',
    title: 'text-rose-200',
    bar: 'bg-rose-400',
  },
  amber: {
    box: 'border-amber-400/70 bg-amber-950/35',
    badge: 'border-amber-400/40 bg-amber-500/20 text-amber-200',
    title: 'text-amber-200',
    bar: 'bg-amber-400',
  },
  lime: {
    box: 'border-lime-400/70 bg-lime-950/35',
    badge: 'border-lime-400/40 bg-lime-400/20 text-lime-200',
    title: 'text-lime-200',
    bar: 'bg-lime-400',
  },
  cyan: {
    box: 'border-cyan-400/70 bg-cyan-950/35',
    badge: 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200',
    title: 'text-cyan-200',
    bar: 'bg-cyan-400',
  },
  indigo: {
    box: 'border-indigo-400/70 bg-indigo-950/45',
    badge: 'border-indigo-400/40 bg-indigo-500/20 text-indigo-200',
    title: 'text-indigo-200',
    bar: 'bg-indigo-400',
  },
  emerald: {
    box: 'border-emerald-400/70 bg-emerald-950/35',
    badge: 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200',
    title: 'text-emerald-200',
    bar: 'bg-emerald-400',
  },
  gold: {
    box: 'border-yellow-400/70 bg-yellow-950/35',
    badge: 'border-yellow-400/40 bg-yellow-400/20 text-yellow-200',
    title: 'text-yellow-200',
    bar: 'bg-yellow-400',
  },
};

function getDecisionButtons(eventCard, money) {
  const p = eventCard.params || {};
  if (eventCard.id === 'undercover_reporter') {
    return [
      {
        key: 'A',
        label: t('randomEvents.undercover_reporter.choiceA', {
          alert: p.alertA,
          rep: formatInteger(p.repLoss),
        }),
        disabled: false,
        cls: 'border-rose-400/60 bg-rose-500/20 text-rose-100 hover:bg-rose-500/35',
      },
      {
        key: 'B',
        label: t('randomEvents.undercover_reporter.choiceB', {
          cost: formatInteger(p.hushCost),
          alert: p.alertB,
        }),
        disabled: money < p.hushCost,
        cls: 'border-amber-400 bg-amber-400 text-slate-950 hover:bg-amber-300',
      },
    ];
  }
  if (eventCard.id === 'glow_fish_king') {
    return [
      {
        key: 'A',
        label: t('randomEvents.glow_fish_king.choiceA', {
          cost: formatInteger(p.buyCost),
          drop: p.dropA,
        }),
        disabled: money < p.buyCost,
        cls: 'border-emerald-400 bg-emerald-400 text-slate-950 hover:bg-emerald-300',
      },
      {
        key: 'B',
        label: t('randomEvents.glow_fish_king.choiceB', {
          alert: p.alertB,
          gain: formatInteger(p.ticketGain),
        }),
        disabled: false,
        cls: 'border-amber-400/60 bg-amber-500/20 text-amber-100 hover:bg-amber-500/35',
      },
    ];
  }
  if (eventCard.id === 'eco_inspection') {
    return [
      {
        key: 'A',
        label: t('randomEvents.eco_inspection.choiceA', {
          cost: formatInteger(p.paintCost),
          rep: formatInteger(p.repGain),
          drop: p.dropA,
        }),
        disabled: money < p.paintCost,
        cls: 'border-emerald-400 bg-emerald-400 text-slate-950 hover:bg-emerald-300',
      },
      {
        key: 'B',
        label: t('randomEvents.eco_inspection.choiceB'),
        disabled: false,
        cls: 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/35',
      },
    ];
  }
  if (eventCard.id === 'night_alien_buyer') {
    return [
      {
        key: 'A',
        label: t('randomEvents.night_alien_buyer.choiceA', {
          amt: formatNumber(p.amt),
          gain: formatInteger(p.gain),
          alert: p.alertA,
        }),
        disabled: false,
        cls: 'border-indigo-400 bg-indigo-400 text-slate-950 hover:bg-indigo-300',
      },
      {
        key: 'B',
        label: t('randomEvents.night_alien_buyer.choiceB', {
          rep: formatInteger(p.repGain),
        }),
        disabled: false,
        cls: 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/35',
      },
    ];
  }
  return [];
}

export default function RandomEventCard({
  eventCard,
  gameState,
  onChoose,
  onDismiss,
}) {
  const powerSurgeSec = gameState.powerSurgeRemainingSec || 0;
  const adrenalineSec = gameState.adrenalineRemainingSec || 0;
  const hasBuffs = powerSurgeSec > 0.05 || adrenalineSec > 0.05;

  if (!eventCard && !hasBuffs) return null;

  const tone = eventCard ? TONE_STYLES[eventCard.tone] || TONE_STYLES.cyan : null;
  const pct = eventCard
    ? Math.max(0, Math.min(100, (eventCard.remainingSec / eventCard.totalSec) * 100))
    : 0;
  const buttons =
    eventCard && eventCard.kind === 'decision'
      ? getDecisionButtons(eventCard, gameState.money)
      : [];

  return (
    <div className="space-y-2.5">
      {hasBuffs && (
        <div className="flex flex-wrap gap-2">
          {powerSurgeSec > 0.05 && (
            <div className="rounded-xl border border-yellow-400/60 bg-yellow-500/15 px-3.5 py-1.5 font-mono text-xs font-bold text-yellow-200 shadow-sm">
              {t('randomEvents.buffPowerSurge', { sec: powerSurgeSec.toFixed(1) })}
            </div>
          )}
          {adrenalineSec > 0.05 && (
            <div className="rounded-xl border border-lime-400/60 bg-lime-400/15 px-3.5 py-1.5 font-mono text-xs font-bold text-lime-200 shadow-sm">
              {t('randomEvents.buffAdrenaline', { sec: adrenalineSec.toFixed(1) })}
            </div>
          )}
        </div>
      )}

      {eventCard && tone && (
        <section className={`rounded-2xl border-2 p-4 shadow-lg ${tone.box}`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xl">{eventCard.icon}</span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${tone.badge}`}
                  >
                    {eventCard.kind === 'decision'
                      ? t('randomEvents.badgeDecision', {
                          sec: eventCard.remainingSec.toFixed(1),
                        })
                      : t('randomEvents.badgeInstant')}
                  </span>
                  <h3 className={`text-sm font-extrabold ${tone.title}`}>
                    {t(`randomEvents.${eventCard.id}.title`)}
                  </h3>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">
                  {t(`randomEvents.${eventCard.id}.desc`)}
                </p>
              </div>
            </div>

            {eventCard.kind === 'instant' && (
              <button
                type="button"
                onClick={onDismiss}
                className="shrink-0 cursor-pointer rounded-lg border border-slate-600 bg-slate-900/70 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-slate-400 hover:text-white"
              >
                {t('randomEvents.dismissBtn')}
              </button>
            )}
          </div>

          {eventCard.kind === 'instant' && (eventCard.resultKey || eventCard.resultText) && (
            <div className="mt-2.5 rounded-xl bg-slate-950/70 px-3 py-2 font-mono text-xs font-semibold text-slate-100">
              ▸{' '}
              {eventCard.resultKey
                ? t(eventCard.resultKey, eventCard.resultParams || {})
                : eventCard.resultText}
            </div>
          )}

          {eventCard.kind === 'decision' && (
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {buttons.map((btn) => (
                <button
                  key={btn.key}
                  type="button"
                  disabled={btn.disabled}
                  onClick={() => onChoose(btn.key)}
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                    btn.disabled
                      ? 'cursor-not-allowed border-slate-700 bg-slate-900/70 text-slate-500'
                      : `cursor-pointer active:scale-95 ${btn.cls}`
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          )}

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-950/80">
            <div
              className={`h-full transition-all duration-100 ${tone.bar}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </section>
      )}
    </div>
  );
}
