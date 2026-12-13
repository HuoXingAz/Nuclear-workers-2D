import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CRISIS_CONFIG,
  DISPOSAL_METHODS,
  ENDING_THRESHOLDS,
  GAME_META,
  INFRA_FORMULAS,
  INITIAL_STATE,
  MUTATION_ALERT_CONFIG,
  OCEAN_POLLUTION_CONFIG,
  OVERFLOW_CONFIG,
  PUBLIC_RELATIONS_CONFIG,
  RANDOM_EVENTS_CONFIG,
  REACTOR_BASE,
  STATUS_METERS,
  TIME_CONFIG,
  UPGRADES_CONFIG,
  getUpgradeCost,
} from '../config/gameConfig';
import { getUpgradeName, t } from '../i18n';
import { formatInteger, formatNumber } from '../utils/format';
import { soundEngine } from '../utils/soundEngine';
import {
  getNextEventIntervalSec,
  pickWeightedRandomEvent,
  resolveDecisionEvent,
  triggerRandomEvent,
} from '../utils/randomEvents';

function round2(num) {
  return Math.round(num * 100) / 100;
}

function createLogEntry(type, message, i18nKey = null, i18nParams = null) {
  const now = new Date();
  const time = now.toTimeString().slice(0, 8);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    time,
    type,
    message,
    i18nKey,
    i18nParams,
  };
}

function saveStateNow(state) {
  try {
    window.localStorage.setItem(GAME_META.storageKey, JSON.stringify(state));
  } catch {
    // 忽略隐私模式或配额异常
  }
}

export function findUpgradeById(upgradeId) {
  for (const route of Object.keys(UPGRADES_CONFIG)) {
    const found = UPGRADES_CONFIG[route].find((u) => u.id === upgradeId);
    if (found) return found;
  }
  return null;
}

export function getUpgradeLevel(state, route, upgradeId) {
  return state.upgrades?.[route]?.[upgradeId] || 0;
}

export function checkUpgradeUnlock(upgrade, state) {
  if (!upgrade.requires) {
    return { unlocked: true, reasons: [] };
  }

  const reasons = [];
  const { upgradeId, minLevel, minReputation, minMutation } = upgrade.requires;

  if (upgradeId) {
    const prevUpgrade = findUpgradeById(upgradeId);
    const owned = prevUpgrade
      ? getUpgradeLevel(state, prevUpgrade.route, prevUpgrade.id)
      : 0;
    if (owned < (minLevel || 1)) {
      reasons.push(
        t('upgrades.requireUpgrade', {
          name: prevUpgrade ? getUpgradeName(prevUpgrade) : upgradeId,
          level: minLevel || 1,
        })
      );
    }
  }

  if (typeof minReputation === 'number' && state.reputation < minReputation) {
    reasons.push(t('upgrades.requireReputation', { value: minReputation }));
  }

  if (typeof minMutation === 'number' && state.mutation < minMutation) {
    reasons.push(t('upgrades.requireMutation', { value: minMutation }));
  }

  return {
    unlocked: reasons.length === 0,
    reasons,
  };
}

export function computeDerived(state) {
  const clock = TIME_CONFIG.getClock(state.elapsedRealSec || 0);

  // 1. 独立厂区基建科技等级
  const clickAmtLv = getUpgradeLevel(state, 'infra', 'infra_click_amt');
  const clickCdLv = getUpgradeLevel(state, 'infra', 'infra_click_cd');
  const autoProdLv = getUpgradeLevel(state, 'infra', 'infra_auto_prod');
  const tankCapLv = getUpgradeLevel(state, 'infra', 'infra_tank_cap');
  const unitRewardLv = getUpgradeLevel(state, 'infra', 'infra_unit_reward');
  const critLv = getUpgradeLevel(state, 'infra', 'infra_crit');
  const guardLv = getUpgradeLevel(state, 'infra', 'infra_overflow_guard');
  const holdClickLv = getUpgradeLevel(state, 'infra', 'infra_hold_click');
  const multiHandLv = getUpgradeLevel(state, 'infra', 'infra_multi_hand');
  const hasHoldToClick = holdClickLv >= 1;

  // 2. 公关与补贴科技等级
  const repCashLv = getUpgradeLevel(state, 'pr', 'pr_rep_cash');
  const repShieldLv = getUpgradeLevel(state, 'pr', 'pr_rep_shield');
  const bowCostLv = getUpgradeLevel(state, 'pr', 'pr_bow_cost');
  const bowPowerLv = getUpgradeLevel(state, 'pr', 'pr_bow_power');
  const gossipLv = getUpgradeLevel(state, 'pr', 'pr_gossip_decay');
  const prCdLv = getUpgradeLevel(state, 'pr', 'pr_action_cd');
  const greenAuraLv = getUpgradeLevel(state, 'pr', 'pr_green_aura');

  const manualReactorAmount = INFRA_FORMULAS.getManualProducePerClick(clickAmtLv);
  const wastewaterPerSecond = INFRA_FORMULAS.getAutoProducePerSec(autoProdLv);
  const tankCapacity = INFRA_FORMULAS.getTankCapacity(tankCapLv);
  const rewardPerUnit = INFRA_FORMULAS.getUnitReward(unitRewardLv);

  // 从配置中直接读取参数，避免逻辑与配置文件数值脱节
  const getEff = (id) => findUpgradeById(id)?.effects || {};

  // 手搓暴击与多手变异冷却加速
  const critEff = getEff('infra_crit');
  const critChance = Math.min(0.5, critLv * (critEff.manualCritChance || 0.05));
  const critMultiplier =
    critLv > 0
      ? round2(2.0 + critLv * (critEff.manualCritMultiplierBonus || 0.2))
      : 1;
  const multiHandEff = getEff('infra_multi_hand');
  const mutationHasteRatio =
    multiHandLv > 0 && state.mutation > 0
      ? Math.min(
          0.5,
          multiHandLv *
            (multiHandEff.mutationHasteFactor || 0.05) *
            Math.log10(1 + state.mutation) *
            0.18
        )
      : 0;

  const isPowerSurgeActive = (state.powerSurgeRemainingSec || 0) > 0.05;
  const isAdrenalineActive = (state.adrenalineRemainingSec || 0) > 0.05;
  const powerSurgeMult = isPowerSurgeActive
    ? RANDOM_EVENTS_CONFIG.powerSurgeMultiplier
    : 1;
  const adrenalineCdMult = isAdrenalineActive
    ? RANDOM_EVENTS_CONFIG.adrenalineCooldownMultiplier
    : 1;

  const clickCdEff = getEff('infra_click_cd');
  const baseManualReactorCd = Math.max(
    REACTOR_BASE.minManualCooldownMs,
    REACTOR_BASE.manualCooldownMs -
      clickCdLv * (clickCdEff.manualReactorCooldownReduceMs || 85)
  );
  const manualReactorCooldownMs = Math.max(
    80,
    Math.round(
      Math.max(
        REACTOR_BASE.minManualCooldownMs,
        Math.round(baseManualReactorCd * (1 - mutationHasteRatio))
      ) * adrenalineCdMult
    )
  );

  // 爆仓应急兜底参数（基础扣款与 3 秒净积水溢出量挂钩，在净积水计算完成后合成最终罚款）
  const guardEff = getEff('infra_overflow_guard');
  const overflowGuardRatio = Math.min(
    OVERFLOW_CONFIG.maxGuardReductionRatio,
    guardLv * (guardEff.overflowPenaltyReduceRatio || 0.065)
  );
  const overflowIntervalSec = round2(
    OVERFLOW_CONFIG.basePenaltyIntervalSec +
      guardLv * (guardEff.overflowIntervalAddSec || 0.5)
  );
  const overflowAlertPenalty = round2(
    OVERFLOW_CONFIG.baseAlertPenalty * (1 - overflowGuardRatio)
  );

  // 海水污染度及其对公关花费与环保补贴的反噬倍率
  const oceanPollution = OCEAN_POLLUTION_CONFIG.getPollutionPercent(
    state.totalDumpDisposed || 0
  );
  const prPollutionCostMultiplier =
    OCEAN_POLLUTION_CONFIG.getPrCostMultiplier(oceanPollution);
  const subsidyPollutionMultiplier =
    OCEAN_POLLUTION_CONFIG.getSubsidyMultiplier(oceanPollution);

  // 公关与声望补贴参数（随海水污染动态涨价 / 缩水）
  const rawSubsidy = INFRA_FORMULAS.getRepSubsidyOffer(repCashLv, rewardPerUnit);
  const repSubsidy = {
    repCost: rawSubsidy.repCost,
    moneyGain: Math.max(
      1,
      Math.round(rawSubsidy.moneyGain * subsidyPollutionMultiplier)
    ),
  };
  const repShieldEff = getEff('pr_rep_shield');
  const repShieldDrop = round2(
    PUBLIC_RELATIONS_CONFIG.repShield.baseAlertDrop +
      repShieldLv * (repShieldEff.repShieldDropBonus || 2.5)
  );
  const bowCostEff = getEff('pr_bow_cost');
  const bowCostDiscount = Math.min(
    PUBLIC_RELATIONS_CONFIG.bowPress.maxCostDiscountRatio,
    bowCostLv * (bowCostEff.bowCostDiscountRatio || 0.065)
  );
  const bowPowerEff = getEff('pr_bow_power');
  const bowPressDrop = round2(
    PUBLIC_RELATIONS_CONFIG.bowPress.baseAlertDrop +
      bowPowerLv * (bowPowerEff.bowDropBonus || 2.5)
  );
  const gossipEff = getEff('pr_gossip_decay');
  const naturalAlertDecayPerSec = round2(
    PUBLIC_RELATIONS_CONFIG.naturalDecayPerSec +
      gossipLv * (gossipEff.naturalAlertDecayBonus || 0.18)
  );
  const prCdEff = getEff('pr_action_cd');
  const prActionCooldownMs = Math.max(
    PUBLIC_RELATIONS_CONFIG.minActionCooldownMs,
    PUBLIC_RELATIONS_CONFIG.baseActionCooldownMs -
      prCdLv * (prCdEff.prCooldownReduceMs || 250)
  );
  const auraEff = getEff('pr_green_aura');
  const greenAuraCap = greenAuraLv * (auraEff.repAuraCapPerLevel || 0.2);
  const greenAuraBonus =
    greenAuraLv > 0
      ? Math.min(
          greenAuraCap,
          greenAuraLv *
            (auraEff.repAuraPercentPer50 || 0.006) *
            Math.floor(state.reputation / 50)
        )
      : 0;

  // 3. 三大处理路线数值聚合
  const methodStats = {};
  for (const m of DISPOSAL_METHODS) {
    methodStats[m.id] = {
      clickAmount: m.amountPerClick,
      cooldownMs: m.cooldownMs,
      minCooldownMs: m.minCooldownMs || 0,
      rewardMultiplier: m.rewardMultiplier,
      effectiveRewardMultiplier: m.rewardMultiplier,
      autoDisposePerSec: 0,
      reputationDelta: m.reputationDelta,
      alertDelta: m.alertDelta,
      mutationDelta: m.mutationDelta,
    };
  }

  let globalRewardBonus = greenAuraBonus;
  let autoReputationPerSec = 0;
  let autoDumpAlertPerSec = 0;
  let cleanAlertSuppressionPerSec = 0;
  let dumpPrSuppressionPerSec = 0;
  let dumpAlertReductionRatio = 0;
  let autoMutationPerSec = 0;

  for (const route of ['clean', 'dump', 'drink']) {
    const list = UPGRADES_CONFIG[route];
    for (const upg of list) {
      const lvl = getUpgradeLevel(state, route, upg.id);
      if (lvl <= 0) continue;

      const eff = upg.effects || {};
      const target = methodStats[route];

      if (eff.clickAmount) {
        target.clickAmount += lvl * eff.clickAmount;
      }
      if (eff.cooldownReduceMs) {
        target.cooldownMs = Math.max(
          target.minCooldownMs,
          target.cooldownMs - lvl * eff.cooldownReduceMs
        );
      }
      if (eff.autoDisposePerSec) {
        target.autoDisposePerSec += lvl * eff.autoDisposePerSec;
      }
      if (eff.rewardMultiplierBonus) {
        target.rewardMultiplier += lvl * eff.rewardMultiplierBonus;
      }
      if (eff.globalRewardMultiplierBonus) {
        globalRewardBonus += lvl * eff.globalRewardMultiplierBonus;
      }
      if (eff.autoReputationPerSec) {
        autoReputationPerSec += lvl * eff.autoReputationPerSec;
      }
      if (eff.autoAlertPerSec) {
        autoDumpAlertPerSec += lvl * eff.autoAlertPerSec;
      }
      if (eff.alertSuppressionPerSec) {
        if (route === 'clean') {
          cleanAlertSuppressionPerSec += lvl * eff.alertSuppressionPerSec;
        } else {
          dumpPrSuppressionPerSec += lvl * eff.alertSuppressionPerSec;
        }
      }
      if (eff.dumpAlertReductionRatio) {
        dumpAlertReductionRatio = Math.min(
          0.7,
          dumpAlertReductionRatio + lvl * eff.dumpAlertReductionRatio
        );
      }
      if (eff.autoMutationPerSec) {
        autoMutationPerSec += lvl * eff.autoMutationPerSec;
      }
    }
  }

  for (const key of Object.keys(methodStats)) {
    methodStats[key].effectiveRewardMultiplier =
      methodStats[key].rewardMultiplier *
      (1 + globalRewardBonus) *
      powerSurgeMult;
    if (methodStats[key].cooldownMs > 0) {
      const afterHaste = Math.max(
        methodStats[key].minCooldownMs,
        Math.round(methodStats[key].cooldownMs * (1 - mutationHasteRatio))
      );
      methodStats[key].cooldownMs = Math.max(
        methodStats[key].minCooldownMs > 0 ? 80 : 0,
        Math.round(afterHaste * adrenalineCdMult)
      );
    }
  }
  methodStats.dump.alertDelta = round2(
    methodStats.dump.alertDelta *
      (1 - dumpAlertReductionRatio) *
      clock.dumpAlertMultiplier
  );

  // 三大路线自动化开关状态
  const cleanAutoEnabled = state.cleanAutoEnabled !== false;
  const drinkAutoEnabled = state.drinkAutoEnabled !== false;
  const dumpAutoMode = ['all', 'night', 'off'].includes(state.dumpAutoMode)
    ? state.dumpAutoMode
    : 'all';
  const isAutoDumpOff = dumpAutoMode === 'off';
  const isAutoDumpPausedByDay = dumpAutoMode === 'night' && clock.isDay;
  const isAutoDumpStopped = isAutoDumpOff || isAutoDumpPausedByDay;

  const activeAutoCleanPerSec = cleanAutoEnabled
    ? methodStats.clean.autoDisposePerSec
    : 0;
  const activeAutoDumpPerSec = isAutoDumpStopped
    ? 0
    : methodStats.dump.autoDisposePerSec;
  const activeAutoDrinkPerSec = drinkAutoEnabled
    ? methodStats.drink.autoDisposePerSec
    : 0;

  const activeAutoReputationPerSec = cleanAutoEnabled ? autoReputationPerSec : 0;
  const activeAutoMutationPerSec = drinkAutoEnabled ? autoMutationPerSec : 0;
  const activeAutoDumpAlertPerSec = isAutoDumpStopped
    ? 0
    : autoDumpAlertPerSec * clock.dumpAlertMultiplier;
  const alertSuppressionPerSec =
    dumpPrSuppressionPerSec +
    (cleanAutoEnabled ? cleanAlertSuppressionPerSec : 0);

  // 高辐射变异引发“怪兽目击”舆论警报（思路 A）
  const mutationAlertPerSec = MUTATION_ALERT_CONFIG.getAlertPerSec(
    state.mutation || 0
  );

  const totalAutoDisposePerSec =
    activeAutoCleanPerSec + activeAutoDumpPerSec + activeAutoDrinkPerSec;

  // 发布会资金与环保奖状声望消耗：随厂区实际规模（产水/处理产值）与海水污染动态上涨，确保中后期公关降费与自动公关科技极具价值
  const totalInstalledAutoDispose =
    methodStats.clean.autoDisposePerSec +
    methodStats.dump.autoDisposePerSec +
    methodStats.drink.autoDisposePerSec;
  const plantScaleFlowPerSec = Math.max(
    wastewaterPerSecond,
    totalInstalledAutoDispose
  );
  const rawBowPressCost =
    PUBLIC_RELATIONS_CONFIG.bowPress.baseCostMultiplier * rewardPerUnit +
    plantScaleFlowPerSec *
      rewardPerUnit *
      PUBLIC_RELATIONS_CONFIG.bowPress.plantScaleSecondsFactor;
  const bowPressCost = Math.max(
    1,
    Math.ceil(rawBowPressCost * (1 - bowCostDiscount) * prPollutionCostMultiplier)
  );

  const rawRepShieldCost =
    PUBLIC_RELATIONS_CONFIG.repShield.reputationCost +
    autoReputationPerSec *
      PUBLIC_RELATIONS_CONFIG.repShield.autoRepSecondsFactor;
  const repShieldCost = Math.ceil(rawRepShieldCost * prPollutionCostMultiplier);

  // 监管停产紧急公关解封费用 & 血肉飞升终极形态解锁条件
  const crisisBailoutMoneyCost = Math.max(
    1,
    Math.ceil(bowPressCost * CRISIS_CONFIG.bailoutMoneyMultiplier)
  );
  const crisisBailoutRepCost = Math.max(
    1,
    Math.ceil(repShieldCost * CRISIS_CONFIG.bailoutRepMultiplier)
  );
  const isShutdown = (state.shutdownRemainingSec || 0) > 0.01;
  const drinkT5Lv = getUpgradeLevel(state, 'drink', 'drink_5');
  const isFinalFormUnlocked =
    !state.finalFormPurchased &&
    drinkT5Lv >= ENDING_THRESHOLDS.ascension.requiredDrinkT5Level &&
    state.mutation >= ENDING_THRESHOLDS.ascension.requiredMutation;

  const netWastewaterPerSec = wastewaterPerSecond - totalAutoDisposePerSec;
  const overflowMoneyPenalty = Math.max(
    1,
    Math.floor(
      (OVERFLOW_CONFIG.baseMoneyPenaltyMultiplier +
        Math.max(0, netWastewaterPerSec) * OVERFLOW_CONFIG.netSpillSecondsFactor) *
        rewardPerUnit *
        (1 - overflowGuardRatio)
    )
  );
  const effectiveAutoScale =
    totalAutoDisposePerSec <= 0
      ? 0
      : state.wastewater > 0.1 || wastewaterPerSecond >= totalAutoDisposePerSec
        ? 1
        : wastewaterPerSecond / totalAutoDisposePerSec;

  const estimatedAutoIncomePerSec =
    (activeAutoCleanPerSec * methodStats.clean.effectiveRewardMultiplier +
      activeAutoDumpPerSec * methodStats.dump.effectiveRewardMultiplier +
      activeAutoDrinkPerSec * methodStats.drink.effectiveRewardMultiplier) *
    rewardPerUnit *
    effectiveAutoScale;

  const fillRatio = Math.min(1, state.wastewater / tankCapacity);
  const isOverflowing = state.wastewater >= tankCapacity - 0.001;
  const isWarning = !isOverflowing && fillRatio >= OVERFLOW_CONFIG.warningRatio;
  const totalAlertSuppressionPerSec =
    alertSuppressionPerSec + naturalAlertDecayPerSec;

  return {
    clock,
    manualReactorAmount,
    manualReactorCooldownMs,
    wastewaterPerSecond,
    tankCapacity,
    rewardPerUnit,
    critChance,
    critMultiplier,
    hasHoldToClick,
    mutationHasteRatio,
    overflowIntervalSec,
    overflowMoneyPenalty,
    overflowAlertPenalty,
    repSubsidy,
    repShieldCost,
    repShieldDrop,
    bowPressCost,
    bowPressDrop,
    crisisBailoutMoneyCost,
    crisisBailoutRepCost,
    isShutdown,
    isFinalFormUnlocked,
    isPowerSurgeActive,
    isAdrenalineActive,
    prPollutionCostMultiplier,
    subsidyPollutionMultiplier,
    prActionCooldownMs,
    greenAuraBonus,
    naturalAlertDecayPerSec,
    oceanPollution,
    methodStats,
    globalRewardBonus,
    totalAutoDisposePerSec,
    netWastewaterPerSec,
    estimatedAutoIncomePerSec,
    autoReputationPerSec: activeAutoReputationPerSec,
    autoDumpAlertPerSec: activeAutoDumpAlertPerSec,
    activeAutoCleanPerSec,
    activeAutoDumpPerSec,
    activeAutoDrinkPerSec,
    cleanAutoEnabled,
    drinkAutoEnabled,
    isAutoDumpOff,
    isAutoDumpPausedByDay,
    mutationAlertPerSec,
    alertSuppressionPerSec,
    totalAlertSuppressionPerSec,
    dumpAlertReductionRatio,
    autoMutationPerSec: activeAutoMutationPerSec,
    effectiveAutoReputationPerSec: activeAutoReputationPerSec * effectiveAutoScale,
    effectiveAutoMutationPerSec: activeAutoMutationPerSec * effectiveAutoScale,
    effectiveNetAlertPerSec:
      activeAutoDumpAlertPerSec * effectiveAutoScale +
      mutationAlertPerSec -
      totalAlertSuppressionPerSec,
    fillRatio,
    isOverflowing,
    isWarning,
  };
}

function loadSavedState() {
  try {
    const raw = window.localStorage.getItem(GAME_META.storageKey);
    if (!raw) {
      return {
        ...INITIAL_STATE,
        upgrades: { infra: {}, pr: {}, clean: {}, dump: {}, drink: {} },
      };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return {
        ...INITIAL_STATE,
        upgrades: { infra: {}, pr: {}, clean: {}, dump: {}, drink: {} },
      };
    }

    const safeNumber = (val, fallback) =>
      typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : fallback;

    const sanitizedUpgrades = {
      infra: {},
      pr: {},
      clean: {},
      dump: {},
      drink: {},
    };
    if (parsed.upgrades && typeof parsed.upgrades === 'object') {
      for (const route of Object.keys(UPGRADES_CONFIG)) {
        const routeSaved = parsed.upgrades[route];
        if (!routeSaved || typeof routeSaved !== 'object') continue;
        for (const upg of UPGRADES_CONFIG[route]) {
          const lvl = Math.floor(safeNumber(routeSaved[upg.id], 0));
          if (lvl > 0) {
            sanitizedUpgrades[route][upg.id] = Math.min(upg.maxLevel, lvl);
          }
        }
      }
    }

    const tankCapLv = sanitizedUpgrades.infra.infra_tank_cap || 0;
    const savedCapacity = INFRA_FORMULAS.getTankCapacity(tankCapLv);

    return {
      ...INITIAL_STATE,
      wastewater: Math.min(
        savedCapacity,
        safeNumber(parsed.wastewater, INITIAL_STATE.wastewater)
      ),
      money: safeNumber(parsed.money, INITIAL_STATE.money),
      reputation: safeNumber(parsed.reputation, INITIAL_STATE.reputation),
      alert: Math.min(
        STATUS_METERS.alert.maxDisplay,
        safeNumber(parsed.alert, INITIAL_STATE.alert)
      ),
      mutation: safeNumber(parsed.mutation, INITIAL_STATE.mutation),
      totalDisposed: safeNumber(parsed.totalDisposed, INITIAL_STATE.totalDisposed),
      totalCleanDisposed: safeNumber(
        parsed.totalCleanDisposed,
        INITIAL_STATE.totalCleanDisposed
      ),
      totalDumpDisposed: safeNumber(
        parsed.totalDumpDisposed,
        INITIAL_STATE.totalDumpDisposed
      ),
      totalDrinkDisposed: safeNumber(
        parsed.totalDrinkDisposed,
        INITIAL_STATE.totalDrinkDisposed
      ),
      overflowCount: safeNumber(parsed.overflowCount, INITIAL_STATE.overflowCount),
      elapsedRealSec: safeNumber(parsed.elapsedRealSec, INITIAL_STATE.elapsedRealSec),
      dumpAutoMode: ['all', 'night', 'off'].includes(parsed.dumpAutoMode)
        ? parsed.dumpAutoMode
        : parsed.dumpNightOnly
          ? 'night'
          : 'all',
      cleanAutoEnabled: parsed.cleanAutoEnabled !== false,
      drinkAutoEnabled: parsed.drinkAutoEnabled !== false,
      shutdownCount: safeNumber(parsed.shutdownCount, 0),
      shutdownRemainingSec: safeNumber(parsed.shutdownRemainingSec, 0),
      lastShutdownFine: safeNumber(parsed.lastShutdownFine, 0),
      finalFormPurchased: Boolean(parsed.finalFormPurchased),
      triggeredEndings: Array.isArray(parsed.triggeredEndings)
        ? parsed.triggeredEndings.filter((x) => typeof x === 'string')
        : [],
      powerSurgeRemainingSec: safeNumber(parsed.powerSurgeRemainingSec, 0),
      adrenalineRemainingSec: safeNumber(parsed.adrenalineRemainingSec, 0),
      upgrades: sanitizedUpgrades,
    };
  } catch {
    return {
      ...INITIAL_STATE,
      upgrades: { infra: {}, pr: {}, clean: {}, dump: {}, drink: {} },
    };
  }
}

export function useGameEngine() {
  const [gameState, setGameState] = useState(() => loadSavedState());
  const [isStarted, setIsStarted] = useState(false);
  const [logs, setLogs] = useState(() => [
    createLogEntry('info', t('log.welcome'), 'log.welcome'),
  ]);
  const [cooldowns, setCooldowns] = useState({});
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lastOverflowFlashAt, setLastOverflowFlashAt] = useState(0);
  const [overflowCooldownUntil, setOverflowCooldownUntil] = useState(0);
  const [activeEndingId, setActiveEndingId] = useState(null);
  const [activeRandomEvent, setActiveRandomEvent] = useState(null);
  const [floatingTexts, setFloatingTexts] = useState([]);
  const [isMuted, setIsMuted] = useState(() => soundEngine.isMuted());

  const stateRef = useRef(gameState);
  const isStartedRef = useRef(isStarted);
  const cooldownsRef = useRef(cooldowns);
  const lastTickRef = useRef(Date.now());
  const overflowCooldownUntilRef = useRef(0);
  const activeRandomEventRef = useRef(null);
  const nextRandomEventSecRef = useRef(45);
  const adminEventCursorRef = useRef(0);

  const commitState = useCallback((nextState, saveImmediately = false) => {
    stateRef.current = nextState;
    setGameState(nextState);
    if (saveImmediately) {
      saveStateNow(nextState);
    }
  }, []);

  const pushLogs = useCallback((newEntries) => {
    if (!newEntries.length) return;
    setLogs((prev) => [...newEntries, ...prev].slice(0, GAME_META.maxEventLogs));
  }, []);

  const toggleMute = useCallback(() => {
    const next = soundEngine.setMuted(!soundEngine.isMuted());
    setIsMuted(next);
    if (!next) {
      soundEngine.playPrAction();
    }
  }, []);

  // 飘字特效发射器（带轻微随机偏移，长按连点也不糊成一团）
  const spawnFloatingText = useCallback((text, tone = 'money', coords = null, isCrit = false) => {
    const fallbackX = typeof window !== 'undefined' ? window.innerWidth * 0.5 : 400;
    const fallbackY = typeof window !== 'undefined' ? window.innerHeight * 0.42 : 300;
    const jitterX = (Math.random() - 0.5) * 44;
    const jitterY = (Math.random() - 0.5) * 14;
    const x = (coords?.x ?? fallbackX) + jitterX;
    const y = (coords?.y ?? fallbackY) - 10 + jitterY;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    setFloatingTexts((prev) =>
      [...prev, { id, text, tone, x, y, isCrit }].slice(-28)
    );
    window.setTimeout(
      () => {
        setFloatingTexts((prev) => prev.filter((item) => item.id !== id));
      },
      isCrit ? 1080 : 880
    );
  }, []);

  // 检查是否满足任一结局触发条件（已触发过的结局在无尽模式下不再重复弹窗）
  const evaluateEndings = useCallback((state, stats) => {
    const triggered = state.triggeredEndings || [];
    const cleanT5 = getUpgradeLevel(state, 'clean', 'clean_5');
    const dumpT5 = getUpgradeLevel(state, 'dump', 'dump_5');
    const drinkT5 = getUpgradeLevel(state, 'drink', 'drink_5');

    if (
      state.finalFormPurchased &&
      drinkT5 >= ENDING_THRESHOLDS.ascension.requiredDrinkT5Level &&
      state.mutation >= ENDING_THRESHOLDS.ascension.requiredMutation &&
      !triggered.includes(ENDING_THRESHOLDS.ascension.id)
    ) {
      return ENDING_THRESHOLDS.ascension.id;
    }

    const utopiaAlreadyTriggered =
      triggered.includes(ENDING_THRESHOLDS.utopia.idTrue) ||
      triggered.includes(ENDING_THRESHOLDS.utopia.idFake);
    if (
      !utopiaAlreadyTriggered &&
      cleanT5 >= ENDING_THRESHOLDS.utopia.requiredCleanT5Level &&
      state.reputation >= ENDING_THRESHOLDS.utopia.requiredReputation
    ) {
      return stats.oceanPollution < ENDING_THRESHOLDS.utopia.trueEndingMaxPollution
        ? ENDING_THRESHOLDS.utopia.idTrue
        : ENDING_THRESHOLDS.utopia.idFake;
    }

    if (
      !triggered.includes(ENDING_THRESHOLDS.wasteland.id) &&
      dumpT5 >= ENDING_THRESHOLDS.wasteland.requiredDumpT5Level &&
      state.totalDumpDisposed >= ENDING_THRESHOLDS.wasteland.requiredDumpTotal &&
      stats.oceanPollution >= ENDING_THRESHOLDS.wasteland.requiredOceanPollution
    ) {
      return ENDING_THRESHOLDS.wasteland.id;
    }

    return null;
  }, []);

  const triggerEndingNow = useCallback(
    (endingId, stateSnapshot) => {
      isStartedRef.current = false;
      setIsStarted(false);
      const already = stateSnapshot.triggeredEndings || [];
      const nextTriggered = already.includes(endingId)
        ? already
        : [...already, endingId];
      commitState({ ...stateSnapshot, triggeredEndings: nextTriggered }, true);
      setActiveEndingId(endingId);
      soundEngine.playEnding(endingId);
      pushLogs([
        createLogEntry(
          'warning',
          t('log.endingUnlocked', { title: t(`endings.${endingId}.title`) })
        ),
      ]);
    },
    [commitState, pushLogs]
  );

  const derived = useMemo(() => computeDerived(gameState), [gameState]);

  const hasSavedProgress = useMemo(() => {
    const hasUpgrades = Object.keys(gameState.upgrades || {}).some(
      (route) => Object.keys(gameState.upgrades[route] || {}).length > 0
    );
    return (
      hasUpgrades ||
      gameState.totalDisposed > 0 ||
      gameState.overflowCount > 0 ||
      (gameState.elapsedRealSec || 0) > 0 ||
      gameState.money !== INITIAL_STATE.money ||
      gameState.wastewater !== INITIAL_STATE.wastewater ||
      gameState.reputation > 0 ||
      gameState.alert > 0 ||
      gameState.mutation > 0
    );
  }, [gameState]);

  // 核心时间循环：自动核反应（解锁后）+ 自动处理 + 警报衰减/压制 + 爆仓惩罚
  useEffect(() => {
    if (!isStarted) return undefined;

    lastTickRef.current = Date.now();

    const timer = window.setInterval(() => {
      const currentNow = Date.now();
      const dtSec = Math.min(
        1,
        Math.max(0, (currentNow - lastTickRef.current) / 1000)
      );
      lastTickRef.current = currentNow;
      setNowMs(currentNow);

      const prev = stateRef.current;
      const prevClock = TIME_CONFIG.getClock(prev.elapsedRealSec || 0);
      const nextElapsedRealSec = round2((prev.elapsedRealSec || 0) + dtSec);
      const nextClock = TIME_CONFIG.getClock(nextElapsedRealSec);

      const stats = computeDerived(prev);
      const pendingLogs = [];

      if (prevClock.isDay && nextClock.isNight) {
        pendingLogs.push(createLogEntry('info', t('log.nightFall')));
      } else if (prevClock.isNight && nextClock.isDay) {
        pendingLogs.push(createLogEntry('warning', t('log.dawnBreak')));
      }

      // 若处于监管部门强制停产封条中：冻结全部产水、处理与爆仓，仅推进封条倒计时与时钟
      if ((prev.shutdownRemainingSec || 0) > 0.01) {
        const nextRemaining = Math.max(
          0,
          round2((prev.shutdownRemainingSec || 0) - dtSec)
        );
        let nextAlert = prev.alert;
        if (nextRemaining <= 0.01) {
          nextAlert = Math.min(prev.alert, CRISIS_CONFIG.alertAfterShutdown);
          pendingLogs.push(
            createLogEntry(
              'info',
              t('log.crisisEnded', { alert: CRISIS_CONFIG.alertAfterShutdown })
            )
          );
        }
        commitState({
          ...prev,
          elapsedRealSec: nextElapsedRealSec,
          shutdownRemainingSec: nextRemaining,
          alert: nextAlert,
        });
        if (pendingLogs.length > 0) {
          pushLogs(pendingLogs);
        }
        return;
      }

      const produced = stats.wastewaterPerSecond * dtSec;
      const waterPool = prev.wastewater + produced;

      // 自动化处理结算
      const desiredAutoTotal = stats.totalAutoDisposePerSec * dtSec;
      const actualAutoTotal = Math.min(waterPool, desiredAutoTotal);
      const autoScale =
        desiredAutoTotal > 0 ? actualAutoTotal / desiredAutoTotal : 0;

      const autoCleanAmt = stats.activeAutoCleanPerSec * dtSec * autoScale;
      const autoDumpAmt = stats.activeAutoDumpPerSec * dtSec * autoScale;
      const autoDrinkAmt = stats.activeAutoDrinkPerSec * dtSec * autoScale;

      const autoMoneyEarned =
        (autoCleanAmt * stats.methodStats.clean.effectiveRewardMultiplier +
          autoDumpAmt * stats.methodStats.dump.effectiveRewardMultiplier +
          autoDrinkAmt * stats.methodStats.drink.effectiveRewardMultiplier) *
        stats.rewardPerUnit;

      const autoRepGain = stats.autoReputationPerSec * dtSec * autoScale;
      const autoMutGain = stats.autoMutationPerSec * dtSec * autoScale;
      const autoAlertGain =
        stats.autoDumpAlertPerSec * dtSec * autoScale +
        stats.mutationAlertPerSec * dtSec;
      const prAlertDrop = stats.totalAlertSuppressionPerSec * dtSec;

      const remainingBeforeCap = Math.max(0, waterPool - actualAutoTotal);
      const nextWastewater = Math.min(
        stats.tankCapacity,
        round2(remainingBeforeCap)
      );

      let nextMoney = round2(prev.money + autoMoneyEarned);
      let nextAlert = Math.max(
        0,
        Math.min(
          STATUS_METERS.alert.maxDisplay,
          round2(prev.alert + autoAlertGain - prAlertDrop)
        )
      );
      const nextReputation = round2(prev.reputation + autoRepGain);
      const nextMutation = round2(prev.mutation + autoMutGain);
      let nextOverflowCount = prev.overflowCount;
      let nextShutdownRemaining = prev.shutdownRemainingSec || 0;
      let nextShutdownCount = prev.shutdownCount || 0;
      let nextLastFine = prev.lastShutdownFine || 0;

      let triggeredOverflow = false;

      if (remainingBeforeCap > stats.tankCapacity + 0.0001) {
        if (currentNow >= overflowCooldownUntilRef.current) {
          const nextCooldownUntil = currentNow + stats.overflowIntervalSec * 1000;
          overflowCooldownUntilRef.current = nextCooldownUntil;
          setOverflowCooldownUntil(nextCooldownUntil);
          triggeredOverflow = true;

          const penaltyAmt = stats.overflowMoneyPenalty;
          const actualDeduction = Math.min(nextMoney, penaltyAmt);
          nextMoney = round2(Math.max(0, nextMoney - penaltyAmt));
          nextAlert = Math.min(
            STATUS_METERS.alert.maxDisplay,
            round2(nextAlert + stats.overflowAlertPenalty)
          );
          nextOverflowCount = prev.overflowCount + 1;

          pendingLogs.push(
            createLogEntry(
              'danger',
              t('log.overflowPenalty', {
                money: actualDeduction.toFixed(0),
                alert: stats.overflowAlertPenalty.toFixed(1),
              })
            )
          );
        }
      } else if (nextWastewater < stats.tankCapacity * 0.95) {
        if (overflowCooldownUntilRef.current !== 0) {
          overflowCooldownUntilRef.current = 0;
          setOverflowCooldownUntil(0);
        }
      }

      // 舆论警报触及 100%：触发监管罚款 + 强制停产封条
      let triggeredShutdownNow = false;
      if (nextAlert >= CRISIS_CONFIG.triggerAlert - 0.001) {
        triggeredShutdownNow = true;
        const fine = round2(nextMoney * CRISIS_CONFIG.fineMoneyRatio);
        nextMoney = round2(Math.max(0, nextMoney - fine));
        nextShutdownRemaining = CRISIS_CONFIG.shutdownDurationSec;
        nextShutdownCount += 1;
        nextLastFine = fine;
        pendingLogs.push(
          createLogEntry(
            'danger',
            t('log.alertMaxed', {
              fine: formatInteger(Math.round(fine)),
              sec: CRISIS_CONFIG.shutdownDurationSec,
            })
          )
        );
      }

      const nextState = {
        ...prev,
        elapsedRealSec: nextElapsedRealSec,
        wastewater: nextWastewater,
        money: nextMoney,
        reputation: nextReputation,
        alert: nextAlert,
        mutation: nextMutation,
        totalDisposed: round2(prev.totalDisposed + actualAutoTotal),
        totalCleanDisposed: round2(prev.totalCleanDisposed + autoCleanAmt),
        totalDumpDisposed: round2(prev.totalDumpDisposed + autoDumpAmt),
        totalDrinkDisposed: round2(prev.totalDrinkDisposed + autoDrinkAmt),
        overflowCount: nextOverflowCount,
        shutdownRemainingSec: nextShutdownRemaining,
        shutdownCount: nextShutdownCount,
        lastShutdownFine: nextLastFine,
        powerSurgeRemainingSec: Math.max(
          0,
          round2((prev.powerSurgeRemainingSec || 0) - dtSec)
        ),
        adrenalineRemainingSec: Math.max(
          0,
          round2((prev.adrenalineRemainingSec || 0) - dtSec)
        ),
      };

      let finalState = nextState;

      // 推进当前随机事件卡片倒计时（超时自动执行默认项或消失）
      if (activeRandomEventRef.current) {
        const curEv = activeRandomEventRef.current;
        const nextEvRem = round2(curEv.remainingSec - dtSec);
        if (nextEvRem <= 0) {
          if (curEv.kind === 'decision') {
            const resolved = resolveDecisionEvent(
              curEv,
              curEv.defaultChoice || 'A',
              finalState,
              computeDerived(finalState)
            );
            finalState = resolved.nextState;
            pendingLogs.push(
              createLogEntry(
                'info',
                t('log.randomEventLog', { summary: resolved.logSummary })
              )
            );
            if (resolved.shutdownFine !== null) {
              pendingLogs.push(
                createLogEntry(
                  'danger',
                  t('log.alertMaxed', {
                    fine: formatInteger(Math.round(resolved.shutdownFine)),
                    sec: CRISIS_CONFIG.shutdownDurationSec,
                  })
                )
              );
            }
          }
          activeRandomEventRef.current = null;
          setActiveRandomEvent(null);
        } else {
          const updatedCard = { ...curEv, remainingSec: nextEvRem };
          activeRandomEventRef.current = updatedCard;
          setActiveRandomEvent(updatedCard);
        }
      } else if ((finalState.shutdownRemainingSec || 0) <= 0.01) {
        // 推进下一次动态概率随机事件倒计时
        nextRandomEventSecRef.current = round2(nextRandomEventSecRef.current - dtSec);
        if (nextRandomEventSecRef.current <= 0) {
          const freshStats = computeDerived(finalState);
          const picked = pickWeightedRandomEvent(finalState, freshStats);
          nextRandomEventSecRef.current = getNextEventIntervalSec(finalState);
          if (picked) {
            const fired = triggerRandomEvent(picked, finalState, freshStats);
            finalState = fired.nextState;
            activeRandomEventRef.current = fired.card;
            setActiveRandomEvent(fired.card);
            soundEngine.playRandomEvent(picked.negative);
            if (fired.logSummary) {
              pendingLogs.push(
                createLogEntry(
                  picked.tone === 'danger' ? 'danger' : 'info',
                  t('log.randomEventLog', { summary: fired.logSummary })
                )
              );
            }
            if (fired.shutdownFine !== null) {
              pendingLogs.push(
                createLogEntry(
                  'danger',
                  t('log.alertMaxed', {
                    fine: formatInteger(Math.round(fired.shutdownFine)),
                    sec: CRISIS_CONFIG.shutdownDurationSec,
                  })
                )
              );
            }
          }
        }
      }

      commitState(finalState);

      if (triggeredOverflow) {
        setLastOverflowFlashAt(currentNow);
        soundEngine.playOverflow();
      }
      if (triggeredShutdownNow) {
        soundEngine.playShutdown();
      }
      if (pendingLogs.length > 0) {
        pushLogs(pendingLogs);
      }

      // 检测是否达成结局
      const nextStats = computeDerived(finalState);
      const hitEnding = evaluateEndings(finalState, nextStats);
      if (hitEnding) {
        triggerEndingNow(hitEnding, finalState);
      }
    }, GAME_META.tickIntervalMs);

    return () => window.clearInterval(timer);
  }, [commitState, evaluateEndings, isStarted, pushLogs, triggerEndingNow]);

  // 点击开始/继续游戏
  const startGame = useCallback(() => {
    if (isStartedRef.current) return;
    isStartedRef.current = true;
    lastTickRef.current = Date.now();
    setNowMs(Date.now());
    setIsStarted(true);
    pushLogs([
      createLogEntry(
        'info',
        hasSavedProgress ? t('log.gameResumed') : t('log.gameStarted')
      ),
    ]);
  }, [hasSavedProgress, pushLogs]);

  // 暂停游戏（冻结自动产水、自动处理、昼夜时钟与竞速计时）
  const pauseGame = useCallback(() => {
    if (!isStartedRef.current) return;
    isStartedRef.current = false;
    setIsStarted(false);
    saveStateNow(stateRef.current);
    pushLogs([createLogEntry('info', t('log.gamePaused'))]);
  }, [pushLogs]);

  // 自动保存到 localStorage
  useEffect(() => {
    const save = () => saveStateNow(stateRef.current);
    const intervalId = window.setInterval(save, GAME_META.autosaveIntervalMs);
    window.addEventListener('beforeunload', save);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('beforeunload', save);
    };
  }, []);

  // 手动核反应（停产封条期间禁止操作）
  const handleManualReact = useCallback(
    (coords = null) => {
      if (!isStartedRef.current) return;

      const prev = stateRef.current;
      if ((prev.shutdownRemainingSec || 0) > 0.01) return;

      const currentNow = Date.now();
      if (
        cooldownsRef.current.manual_react &&
        currentNow < cooldownsRef.current.manual_react
      ) {
        return;
      }

      const stats = computeDerived(prev);
      if (prev.wastewater >= stats.tankCapacity - 0.001) {
        return;
      }

      const isCrit = stats.critChance > 0 && Math.random() < stats.critChance;
      const produced = round2(
        stats.manualReactorAmount * (isCrit ? stats.critMultiplier : 1)
      );
      const rawNextWastewater = round2(prev.wastewater + produced);
      const nextWastewater = Math.min(stats.tankCapacity, rawNextWastewater);

      let nextMoney = prev.money;
      let nextAlert = prev.alert;
      let nextOverflowCount = prev.overflowCount;
      let nextShutdownRemaining = prev.shutdownRemainingSec || 0;
      let nextShutdownCount = prev.shutdownCount || 0;
      let nextLastFine = prev.lastShutdownFine || 0;
      let overflowTriggered = false;
      let shutdownTriggered = false;
      const pendingLogs = [];

      if (isCrit) {
        pendingLogs.push(
          createLogEntry(
            'warning',
            t('log.manualReactCrit', {
              mult: stats.critMultiplier.toFixed(1),
              amount: produced.toFixed(1),
            })
          )
        );
      }

      if (
        rawNextWastewater > stats.tankCapacity + 0.0001 &&
        currentNow >= overflowCooldownUntilRef.current
      ) {
        overflowTriggered = true;
        const nextCooldownUntil = currentNow + stats.overflowIntervalSec * 1000;
        overflowCooldownUntilRef.current = nextCooldownUntil;
        setOverflowCooldownUntil(nextCooldownUntil);
        setLastOverflowFlashAt(currentNow);

        const penaltyAmt = stats.overflowMoneyPenalty;
        const actualDeduction = Math.min(nextMoney, penaltyAmt);
        nextMoney = round2(Math.max(0, nextMoney - penaltyAmt));
        nextAlert = Math.min(
          STATUS_METERS.alert.maxDisplay,
          round2(nextAlert + stats.overflowAlertPenalty)
        );
        nextOverflowCount = prev.overflowCount + 1;

        pendingLogs.push(
          createLogEntry(
            'danger',
            t('log.overflowPenalty', {
              money: actualDeduction.toFixed(0),
              alert: stats.overflowAlertPenalty.toFixed(1),
            })
          )
        );

        if (nextAlert >= CRISIS_CONFIG.triggerAlert - 0.001) {
          shutdownTriggered = true;
          const fine = round2(nextMoney * CRISIS_CONFIG.fineMoneyRatio);
          nextMoney = round2(Math.max(0, nextMoney - fine));
          nextShutdownRemaining = CRISIS_CONFIG.shutdownDurationSec;
          nextShutdownCount += 1;
          nextLastFine = fine;
          pendingLogs.push(
            createLogEntry(
              'danger',
              t('log.alertMaxed', {
                fine: formatInteger(Math.round(fine)),
                sec: CRISIS_CONFIG.shutdownDurationSec,
              })
            )
          );
        }
      }

      const nextCooldowns = {
        ...cooldownsRef.current,
        manual_react: currentNow + stats.manualReactorCooldownMs,
      };
      cooldownsRef.current = nextCooldowns;
      setCooldowns(nextCooldowns);

      commitState({
        ...prev,
        wastewater: nextWastewater,
        money: nextMoney,
        alert: nextAlert,
        overflowCount: nextOverflowCount,
        shutdownRemainingSec: nextShutdownRemaining,
        shutdownCount: nextShutdownCount,
        lastShutdownFine: nextLastFine,
      });

      soundEngine.playReact(isCrit);
      if (overflowTriggered) soundEngine.playOverflow();
      if (shutdownTriggered) soundEngine.playShutdown();

      spawnFloatingText(
        isCrit
          ? t('floating.reactCrit', { amount: formatNumber(produced) })
          : t('floating.reactNormal', { amount: formatNumber(produced) }),
        isCrit ? 'crit' : 'water',
        coords,
        isCrit
      );

      if (pendingLogs.length > 0) {
        pushLogs(pendingLogs);
      }
    },
    [commitState, pushLogs, spawnFloatingText]
  );

  // 手动点击三种处理方式（停产封条期间禁止操作）
  const handleDispose = useCallback(
    (methodId, coords = null) => {
      if (!isStartedRef.current) return;

      const prev = stateRef.current;
      if ((prev.shutdownRemainingSec || 0) > 0.01) return;

      const stats = computeDerived(prev);
      const method = stats.methodStats[methodId];
      if (!method) return;

      const currentNow = Date.now();
      if (
        cooldownsRef.current[methodId] &&
        currentNow < cooldownsRef.current[methodId]
      ) {
        return;
      }

      if (prev.wastewater < 0.05) {
        return;
      }

      const isCrit = stats.critChance > 0 && Math.random() < stats.critChance;
      const actualAmount = round2(Math.min(prev.wastewater, method.clickAmount));
      const ratio = actualAmount / method.clickAmount;
      const earnedMoney = round2(
        actualAmount *
          stats.rewardPerUnit *
          method.effectiveRewardMultiplier *
          (isCrit ? stats.critMultiplier : 1)
      );
      const repGain = round2(method.reputationDelta * ratio);
      const alertGain = round2(method.alertDelta * ratio);
      const mutGain = round2(method.mutationDelta * ratio);

      if (method.cooldownMs > 0) {
        const nextCooldowns = {
          ...cooldownsRef.current,
          [methodId]: currentNow + method.cooldownMs,
        };
        cooldownsRef.current = nextCooldowns;
        setCooldowns(nextCooldowns);
      }

      const nextWastewater = Math.max(0, round2(prev.wastewater - actualAmount));
      let nextMoney = round2(prev.money + earnedMoney);
      const nextAlert = Math.max(
        0,
        Math.min(STATUS_METERS.alert.maxDisplay, round2(prev.alert + alertGain))
      );
      let nextShutdownRemaining = prev.shutdownRemainingSec || 0;
      let nextShutdownCount = prev.shutdownCount || 0;
      let nextLastFine = prev.lastShutdownFine || 0;
      let shutdownTriggered = false;

      const pendingLogs = [];
      if (isCrit) {
        pendingLogs.push(
          createLogEntry(
            'warning',
            t('log.disposeCrit', {
              mult: stats.critMultiplier.toFixed(1),
              amount: actualAmount.toFixed(1),
              money: earnedMoney.toFixed(1),
            })
          )
        );
      } else if (methodId === 'clean') {
        pendingLogs.push(
          createLogEntry(
            'clean',
            t('log.cleanLog', {
              amount: actualAmount.toFixed(1),
              money: earnedMoney.toFixed(1),
              delta: repGain.toFixed(1),
            })
          )
        );
      } else if (methodId === 'dump') {
        pendingLogs.push(
          createLogEntry(
            'dump',
            t('log.dumpLog', {
              amount: actualAmount.toFixed(1),
              money: earnedMoney.toFixed(1),
              delta: alertGain.toFixed(1),
            })
          )
        );
      } else if (methodId === 'drink') {
        pendingLogs.push(
          createLogEntry(
            'drink',
            t('log.drinkLog', {
              amount: actualAmount.toFixed(1),
              money: earnedMoney.toFixed(1),
              delta: mutGain.toFixed(1),
            })
          )
        );
      }

      if (nextAlert >= CRISIS_CONFIG.triggerAlert - 0.001) {
        shutdownTriggered = true;
        const fine = round2(nextMoney * CRISIS_CONFIG.fineMoneyRatio);
        nextMoney = round2(Math.max(0, nextMoney - fine));
        nextShutdownRemaining = CRISIS_CONFIG.shutdownDurationSec;
        nextShutdownCount += 1;
        nextLastFine = fine;
        pendingLogs.push(
          createLogEntry(
            'danger',
            t('log.alertMaxed', {
              fine: formatInteger(Math.round(fine)),
              sec: CRISIS_CONFIG.shutdownDurationSec,
            })
          )
        );
      }

      const nextState = {
        ...prev,
        wastewater: nextWastewater,
        money: nextMoney,
        reputation: round2(prev.reputation + repGain),
        alert: nextAlert,
        mutation: round2(prev.mutation + mutGain),
        totalDisposed: round2(prev.totalDisposed + actualAmount),
        totalCleanDisposed:
          methodId === 'clean'
            ? round2(prev.totalCleanDisposed + actualAmount)
            : prev.totalCleanDisposed,
        totalDumpDisposed:
          methodId === 'dump'
            ? round2(prev.totalDumpDisposed + actualAmount)
            : prev.totalDumpDisposed,
        totalDrinkDisposed:
          methodId === 'drink'
            ? round2(prev.totalDrinkDisposed + actualAmount)
            : prev.totalDrinkDisposed,
        shutdownRemainingSec: nextShutdownRemaining,
        shutdownCount: nextShutdownCount,
        lastShutdownFine: nextLastFine,
      };

      commitState(nextState);
      pushLogs(pendingLogs);

      if (methodId === 'clean') soundEngine.playClean(isCrit);
      else if (methodId === 'dump') soundEngine.playDump(isCrit);
      else soundEngine.playDrink(isCrit);
      if (shutdownTriggered) soundEngine.playShutdown();

      spawnFloatingText(
        isCrit
          ? t('floating.disposeCrit', { money: formatNumber(earnedMoney) })
          : t('floating.disposeNormal', { money: formatNumber(earnedMoney) }),
        isCrit ? 'crit' : 'money',
        coords,
        isCrit
      );

      if (methodId === 'clean' && repGain >= 0.1) {
        spawnFloatingText(
          t('floating.repGain', { val: formatNumber(repGain) }),
          'rep',
          coords ? { x: coords.x + 28, y: coords.y - 18 } : null
        );
      } else if (methodId === 'dump' && alertGain >= 0.1) {
        spawnFloatingText(
          t('floating.alertGain', { val: formatNumber(alertGain) }),
          'alert',
          coords ? { x: coords.x + 28, y: coords.y - 18 } : null
        );
      } else if (methodId === 'drink' && mutGain >= 0.1) {
        spawnFloatingText(
          t('floating.mutGain', { val: formatNumber(mutGain) }),
          'mutation',
          coords ? { x: coords.x + 28, y: coords.y - 18 } : null
        );
      }

      const nextStats = computeDerived(nextState);
      const hitEnding = evaluateEndings(nextState, nextStats);
      if (hitEnding) {
        triggerEndingNow(hitEnding, nextState);
      }
    },
    [commitState, evaluateEndings, pushLogs, spawnFloatingText, triggerEndingNow]
  );

  // 主动公关 1：花钱召开鞠躬道歉发布会（压低舆论警报）
  const triggerBowPress = useCallback(() => {
    if (!isStartedRef.current) return;
    const prev = stateRef.current;
    if (prev.alert < 0.1) return;

    const currentNow = Date.now();
    const cdKey = PUBLIC_RELATIONS_CONFIG.bowPress.id;
    if (cooldownsRef.current[cdKey] && currentNow < cooldownsRef.current[cdKey]) {
      return;
    }

    const stats = computeDerived(prev);
    if (prev.money < stats.bowPressCost) return;

    const nextAlert = Math.max(0, round2(prev.alert - stats.bowPressDrop));
    const nextCooldowns = {
      ...cooldownsRef.current,
      [cdKey]: currentNow + stats.prActionCooldownMs,
    };
    cooldownsRef.current = nextCooldowns;
    setCooldowns(nextCooldowns);

    commitState(
      {
        ...prev,
        money: round2(prev.money - stats.bowPressCost),
        alert: nextAlert,
      },
      true
    );
    soundEngine.playPrAction();
    spawnFloatingText(t('floating.alertDrop', { val: stats.bowPressDrop }), 'rep');

    pushLogs([
      createLogEntry(
        'dump',
        t('log.bowPressDone', {
          cost: stats.bowPressCost,
          drop: stats.bowPressDrop,
        })
      ),
    ]);
  }, [commitState, pushLogs]);

  // 主动公关 2：消耗环保声望亮出环保奖状（不花钱压低舆论警报）
  const triggerRepShield = useCallback(() => {
    if (!isStartedRef.current) return;
    const prev = stateRef.current;
    if (prev.alert < 0.1) return;

    const currentNow = Date.now();
    const cdKey = PUBLIC_RELATIONS_CONFIG.repShield.id;
    if (cooldownsRef.current[cdKey] && currentNow < cooldownsRef.current[cdKey]) {
      return;
    }

    const stats = computeDerived(prev);
    const repCost = stats.repShieldCost;
    if (prev.reputation < repCost) return;

    const nextAlert = Math.max(0, round2(prev.alert - stats.repShieldDrop));
    const nextCooldowns = {
      ...cooldownsRef.current,
      [cdKey]: currentNow + stats.prActionCooldownMs,
    };
    cooldownsRef.current = nextCooldowns;
    setCooldowns(nextCooldowns);

    commitState(
      {
        ...prev,
        reputation: round2(prev.reputation - repCost),
        alert: nextAlert,
      },
      true
    );
    soundEngine.playPrAction();
    spawnFloatingText(t('floating.alertDrop', { val: stats.repShieldDrop }), 'rep');

    pushLogs([
      createLogEntry(
        'clean',
        t('log.repShieldDone', {
          rep: repCost,
          drop: stats.repShieldDrop,
        })
      ),
    ]);
  }, [commitState, pushLogs]);

  // 主动补贴：手动消耗环保声望兑换资金（规格随「环保补贴申报规格」科技升级同步变大）
  const triggerRepSubsidy = useCallback(() => {
    if (!isStartedRef.current) return;
    const prev = stateRef.current;

    const currentNow = Date.now();
    const cdKey = PUBLIC_RELATIONS_CONFIG.repSubsidy.id;
    if (cooldownsRef.current[cdKey] && currentNow < cooldownsRef.current[cdKey]) {
      return;
    }

    const stats = computeDerived(prev);
    const { repCost, moneyGain } = stats.repSubsidy;
    if (prev.reputation < repCost) return;

    const nextCooldowns = {
      ...cooldownsRef.current,
      [cdKey]: currentNow + stats.prActionCooldownMs,
    };
    cooldownsRef.current = nextCooldowns;
    setCooldowns(nextCooldowns);

    commitState(
      {
        ...prev,
        reputation: round2(prev.reputation - repCost),
        money: round2(prev.money + moneyGain),
      },
      true
    );
    soundEngine.playPrAction();
    spawnFloatingText(
      t('floating.subsidyGain', { money: formatNumber(moneyGain) }),
      'money'
    );

    pushLogs([
      createLogEntry(
        'clean',
        t('log.repSubsidyDone', { rep: repCost, money: moneyGain })
      ),
    ]);
  }, [commitState, pushLogs]);

  // 购买五大科技树升级项（支持测试模式 force=true 强制无视条件与费用升级）
  const buyUpgrade = useCallback(
    (route, upgradeId, force = false) => {
      const list = UPGRADES_CONFIG[route];
      if (!list) return;
      const upgrade = list.find((u) => u.id === upgradeId);
      if (!upgrade) return;

      const prev = stateRef.current;
      const currentLevel = getUpgradeLevel(prev, route, upgradeId);
      if (currentLevel >= upgrade.maxLevel) return;

      const cost = getUpgradeCost(upgrade, currentLevel);
      if (!force) {
        const unlockInfo = checkUpgradeUnlock(upgrade, prev);
        if (!unlockInfo.unlocked) return;
        if (prev.money < cost) return;
      }

      const nextLevel = currentLevel + 1;
      const nextUpgrades = {
        ...prev.upgrades,
        [route]: {
          ...(prev.upgrades?.[route] || {}),
          [upgradeId]: nextLevel,
        },
      };

      commitState(
        {
          ...prev,
          money: force ? prev.money : round2(prev.money - cost),
          upgrades: nextUpgrades,
        },
        true
      );
      soundEngine.playUpgrade();
      const upgradeName = getUpgradeName(upgrade);
      spawnFloatingText(
        t('floating.upgradeDone', { name: upgradeName, level: nextLevel }),
        'upgrade'
      );

      pushLogs([
        createLogEntry(
          force ? 'info' : route === 'infra' || route === 'pr' ? 'info' : route,
          force
            ? t('log.adminForceUpgradeLog', { name: upgradeName, level: nextLevel })
            : t('log.upgradeDone', { name: upgradeName, level: nextLevel })
        ),
      ]);
    },
    [commitState, pushLogs]
  );

  // 设置自动偷排模式（'all' 全天 | 'night' 仅夜间 | 'off' 全关闭）
  const setDumpAutoMode = useCallback(
    (nextMode) => {
      if (!['all', 'night', 'off'].includes(nextMode)) return;
      const prev = stateRef.current;
      if (prev.dumpAutoMode === nextMode) return;
      commitState(
        {
          ...prev,
          dumpAutoMode: nextMode,
        },
        true
      );
      const logKey =
        nextMode === 'night'
          ? 'log.dumpModeNightOnly'
          : nextMode === 'off'
            ? 'log.dumpModeOff'
            : 'log.dumpModeAllDay';
      pushLogs([createLogEntry('dump', t(logKey))]);
    },
    [commitState, pushLogs]
  );

  // 开关正规自动处理 / 变异喝水自动处理
  const toggleCleanAuto = useCallback(() => {
    const prev = stateRef.current;
    const nextEnabled = prev.cleanAutoEnabled === false;
    commitState({ ...prev, cleanAutoEnabled: nextEnabled }, true);
    pushLogs([
      createLogEntry('clean', nextEnabled ? t('log.cleanAutoOn') : t('log.cleanAutoOff')),
    ]);
  }, [commitState, pushLogs]);

  const toggleDrinkAuto = useCallback(() => {
    const prev = stateRef.current;
    const nextEnabled = prev.drinkAutoEnabled === false;
    commitState({ ...prev, drinkAutoEnabled: nextEnabled }, true);
    pushLogs([
      createLogEntry('drink', nextEnabled ? t('log.drinkAutoOn') : t('log.drinkAutoOff')),
    ]);
  }, [commitState, pushLogs]);

  // Phase 4 危机化解：花钱缴纳公关和解金提前撕封条复工
  const bailoutShutdownWithMoney = useCallback(() => {
    const prev = stateRef.current;
    if ((prev.shutdownRemainingSec || 0) <= 0.01) return;
    const stats = computeDerived(prev);
    if (prev.money < stats.crisisBailoutMoneyCost) return;

    commitState(
      {
        ...prev,
        money: round2(prev.money - stats.crisisBailoutMoneyCost),
        shutdownRemainingSec: 0,
        alert: CRISIS_CONFIG.alertAfterBailout,
      },
      true
    );
    pushLogs([
      createLogEntry(
        'dump',
        t('log.crisisBailoutMoney', {
          cost: formatInteger(stats.crisisBailoutMoneyCost),
          alert: CRISIS_CONFIG.alertAfterBailout,
        })
      ),
    ]);
  }, [commitState, pushLogs]);

  // Phase 4 危机化解：献出环保声望锦旗提前撕封条复工
  const bailoutShutdownWithRep = useCallback(() => {
    const prev = stateRef.current;
    if ((prev.shutdownRemainingSec || 0) <= 0.01) return;
    const stats = computeDerived(prev);
    if (prev.reputation < stats.crisisBailoutRepCost) return;

    commitState(
      {
        ...prev,
        reputation: round2(prev.reputation - stats.crisisBailoutRepCost),
        shutdownRemainingSec: 0,
        alert: CRISIS_CONFIG.alertAfterBailout,
      },
      true
    );
    pushLogs([
      createLogEntry(
        'clean',
        t('log.crisisBailoutRep', {
          rep: formatInteger(stats.crisisBailoutRepCost),
          alert: CRISIS_CONFIG.alertAfterBailout,
        })
      ),
    ]);
  }, [commitState, pushLogs]);

  // 购买血肉飞升终极形态「吞噬地球之口」
  const buyFinalForm = useCallback(() => {
    const prev = stateRef.current;
    const stats = computeDerived(prev);
    if (!stats.isFinalFormUnlocked) return;
    const cost = ENDING_THRESHOLDS.ascension.finalFormCost;
    if (prev.money < cost) return;

    const nextState = {
      ...prev,
      money: round2(prev.money - cost),
      finalFormPurchased: true,
    };
    pushLogs([createLogEntry('drink', t('log.finalFormDone'))]);
    triggerEndingNow(ENDING_THRESHOLDS.ascension.id, nextState);
  }, [pushLogs, triggerEndingNow]);

  // 关闭结局弹窗进入无尽模式
  const dismissEnding = useCallback(() => {
    setActiveEndingId(null);
  }, []);

  // 响应随机事件的二选一决策 / 关闭即时事件卡片
  const chooseRandomEventOption = useCallback(
    (choice) => {
      const curEv = activeRandomEventRef.current;
      if (!curEv || curEv.kind !== 'decision') return;

      const prev = stateRef.current;
      const stats = computeDerived(prev);
      const resolved = resolveDecisionEvent(curEv, choice, prev, stats);

      activeRandomEventRef.current = null;
      setActiveRandomEvent(null);
      commitState(resolved.nextState, true);

      const newLogs = [
        createLogEntry(
          'info',
          t('log.randomEventLog', { summary: resolved.logSummary })
        ),
      ];
      if (resolved.shutdownFine !== null) {
        newLogs.push(
          createLogEntry(
            'danger',
            t('log.alertMaxed', {
              fine: Math.round(resolved.shutdownFine).toLocaleString('zh-CN'),
              sec: CRISIS_CONFIG.shutdownDurationSec,
            })
          )
        );
      }
      pushLogs(newLogs);
    },
    [commitState, pushLogs]
  );

  const dismissRandomEvent = useCallback(() => {
    activeRandomEventRef.current = null;
    setActiveRandomEvent(null);
  }, []);

  // Phase 4 测试辅助：轮流一键触发全部 9 个随机事件，方便逐个验收
  const adminTriggerRandomEvent = useCallback(() => {
    const list = RANDOM_EVENTS_CONFIG.events;
    const idx = adminEventCursorRef.current % list.length;
    adminEventCursorRef.current += 1;
    const eventDef = list[idx];

    if (!isStartedRef.current) {
      isStartedRef.current = true;
      lastTickRef.current = Date.now();
      setIsStarted(true);
    }

    const prev = stateRef.current;
    // 确保储罐有点水演示破损或飞碟收购
    const preparedState =
      (eventDef.id === 'tank_crack' || eventDef.id === 'night_alien_buyer') &&
      prev.wastewater < 20
        ? { ...prev, wastewater: 40 }
        : prev;
    const stats = computeDerived(preparedState);
    const fired = triggerRandomEvent(eventDef, preparedState, stats);

    activeRandomEventRef.current = fired.card;
    setActiveRandomEvent(fired.card);
    commitState(fired.nextState, true);
    soundEngine.playRandomEvent(eventDef.negative);

    const newLogs = [];
    if (fired.logSummary) {
      newLogs.push(
        createLogEntry(
          eventDef.tone === 'danger' ? 'danger' : 'info',
          t('log.randomEventLog', { summary: fired.logSummary })
        )
      );
    }
    if (fired.shutdownFine !== null) {
      newLogs.push(
        createLogEntry(
          'danger',
          t('log.alertMaxed', {
            fine: Math.round(fired.shutdownFine).toLocaleString('zh-CN'),
            sec: CRISIS_CONFIG.shutdownDurationSec,
          })
        )
      );
    }
    if (newLogs.length > 0) {
      pushLogs(newLogs);
    }
  }, [commitState, pushLogs]);

  // Phase 4 测试辅助：一键触发警报满格停产处罚
  const adminTriggerCrisis = useCallback(() => {
    const prev = stateRef.current;
    if (!isStartedRef.current) {
      isStartedRef.current = true;
      lastTickRef.current = Date.now();
      setIsStarted(true);
    }
    const fine = round2(prev.money * CRISIS_CONFIG.fineMoneyRatio);
    const nextMoney = round2(Math.max(0, prev.money - fine));
    commitState(
      {
        ...prev,
        alert: CRISIS_CONFIG.triggerAlert,
        money: nextMoney,
        shutdownRemainingSec: CRISIS_CONFIG.shutdownDurationSec,
        shutdownCount: (prev.shutdownCount || 0) + 1,
        lastShutdownFine: fine,
      },
      true
    );
    soundEngine.playShutdown();
    pushLogs([
      createLogEntry(
        'danger',
        t('log.alertMaxed', {
          fine: Math.round(fine).toLocaleString('zh-CN'),
          sec: CRISIS_CONFIG.shutdownDurationSec,
        })
      ),
    ]);
  }, [commitState, pushLogs]);

  // Phase 4 测试辅助：一键预览任意结局结算演出
  const adminPreviewEnding = useCallback((endingId) => {
    isStartedRef.current = false;
    setIsStarted(false);
    setActiveEndingId(endingId);
    soundEngine.playEnding(endingId);
  }, []);

  // 管理员测试快捷操作（方便快速验收数值、科技、2D场景演化与昼夜机制）
  const adminGrant = useCallback(
    ({
      money = 0,
      reputation = 0,
      mutation = 0,
      dumpLiters = 0,
      toggleDayNight = false,
    }) => {
      const prev = stateRef.current;
      let nextElapsed = prev.elapsedRealSec || 0;
      const details = [];

      if (money > 0) details.push(t('adminDetails.money', { val: formatInteger(money) }));
      if (reputation > 0)
        details.push(t('adminDetails.reputation', { val: formatInteger(reputation) }));
      if (mutation > 0)
        details.push(t('adminDetails.mutation', { val: formatInteger(mutation) }));
      if (dumpLiters > 0)
        details.push(t('adminDetails.dumpLiters', { val: formatInteger(dumpLiters) }));

      if (toggleDayNight) {
        const curClock = TIME_CONFIG.getClock(nextElapsed);
        // 跳转到下一次入夜（19:00）或天亮（06:00）
        const targetHour = curClock.isDay
          ? TIME_CONFIG.nightStartHour
          : TIME_CONFIG.dayStartHour;
        const curTotalMin = curClock.hour * 60 + curClock.minute;
        const targetMin = targetHour * 60;
        const diffGameMin =
          targetMin > curTotalMin
            ? targetMin - curTotalMin
            : 1440 - curTotalMin + targetMin;
        nextElapsed = round2(
          nextElapsed + diffGameMin / TIME_CONFIG.gameMinutesPerRealSec
        );
        details.push(
          curClock.isDay ? t('adminDetails.toNight') : t('adminDetails.toDay')
        );
      }

      commitState(
        {
          ...prev,
          money: round2(prev.money + money),
          reputation: round2(prev.reputation + reputation),
          mutation: round2(prev.mutation + mutation),
          totalDumpDisposed: round2((prev.totalDumpDisposed || 0) + dumpLiters),
          totalDisposed: round2((prev.totalDisposed || 0) + dumpLiters),
          elapsedRealSec: nextElapsed,
        },
        true
      );

      if (details.length > 0) {
        pushLogs([
          createLogEntry('info', t('log.adminAction', { detail: details.join(' · ') })),
        ]);
      }
    },
    [commitState, pushLogs]
  );

  // 重置进度（回到待机状态，所有数据归零）
  const resetGame = useCallback(() => {
    const freshState = {
      ...INITIAL_STATE,
      upgrades: { infra: {}, pr: {}, clean: {}, dump: {}, drink: {} },
    };
    isStartedRef.current = false;
    setIsStarted(false);
    overflowCooldownUntilRef.current = 0;
    setOverflowCooldownUntil(0);
    lastTickRef.current = Date.now();
    cooldownsRef.current = {};
    setCooldowns({});
    setLastOverflowFlashAt(0);
    setActiveEndingId(null);
    activeRandomEventRef.current = null;
    setActiveRandomEvent(null);
    nextRandomEventSecRef.current = 45;
    commitState(freshState, true);
    setLogs([createLogEntry('info', t('log.resetDone'), 'log.resetDone')]);
  }, [commitState]);

  return {
    gameState,
    derived,
    isStarted,
    hasSavedProgress,
    logs,
    cooldowns,
    nowMs,
    lastOverflowFlashAt,
    overflowCooldownUntil,
    activeEndingId,
    activeRandomEvent,
    floatingTexts,
    isMuted,
    toggleMute,
    startGame,
    pauseGame,
    handleManualReact,
    handleDispose,
    triggerBowPress,
    triggerRepShield,
    triggerRepSubsidy,
    bailoutShutdownWithMoney,
    bailoutShutdownWithRep,
    buyFinalForm,
    dismissEnding,
    chooseRandomEventOption,
    dismissRandomEvent,
    setDumpAutoMode,
    toggleCleanAuto,
    toggleDrinkAuto,
    buyUpgrade,
    adminGrant,
    adminTriggerRandomEvent,
    adminTriggerCrisis,
    adminPreviewEnding,
    resetGame,
  };
}
