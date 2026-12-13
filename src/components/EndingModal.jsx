import { t } from '../i18n';
import { formatDuration, formatNumber } from '../utils/format';

function EndingIllustration({ endingId }) {
  if (endingId === 'utopia_true') {
    return (
      <svg viewBox="0 0 420 180" className="h-44 w-full rounded-xl bg-sky-950">
        <defs>
          <linearGradient id="uSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#7dd3fc" />
          </linearGradient>
          <linearGradient id="uSea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>
        </defs>
        <rect width="420" height="115" fill="url(#uSky)" />
        <rect y="115" width="420" height="65" fill="url(#uSea)" />
        <circle cx="340" cy="42" r="24" fill="#fef08a" opacity="0.95" />
        <circle cx="340" cy="42" r="36" fill="#fef08a" opacity="0.25" />
        {/* 洁净聚变圣地 */}
        <path d="M 30 120 L 185 120 L 200 180 L 30 180 Z" fill="#065f46" />
        <rect x="55" y="74" width="84" height="46" rx="6" fill="#e2e8f0" />
        <path d="M 72 74 A 25 25 0 0 1 122 74 Z" fill="#38bdf8" />
        <circle cx="97" cy="96" r="10" fill="#10b981" />
        <text x="97" y="100" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold">
          ∞
        </text>
        {/* 环保风车与海豚 */}
        <line x1="162" y1="120" x2="162" y2="66" stroke="#f8fafc" strokeWidth="3" />
        <path d="M 162 66 L 148 54 M 162 66 L 176 58 M 162 66 L 162 84" stroke="#34d399" strokeWidth="3" />
        <path d="M 250 132 Q 275 95 305 128 Q 285 122 270 132 Z" fill="#e0f2fe" />
        <circle cx="290" cy="118" r="2" fill="#0f172a" />
        {/* 金奖勋章 */}
        <circle cx="365" cy="140" r="20" fill="#facc15" stroke="#fef08a" strokeWidth="3" />
        <text x="365" y="145" textAnchor="middle" fill="#713f12" fontSize="14" fontWeight="bold">
          ★
        </text>
      </svg>
    );
  }

  if (endingId === 'utopia_fake') {
    return (
      <svg viewBox="0 0 420 180" className="h-44 w-full rounded-xl bg-slate-950">
        <defs>
          <linearGradient id="fSea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a3e635" />
            <stop offset="100%" stopColor="#365314" />
          </linearGradient>
        </defs>
        <rect width="420" height="105" fill="#1e293b" />
        {/* 背后发荧光绿的海和三眼大鱼 */}
        <rect y="105" width="420" height="75" fill="url(#fSea)" />
        <ellipse cx="325" cy="135" rx="28" ry="13" fill="#d9f99d" />
        <polygon points="350,135 372,122 372,148" fill="#d9f99d" />
        <circle cx="312" cy="131" r="2.6" fill="#0f172a" />
        <circle cx="306" cy="137" r="2.6" fill="#0f172a" />
        <circle cx="318" cy="137" r="2.6" fill="#0f172a" />
        {/* 领奖台与发言人遮挡 */}
        <rect x="35" y="96" width="184" height="84" rx="6" fill="#f59e0b" />
        <rect x="43" y="108" width="168" height="24" rx="4" fill="#fef3c7" />
        <text x="127" y="124" textAnchor="middle" fill="#92400e" fontSize="10.5" fontWeight="bold">
          {t('endings.svg.utopiaFakeAward')}
        </text>
        <circle cx="127" cy="70" r="14" fill="#fde68a" />
        <rect x="111" y="84" width="32" height="14" fill="#1e3a8a" />
        {/* 气泡文案 */}
        <rect x="172" y="26" width="218" height="36" rx="8" fill="#0f172a" stroke="#facc15" strokeWidth="2" />
        <text x="281" y="49" textAnchor="middle" fill="#fef08a" fontSize="11.5" fontWeight="bold">
          {t('endings.svg.utopiaFakeQuote')}
        </text>
      </svg>
    );
  }

  if (endingId === 'wasteland') {
    return (
      <svg viewBox="0 0 420 180" className="h-44 w-full rounded-xl bg-slate-950">
        {/* 宇宙星空 */}
        <circle cx="42" cy="30" r="1.5" fill="#e2e8f0" />
        <circle cx="110" cy="60" r="1.2" fill="#e2e8f0" />
        <circle cx="360" cy="36" r="1.8" fill="#e2e8f0" />
        <circle cx="310" cy="145" r="1.4" fill="#e2e8f0" />
        {/* 彻底变荧光毒绿的地球 */}
        <circle cx="190" cy="95" r="64" fill="#84cc16" opacity="0.22" />
        <circle cx="190" cy="95" r="52" fill="#65a30d" stroke="#bef264" strokeWidth="3" />
        <path d="M 155 75 Q 178 60 205 78 Q 190 95 162 92 Z" fill="#365314" />
        <path d="M 185 110 Q 218 98 232 118 Q 210 135 180 128 Z" fill="#365314" />
        {/* 三眼荧光怪占据地球 */}
        <circle cx="176" cy="95" r="4" fill="#fef08a" />
        <circle cx="192" cy="90" r="4" fill="#fef08a" />
        <circle cx="206" cy="96" r="4" fill="#fef08a" />
        {/* 逃往火星的人类小火箭 */}
        <g transform="translate(310, 56) rotate(32)">
          <path d="M 0 -16 L 8 4 L -8 4 Z" fill="#f8fafc" />
          <rect x="-5" y="4" width="10" height="8" fill="#ef4444" />
          <polygon points="-4,12 4,12 0,24" fill="#facc15" />
        </g>
        <text x="330" y="96" textAnchor="middle" fill="#cbd5e1" fontSize="10">
          {t('endings.svg.wastelandRocket')}
        </text>
      </svg>
    );
  }

  // ascension：巨型克苏鲁哥斯拉一口吃掉地球！
  return (
    <svg viewBox="0 0 420 180" className="h-44 w-full rounded-xl bg-slate-950">
      <circle cx="50" cy="28" r="1.5" fill="#e2e8f0" />
      <circle cx="380" cy="40" r="1.5" fill="#e2e8f0" />
      <circle cx="340" cy="150" r="1.5" fill="#e2e8f0" />
      {/* 宇宙中瑟瑟发抖的蔚蓝地球 */}
      <circle cx="290" cy="95" r="42" fill="#0284c7" stroke="#7dd3fc" strokeWidth="2" />
      <path d="M 268 78 Q 290 68 310 85 Q 296 100 272 95 Z" fill="#22c55e" />
      <path d="M 285 108 Q 312 100 322 118 Q 302 128 282 120 Z" fill="#22c55e" />
      {/* 顶着迷你安全帽的巨型荧光克苏鲁怪兽张开黑洞巨口吞噬地球 */}
      <path d="M 15 170 Q 85 110 155 170" fill="#3f6212" />
      <path d="M 35 120 Q 10 70 48 45" stroke="#84cc16" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M 65 135 Q 25 145 20 100" stroke="#a855f7" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="145" cy="95" r="56" fill="#4d7c0f" stroke="#bef264" strokeWidth="3" />
      {/* 张开的血盆大口 + 引力漩涡 */}
      <path d="M 162 66 L 256 76 L 256 116 L 162 126 Z" fill="#020617" />
      <path d="M 208 95 Q 232 82 248 95 Q 232 108 208 95" stroke="#c084fc" strokeWidth="2.5" fill="none" />
      {/* 发光三眼 */}
      <circle cx="132" cy="70" r="6" fill="#fef08a" />
      <circle cx="152" cy="64" r="6" fill="#fef08a" />
      <circle cx="140" cy="52" r="5" fill="#fef08a" />
      {/* 标志性迷你黄色安全帽！ */}
      <path d="M 118 39 A 14 14 0 0 1 146 39 Z" fill="#facc15" />
      <rect x="114" y="38" width="36" height="4" fill="#facc15" />
    </svg>
  );
}

const THEME_STYLES = {
  utopia_true: {
    border: 'border-emerald-400/70',
    badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    title: 'text-emerald-200',
    badgeKey: 'endings.badgeTrue',
  },
  utopia_fake: {
    border: 'border-amber-400/70',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    title: 'text-amber-200',
    badgeKey: 'endings.badgeHidden',
  },
  wasteland: {
    border: 'border-lime-400/70',
    badge: 'bg-lime-400/20 text-lime-200 border-lime-400/40',
    title: 'text-lime-200',
    badgeKey: 'endings.badgeNormal',
  },
  ascension: {
    border: 'border-purple-400/70',
    badge: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
    title: 'text-purple-200',
    badgeKey: 'endings.badgeNormal',
  },
};

export default function EndingModal({
  endingId,
  gameState,
  derived,
  onReplay,
  onContinue,
}) {
  if (!endingId) return null;

  const theme = THEME_STYLES[endingId] || THEME_STYLES.utopia_true;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div
        className={`max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 bg-slate-900 p-6 shadow-2xl ${theme.border}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold ${theme.badge}`}
          >
            {t(theme.badgeKey)}
          </span>
          <span className="font-mono text-xs text-slate-400">
            {t('app.plantName')}
          </span>
        </div>

        <h2 className={`mt-3 text-2xl font-extrabold sm:text-3xl ${theme.title}`}>
          {t(`endings.${endingId}.title`)}
        </h2>
        <p className="mt-1 text-sm font-semibold text-slate-300">
          {t(`endings.${endingId}.subtitle`)}
        </p>

        <div className="mt-4 overflow-hidden rounded-xl border border-slate-700/80">
          <EndingIllustration endingId={endingId} />
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-200">
          {t(`endings.${endingId}.story`)}
        </p>

        <blockquote className="mt-3 rounded-xl border-l-4 border-lime-400/70 bg-slate-950/70 px-4 py-2.5 text-xs italic text-slate-300">
          {t(`endings.${endingId}.quote`)}
        </blockquote>

        {/* 竞速结案报告 */}
        <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
          <h3 className="text-xs font-bold tracking-wide text-slate-400">
            📊 {t('endings.statsTitle')}
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
            <div>
              <div className="text-slate-500">{t('endings.statDays')}</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-amber-200">
                {t('app.dayLabel', { day: derived.clock.day })} · {derived.clock.timeText}
              </div>
            </div>
            <div>
              <div className="text-slate-500">{t('endings.statRealTime')}</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-cyan-200">
                {formatDuration(gameState.elapsedRealSec)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">{t('endings.statDisposed')}</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-slate-100">
                {formatNumber(gameState.totalDisposed)} L
              </div>
            </div>
            <div>
              <div className="text-slate-500">{t('endings.statPollution')}</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-teal-300">
                {derived.oceanPollution.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-slate-500">{t('endings.statReputation')}</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-emerald-300">
                {formatNumber(gameState.reputation)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">{t('endings.statShutdowns')}</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-rose-300">
                {t('endings.shutdownTimes', { count: gameState.shutdownCount || 0 })}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onReplay}
            className="flex-1 cursor-pointer rounded-xl bg-lime-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-lime-500/20 transition hover:bg-lime-300 active:scale-95"
          >
            {t('endings.replayBtn')}
          </button>
          <button
            type="button"
            onClick={onContinue}
            className="flex-1 cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-5 py-3 text-sm font-bold text-slate-200 transition hover:border-slate-500 hover:bg-slate-700 active:scale-95"
          >
            {t('endings.continueBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
