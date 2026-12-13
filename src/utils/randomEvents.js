import {
  CRISIS_CONFIG,
  RANDOM_EVENTS_CONFIG,
  STATUS_METERS,
} from '../config/gameConfig';
import { t } from '../i18n';
import { formatInteger, formatNumber } from './format';

function round2(n) {
  return Math.round(n * 100) / 100;
}

export function getTotalUpgradeLevels(state) {
  let total = 0;
  for (const route of Object.values(state.upgrades || {})) {
    for (const lv of Object.values(route || {})) {
      total += lv || 0;
    }
  }
  return total;
}

export function getNextEventIntervalSec(state) {
  const totalLv = getTotalUpgradeLevels(state);
  const base = Math.max(
    RANDOM_EVENTS_CONFIG.minIntervalSec,
    RANDOM_EVENTS_CONFIG.baseIntervalSec -
      totalLv * RANDOM_EVENTS_CONFIG.intervalReducePerUpgradeLv
  );
  // ±20% 随机抖动，让触发时机自然有惊喜感
  return round2(base * (0.8 + Math.random() * 0.4));
}

/**
 * 根据游戏进度与流派状态动态计算 9 个随机事件的触发权重
 */
export function computeEventWeights(state, stats) {
  const elapsed = state.elapsedRealSec || 0;
  const totalLv = getTotalUpgradeLevels(state);
  const autoProdLv = state.upgrades?.infra?.infra_auto_prod || 0;
  const drinkLv = Object.values(state.upgrades?.drink || {}).reduce(
    (a, b) => a + (b || 0),
    0
  );
  const isBeginnerSafe = elapsed < RANDOM_EVENTS_CONFIG.beginnerSafeSec;

  const weights = {};

  for (const ev of RANDOM_EVENTS_CONFIG.events) {
    if (isBeginnerSafe && ev.negative) {
      weights[ev.id] = 0;
      continue;
    }

    let w = 0;
    switch (ev.id) {
      case 'tank_crack':
        if (stats.fillRatio >= 0.35 && state.wastewater >= 10) {
          w = 10 + stats.fillRatio * 22 + autoProdLv * 2.5;
        }
        break;
      case 'undercover_reporter':
        if (stats.oceanPollution >= 3 || state.alert >= 20 || totalLv >= 10) {
          w = 5 + stats.oceanPollution * 0.45 + state.alert * 0.25;
        }
        break;
      case 'radiation_splash':
        if (elapsed >= 45) {
          w = 8 + Math.min(20, drinkLv * 1.4 + Math.log10(1 + state.mutation) * 4);
        }
        break;
      case 'glow_fish_king':
        if (stats.oceanPollution >= 10) {
          w = 10 + stats.oceanPollution * 0.35;
        }
        break;
      case 'eco_inspection':
        if (elapsed >= 120 && (state.reputation >= 120 || totalLv >= 8)) {
          w = 12 + Math.min(16, totalLv * 0.2);
        }
        break;
      case 'night_alien_buyer':
        if (stats.clock.isNight && state.wastewater >= 5) {
          w = 24;
        }
        break;
      case 'celebrity_scandal':
        if (state.alert >= 20) {
          w = 10 + state.alert * 0.35;
        }
        break;
      case 'grid_peak_surge':
        if (totalLv >= 2 || elapsed >= 45) {
          w = 14 + Math.min(12, autoProdLv * 1.2);
        }
        break;
      case 'wrong_banner_gift':
        if (state.reputation >= 80 || totalLv >= 5) {
          w = 11 + Math.min(10, Math.log10(1 + state.reputation) * 3);
        }
        break;
      default:
        w = 0;
    }

    weights[ev.id] = Math.max(0, w);
  }

  return weights;
}

export function pickWeightedRandomEvent(state, stats) {
  const weights = computeEventWeights(state, stats);
  const pool = RANDOM_EVENTS_CONFIG.events.filter((e) => (weights[e.id] || 0) > 0);
  if (pool.length === 0) return null;

  const sum = pool.reduce((acc, e) => acc + weights[e.id], 0);
  let r = Math.random() * sum;
  for (const e of pool) {
    r -= weights[e.id];
    if (r <= 0) return e;
  }
  return pool[pool.length - 1];
}

function maybeApplyShutdown(nextState) {
  if (
    nextState.alert >= CRISIS_CONFIG.triggerAlert - 0.001 &&
    (nextState.shutdownRemainingSec || 0) <= 0.01
  ) {
    const fine = round2(nextState.money * CRISIS_CONFIG.fineMoneyRatio);
    return {
      state: {
        ...nextState,
        money: round2(Math.max(0, nextState.money - fine)),
        shutdownRemainingSec: CRISIS_CONFIG.shutdownDurationSec,
        shutdownCount: (nextState.shutdownCount || 0) + 1,
        lastShutdownFine: fine,
      },
      shutdownFine: fine,
    };
  }
  return { state: nextState, shutdownFine: null };
}

/**
 * 构建并执行即时事件，或构建二选一决策事件参数快照
 */
export function triggerRandomEvent(eventDef, state, stats) {
  const guardLv = state.upgrades?.infra?.infra_overflow_guard || 0;
  const guardReduction = Math.min(0.65, guardLv * 0.065);

  if (eventDef.kind === 'instant') {
    let nextState = { ...state };
    let resultKey = '';
    let resultParams = {};

    if (eventDef.id === 'tank_crack') {
      const leakRatio = 0.3 * (1 - guardReduction * 0.6);
      const leaked = round2(
        Math.max(Math.min(state.wastewater, 5), state.wastewater * leakRatio)
      );
      const alertAdd = round2(12 * (1 - guardReduction));
      nextState.wastewater = Math.max(0, round2(state.wastewater - leaked));
      nextState.totalDumpDisposed = round2((state.totalDumpDisposed || 0) + leaked);
      nextState.alert = Math.min(
        STATUS_METERS.alert.maxDisplay,
        round2(state.alert + alertAdd)
      );
      resultKey = 'randomEvents.tank_crack.result';
      resultParams = {
        leaked: formatNumber(leaked),
        alert: alertAdd.toFixed(1),
      };
    } else if (eventDef.id === 'radiation_splash') {
      const mutAdd = Math.min(
        5000,
        Math.max(15, Math.round(15 + (state.mutation || 0) * 0.08))
      );
      nextState.mutation = round2(state.mutation + mutAdd);
      nextState.adrenalineRemainingSec = Math.max(
        state.adrenalineRemainingSec || 0,
        RANDOM_EVENTS_CONFIG.adrenalineDurationSec
      );
      resultKey = 'randomEvents.radiation_splash.result';
      resultParams = {
        mut: formatInteger(mutAdd),
      };
    } else if (eventDef.id === 'celebrity_scandal') {
      const drop = 20;
      nextState.alert = Math.max(0, round2(state.alert - drop));
      resultKey = 'randomEvents.celebrity_scandal.result';
      resultParams = { drop };
    } else if (eventDef.id === 'grid_peak_surge') {
      nextState.powerSurgeRemainingSec = Math.max(
        state.powerSurgeRemainingSec || 0,
        RANDOM_EVENTS_CONFIG.powerSurgeDurationSec
      );
      resultKey = 'randomEvents.grid_peak_surge.result';
      resultParams = {};
    } else if (eventDef.id === 'wrong_banner_gift') {
      const repAdd = Math.max(
        30,
        Math.round(30 + (stats.autoReputationPerSec || 0) * 10)
      );
      const moneyAdd = Math.max(
        60,
        Math.round(60 + (stats.estimatedAutoIncomePerSec || 0) * 12)
      );
      nextState.reputation = round2(state.reputation + repAdd);
      nextState.money = round2(state.money + moneyAdd);
      resultKey = 'randomEvents.wrong_banner_gift.result';
      resultParams = {
        rep: formatInteger(repAdd),
        gain: formatInteger(moneyAdd),
      };
    }

    const resultText = resultKey ? t(resultKey, resultParams) : '';
    const { state: finalState, shutdownFine } = maybeApplyShutdown(nextState);

    return {
      nextState: finalState,
      shutdownFine,
      logSummary: `${t(`randomEvents.${eventDef.id}.title`)} ${resultText}`,
      card: {
        ...eventDef,
        uid: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        remainingSec: RANDOM_EVENTS_CONFIG.instantDisplaySec,
        totalSec: RANDOM_EVENTS_CONFIG.instantDisplaySec,
        resultKey,
        resultParams,
        resultText,
        params: {},
      },
    };
  }

  // 二选一决策事件：生成动态价格/数值快照
  let params = {};
  let defaultChoice = 'A';

  if (eventDef.id === 'undercover_reporter') {
    const repLoss = Math.max(10, Math.round((state.reputation || 0) * 0.1));
    const hushCost = Math.max(30, Math.ceil(stats.bowPressCost * 0.5));
    params = {
      alertA: 18,
      repLoss,
      hushCost,
      alertB: 4,
    };
    defaultChoice = 'A';
  } else if (eventDef.id === 'glow_fish_king') {
    const buyCost = Math.max(40, Math.ceil(stats.bowPressCost * 0.45));
    const ticketGain = Math.max(60, Math.ceil(stats.bowPressCost * 0.9));
    params = {
      buyCost,
      dropA: 8,
      alertB: 12,
      ticketGain,
    };
    defaultChoice = 'B';
  } else if (eventDef.id === 'eco_inspection') {
    const paintCost = Math.max(50, Math.ceil(stats.bowPressCost * 0.4));
    const repGain = Math.max(
      40,
      Math.round(40 + (stats.autoReputationPerSec || 0) * 12)
    );
    const honestBonus = Math.max(80, Math.ceil(stats.bowPressCost * 1.1));
    params = {
      paintCost,
      repGain,
      dropA: 10,
      honestBonus,
      alertBad: 15,
    };
    defaultChoice = 'B';
  } else if (eventDef.id === 'night_alien_buyer') {
    const amt = round2(Math.max(Math.min(state.wastewater, 5), state.wastewater * 0.5));
    const gain = Math.max(
      25,
      Math.round(amt * stats.rewardPerUnit * 4.0)
    );
    const repGain = Math.max(
      25,
      Math.round(25 + (stats.autoReputationPerSec || 0) * 10)
    );
    params = {
      amt,
      gain,
      alertA: 8,
      repGain,
    };
    defaultChoice = 'B';
  }

  return {
    nextState: state,
    shutdownFine: null,
    logSummary: null,
    card: {
      ...eventDef,
      uid: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      remainingSec: RANDOM_EVENTS_CONFIG.decisionTimeoutSec,
      totalSec: RANDOM_EVENTS_CONFIG.decisionTimeoutSec,
      defaultChoice,
      params,
      resultText: null,
    },
  };
}

/**
 * 执行二选一决策结果
 */
export function resolveDecisionEvent(card, choice, state, stats) {
  let nextState = { ...state };
  const p = card.params || {};
  let resultText = '';

  if (card.id === 'undercover_reporter') {
    if (choice === 'B' && state.money >= p.hushCost) {
      nextState.money = round2(state.money - p.hushCost);
      nextState.alert = Math.min(
        STATUS_METERS.alert.maxDisplay,
        round2(state.alert + p.alertB)
      );
      resultText = t('randomEvents.undercover_reporter.resB', {
        cost: formatInteger(p.hushCost),
        alert: p.alertB,
      });
    } else {
      const actualRepLoss = Math.min(state.reputation, p.repLoss);
      nextState.reputation = round2(Math.max(0, state.reputation - p.repLoss));
      nextState.alert = Math.min(
        STATUS_METERS.alert.maxDisplay,
        round2(state.alert + p.alertA)
      );
      resultText = t('randomEvents.undercover_reporter.resA', {
        alert: p.alertA,
        rep: formatInteger(actualRepLoss),
      });
    }
  } else if (card.id === 'glow_fish_king') {
    if (choice === 'A' && state.money >= p.buyCost) {
      nextState.money = round2(state.money - p.buyCost);
      nextState.alert = Math.max(0, round2(state.alert - p.dropA));
      resultText = t('randomEvents.glow_fish_king.resA', {
        cost: formatInteger(p.buyCost),
        drop: p.dropA,
      });
    } else {
      nextState.money = round2(state.money + p.ticketGain);
      nextState.alert = Math.min(
        STATUS_METERS.alert.maxDisplay,
        round2(state.alert + p.alertB)
      );
      resultText = t('randomEvents.glow_fish_king.resB', {
        gain: formatInteger(p.ticketGain),
        alert: p.alertB,
      });
    }
  } else if (card.id === 'eco_inspection') {
    if (choice === 'A' && state.money >= p.paintCost) {
      nextState.money = round2(state.money - p.paintCost);
      nextState.reputation = round2(state.reputation + p.repGain);
      nextState.alert = Math.max(0, round2(state.alert - p.dropA));
      resultText = t('randomEvents.eco_inspection.resA', {
        rep: formatInteger(p.repGain),
        drop: p.dropA,
      });
    } else if (stats.oceanPollution < 20) {
      nextState.money = round2(state.money + p.honestBonus);
      nextState.reputation = round2(state.reputation + 30);
      resultText = t('randomEvents.eco_inspection.resBGood', {
        gain: formatInteger(p.honestBonus),
        rep: 30,
      });
    } else {
      const fine = round2(state.money * 0.1);
      nextState.money = round2(Math.max(0, state.money - fine));
      nextState.alert = Math.min(
        STATUS_METERS.alert.maxDisplay,
        round2(state.alert + p.alertBad)
      );
      resultText = t('randomEvents.eco_inspection.resBBad', {
        fine: formatInteger(fine),
        alert: p.alertBad,
      });
    }
  } else if (card.id === 'night_alien_buyer') {
    if (choice === 'A') {
      const actualAmt = round2(Math.min(state.wastewater, p.amt));
      const ratio = p.amt > 0 ? actualAmt / p.amt : 1;
      const actualGain = Math.max(10, Math.round(p.gain * ratio));
      nextState.wastewater = Math.max(0, round2(state.wastewater - actualAmt));
      nextState.totalDisposed = round2((state.totalDisposed || 0) + actualAmt);
      nextState.money = round2(state.money + actualGain);
      nextState.alert = Math.min(
        STATUS_METERS.alert.maxDisplay,
        round2(state.alert + p.alertA)
      );
      resultText = t('randomEvents.night_alien_buyer.resA', {
        amt: formatNumber(actualAmt),
        gain: formatInteger(actualGain),
        alert: p.alertA,
      });
    } else {
      nextState.reputation = round2(state.reputation + p.repGain);
      resultText = t('randomEvents.night_alien_buyer.resB', {
        rep: formatInteger(p.repGain),
      });
    }
  }

  const { state: finalState, shutdownFine } = maybeApplyShutdown(nextState);

  return {
    nextState: finalState,
    shutdownFine,
    logSummary: `${t(`randomEvents.${card.id}.title`)} ${resultText}`,
  };
}
