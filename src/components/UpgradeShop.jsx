import { useMemo, useState } from 'react';
import {
  INFRA_FORMULAS,
  UPGRADES_CONFIG,
  getUpgradeCost,
} from '../config/gameConfig';
import { checkUpgradeUnlock, getUpgradeLevel } from '../hooks/useGameEngine';
import { getUpgradeDesc, getUpgradeName, t } from '../i18n';
import { formatInteger, formatNumber } from '../utils/format';

const ROUTE_TABS = [
  {
    id: 'infra',
    labelKey: 'upgrades.tabInfra',
    activeClass: 'border-cyan-400 bg-cyan-500/20 text-cyan-200',
    badgeClass: 'bg-cyan-400 text-slate-950',
    tierClass: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
    buyBtnClass: 'bg-cyan-400 hover:bg-cyan-300 text-slate-950',
  },
  {
    id: 'pr',
    labelKey: 'upgrades.tabPr',
    activeClass: 'border-indigo-400 bg-indigo-500/20 text-indigo-200',
    badgeClass: 'bg-indigo-400 text-slate-950',
    tierClass: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
    buyBtnClass: 'bg-indigo-400 hover:bg-indigo-300 text-slate-950',
  },
  {
    id: 'clean',
    labelKey: 'upgrades.tabClean',
    activeClass: 'border-emerald-400 bg-emerald-500/20 text-emerald-200',
    badgeClass: 'bg-emerald-400 text-slate-950',
    tierClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    buyBtnClass: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950',
  },
  {
    id: 'dump',
    labelKey: 'upgrades.tabDump',
    activeClass: 'border-amber-400 bg-amber-500/20 text-amber-200',
    badgeClass: 'bg-amber-400 text-slate-950',
    tierClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    buyBtnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
  },
  {
    id: 'drink',
    labelKey: 'upgrades.tabDrink',
    activeClass: 'border-lime-400 bg-lime-400/20 text-lime-200',
    badgeClass: 'bg-lime-400 text-slate-950',
    tierClass: 'border-lime-400/40 bg-lime-400/15 text-lime-300',
    buyBtnClass: 'bg-lime-400 hover:bg-lime-300 text-slate-950',
  },
];

function buildEffectBadges(upg, level, derived) {
  const effects = upg.effects || {};
  const isMaxed = level >= upg.maxLevel;
  const badges = [];

  if (effects.manualReactorAmountScale) {
    const cur = INFRA_FORMULAS.getManualProducePerClick(level);
    const next = INFRA_FORMULAS.getManualProducePerClick(level + 1);
    badges.push(
      isMaxed
        ? t('upgrades.effectManualProduceMax', { cur: formatNumber(cur) })
        : t('upgrades.effectManualProduceNext', {
            cur: formatNumber(cur),
            next: formatNumber(next),
          })
    );
  }
  if (effects.manualReactorCooldownReduceMs) {
    badges.push(
      t('upgrades.effectManualCd', {
        val: (effects.manualReactorCooldownReduceMs / 1000).toFixed(2),
      })
    );
  }
  if (effects.autoReactorScale) {
    const cur = INFRA_FORMULAS.getAutoProducePerSec(level);
    const next = INFRA_FORMULAS.getAutoProducePerSec(level + 1);
    badges.push(
      isMaxed
        ? t('upgrades.effectAutoProduceMax', { cur: formatNumber(cur) })
        : t('upgrades.effectAutoProduceNext', {
            cur: formatNumber(cur),
            next: formatNumber(next),
          })
    );
  }
  if (effects.tankCapacityScale) {
    const cur = INFRA_FORMULAS.getTankCapacity(level);
    const next = INFRA_FORMULAS.getTankCapacity(level + 1);
    badges.push(
      isMaxed
        ? t('upgrades.effectTankCapMax', { cur: formatInteger(cur) })
        : t('upgrades.effectTankCapNext', {
            cur: formatInteger(cur),
            next: formatInteger(next),
          })
    );
  }
  if (effects.unitRewardScale) {
    const cur = INFRA_FORMULAS.getUnitReward(level);
    const next = INFRA_FORMULAS.getUnitReward(level + 1);
    badges.push(
      isMaxed
        ? t('upgrades.effectUnitRewardMax', { cur: formatNumber(cur, 2) })
        : t('upgrades.effectUnitRewardNext', {
            cur: formatNumber(cur, 2),
            next: formatNumber(next, 2),
          })
    );
  }
  if (effects.manualCritChance) {
    badges.push(
      t('upgrades.effectCrit', {
        chance: Math.round(effects.manualCritChance * 100),
        mult: effects.manualCritMultiplierBonus.toFixed(1),
      })
    );
  }
  if (effects.overflowPenaltyReduceRatio) {
    badges.push(
      t('upgrades.effectOverflowGuard', {
        pct: (effects.overflowPenaltyReduceRatio * 100).toFixed(1),
        sec: effects.overflowIntervalAddSec.toFixed(1),
      })
    );
  }
  if (effects.unlockHoldToClick) {
    badges.push(t('upgrades.effectHoldClick'));
  }
  if (effects.mutationHasteFactor) {
    badges.push(t('upgrades.effectMutationHaste'));
  }
  if (effects.repSubsidyTier) {
    const cur = INFRA_FORMULAS.getRepSubsidyOffer(level, derived.rewardPerUnit);
    const next = INFRA_FORMULAS.getRepSubsidyOffer(level + 1, derived.rewardPerUnit);
    badges.push(
      isMaxed
        ? t('upgrades.effectRepSubsidyMax', {
            curRep: formatInteger(cur.repCost),
            curMoney: formatInteger(cur.moneyGain),
          })
        : t('upgrades.effectRepSubsidyNext', {
            curRep: formatInteger(cur.repCost),
            curMoney: formatInteger(cur.moneyGain),
            nextRep: formatInteger(next.repCost),
            nextMoney: formatInteger(next.moneyGain),
          })
    );
  }
  if (effects.repShieldDropBonus) {
    badges.push(t('upgrades.effectRepShieldBonus', { val: effects.repShieldDropBonus }));
  }
  if (effects.bowCostDiscountRatio) {
    badges.push(
      t('upgrades.effectBowCostDiscount', {
        val: (effects.bowCostDiscountRatio * 100).toFixed(1),
      })
    );
  }
  if (effects.bowDropBonus) {
    badges.push(t('upgrades.effectBowDropBonus', { val: effects.bowDropBonus }));
  }
  if (effects.naturalAlertDecayBonus) {
    badges.push(
      t('upgrades.effectNaturalDecay', {
        val: effects.naturalAlertDecayBonus.toFixed(2),
      })
    );
  }
  if (effects.prCooldownReduceMs) {
    badges.push(
      t('upgrades.effectPrCooldown', {
        val: (effects.prCooldownReduceMs / 1000).toFixed(2),
      })
    );
  }
  if (effects.repAuraPercentPer50) {
    badges.push(
      t('upgrades.effectGreenAura', {
        val: (effects.repAuraPercentPer50 * 100).toFixed(1),
        cap: Math.round((effects.repAuraCapPerLevel || 0.2) * 100),
      })
    );
  }

  // 三大处理路线通用词条
  if (effects.clickAmount) {
    badges.push(t('upgrades.effectClick', { val: formatNumber(effects.clickAmount, 0) }));
  }
  if (effects.cooldownReduceMs) {
    badges.push(
      t('upgrades.effectCooldown', { val: (effects.cooldownReduceMs / 1000).toFixed(2) })
    );
  }
  if (effects.autoDisposePerSec) {
    badges.push(t('upgrades.effectAuto', { val: formatNumber(effects.autoDisposePerSec, 1) }));
  }
  if (effects.rewardMultiplierBonus) {
    badges.push(
      t('upgrades.effectReward', { val: Math.round(effects.rewardMultiplierBonus * 100) })
    );
  }
  if (effects.globalRewardMultiplierBonus) {
    badges.push(
      t('upgrades.effectGlobalReward', {
        val: Math.round(effects.globalRewardMultiplierBonus * 100),
      })
    );
  }
  if (effects.autoReputationPerSec) {
    badges.push(
      t('upgrades.effectAutoRep', { val: formatNumber(effects.autoReputationPerSec, 1) })
    );
  }
  if (effects.autoAlertPerSec) {
    badges.push(
      t('upgrades.effectAutoAlert', { val: formatNumber(effects.autoAlertPerSec, 1) })
    );
  }
  if (effects.alertSuppressionPerSec) {
    badges.push(
      t('upgrades.effectSuppressAlert', {
        val: formatNumber(effects.alertSuppressionPerSec, 1),
      })
    );
  }
  if (effects.dumpAlertReductionRatio) {
    badges.push(
      t('upgrades.effectDumpAlertReduce', {
        val: Math.round(effects.dumpAlertReductionRatio * 100),
      })
    );
  }
  if (effects.autoMutationPerSec) {
    badges.push(
      t('upgrades.effectAutoMut', { val: formatNumber(effects.autoMutationPerSec, 1) })
    );
  }
  return badges;
}

export default function UpgradeShop({
  gameState,
  derived,
  forceUpgrade = false,
  onBuyUpgrade,
}) {
  const [activeRoute, setActiveRoute] = useState('infra');

  const affordableCounts = useMemo(() => {
    const counts = { infra: 0, pr: 0, clean: 0, dump: 0, drink: 0 };
    for (const route of Object.keys(UPGRADES_CONFIG)) {
      for (const upg of UPGRADES_CONFIG[route]) {
        const lvl = getUpgradeLevel(gameState, route, upg.id);
        if (lvl >= upg.maxLevel) continue;
        if (forceUpgrade) {
          counts[route] += 1;
          continue;
        }
        const { unlocked } = checkUpgradeUnlock(upg, gameState);
        if (!unlocked) continue;
        if (gameState.money >= getUpgradeCost(upg, lvl)) {
          counts[route] += 1;
        }
      }
    }
    return counts;
  }, [forceUpgrade, gameState]);

  const currentTab = ROUTE_TABS.find((tab) => tab.id === activeRoute) || ROUTE_TABS[0];
  const upgrades = UPGRADES_CONFIG[activeRoute] || [];
  const showTierTag = activeRoute === 'clean' || activeRoute === 'dump' || activeRoute === 'drink';

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="text-base font-bold text-slate-100">
          {t('upgrades.sectionTitle')}
        </h2>

        <div className="flex flex-wrap gap-2">
          {ROUTE_TABS.map((tab) => {
            const isActive = tab.id === activeRoute;
            const count = affordableCounts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveRoute(tab.id)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  isActive
                    ? tab.activeClass
                    : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:border-slate-600 hover:text-slate-100'
                }`}
              >
                <span>{t(tab.labelKey)}</span>
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${tab.badgeClass}`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
        {upgrades.map((upg) => {
          const level = getUpgradeLevel(gameState, activeRoute, upg.id);
          const isMaxed = level >= upg.maxLevel;
          const unlockInfo = checkUpgradeUnlock(upg, gameState);
          const cost = getUpgradeCost(upg, level);
          const canBuy = unlockInfo.unlocked && !isMaxed && gameState.money >= cost;
          const effectBadges = buildEffectBadges(upg, level, derived);

          return (
            <div
              key={upg.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                !unlockInfo.unlocked
                  ? 'border-slate-800 bg-slate-950/60 opacity-75'
                  : isMaxed
                    ? 'border-slate-700 bg-slate-900/70'
                    : canBuy
                      ? 'border-slate-600 bg-slate-900 shadow-md shadow-black/30'
                      : 'border-slate-800 bg-slate-900/80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {showTierTag && (
                      <span
                        className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${currentTab.tierClass}`}
                      >
                        T{upg.tier}
                      </span>
                    )}
                    <h3 className="text-sm font-bold text-slate-100">{getUpgradeName(upg)}</h3>
                  </div>

                  <span className="shrink-0 font-mono text-xs font-semibold text-slate-400">
                    {isMaxed
                      ? t('upgrades.maxedText')
                      : t('upgrades.levelText', { current: level, max: upg.maxLevel })}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-400">{getUpgradeDesc(upg)}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {effectBadges.map((badge) => (
                    <span
                      key={badge}
                      className="rounded-lg border border-slate-700/80 bg-slate-950/80 px-2 py-1 font-mono text-[11px] text-slate-200"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                {isMaxed ? (
                  <div className="rounded-xl border border-slate-700 bg-slate-800/60 py-2.5 text-center text-xs font-bold text-slate-300">
                    {t('upgrades.maxedText')}
                  </div>
                ) : forceUpgrade ? (
                  <div className="space-y-1.5">
                    {!unlockInfo.unlocked && (
                      <div className="rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-1.5 text-[10px] text-slate-400">
                        {unlockInfo.reasons.join(' · ')}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => onBuyUpgrade(activeRoute, upg.id, true)}
                      className="w-full cursor-pointer rounded-xl bg-fuchsia-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md shadow-fuchsia-950/40 transition hover:bg-fuchsia-300 active:scale-95"
                    >
                      {t('upgrades.forceUpgradeBtn')}
                    </button>
                  </div>
                ) : !unlockInfo.unlocked ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/90 px-3 py-2 text-[11px] text-amber-300/90">
                    <div className="font-semibold">{t('upgrades.lockedTitle')}</div>
                    {unlockInfo.reasons.map((reason) => (
                      <div key={reason} className="mt-0.5 text-slate-400">
                        · {reason}
                      </div>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onBuyUpgrade(activeRoute, upg.id, false)}
                    className={`w-full rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      canBuy
                        ? `cursor-pointer active:scale-95 ${currentTab.buyBtnClass}`
                        : 'cursor-not-allowed border border-slate-700 bg-slate-800 text-slate-400'
                    }`}
                  >
                    {canBuy
                      ? t('upgrades.buyBtn', { cost: formatInteger(cost) })
                      : t('upgrades.notEnoughBtn', { cost: formatInteger(cost) })}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
