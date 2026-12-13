import { t } from '../i18n';

const LOG_STYLES = {
  danger: 'text-rose-300',
  warning: 'text-amber-300',
  clean: 'text-emerald-300',
  dump: 'text-amber-200',
  drink: 'text-lime-300',
  info: 'text-slate-300',
};

export default function EventLog({ logs }) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-300">{t('log.title')}</h2>
        <span className="text-[11px] text-slate-500">
          {t('log.latestCount', { count: logs.length })}
        </span>
      </div>

      <ul className="space-y-1.5 font-mono text-xs">
        {logs.map((entry) => (
          <li
            key={entry.id}
            className="flex items-start gap-2.5 rounded-lg bg-slate-950/60 px-3 py-1.5"
          >
            <span className="shrink-0 text-slate-500">[{entry.time}]</span>
            <span className={LOG_STYLES[entry.type] || LOG_STYLES.info}>
              {entry.i18nKey ? t(entry.i18nKey, entry.i18nParams || {}) : entry.message}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
