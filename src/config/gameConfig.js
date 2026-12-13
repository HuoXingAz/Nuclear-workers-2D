/**
 * 《核能打工人》核心数值与平衡配置文件（10级基建公关 + 5级路线精简版）
 * 严格遵循数据解耦原则：所有基础数值、手摇核反应、五大科技树、公关补贴、昼夜时间、海水污染与结局阈值均在此维护。
 *
 * 关键平衡约束：
 * - 所有厂区基建与公关科技最高 10 级，三条处理路线每阶最高 5 级（满 3 级解锁下一阶）。
 * - 自动核反应 Lv.10 满级产水 22,487 L/s；单条路线 T1~T5 全 5 级满级均可处理 24,000 ~ 30,000 L/s。
 * - 产水倍率(2.75) × 单价倍率(1.58) = 4.345，严格低于对应涨价倍率(4.40 / 4.65)，杜绝雪球崩盘。
 */

export const GAME_META = {
  storageKey: 'nuclear_workers_save_v3',
  defaultLocale: 'zh-CN',
  tickIntervalMs: 100, // 逻辑刷新间隔（毫秒），保证进度条顺滑
  autosaveIntervalMs: 2000, // 自动存档间隔（毫秒）
  maxEventLogs: 8, // 底部厂区日志保留条数
};

export const INITIAL_STATE = {
  wastewater: 0, // 初始废水储量为 0
  money: 0, // 初始资金为 0
  reputation: 0, // 环保声望
  alert: 0, // 舆论警报值（0 ~ 100）
  mutation: 0, // 辐射变异值
  totalDisposed: 0,
  totalCleanDisposed: 0,
  totalDumpDisposed: 0,
  totalDrinkDisposed: 0,
  overflowCount: 0,
  elapsedRealSec: 0, // 累计游戏运行秒数（用于昼夜时钟与竞速计时）
  dumpAutoMode: 'all', // 自动偷排策略：'all'=全天强排 | 'night'=仅黑夜自动偷排 | 'off'=全关闭
  cleanAutoEnabled: true, // 正规自动处理开关
  drinkAutoEnabled: true, // 变异喝水自动处理开关
  shutdownCount: 0, // 累计触发监管停产次数
  finalFormPurchased: false, // 是否已购买血肉飞升终极形态
  triggeredEndings: [], // 已触发过的结局 ID 列表（无尽模式下不重复弹窗）
  powerSurgeRemainingSec: 0, // 随机事件 Buff：电网高峰高价收购剩余秒数（×2.5 报酬）
  adrenalineRemainingSec: 0, // 随机事件 Buff：辐射溅射肾上腺素暴走剩余秒数（手动冷却减半）
  upgrades: {
    infra: {},
    pr: {},
    clean: {},
    dump: {},
    drink: {},
  },
};

/**
 * 反应堆与厂区基础参数（开局极度坐牢：自动产水 0，手点一次仅 1L、冷却 1s）
 */
export const REACTOR_BASE = {
  manualProduceLadder: [1, 2, 3.5, 6, 11, 20, 36, 65, 120, 220, 400], // Lv.0 ~ Lv.10 阶梯手摇产水
  manualCooldownMs: 1000, // Lv.0 手动核反应冷却 1.0s
  minManualCooldownMs: 150, // Lv.10 最短手动冷却 0.15s
  autoProduceAtLv1: 2.5, // Lv.1 基础自动产水（L/秒）
  autoProduceGrowthPerLevel: 2.75, // 每级产水 ×2.75（Lv.10 = 22,487 L/s）
  tankBaseCapacity: 100, // Lv.0 储罐上限 100L
  tankCapacityGrowthPerLevel: 2.45, // 每级扩容 ×2.45（Lv.10 = 77.9万 L）
  baseRewardPerUnit: 1.0, // Lv.0 单升废水基础报酬 ¥1/L
  unitRewardGrowthPerLevel: 1.58, // 每级报酬 ×1.58（Lv.10 = ¥96.96/L）
};

export const OVERFLOW_CONFIG = {
  warningRatio: 0.8, // 达到 80% 显示储罐预警
  basePenaltyIntervalSec: 3, // Lv.0 爆仓冷却 3 秒
  baseMoneyPenaltyMultiplier: 6, // 起步基础扣款 = 6 × 当前单升报酬
  netSpillSecondsFactor: 3, // 叠加 3 秒净积水溢出量的基础价值（溢得越多罚得越狠）
  baseAlertPenalty: 10, // Lv.0 每次爆仓增加 10% 舆论警报值
  maxGuardReductionRatio: 0.65, // Lv.10 爆仓兜底科技最多减免 65%
};

/**
 * 昼夜时间与竞速系统配置
 * - 开局从「第 1 天 08:00」打卡上班开始计时（待机不走表）
 * - 1 现实秒 = 12 游戏分钟（1 游戏小时 = 5 现实秒，1 游戏天 = 2 现实分钟）
 * - 白天（06:00 ~ 18:59）偷排警报大幅飙升（×2.2），黑夜（19:00 ~ 05:59）偷排正常上涨（×1.0）
 */
export const TIME_CONFIG = {
  startHour: 8,
  gameMinutesPerRealSec: 12,
  dayStartHour: 6,
  nightStartHour: 19,
  dayDumpAlertMultiplier: 2.2,
  nightDumpAlertMultiplier: 1.0,
  getClock(elapsedRealSec = 0) {
    const totalGameMinutes =
      Math.floor(Math.max(0, elapsedRealSec) * this.gameMinutesPerRealSec) +
      this.startHour * 60;
    const day = Math.floor(totalGameMinutes / 1440) + 1;
    const minuteOfDay = totalGameMinutes % 1440;
    const hour = Math.floor(minuteOfDay / 60);
    const minute = minuteOfDay % 60;
    const isDay = hour >= this.dayStartHour && hour < this.nightStartHour;
    return {
      day,
      hour,
      minute,
      isDay,
      isNight: !isDay,
      timeText: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      dumpAlertMultiplier: isDay
        ? this.dayDumpAlertMultiplier
        : this.nightDumpAlertMultiplier,
    };
  },
};

/**
 * 高辐射变异引发“怪兽目击”舆论警报配置（平衡飞升流中后期零代价问题）
 * - 变异值 < 1,000：外观尚可用工装遮掩，0 警报
 * - 变异值 ≥ 1,000：发光触手怪被路人偷拍，每秒持续产生目击舆论警报（随对数温和增长）
 */
export const MUTATION_ALERT_CONFIG = {
  threshold: 1000,
  maxAlertPerSec: 2.8,
  getAlertPerSec(mutation = 0) {
    if (mutation < this.threshold) return 0;
    const raw = 0.25 + Math.log10(mutation / this.threshold) * 1.1;
    return Math.min(this.maxAlertPerSec, Math.round(raw * 100) / 100);
  },
};

/**
 * 主动公关与声望补贴配置
 */
export const PUBLIC_RELATIONS_CONFIG = {
  naturalDecayPerSec: 0, // 开局自然衰减为 0%/秒，必须购买「明星绯闻热搜转移基金」解锁
  baseActionCooldownMs: 4000, // 基础主动冷却 4.0s
  minActionCooldownMs: 1500, // 满级 10 级最短主动冷却 1.5s
  bowPress: {
    id: 'bow_press',
    baseCostMultiplier: 35, // 基础起步费用 = 35 × 当前单升报酬（前期 ¥35）
    plantScaleSecondsFactor: 8, // 叠加约 8 秒厂区基础产值（100%污染最高约 20 秒产值，满级盒饭降至 7 秒）
    baseAlertDrop: 20, // Lv.0 降 20%，满 10 级降 45%
    maxCostDiscountRatio: 0.65, // Lv.10 最高降费 65%（保底 35%）
  },
  repShield: {
    id: 'rep_shield',
    reputationCost: 15, // 基础消耗 15 点环保声望
    autoRepSecondsFactor: 6, // 若有自动声望产线，叠加约 6 秒自动声望产出，防止后期廉价无限洗白
    baseAlertDrop: 25, // Lv.0 降 25%，满 10 级降 50%
  },
  repSubsidy: {
    id: 'rep_subsidy',
    baseRepCost: 25, // Lv.0 每次消耗 25 点环保声望
    repCostGrowthPerLevel: 1.46, // 随科技升级同步提高消耗（Lv.10 ≈ 1100声望）
    baseMoneyPerRep: 0.4, // 克制起步：Lv.0 消耗 25 声望换 ¥10
    moneyPerRepGrowthPerLevel: 1.18, // 专门投资补贴科技后逐步提高单点含金量
  },
};

/**
 * 独立基础设施计算公式（由 infra / pr 科技等级驱动）
 */
export const INFRA_FORMULAS = {
  getManualProducePerClick(level) {
    const idx = Math.min(
      REACTOR_BASE.manualProduceLadder.length - 1,
      Math.max(0, level)
    );
    return REACTOR_BASE.manualProduceLadder[idx];
  },
  getAutoProducePerSec(level) {
    if (level <= 0) return 0; // 开局 0 自动产水，必须买 Lv.1 才正式开启
    return (
      Math.round(
        REACTOR_BASE.autoProduceAtLv1 *
          Math.pow(REACTOR_BASE.autoProduceGrowthPerLevel, level - 1) *
          10
      ) / 10
    );
  },
  getTankCapacity(level) {
    return Math.round(
      REACTOR_BASE.tankBaseCapacity *
        Math.pow(REACTOR_BASE.tankCapacityGrowthPerLevel, Math.max(0, level))
    );
  },
  getUnitReward(level) {
    return (
      Math.round(
        REACTOR_BASE.baseRewardPerUnit *
          Math.pow(REACTOR_BASE.unitRewardGrowthPerLevel, Math.max(0, level)) *
          100
      ) / 100
    );
  },
  getRepSubsidyOffer(repCashLevel, unitReward) {
    const repCost = Math.round(
      PUBLIC_RELATIONS_CONFIG.repSubsidy.baseRepCost *
        Math.pow(
          PUBLIC_RELATIONS_CONFIG.repSubsidy.repCostGrowthPerLevel,
          Math.max(0, repCashLevel)
        )
    );
    const moneyPerRep =
      PUBLIC_RELATIONS_CONFIG.repSubsidy.baseMoneyPerRep *
      Math.pow(
        PUBLIC_RELATIONS_CONFIG.repSubsidy.moneyPerRepGrowthPerLevel,
        Math.max(0, repCashLevel)
      ) *
      Math.max(1, unitReward);
    return {
      repCost,
      moneyGain: Math.round(repCost * moneyPerRep),
    };
  },
};

/**
 * 海水污染度计算与反噬惩罚配置（独立于舆论警报值）
 * - 污染度越高：公关洗白（发布会资金 & 环保奖状声望）花费越高，财政环保补贴发放越少
 */
export const OCEAN_POLLUTION_CONFIG = {
  targetDumpLiters: 5000000, // 达到 500万 L 偷排总量即 100% 完全污染
  curveExponent: 0.45,
  maxPrCostIncrease: 1.5, // 100% 污染时，发布会资金与环保奖状声望消耗最高涨至 ×2.5
  maxSubsidyReduction: 0.8, // 100% 污染时，环保补贴奖金最高削减 80%（保底 20%）
  getPollutionPercent(totalDumpDisposed) {
    if (totalDumpDisposed <= 0) return 0;
    const ratio = Math.min(1, totalDumpDisposed / this.targetDumpLiters);
    return Math.min(100, Math.round(Math.pow(ratio, this.curveExponent) * 1000) / 10);
  },
  getPrCostMultiplier(pollutionPercent = 0) {
    const p = Math.min(1, Math.max(0, pollutionPercent / 100));
    return Math.round((1 + p * this.maxPrCostIncrease) * 100) / 100;
  },
  getSubsidyMultiplier(pollutionPercent = 0) {
    const p = Math.min(1, Math.max(0, pollutionPercent / 100));
    return Math.max(
      1 - this.maxSubsidyReduction,
      Math.round((1 - p * this.maxSubsidyReduction) * 100) / 100
    );
  },
};

/**
 * 通用价格公式
 */
export const PRICING_FORMULAS = {
  exponential: (baseCost, growthRate, ownedCount) =>
    Math.floor(baseCost * Math.pow(growthRate, ownedCount)),
};

/**
 * 三大处理方式基础配置
 */
export const DISPOSAL_METHODS = [
  {
    id: 'clean',
    theme: 'emerald',
    nameKey: 'actions.clean.name',
    tagKey: 'actions.clean.tag',
    descKey: 'actions.clean.desc',
    amountPerClick: 3.5,
    cooldownMs: 600,
    minCooldownMs: 150,
    rewardMultiplier: 0.7,
    reputationDelta: 1.8,
    alertDelta: -0.8,
    mutationDelta: 0,
  },
  {
    id: 'dump',
    theme: 'amber',
    nameKey: 'actions.dump.name',
    tagKey: 'actions.dump.tag',
    descKey: 'actions.dump.desc',
    amountPerClick: 7,
    cooldownMs: 150,
    minCooldownMs: 0,
    rewardMultiplier: 1.25,
    reputationDelta: 0,
    alertDelta: 2.8,
    mutationDelta: 0,
  },
  {
    id: 'drink',
    theme: 'lime',
    nameKey: 'actions.drink.name',
    tagKey: 'actions.drink.tag',
    descKey: 'actions.drink.desc',
    amountPerClick: 4.5,
    cooldownMs: 250,
    minCooldownMs: 50,
    rewardMultiplier: 0.9,
    reputationDelta: 0,
    alertDelta: 0,
    mutationDelta: 2.0,
  },
];

/**
 * 五大科技树（基建 8 项最高 10 级 + 公关 7 项最高 10 级 + 三大路线各 5 阶每阶最高 5 级）
 */
export const UPGRADES_CONFIG = {
  infra: [
    {
      id: 'infra_click_amt',
      tier: 1,
      route: 'infra',
      name: '重型燃料棒插拔器',
      desc: '告别用筷子戳铀块的悲惨日子，每次点击「手动核反应」产出的核废水大幅增加。',
      baseCost: 15,
      costGrowth: 2.6,
      maxLevel: 10,
      requires: null,
      effects: {
        manualReactorAmountScale: true,
      },
    },
    {
      id: 'infra_click_cd',
      tier: 1,
      route: 'infra',
      name: '工业润滑油与省力摇柄',
      desc: '给生锈的控制棒摇杆滴两滴机油，显著缩短「手动核反应」冷却时间（满级 0.15s）。',
      baseCost: 20,
      costGrowth: 2.3,
      maxLevel: 10,
      requires: null,
      effects: {
        manualReactorCooldownReduceMs: 85,
      },
    },
    {
      id: 'infra_auto_prod',
      tier: 1,
      route: 'infra',
      name: '自动核反应控制堆',
      desc: '买下 Lv.1 正式开启自动产水！每升一级产水翻近三倍，满级直冲 2.25 万 L/秒。',
      baseCost: 80,
      costGrowth: 5.15,
      maxLevel: 10,
      requires: null,
      effects: {
        autoReactorScale: true,
      },
    },
    {
      id: 'infra_tank_cap',
      tier: 1,
      route: 'infra',
      name: '违建核废水储罐扩容',
      desc: '在厂区空地见缝插针焊接巨型铁皮罐，独立拉高废水储罐容量上限，延长防爆仓缓冲。',
      baseCost: 50,
      costGrowth: 3.15,
      maxLevel: 10,
      requires: null,
      effects: {
        tankCapacityScale: true,
      },
    },
    {
      id: 'infra_unit_reward',
      tier: 1,
      route: 'infra',
      name: '并网高价电表改造',
      desc: '把厂区电表偷偷调快两档，每升一级全厂单升基础报酬飙升 +58%，满级近 ¥97/L。',
      baseCost: 120,
      costGrowth: 5.45,
      maxLevel: 10,
      requires: null,
      effects: {
        unitRewardScale: true,
      },
    },
    {
      id: 'infra_crit',
      tier: 1,
      route: 'infra',
      name: '拆掉安全阀（手搓暴击）',
      desc: '拔掉报警器电线！点击手动核反应或手动处理时，有概率触发超频暴击获得多倍产水/入账。',
      baseCost: 60,
      costGrowth: 2.55,
      maxLevel: 10,
      requires: null,
      effects: {
        manualCritChance: 0.05,
        manualCritMultiplierBonus: 0.2,
      },
    },
    {
      id: 'infra_overflow_guard',
      tier: 1,
      route: 'infra',
      name: '强力防水胶带与保安烤肠',
      desc: '用胶带缠紧裂缝并请保安吃烤肠封口：大幅降低爆仓扣款与警报惩罚，并拉长爆仓冷却。',
      baseCost: 80,
      costGrowth: 2.25,
      maxLevel: 10,
      requires: null,
      effects: {
        overflowPenaltyReduceRatio: 0.065,
        overflowIntervalAddSec: 0.5,
      },
    },
    {
      id: 'infra_hold_click',
      tier: 1,
      route: 'infra',
      name: '解放鼠标（长按连点器）',
      desc: '在鼠标左键上绑了一块工地红砖！仅需升级一次，之后长按任意手动按钮（含手动核反应与三大处理）即可自动连续狂点。',
      baseCost: 150,
      costGrowth: 1,
      maxLevel: 1,
      requires: null,
      effects: {
        unlockHoldToClick: true,
      },
    },
    {
      id: 'infra_multi_hand',
      tier: 1,
      route: 'infra',
      name: '多手协同反射弧',
      desc: '跨路线联动：辐射变异值越高，所有手动按钮（含手动核反应）冷却额外加快（最高 -50%）。',
      baseCost: 200,
      costGrowth: 2.38,
      maxLevel: 10,
      requires: null,
      effects: {
        mutationHasteFactor: 0.05,
      },
    },
  ],

  pr: [
    {
      id: 'pr_rep_cash',
      tier: 1,
      route: 'pr',
      name: '环保补贴申报规格',
      desc: '从镇级补贴一路申领到洲际基金！升级后「声望换资金」单次消耗声望与换钱总额同步飙升。',
      baseCost: 60,
      costGrowth: 3.7,
      maxLevel: 10,
      requires: null,
      effects: {
        repSubsidyTier: 1,
      },
    },
    {
      id: 'pr_rep_shield',
      tier: 1,
      route: 'pr',
      name: '镀金环保锦旗展示墙',
      desc: '把奖状装进霓虹灯箱挂在大门口，提高「亮出环保奖状」单次抵扣的舆论警报幅度（满级 -50%）。',
      baseCost: 70,
      costGrowth: 3.55,
      maxLevel: 10,
      requires: null,
      effects: {
        repShieldDropBonus: 2.5,
      },
    },
    {
      id: 'pr_bow_cost',
      tier: 1,
      route: 'pr',
      name: '廉价记者盒饭采购部',
      desc: '把招待媒体的豪华自助换成十块钱盒饭，降低「召开鞠躬发布会」资金消耗（满级省 65%）。',
      baseCost: 65,
      costGrowth: 3.48,
      maxLevel: 10,
      requires: null,
      effects: {
        bowCostDiscountRatio: 0.065,
      },
    },
    {
      id: 'pr_bow_power',
      tier: 1,
      route: 'pr',
      name: '90度鞠躬与哭腔特训班',
      desc: '聘请戏剧学院教授指导厂长流泪鞠躬，提高「召开鞠躬发布会」单次降警报幅度（满级 -45%）。',
      baseCost: 80,
      costGrowth: 3.55,
      maxLevel: 10,
      requires: null,
      effects: {
        bowDropBonus: 2.5,
      },
    },
    {
      id: 'pr_gossip_decay',
      tier: 1,
      route: 'pr',
      name: '明星绯闻热搜转移基金',
      desc: '开局舆论不会自动消退！购买此科技雇人买顶流八卦热搜，解锁并加快警报每秒自然衰减（满级 -3.2%/秒）。',
      baseCost: 120,
      costGrowth: 3.6,
      maxLevel: 10,
      requires: null,
      effects: {
        naturalAlertDecayBonus: 0.32,
      },
    },
    {
      id: 'pr_action_cd',
      tier: 1,
      route: 'pr',
      name: '24小时住厅发言人',
      desc: '发言人直接打地铺睡在发布厅讲台底下，缩短发布会、环保奖状与补贴申领冷却（满级 1.5s）。',
      baseCost: 150,
      costGrowth: 3.6,
      maxLevel: 10,
      requires: null,
      effects: {
        prCooldownReduceMs: 250,
      },
    },
    {
      id: 'pr_green_aura',
      tier: 1,
      route: 'pr',
      name: '绿色招牌溢价光环',
      desc: '跨路线策略：仓库留存的环保声望越多全厂报酬越高；每升一级同时提高光环上限 +20%（满级 +200%）。',
      baseCost: 250,
      costGrowth: 3.5,
      maxLevel: 10,
      requires: null,
      effects: {
        repAuraPercentPer50: 0.006,
        repAuraCapPerLevel: 0.2,
      },
    },
  ],

  clean: [
    {
      id: 'clean_1',
      tier: 1,
      route: 'clean',
      name: '活性炭滤芯串联组',
      desc: '从五金店批发的家用滤水器串成一排，流速慢得像滴漏咖啡，勉强滤掉肉眼可见的绿光并顺带做环保宣传。',
      baseCost: 180,
      costGrowth: 2.15,
      maxLevel: 5,
      requires: null,
      effects: {
        clickAmount: 2,
        cooldownReduceMs: 90,
        autoDisposePerSec: 0.85,
        autoReputationPerSec: 0.5,
        alertSuppressionPerSec: 0.08,
      },
    },
    {
      id: 'clean_2',
      tier: 2,
      route: 'clean',
      name: '全自动离心净水机',
      desc: '高速旋转把辐射甩到一边——至于甩去哪了，说明书上写着“属于商业机密”，但媒体参观时效果极佳。',
      baseCost: 2500,
      costGrowth: 2.2,
      maxLevel: 5,
      requires: { upgradeId: 'clean_1', minLevel: 3 },
      effects: {
        clickAmount: 8,
        autoDisposePerSec: 6.5,
        rewardMultiplierBonus: 0.25,
        autoReputationPerSec: 2.0,
        alertSuppressionPerSec: 0.25,
      },
    },
    {
      id: 'clean_3',
      tier: 3,
      route: 'clean',
      name: '环保补贴申报专员',
      desc: '专职撰写万字环保捷报申请财政补贴，顺手给储罐贴上“生态有机”小标签，强力安抚公众舆论。',
      baseCost: 45000,
      costGrowth: 2.25,
      maxLevel: 5,
      requires: { upgradeId: 'clean_2', minLevel: 3, minReputation: 300 },
      effects: {
        autoDisposePerSec: 48,
        rewardMultiplierBonus: 0.45,
        autoReputationPerSec: 7,
        alertSuppressionPerSec: 0.65,
      },
    },
    {
      id: 'clean_4',
      tier: 4,
      route: 'clean',
      name: '冷聚变分子重构塔',
      desc: '把核废水拆成氢氧原子重新拼装，副产品装瓶当高端矿泉水卖，顺带把全网质疑声洗得一干二净。',
      baseCost: 1600000,
      costGrowth: 2.5,
      maxLevel: 5,
      requires: { upgradeId: 'clean_3', minLevel: 3, minReputation: 3000 },
      effects: {
        clickAmount: 80,
        autoDisposePerSec: 380,
        rewardMultiplierBonus: 0.85,
        autoReputationPerSec: 25,
        alertSuppressionPerSec: 1.5,
      },
    },
    {
      id: 'clean_5',
      tier: 5,
      route: 'clean',
      name: '零熵永恒净水矩阵',
      desc: '海湾第7号核能发电厂的终极骄傲——连深海大鱼游过排水口都要竖起鱼鳍点赞。',
      baseCost: 42000000,
      costGrowth: 2.6,
      maxLevel: 5,
      requires: { upgradeId: 'clean_4', minLevel: 3, minReputation: 25000 },
      effects: {
        autoDisposePerSec: 4400,
        globalRewardMultiplierBonus: 0.6,
        autoReputationPerSec: 85,
        alertSuppressionPerSec: 3.0,
      },
    },
  ],

  dump: [
    {
      id: 'dump_1',
      tier: 1,
      route: 'dump',
      name: '加粗暗管直通外海',
      desc: '趁着涨潮把塑料水管埋进沙滩，管径不大但胜在便宜，先偷偷放一点试试水。',
      baseCost: 120,
      costGrowth: 2.15,
      maxLevel: 5,
      requires: null,
      effects: {
        clickAmount: 5,
        cooldownReduceMs: 30,
        autoDisposePerSec: 1.2,
        autoAlertPerSec: 0.25,
      },
    },
    {
      id: 'dump_2',
      tier: 2,
      route: 'dump',
      name: '鞠躬道歉公关部',
      desc: '专业团队全天待命，90度标准鞠躬配合“深感遗憾、下次还敢”通稿，辅助安抚舆论。',
      baseCost: 750,
      costGrowth: 2.2,
      maxLevel: 5,
      requires: { upgradeId: 'dump_1', minLevel: 1 },
      effects: {
        autoDisposePerSec: 7.5,
        alertSuppressionPerSec: 0.7,
        dumpAlertReductionRatio: 0.1,
      },
    },
    {
      id: 'dump_3',
      tier: 3,
      route: 'dump',
      name: '深夜无人排污驳船',
      desc: '关掉导航灯驶向远海疯狂倾倒，返航时还能顺手捞两网三眼荧光鱼给食堂加餐。',
      baseCost: 32000,
      costGrowth: 2.22,
      maxLevel: 5,
      requires: { upgradeId: 'dump_2', minLevel: 3 },
      effects: {
        autoDisposePerSec: 58,
        rewardMultiplierBonus: 0.4,
        autoAlertPerSec: 0.9,
      },
    },
    {
      id: 'dump_4',
      tier: 4,
      route: 'dump',
      name: '“健康辐射”营销水军',
      desc: '全网铺满“微量荧光助眠又护眼”科普软文，把负面热搜硬生生洗成海岸养生潮牌。',
      baseCost: 1150000,
      costGrowth: 2.48,
      maxLevel: 5,
      requires: { upgradeId: 'dump_3', minLevel: 3 },
      effects: {
        autoDisposePerSec: 460,
        rewardMultiplierBonus: 0.75,
        alertSuppressionPerSec: 2.4,
      },
    },
    {
      id: 'dump_5',
      tier: 5,
      route: 'dump',
      name: '海沟黑箱直排总阀',
      desc: '直接打穿海床连向深渊，排水量堪比瀑布，整个海湾夜间已彻底告别路灯电费。',
      baseCost: 34000000,
      costGrowth: 2.55,
      maxLevel: 5,
      requires: { upgradeId: 'dump_4', minLevel: 3 },
      effects: {
        clickAmount: 200,
        autoDisposePerSec: 5200,
        rewardMultiplierBonus: 1.2,
        autoAlertPerSec: 2.4,
      },
    },
  ],

  drink: [
    {
      id: 'drink_1',
      tier: 1,
      route: 'drink',
      name: '第三只手（双杯连干）',
      desc: '左腋下长出一条额外手臂，专门用来拧水龙头和举大号马克杯，吞咽速度总算快了点。',
      baseCost: 150,
      costGrowth: 2.15,
      maxLevel: 5,
      requires: { minMutation: 15 },
      effects: {
        clickAmount: 4,
        cooldownReduceMs: 40,
        autoDisposePerSec: 1.0,
        autoMutationPerSec: 0.7,
      },
    },
    {
      id: 'drink_2',
      tier: 2,
      route: 'drink',
      name: '钛合金耐蚀胃袋',
      desc: '胃壁自动生成类金属涂层，喝下重水不仅不反酸，甚至还带点冰镇气泡水的微麻感。',
      baseCost: 2000,
      costGrowth: 2.2,
      maxLevel: 5,
      requires: { upgradeId: 'drink_1', minLevel: 3, minMutation: 120 },
      effects: {
        autoDisposePerSec: 7.5,
        rewardMultiplierBonus: 0.35,
        autoMutationPerSec: 2.6,
      },
    },
    {
      id: 'drink_3',
      tier: 3,
      route: 'drink',
      name: '光合荧光海绵皮肤',
      desc: '全身毛孔进化出强效吸水能力，晚上躺储罐旁边打盹就能顺便把厂里的水吸干。',
      baseCost: 38000,
      costGrowth: 2.23,
      maxLevel: 5,
      requires: { upgradeId: 'drink_2', minLevel: 3, minMutation: 900 },
      effects: {
        clickAmount: 36,
        autoDisposePerSec: 54,
        autoMutationPerSec: 8.5,
      },
    },
    {
      id: 'drink_4',
      tier: 4,
      route: 'drink',
      name: '八爪负压吸管触手',
      desc: '背后伸出八条自带抽水泵的触手，直接插进反应堆管道开启全自动自助畅饮模式。',
      baseCost: 1350000,
      costGrowth: 2.5,
      maxLevel: 5,
      requires: { upgradeId: 'drink_3', minLevel: 3, minMutation: 8000 },
      effects: {
        autoDisposePerSec: 440,
        rewardMultiplierBonus: 0.8,
        autoMutationPerSec: 28,
      },
    },
    {
      id: 'drink_5',
      tier: 5,
      route: 'drink',
      name: '黑洞奇点吞噬喉',
      desc: '张开嘴就是微型引力奇点，别说整座核电站的废水，连隔壁码头都差点被吸进嗓子眼。',
      baseCost: 38000000,
      costGrowth: 2.58,
      maxLevel: 5,
      requires: { upgradeId: 'drink_4', minLevel: 3, minMutation: 50000 },
      effects: {
        clickAmount: 260,
        autoDisposePerSec: 5500,
        rewardMultiplierBonus: 1.3,
        autoMutationPerSec: 95,
      },
    },
  ],
};

export function getUpgradeCost(upgrade, currentLevel) {
  return PRICING_FORMULAS.exponential(
    upgrade.baseCost,
    upgrade.costGrowth,
    currentLevel
  );
}

/**
 * 四大状态条阈值与阶段文案映射
 */
export const STATUS_METERS = {
  reputation: {
    id: 'reputation',
    maxDisplay: 100000,
    clampToMax: false,
    stages: [
      { min: 0, labelKey: 'status.reputation.stage0' },
      { min: 300, labelKey: 'status.reputation.stage1' },
      { min: 3000, labelKey: 'status.reputation.stage2' },
      { min: 25000, labelKey: 'status.reputation.stage3' },
    ],
  },
  alert: {
    id: 'alert',
    maxDisplay: 100,
    clampToMax: true,
    stages: [
      { min: 0, labelKey: 'status.alert.stage0' },
      { min: 30, labelKey: 'status.alert.stage1' },
      { min: 70, labelKey: 'status.alert.stage2' },
      { min: 100, labelKey: 'status.alert.stage3' },
    ],
  },
  pollution: {
    id: 'pollution',
    maxDisplay: 100,
    clampToMax: true,
    stages: [
      { min: 0, labelKey: 'status.pollution.stage0' },
      { min: 5, labelKey: 'status.pollution.stage1' },
      { min: 25, labelKey: 'status.pollution.stage2' },
      { min: 60, labelKey: 'status.pollution.stage3' },
      { min: 100, labelKey: 'status.pollution.stage4' },
    ],
  },
  mutation: {
    id: 'mutation',
    maxDisplay: 200000,
    clampToMax: false,
    stages: [
      { min: 0, labelKey: 'status.mutation.stage0' },
      { min: 120, labelKey: 'status.mutation.stage1' },
      { min: 900, labelKey: 'status.mutation.stage2' },
      { min: 8000, labelKey: 'status.mutation.stage3' },
      { min: 50000, labelKey: 'status.mutation.stage4' },
    ],
  },
};

/**
 * Phase 4：舆论警报满格（100%）监管罚款与强制停产危机配置
 */
export const CRISIS_CONFIG = {
  triggerAlert: 100, // 警报满格触发
  fineMoneyRatio: 0.3, // 监管罚款：扣除当前资金的 30%
  shutdownDurationSec: 15, // 强制停产封条时长（秒）
  alertAfterShutdown: 55, // 停产结束自动解封后，警报回落至 55%
  alertAfterBailout: 45, // 紧急公关提前解封后，警报回落至 45%
  bailoutMoneyMultiplier: 1.8, // 紧急公关和解金 = 当前鞠躬发布会费用的 1.8 倍
  bailoutRepMultiplier: 1.5, // 献出环保锦旗求情 = 当前环保奖状声望的 1.5 倍
};

/**
 * Phase 4：动态概率随机事件系统配置（共 9 个荒诞事件：突发危机 / 二选一决策 / 正面惊喜）
 * 触发概率与频率随游戏进度、储罐液位、海水污染、警报值、辐射变异与昼夜时段实时变化
 */
export const RANDOM_EVENTS_CONFIG = {
  baseIntervalSec: 85, // 开局平均事件间隔 85 秒
  minIntervalSec: 42, // 后期最快平均间隔 42 秒
  intervalReducePerUpgradeLv: 0.45, // 每买 1 级科技缩短 0.45 秒平均间隔
  beginnerSafeSec: 90, // 前 90 秒不刷恶性负面事件，保护开局手搓体验
  decisionTimeoutSec: 20, // 二选一决策超时倒计时
  instantDisplaySec: 10, // 即时事件卡片停留秒数
  powerSurgeDurationSec: 20,
  powerSurgeMultiplier: 2.5,
  adrenalineDurationSec: 10,
  adrenalineCooldownMultiplier: 0.5,
  events: [
    {
      id: 'tank_crack',
      kind: 'instant',
      tone: 'danger',
      icon: '💥',
      negative: true,
    },
    {
      id: 'undercover_reporter',
      kind: 'decision',
      tone: 'danger',
      icon: '🕵️',
      negative: true,
    },
    {
      id: 'radiation_splash',
      kind: 'instant',
      tone: 'lime',
      icon: '🧪',
      negative: false,
    },
    {
      id: 'glow_fish_king',
      kind: 'decision',
      tone: 'amber',
      icon: '🐟',
      negative: false,
    },
    {
      id: 'eco_inspection',
      kind: 'decision',
      tone: 'cyan',
      icon: '📋',
      negative: false,
    },
    {
      id: 'night_alien_buyer',
      kind: 'decision',
      tone: 'indigo',
      icon: '🛸',
      negative: false,
    },
    {
      id: 'celebrity_scandal',
      kind: 'instant',
      tone: 'emerald',
      icon: '🌟',
      negative: false,
    },
    {
      id: 'grid_peak_surge',
      kind: 'instant',
      tone: 'gold',
      icon: '⚡',
      negative: false,
    },
    {
      id: 'wrong_banner_gift',
      kind: 'instant',
      tone: 'emerald',
      icon: '🏆',
      negative: false,
    },
  ],
};

/**
 * 三大主结局 + 隐藏假结局「乌托邦？」阈值配置（Phase 4 正式启用）
 */
export const ENDING_THRESHOLDS = {
  utopia: {
    idTrue: 'utopia_true',
    idFake: 'utopia_fake',
    requiredReputation: 100000,
    requiredCleanT5Level: 5,
    trueEndingMaxPollution: 30, // <30% 真结局「洁净乌托邦」，>=30% 隐藏假结局「乌托邦？」
  },
  wasteland: {
    id: 'wasteland',
    requiredDumpT5Level: 5,
    requiredDumpTotal: OCEAN_POLLUTION_CONFIG.targetDumpLiters,
    requiredOceanPollution: 100,
  },
  ascension: {
    id: 'ascension',
    requiredDrinkT5Level: 5,
    requiredMutation: 200000,
    finalFormCost: 500000000,
  },
};
