import GameIcon from '../assets/GameIcon';

/** Dark cocoa currency pill, e.g. 🪙 1,240 */
export default function CozyGoldPill({ amount = 0, className = '', label = 'Gold' }) {
  return (
    <span
      title={label}
      className={`inline-flex items-center gap-1.5 rounded-full bg-cocoa py-1 pl-1.5 pr-3 text-xs font-extrabold text-cream-light ${className}`}
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-honey">
        <GameIcon name="gold" className="h-3.5 w-3.5" />
      </span>
      <span className="tabular-nums">{Number(amount || 0).toLocaleString()}</span>
    </span>
  );
}
