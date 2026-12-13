import GameArtIcon from '../../assets/GameArtIcon';

// Organic clustered landing coordinates inside the cauldron mouth (supports up to 6 reagents)
const CAULDRON_LANDING_SPOTS = [
  { left: '26%', bottom: '8%', rotate: '-11deg', zIndex: 1 },
  { left: '74%', bottom: '9%', rotate: '10deg', zIndex: 1 },
  { left: '42%', bottom: '12%', rotate: '-6deg', zIndex: 2 },
  { left: '60%', bottom: '12%', rotate: '8deg', zIndex: 2 },
  { left: '36%', bottom: '3%', rotate: '5deg', zIndex: 3 },
  { left: '54%', bottom: '4%', rotate: '-7deg', zIndex: 3 },
];

/**
 * Isolated centerpiece visual for the Cauldron workstation.
 * Accent palette: Herbal Moss (#5E7E62) & Soft Plum (#8C6BB1).
 * Assets: /workstation/cauldron/Stand.svg, Cauldron.svg, Lid.svg
 */
export default function CauldronStage({
  isActive = false,
  isCrafting = false,
  isRevealing = false,
  slotItems = [],
  slotDropKeys = [],
}) {
  const isLidClosed = isCrafting;

  return (
    <div className="relative aspect-[500/370] w-[330px] max-w-[78vw] sm:w-[430px] xl:w-[480px]">
      {/* Soft grounded shadow beneath the wrought-iron tripod stand */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[1%] left-1/2 h-[16%] w-[70%] -translate-x-1/2 rounded-full blur-[6px]"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(62, 49, 38, 0.34) 0%, rgba(86, 61, 115, 0.14) 58%, transparent 78%)',
        }}
      />

      {/* Soft plum & herbal moss arcane mist aura */}
      {(isActive || isCrafting || isRevealing) && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-[14%] left-1/2 z-[1] h-[58%] w-[78%] -translate-x-1/2 rounded-full ${
            isCrafting || isRevealing ? 'animate-hearth-pulse opacity-95' : 'opacity-50'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(140, 107, 177, 0.34) 0%, rgba(94, 126, 98, 0.18) 56%, transparent 76%)',
          }}
        />
      )}

      {/* Wrought-Iron Tripod Stand */}
      <img
        src="/workstation/cauldron/Stand.svg"
        alt=""
        aria-hidden="true"
        draggable="false"
        className="pointer-events-none absolute bottom-0 left-1/2 z-[1] w-[64.5%] -translate-x-1/2 select-none"
      />

      {/* Cauldron + Gravity-Dropped Reagents + Animated Owl Lid */}
      <div
        className={`pointer-events-none absolute inset-0 z-[2] ${
          isCrafting ? 'animate-simmer' : ''
        }`}
        style={isCrafting ? { animationDelay: '220ms' } : undefined}
      >
        <img
          src="/workstation/cauldron/Cauldron.svg"
          alt=""
          aria-hidden="true"
          draggable="false"
          className="absolute bottom-[10.5%] left-1/2 w-[83%] -translate-x-1/2 select-none"
        />

        {/* Selected Reagents dropping into the cauldron mouth (clipped to inner front rim) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-[52.5%] left-[20.5%] top-[-22%] z-[2] w-[59%] overflow-hidden transition-opacity duration-300 ${
            isCrafting || isRevealing ? 'opacity-0 delay-200' : 'opacity-100'
          }`}
          style={{
            borderBottomLeftRadius: '50% 12%',
            borderBottomRightRadius: '50% 12%',
          }}
        >
          {slotItems.map((item, idx) => {
            if (!item) return null;
            const spot = CAULDRON_LANDING_SPOTS[idx % CAULDRON_LANDING_SPOTS.length];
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
                <span className="animate-pot-drop-shadow absolute bottom-0.5 left-1/2 block h-2.5 w-9 rounded-full bg-[#353E3B]/55 blur-[1.5px] sm:w-11" />
                <span className="animate-pot-puff absolute bottom-2 left-1/2 block h-5 w-10 rounded-full bg-[#8C6BB1]/65 blur-[2px]" />
                <div
                  className="animate-pot-drop relative flex h-11 w-11 items-center justify-center sm:h-13 sm:w-13 xl:h-14 xl:w-14"
                  style={{ '--rest-rot': spot.rotate }}
                >
                  <GameArtIcon
                    type={artType}
                    id={item.id}
                    className="h-full w-full drop-shadow-[0_4px_4px_rgba(35,30,45,0.35)]"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Owl Dome Lid: starts lifted open, glides shut while brewing, swings open before reveal */}
        <div className="pointer-events-none absolute bottom-[49%] left-1/2 z-[3] w-[73.2%] -translate-x-1/2">
          <div
            className={`transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1.2,0.36,1)] ${
              isLidClosed
                ? 'translate-x-0 translate-y-0 rotate-0'
                : 'translate-x-[22%] -translate-y-[38%] rotate-[15deg]'
            }`}
          >
            <img
              src="/workstation/cauldron/Lid.svg"
              alt=""
              aria-hidden="true"
              draggable="false"
              className={`block w-full select-none ${isCrafting ? 'animate-lid-rattle' : ''}`}
              style={isCrafting ? { animationDelay: '360ms' } : undefined}
            />
          </div>
        </div>
      </div>

      {/* Bubbling Cauldron Froth */}
      {(isActive || isCrafting) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[2%] z-[4] h-24 w-48 -translate-x-1/2"
        >
          <span
            className="animate-cauldron-bubble absolute left-8 top-10 h-3.5 w-3.5 rounded-full bg-[#8C6BB1]/75"
            style={{ animationDuration: isCrafting ? '1.15s' : '2.1s' }}
          />
          <span
            className="animate-cauldron-bubble absolute left-22 top-4 h-3 w-3 rounded-full bg-[#5E7E62]/75 [animation-delay:420ms]"
            style={{ animationDuration: isCrafting ? '1.25s' : '2.3s' }}
          />
          <span
            className="animate-cauldron-bubble absolute right-8 top-11 h-3 w-3 rounded-full bg-[#F5C754]/80 [animation-delay:850ms]"
            style={{ animationDuration: isCrafting ? '1.1s' : '2.0s' }}
          />
        </div>
      )}

      {/* Celebratory Arcane Vapor Burst as the lid swings open before reveal */}
      {isRevealing && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[4%] z-[4] h-28 w-48 -translate-x-1/2"
        >
          <span className="animate-steam-burst absolute left-10 top-12 h-5 w-5 rounded-full bg-[#8C6BB1]/80" />
          <span className="animate-steam-burst absolute left-20 top-8 h-6 w-6 rounded-full bg-[#FAF6EC]/90 [animation-delay:60ms]" />
          <span className="animate-steam-burst absolute right-12 top-11 h-4.5 w-4.5 rounded-full bg-[#5E7E62]/80 [animation-delay:110ms]" />
          <span className="animate-steam-burst absolute left-14 top-6 h-3.5 w-3.5 rounded-full bg-[#F5C754]/85 [animation-delay:150ms]" />
        </div>
      )}
    </div>
  );
}
