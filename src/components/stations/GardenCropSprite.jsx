import GameArtIcon from '../assets/GameArtIcon';
import GameIcon from '../assets/GameIcon';

export function GardenCropSprite({ stage, botanicaClass, cropId, isWatered, fertilizerType }) {
  if (stage === 1) {
    return (
      <svg width="46" height="40" viewBox="0 0 46 40" className="pointer-events-none overflow-visible">
        <path d="M23 34 C23 26 23 20 23 16" stroke="#166534" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M23 22 C14 21 11 14 14 11 C19 11 23 16 23 22Z" fill="#4ADE80" stroke="#166534" strokeWidth="1.5" />
        <path d="M23 19 C32 18 35 12 32 9 C27 9 23 14 23 19Z" fill="#86EFAC" stroke="#166534" strokeWidth="1.5" />
        {isWatered && <circle cx="34" cy="27" r="2.6" fill="#38BDF8" stroke="#0369A1" strokeWidth="1" />}
        {fertilizerType && <circle cx="12" cy="27" r="2.6" fill={fertilizerType === 'star_dust' ? '#C084FC' : '#D99B52'} />}
      </svg>
    );
  }

  if (stage === 2) {
    if (botanicaClass === 'Luminous Fungi') {
      return (
        <svg width="52" height="44" viewBox="0 0 52 44" className="pointer-events-none overflow-visible">
          <rect x="22" y="21" width="8" height="15" rx="3" fill="#FEF3C7" stroke="#4A3525" strokeWidth="1.5" />
          <path d="M12 24 C12 12 40 12 40 24 Z" fill="#A855F7" stroke="#4A3525" strokeWidth="1.6" />
          <circle cx="21" cy="18" r="2.2" fill="#FDE68A" />
          <circle cx="31" cy="17" r="1.8" fill="#DDD6FE" />
          <circle cx="26" cy="14" r="1.5" fill="#FDE68A" />
        </svg>
      );
    }
    if (botanicaClass === 'Sun-Warm Roots & Grains') {
      return (
        <svg width="52" height="44" viewBox="0 0 52 44" className="pointer-events-none overflow-visible">
          <path d="M26 36 C25 25 22 15 18 9 M26 36 C26 24 26 14 26 7 M26 36 C28 25 31 15 35 10" stroke="#65A30D" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <ellipse cx="18" cy="10" rx="3" ry="5" transform="rotate(-15 18 10)" fill="#FBBF24" stroke="#92400E" strokeWidth="1.2" />
          <ellipse cx="26" cy="8" rx="3" ry="5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
          <ellipse cx="35" cy="11" rx="3" ry="5" transform="rotate(15 35 11)" fill="#FBBF24" stroke="#92400E" strokeWidth="1.2" />
        </svg>
      );
    }
    if (botanicaClass === 'Blossom & Nectar Flora') {
      return (
        <svg width="52" height="44" viewBox="0 0 52 44" className="pointer-events-none overflow-visible">
          <path d="M26 36 C26 26 22 18 26 11" stroke="#166534" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M25 26 C15 24 14 17 18 15 C22 15 25 21 25 26Z" fill="#4ADE80" stroke="#166534" strokeWidth="1.4" />
          <path d="M26 23 C36 21 37 15 33 13 C29 13 26 18 26 23Z" fill="#34D399" stroke="#166534" strokeWidth="1.4" />
          <circle cx="26" cy="11" r="5" fill="#F472B6" stroke="#9D174D" strokeWidth="1.5" />
          <circle cx="26" cy="11" r="2" fill="#FDE047" />
        </svg>
      );
    }
    // Dew-Kissed Greens
    return (
      <svg width="52" height="44" viewBox="0 0 52 44" className="pointer-events-none overflow-visible">
        <path d="M26 36 C16 32 13 21 19 16 C24 19 26 28 26 36Z" fill="#22C55E" stroke="#166534" strokeWidth="1.5" />
        <path d="M26 36 C36 32 39 21 33 16 C28 19 26 28 26 36Z" fill="#4ADE80" stroke="#166534" strokeWidth="1.5" />
        <path d="M26 36 C22 25 22 14 26 10 C30 14 30 25 26 36Z" fill="#86EFAC" stroke="#166534" strokeWidth="1.5" />
      </svg>
    );
  }

  // Stage 3: Ripe Harvest
  return (
    <div className="pointer-events-none relative flex flex-col items-center">
      <GameArtIcon
        type="crop"
        id={cropId}
        className="h-[44px] w-[52px] animate-bounce drop-shadow-sm"
      />
      <svg width="46" height="26" viewBox="0 0 46 26" className="-mt-1 overflow-visible">
        <path d="M23 24 C14 22 10 14 14 11 C19 12 22 17 23 24Z" fill="#4ADE80" stroke="#166534" strokeWidth="1.4" />
        <path d="M23 24 C32 22 36 14 32 11 C27 12 24 17 23 24Z" fill="#22C55E" stroke="#166534" strokeWidth="1.4" />
        <circle cx="9" cy="6" r="2.2" fill="#FDE047" className="animate-ping" />
        <circle cx="37" cy="4" r="2" fill="#FDE047" className="animate-pulse" />
      </svg>
      {fertilizerType && (
        <GameIcon
          name="effect-fertilizer"
          className="absolute -left-2 top-1 h-4 w-4"
        />
      )}
    </div>
  );
}

export function RuneTotemPedestal({ activeRune }) {
  return (
    <div className="pointer-events-none relative h-[58px] w-14">
      <svg width="56" height="58" viewBox="0 0 56 58" className="overflow-visible">
        <ellipse cx="28" cy="49" rx="18" ry="8" fill="#4A3525" fillOpacity="0.28" />
        <path d="M16 48 L19 24 L37 24 L40 48 Z" fill="#94A3B8" stroke="#4A3525" strokeWidth="2.2" strokeLinejoin="round" />
        <ellipse cx="28" cy="24" rx="11" ry="5" fill="#CBD5E1" stroke="#4A3525" strokeWidth="2" />
        <polygon
          points="28,4 37,14 28,23 19,14"
          fill={activeRune ? '#2DD4BF' : '#94A3B8'}
          stroke="#4A3525"
          strokeWidth="2"
          strokeLinejoin="round"
          className={activeRune ? 'animate-float-slow' : ''}
        />
      </svg>
      {activeRune && (
        <GameArtIcon
          type="rune"
          id={activeRune}
          className="absolute left-1/2 top-0 h-6 w-6 -translate-x-1/2"
        />
      )}
    </div>
  );
}

const POLLINATORS = [
  { id: 'bee-1', icon: 'effect-pollinator-bee', left: '38%', top: '42%', size: 'h-6 w-6', roam: 'animate-bee-a', delay: '0s' },
  { id: 'butterfly-1', icon: 'effect-pollinator-butterfly', left: '58%', top: '44%', size: 'h-6 w-6', roam: 'animate-bee-b', delay: '-3.5s' },
  { id: 'bee-2', icon: 'effect-pollinator-bee', left: '44%', top: '56%', size: 'h-5 w-5', roam: 'animate-bee-c', delay: '-6s' },
  { id: 'bee-3', icon: 'effect-pollinator-bee', left: '52%', top: '36%', size: 'h-5 w-5', roam: 'animate-bee-a', delay: '-5.2s' },
];

export function PollinatorSwarmOverlay({ active }) {
  if (!active) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-[500] overflow-visible">
      {POLLINATORS.map((p) => (
        <div
          key={p.id}
          className={`absolute ${p.roam}`}
          style={{ left: p.left, top: p.top, animationDelay: p.delay }}
        >
          <GameIcon
            name={p.icon}
            className={`${p.size} animate-wing-flutter drop-shadow`}
          />
        </div>
      ))}
    </div>
  );
}
