import GameArtIcon from '../../assets/GameArtIcon';

// Organic clustered landing coordinates inside the pot's inner bowl
const POT_LANDING_SPOTS = [
  { left: '30%', bottom: '8%', rotate: '-10deg', zIndex: 1 },
  { left: '70%', bottom: '9%', rotate: '9deg', zIndex: 1 },
  { left: '46%', bottom: '4%', rotate: '-4deg', zIndex: 2 },
  { left: '57%', bottom: '13%', rotate: '12deg', zIndex: 3 },
];

/**
 * Isolated centerpiece visual for the Cook (Stove) workstation.
 * Accent palette: Sage Green (#6E9464) & Warm Copper (#D98245).
 * Assets: /workstation/cook/Stand.svg, Pot.svg, Lid.svg
 */
export default function CookStage({
  isActive = false,
  isCrafting = false,
  isRevealing = false,
  slotItems = [],
  slotDropKeys = [],
}) {
  const isLidClosed = isCrafting;

  return (
    <div className="relative aspect-[500/360] w-[340px] max-w-[80vw] sm:w-[445px] xl:w-[500px]">
      {/* Soft warm-brown ground shadow beneath the woven stand */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[1%] left-1/2 h-[18%] w-[68%] -translate-x-1/2 rounded-full blur-[6px]"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(62, 49, 38, 0.32) 0%, rgba(62, 49, 38, 0.12) 58%, transparent 78%)',
        }}
      />

      {/* Subtle warm copper glow when ingredients are ready, simmering, or opening */}
      {(isActive || isCrafting || isRevealing) && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-[14%] left-1/2 z-[1] h-[54%] w-[78%] -translate-x-1/2 rounded-full ${
            isCrafting || isRevealing ? 'animate-hearth-pulse opacity-85' : 'opacity-40'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(217, 130, 69, 0.34) 0%, rgba(110, 148, 100, 0.14) 55%, transparent 75%)',
          }}
        />
      )}

      {/* Woven Wooden Trivet Stand */}
      <img
        src="/workstation/cook/Stand.svg"
        alt=""
        aria-hidden="true"
        draggable="false"
        className="pointer-events-none absolute bottom-0 left-1/2 z-[1] w-[59.8%] -translate-x-1/2 select-none"
      />

      {/* Ceramic Pot + Gravity-Dropped Ingredients + Animated Lid */}
      <div
        className={`pointer-events-none absolute inset-0 z-[2] ${
          isCrafting ? 'animate-simmer' : ''
        }`}
        style={isCrafting ? { animationDelay: '220ms' } : undefined}
      >
        <img
          src="/workstation/cook/Pot.svg"
          alt=""
          aria-hidden="true"
          draggable="false"
          className="absolute bottom-[13%] left-1/2 w-[88%] -translate-x-1/2 select-none"
        />

        {/* Selected Ingredients nestled inside the pot bowl (clipped to inner front rim) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-[35.5%] left-[19.5%] top-[-20%] z-[2] w-[61%] overflow-hidden transition-opacity duration-300 ${
            isCrafting || isRevealing ? 'opacity-0 delay-200' : 'opacity-100'
          }`}
          style={{
            borderBottomLeftRadius: '50% 17%',
            borderBottomRightRadius: '50% 17%',
          }}
        >
          {slotItems.map((item, idx) => {
            if (!item) return null;
            const spot = POT_LANDING_SPOTS[idx % POT_LANDING_SPOTS.length];
            const dropStamp = slotDropKeys[idx] || 0;
            const artType = item.artType || (item.id.startsWith('rune_') ? 'rune' : 'ingredient');

            return (
              <div
                key={`${idx}-${item.id}-${dropStamp}`}
                className="pointer-events-none absolute -translate-x-1/2"
                style={{
                  left: spot.left,
                  bottom: spot.bottom,
                  zIndex: spot.zIndex,
                }}
              >
                <span className="animate-pot-drop-shadow absolute bottom-0.5 left-1/2 block h-2.5 w-10 rounded-full bg-[#4A3320]/45 blur-[1.5px] sm:w-12" />
                <span className="animate-pot-puff absolute bottom-2 left-1/2 block h-5 w-10 rounded-full bg-[#FAF6EC]/70 blur-[2px]" />
                <div
                  className="animate-pot-drop relative flex h-12 w-12 items-center justify-center sm:h-14 sm:w-14 xl:h-16 xl:w-16"
                  style={{ '--rest-rot': spot.rotate }}
                >
                  <GameArtIcon
                    type={artType}
                    id={item.id}
                    className="h-full w-full drop-shadow-[0_4px_4px_rgba(62,49,38,0.28)]"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Lid: starts lifted & tilted open, glides shut while cooking, opens again before reveal */}
        <div className="pointer-events-none absolute bottom-[33.5%] left-1/2 z-[3] w-[65.6%] -translate-x-1/2">
          <div
            className={`transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1.2,0.36,1)] ${
              isLidClosed
                ? 'translate-x-0 translate-y-0 rotate-0'
                : 'translate-x-[24%] -translate-y-[40%] rotate-[15deg]'
            }`}
          >
            <img
              src="/workstation/cook/Lid.svg"
              alt=""
              aria-hidden="true"
              draggable="false"
              className={`block w-full select-none ${isCrafting ? 'animate-lid-rattle' : ''}`}
              style={isCrafting ? { animationDelay: '360ms' } : undefined}
            />
          </div>
        </div>
      </div>

      {/* Gentle steam wisps rising from the pot when ready or simmering */}
      {(isActive || isCrafting) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[4%] z-[4] h-24 w-44 -translate-x-1/2"
        >
          <span
            className="animate-steam-rise absolute left-6 top-10 h-3.5 w-3.5 rounded-full bg-[#FAF6EC]/85"
            style={{ animationDuration: isCrafting ? '1.3s' : '2.3s' }}
          />
          <span
            className="animate-steam-rise absolute left-20 top-2 h-4 w-4 rounded-full bg-[#FAF6EC]/75 [animation-delay:450ms]"
            style={{ animationDuration: isCrafting ? '1.4s' : '2.5s' }}
          />
          <span
            className="animate-steam-rise absolute right-6 top-11 h-3 w-3 rounded-full bg-[#FAF6EC]/80 [animation-delay:850ms]"
            style={{ animationDuration: isCrafting ? '1.2s' : '2.2s' }}
          />
        </div>
      )}

      {/* Celebratory steam burst as the lid swings open right before the reveal card */}
      {isRevealing && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[6%] z-[4] h-28 w-48 -translate-x-1/2"
        >
          <span className="animate-steam-burst absolute left-10 top-12 h-5 w-5 rounded-full bg-[#FAF6EC]/90" />
          <span className="animate-steam-burst absolute left-20 top-8 h-6 w-6 rounded-full bg-[#FAF6EC]/85 [animation-delay:60ms]" />
          <span className="animate-steam-burst absolute right-12 top-11 h-4.5 w-4.5 rounded-full bg-[#F5C754]/75 [animation-delay:110ms]" />
          <span className="animate-steam-burst absolute left-14 top-6 h-3.5 w-3.5 rounded-full bg-[#FAF6EC]/80 [animation-delay:150ms]" />
        </div>
      )}
    </div>
  );
}
