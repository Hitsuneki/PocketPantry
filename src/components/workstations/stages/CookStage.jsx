/**
 * Isolated centerpiece visual for the Cook (Stove) workstation.
 * Accent palette: Sage Green (#6E9464) & Warm Copper (#D98245).
 * Matches the bold hero pot scale & isometric right-cast shadow placement.
 */
export default function CookStage({ isActive = false, isCrafting = false }) {
  return (
    <div className="relative aspect-[500/348] w-[350px] max-w-[78vw] sm:w-[445px] xl:w-[500px]">
      {/* Isometric warm-brown ground shadow extending cleanly to the right of the pot */}
      <img
        src="/workstation/cook/Shadow.svg"
        alt=""
        aria-hidden="true"
        draggable="false"
        className="pointer-events-none absolute bottom-[3%] left-[25%] w-[82%] select-none opacity-30 mix-blend-multiply blur-[1.5px]"
      />

      {/* Subtle warm copper glow when ingredients are ready or simmering */}
      {(isActive || isCrafting) && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-[12%] left-1/2 z-[1] h-[54%] w-[72%] -translate-x-1/2 rounded-full ${
            isCrafting ? 'animate-hearth-pulse opacity-85' : 'opacity-40'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(217, 130, 69, 0.34) 0%, rgba(110, 148, 100, 0.14) 55%, transparent 75%)',
          }}
        />
      )}

      {/* Wooden Trivet Base */}
      <img
        src="/workstation/cook/Trivet.svg"
        alt=""
        aria-hidden="true"
        draggable="false"
        className="pointer-events-none absolute bottom-0 left-1/2 z-[1] w-[67.3%] -translate-x-1/2 select-none"
      />

      {/* Large Clay Pot + Closed Lid (simmers together when crafting) */}
      <div
        className={`pointer-events-none absolute inset-0 z-[2] ${
          isCrafting ? 'animate-simmer' : ''
        }`}
      >
        <img
          src="/workstation/cook/Pot.svg"
          alt=""
          aria-hidden="true"
          draggable="false"
          className="absolute bottom-[12%] left-1/2 w-[78%] -translate-x-1/2 select-none"
        />

        {/* Lid seated flush inside the pot rim; gently lifts slightly while simmering */}
        <img
          src="/workstation/cook/Lid.svg"
          alt=""
          aria-hidden="true"
          draggable="false"
          className={`absolute bottom-[43.2%] left-1/2 z-[3] w-[57.2%] -translate-x-1/2 select-none transition-transform duration-300 ${
            isCrafting ? '-translate-y-2' : 'translate-y-0'
          }`}
        />
      </div>

      {/* Gentle steam wisps rising from the pot when ready or simmering */}
      {(isActive || isCrafting) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[6%] z-[4] h-24 w-44 -translate-x-1/2"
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
    </div>
  );
}
