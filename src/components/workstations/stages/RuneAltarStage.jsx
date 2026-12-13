import GameArtIcon from '../../assets/GameArtIcon';

// Organic clustered offering coordinates inside the glowing sandstone altar basin
const ALTAR_LANDING_SPOTS = [
  { left: '28%', bottom: '7%', rotate: '-8deg', zIndex: 1 },
  { left: '72%', bottom: '8%', rotate: '9deg', zIndex: 1 },
  { left: '46%', bottom: '3%', rotate: '-3deg', zIndex: 2 },
  { left: '57%', bottom: '11%', rotate: '10deg', zIndex: 3 },
];

/**
 * Isolated centerpiece visual for the Rune Altar workstation.
 * Accent palette: Warm Sandstone (#B89B72) & Starlight Gold (#E6B84C).
 * Assets: /workstation/rune/altar_base.svg, floating_crystal.svg, Effects.svg
 * Choreography:
 *  - Idle / preparing: crystal hovers above the open basin while selected sigils
 *    drop down with gravity onto the golden altar surface.
 *  - Crafting / processing: crystal descends into the altar basin to seal & channel
 *    the reagents into starlight energy, illuminating Effects.svg.
 *  - Pre-reveal (`isRevealing`): crystal surges upward with a radiant starlight burst.
 */
export default function RuneAltarStage({
  isActive = false,
  isCrafting = false,
  isRevealing = false,
  slotItems = [],
  slotDropKeys = [],
}) {
  return (
    <div className="relative aspect-[500/380] w-[340px] max-w-[80vw] sm:w-[445px] xl:w-[500px]">
      {/* Soft sandstone ground shadow beneath the mossy altar pedestal */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[1%] left-1/2 h-[16%] w-[84%] -translate-x-1/2 rounded-full blur-[6px]"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(62, 49, 38, 0.3) 0%, rgba(184, 155, 114, 0.14) 58%, transparent 78%)',
        }}
      />

      {/* Starlight Gold Channeling Aura */}
      {(isActive || isCrafting || isRevealing) && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-[22%] left-1/2 z-[1] h-[64%] w-[82%] -translate-x-1/2 rounded-full ${
            isCrafting || isRevealing ? 'animate-hearth-pulse opacity-95' : 'opacity-45'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(230, 184, 76, 0.36) 0%, rgba(184, 155, 114, 0.16) 56%, transparent 76%)',
          }}
        />
      )}

      {/* Carved Sandstone & Moss Altar Pedestal */}
      <img
        src="/workstation/rune/altar_base.svg"
        alt=""
        aria-hidden="true"
        draggable="false"
        className="pointer-events-none absolute bottom-0 left-1/2 z-[1] w-[87%] -translate-x-1/2 select-none"
      />

      {/* Selected Sigils / Reagents dropping onto the glowing altar basin */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-[39.5%] left-[17.5%] top-[-22%] z-[2] w-[65%] overflow-hidden transition-opacity duration-300 ${
          isCrafting || isRevealing ? 'opacity-0 delay-200' : 'opacity-100'
        }`}
        style={{
          borderBottomLeftRadius: '50% 12%',
          borderBottomRightRadius: '50% 12%',
        }}
      >
        {slotItems.map((item, idx) => {
          if (!item) return null;
          const spot = ALTAR_LANDING_SPOTS[idx % ALTAR_LANDING_SPOTS.length];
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
              <span className="animate-pot-drop-shadow absolute bottom-0.5 left-1/2 block h-2.5 w-10 rounded-full bg-[#6F432A]/45 blur-[1.5px] sm:w-12" />
              <span className="animate-pot-puff absolute bottom-2 left-1/2 block h-5 w-10 rounded-full bg-[#F5C754]/75 blur-[2px]" />
              <div
                className="animate-pot-drop relative flex h-12 w-12 items-center justify-center sm:h-14 sm:w-14 xl:h-16 xl:w-16"
                style={{ '--rest-rot': spot.rotate }}
              >
                <GameArtIcon
                  type={artType}
                  id={item.id}
                  className="h-full w-full drop-shadow-[0_4px_5px_rgba(62,49,38,0.28)]"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Starlight Effects Overlay */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-[48%] left-1/2 z-[3] w-[42%] -translate-x-1/2 transition-all duration-500 ${
          isCrafting
            ? 'scale-110 opacity-100'
            : isRevealing
              ? 'scale-125 opacity-100'
              : isActive
                ? 'scale-100 opacity-85'
                : 'scale-95 opacity-55'
        }`}
      >
        <img
          src="/workstation/rune/Effects.svg"
          alt=""
          draggable="false"
          className={`block w-full select-none ${isCrafting ? 'animate-sparkle' : 'animate-float-slow'}`}
        />
      </div>

      {/* Levitating Crystal Focus: hovers open above basin, descends into basin while inscribing, surges on reveal */}
      <div className="pointer-events-none absolute bottom-[57%] left-1/2 z-[4] w-[22.8%] -translate-x-1/2">
        <div
          className={`transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1.2,0.36,1)] ${
            isCrafting
              ? 'translate-y-[32%] scale-105'
              : isRevealing
                ? '-translate-y-[14%] scale-112'
                : 'translate-y-0 scale-100'
          }`}
        >
          <img
            src="/workstation/rune/floating_crystal.svg"
            alt=""
            aria-hidden="true"
            draggable="false"
            className={`block w-full select-none drop-shadow-[0_10px_18px_rgba(230,184,76,0.4)] ${
              isCrafting ? 'animate-lid-rattle' : 'animate-rune-float'
            }`}
          />
        </div>
      </div>

      {/* Celebratory Starlight Burst before reveal */}
      {isRevealing && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[6%] z-[5] h-28 w-48 -translate-x-1/2"
        >
          <span className="animate-steam-burst absolute left-10 top-12 h-5 w-5 rounded-full bg-[#E6B84C]/90" />
          <span className="animate-steam-burst absolute left-20 top-8 h-6 w-6 rounded-full bg-[#FAF6EC]/95 [animation-delay:60ms]" />
          <span className="animate-steam-burst absolute right-12 top-11 h-4.5 w-4.5 rounded-full bg-[#E6B84C]/85 [animation-delay:110ms]" />
          <span className="animate-steam-burst absolute left-14 top-6 h-3.5 w-3.5 rounded-full bg-[#B89B72]/80 [animation-delay:150ms]" />
        </div>
      )}
    </div>
  );
}
