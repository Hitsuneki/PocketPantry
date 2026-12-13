import GameArtIcon from '../../assets/GameArtIcon';

// Organic clustered landing coordinates inside the woven bakery basket
const BASKET_LANDING_SPOTS = [
  { left: '29%', bottom: '8%', rotate: '-9deg', zIndex: 1 },
  { left: '71%', bottom: '9%', rotate: '10deg', zIndex: 1 },
  { left: '46%', bottom: '4%', rotate: '-3deg', zIndex: 2 },
  { left: '58%', bottom: '13%', rotate: '11deg', zIndex: 3 },
];

/**
 * Isolated centerpiece visual for the Bake (Oven / Bakery Basket) workstation.
 * Accent palette: Terracotta (#C86D51) & Honey (#F5C754).
 * Assets: /workstation/bake/Base tray.svg, Basket.svg, Lid.svg
 */
export default function BakeStage({
  isActive = false,
  isCrafting = false,
  isRevealing = false,
  slotItems = [],
  slotDropKeys = [],
}) {
  const isLidClosed = isCrafting;

  return (
    <div className="relative aspect-[500/360] w-[340px] max-w-[80vw] sm:w-[445px] xl:w-[500px]">
      {/* Soft warm ground shadow beneath the wooden base tray */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[1%] left-1/2 h-[18%] w-[78%] -translate-x-1/2 rounded-full blur-[6px]"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(62, 49, 38, 0.3) 0%, rgba(125, 61, 42, 0.12) 58%, transparent 78%)',
        }}
      />

      {/* Warm hearth honey-terracotta aura */}
      {(isActive || isCrafting || isRevealing) && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-[12%] left-1/2 z-[1] h-[56%] w-[80%] -translate-x-1/2 rounded-full ${
            isCrafting || isRevealing ? 'animate-hearth-pulse opacity-90' : 'opacity-45'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(245, 199, 84, 0.36) 0%, rgba(200, 109, 81, 0.16) 55%, transparent 76%)',
          }}
        />
      )}

      {/* Wooden Lattice Base Tray */}
      <img
        src="/workstation/bake/Base%20tray.svg"
        alt=""
        aria-hidden="true"
        draggable="false"
        className="pointer-events-none absolute bottom-0 left-1/2 z-[1] w-[74.6%] -translate-x-1/2 select-none"
      />

      {/* Woven Basket + Gravity-Dropped Ingredients + Animated Bunny Lid */}
      <div
        className={`pointer-events-none absolute inset-0 z-[2] ${
          isCrafting ? 'animate-simmer' : ''
        }`}
        style={isCrafting ? { animationDelay: '220ms' } : undefined}
      >
        <img
          src="/workstation/bake/Basket.svg"
          alt=""
          aria-hidden="true"
          draggable="false"
          className="absolute bottom-[8.5%] left-1/2 w-[83.2%] -translate-x-1/2 select-none"
        />

        {/* Selected Ingredients nestled inside the basket (clipped to inner front rim) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-[36%] left-[13%] top-[-20%] z-[2] w-[74%] overflow-hidden transition-opacity duration-300 ${
            isCrafting || isRevealing ? 'opacity-0 delay-200' : 'opacity-100'
          }`}
          style={{
            borderBottomLeftRadius: '50% 16.5%',
            borderBottomRightRadius: '50% 16.5%',
          }}
        >
          {slotItems.map((item, idx) => {
            if (!item) return null;
            const spot = BASKET_LANDING_SPOTS[idx % BASKET_LANDING_SPOTS.length];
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
                <span className="animate-pot-drop-shadow absolute bottom-0.5 left-1/2 block h-2.5 w-10 rounded-full bg-[#4A3320]/40 blur-[1.5px] sm:w-12" />
                <span className="animate-pot-puff absolute bottom-2 left-1/2 block h-5 w-10 rounded-full bg-[#FAF6EC]/75 blur-[2px]" />
                <div
                  className="animate-pot-drop relative flex h-12 w-12 items-center justify-center sm:h-14 sm:w-14 xl:h-16 xl:w-16"
                  style={{ '--rest-rot': spot.rotate }}
                >
                  <GameArtIcon
                    type={artType}
                    id={item.id}
                    className="h-full w-full drop-shadow-[0_4px_4px_rgba(62,49,38,0.26)]"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Bunny Dome Lid: starts lifted open, glides shut while baking, opens with warm steam before reveal */}
        <div className="pointer-events-none absolute bottom-[34.5%] left-1/2 z-[3] w-[74.6%] -translate-x-1/2">
          <div
            className={`transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1.2,0.36,1)] ${
              isLidClosed
                ? 'translate-x-0 translate-y-0 rotate-0'
                : 'translate-x-[22%] -translate-y-[42%] rotate-[14deg]'
            }`}
          >
            <img
              src="/workstation/bake/Lid.svg"
              alt=""
              aria-hidden="true"
              draggable="false"
              className={`block w-full select-none ${isCrafting ? 'animate-lid-rattle' : ''}`}
              style={isCrafting ? { animationDelay: '360ms' } : undefined}
            />
          </div>
        </div>
      </div>

      {/* Warm Bakery Steam Motes */}
      {(isActive || isCrafting) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[4%] z-[4] h-24 w-44 -translate-x-1/2"
        >
          <span
            className="animate-steam-rise absolute left-6 top-10 h-3.5 w-3.5 rounded-full bg-[#FAF6EC]/90"
            style={{
              boxShadow: '0 0 8px rgba(245, 199, 84, 0.55)',
              animationDuration: isCrafting ? '1.3s' : '2.3s',
            }}
          />
          <span
            className="animate-steam-rise absolute left-20 top-2 h-4 w-4 rounded-full bg-[#F5C754]/80 [animation-delay:450ms]"
            style={{ animationDuration: isCrafting ? '1.4s' : '2.5s' }}
          />
          <span
            className="animate-steam-rise absolute right-6 top-11 h-2.5 w-2.5 rounded-full bg-[#C86D51]/55 [animation-delay:850ms]"
            style={{ animationDuration: isCrafting ? '1.2s' : '2.2s' }}
          />
        </div>
      )}

      {/* Celebratory Golden Steam Burst as the lid swings open before reveal */}
      {isRevealing && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[6%] z-[4] h-28 w-48 -translate-x-1/2"
        >
          <span className="animate-steam-burst absolute left-10 top-12 h-5 w-5 rounded-full bg-[#FAF6EC]/90" />
          <span className="animate-steam-burst absolute left-20 top-8 h-6 w-6 rounded-full bg-[#F5C754]/85 [animation-delay:60ms]" />
          <span className="animate-steam-burst absolute right-12 top-11 h-4.5 w-4.5 rounded-full bg-[#FAF6EC]/85 [animation-delay:110ms]" />
          <span className="animate-steam-burst absolute left-14 top-6 h-3.5 w-3.5 rounded-full bg-[#C86D51]/60 [animation-delay:150ms]" />
        </div>
      )}
    </div>
  );
}
