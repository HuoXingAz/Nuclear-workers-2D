const COLOR_CLASSES = {
  money: 'text-emerald-300 drop-shadow-[0_2px_6px_rgba(16,185,129,0.55)]',
  water: 'text-cyan-300 drop-shadow-[0_2px_6px_rgba(34,211,238,0.55)]',
  rep: 'text-emerald-200 drop-shadow-[0_2px_6px_rgba(52,211,153,0.5)]',
  alert: 'text-rose-300 drop-shadow-[0_2px_6px_rgba(244,63,94,0.6)]',
  mutation: 'text-lime-300 drop-shadow-[0_2px_6px_rgba(163,230,53,0.6)]',
  crit: 'text-yellow-300 text-base font-extrabold drop-shadow-[0_2px_10px_rgba(250,204,21,0.85)]',
  upgrade: 'text-fuchsia-200 drop-shadow-[0_2px_6px_rgba(217,70,239,0.6)]',
};

export default function FloatingTexts({ items }) {
  if (!items || items.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      {items.map((item) => (
        <div
          key={item.id}
          style={{
            left: `${item.x}px`,
            top: `${item.y}px`,
          }}
          className={`fixed select-none whitespace-nowrap font-mono text-sm font-bold ${
            item.isCrit ? 'animate-float-crit' : 'animate-float-up'
          } ${COLOR_CLASSES[item.tone] || COLOR_CLASSES.money}`}
        >
          {item.text}
        </div>
      ))}
    </div>
  );
}
