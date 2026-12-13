import { CRISIS_CONFIG, ENDING_THRESHOLDS } from '../config/gameConfig';
import { t } from '../i18n';
import { formatInteger } from '../utils/format';

export default function CrisisBanner({
  gameState,
  derived,
  onBailoutMoney,
  onBailoutRep,
  onBuyFinalForm,
}) {
  const {
    isShutdown,
    crisisBailoutMoneyCost,
    crisisBailoutRepCost,
    isFinalFormUnlocked,
  } = derived;

  if (!isShutdown && !isFinalFormUnlocked) {
    return null;
  }

  const remaining = gameState.shutdownRemainingSec || 0;
  const pct = Math.min(100, (remaining / CRISIS_CONFIG.shutdownDurationSec) * 100);
  const canBailoutMoney = gameState.money >= crisisBailoutMoneyCost;
  const canBailoutRep = gameState.reputation >= crisisBailoutRepCost;
  const finalFormCost = ENDING_THRESHOLDS.ascension.finalFormCost;
  const canAffordFinalForm = gameState.money >= finalFormCost;

  return (
    <div className="space-y-4">
      {isShutdown && (
        <section className="rounded-2xl border-2 border-rose-500 bg-gradient-to-br from-rose-950/90 via-slate-950 to-rose-950/80 p-5 shadow-xl shadow-rose-950/60">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-extrabold text-rose-200 animate-pulse">
                {t('crisis.title')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-rose-100/90">
                {t('crisis.desc', {
                  fine: formatInteger(gameState.lastShutdownFine || 0),
                })}
              </p>
            </div>
            <div className="shrink-0 rounded-xl border border-rose-400/50 bg-rose-950/80 px-4 py-2 text-center font-mono text-sm font-bold text-rose-200">
              {t('crisis.countdown', { sec: remaining.toFixed(1) })}
            </div>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-950">
            <div
              className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-100"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              disabled={!canBailoutMoney}
              onClick={onBailoutMoney}
              className={`rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                canBailoutMoney
                  ? 'cursor-pointer border-amber-400 bg-amber-400 text-slate-950 shadow-md hover:bg-amber-300 active:scale-95'
                  : 'cursor-not-allowed border-slate-700 bg-slate-900/70 text-slate-500'
              }`}
            >
              {t('crisis.bailoutMoneyBtn', {
                cost: formatInteger(crisisBailoutMoneyCost),
              })}
            </button>

            <button
              type="button"
              disabled={!canBailoutRep}
              onClick={onBailoutRep}
              className={`rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                canBailoutRep
                  ? 'cursor-pointer border-emerald-400 bg-emerald-500 text-slate-950 shadow-md hover:bg-emerald-400 active:scale-95'
                  : 'cursor-not-allowed border-slate-700 bg-slate-900/70 text-slate-500'
              }`}
            >
              {t('crisis.bailoutRepBtn', {
                rep: formatInteger(crisisBailoutRepCost),
              })}
            </button>
          </div>
        </section>
      )}

      {isFinalFormUnlocked && (
        <section className="rounded-2xl border-2 border-lime-400/80 bg-gradient-to-r from-lime-950/60 via-slate-900 to-purple-950/60 p-5 shadow-xl shadow-lime-950/40">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <span className="inline-block rounded-full border border-lime-400/50 bg-lime-400/15 px-2.5 py-0.5 text-[11px] font-bold text-lime-200">
                🧬 {t('finalForm.badge')}
              </span>
              <h2 className="mt-1.5 text-lg font-extrabold text-lime-200">
                {t('finalForm.title')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {t('finalForm.desc')}
              </p>
            </div>

            <button
              type="button"
              disabled={!canAffordFinalForm}
              onClick={onBuyFinalForm}
              className={`shrink-0 rounded-xl px-6 py-3.5 text-sm font-extrabold transition ${
                canAffordFinalForm
                  ? 'cursor-pointer bg-gradient-to-r from-lime-400 to-purple-400 text-slate-950 shadow-lg shadow-lime-500/30 hover:brightness-110 active:scale-95'
                  : 'cursor-not-allowed border border-slate-700 bg-slate-800 text-slate-400'
              }`}
            >
              {canAffordFinalForm
                ? t('finalForm.buyBtn', { cost: formatInteger(finalFormCost) })
                : t('finalForm.notEnoughBtn', { cost: formatInteger(finalFormCost) })}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
