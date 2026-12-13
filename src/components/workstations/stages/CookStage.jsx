import { HearthCookingPotSvg } from '../../assets/IsometricSprites';

/**
 * Isolated centerpiece visual for the Cook (Stove) workstation.
 * Accent palette: Sage Green (#6E9464) & Warm Copper (#D98245).
 */
export default function CookStage({ isActive = false, isCrafting = false }) {
  const simmering = isActive || isCrafting;

  return (
    <div className="relative flex h-[236px] w-[236px] items-center justify-center rounded-full bg-[#FAF6EC]/95 shadow-[0_18px_44px_-24px_rgb(63_93_55/0.3)] sm:h-[264px] sm:w-[264px]">
      {/* Soft sage dashed ring */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-3 rounded-full border-2 border-dashed border-[#6E9464]/30"
      />

      {/* Copper stovetop warmth */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-6 rounded-full transition-opacity duration-300 ${
          isCrafting ? 'animate-hearth-pulse opacity-90' : simmering ? 'opacity-60' : 'opacity-28'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(217, 130, 69, 0.32) 0%, rgba(110, 148, 100, 0.14) 58%, transparent 76%)',
        }}
      />

      {/* Savory Steam Plumes */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-visible">
        <span
          className="animate-steam-rise absolute left-[40%] top-[12%] h-3.5 w-3.5 rounded-full bg-[#FAF6EC]"
          style={{
            boxShadow: '0 0 8px rgba(217, 130, 69, 0.45)',
            animationDuration: isCrafting ? '1.25s' : '2.3s',
          }}
        />
        <span
          className="animate-steam-rise absolute left-[54%] top-[8%] h-3 w-3 rounded-full bg-[#6E9464]/40"
          style={{
            animationDelay: '0.55s',
            animationDuration: isCrafting ? '1.35s' : '2.5s',
          }}
        />
        <span
          className="animate-steam-rise absolute left-[48%] top-[16%] h-2.5 w-2.5 rounded-full bg-[#D98245]/55"
          style={{
            animationDelay: '1.1s',
            animationDuration: isCrafting ? '1.15s' : '2.2s',
          }}
        />
      </div>

      {/* Cooking Pot Centerpiece */}
      <div
        className={`relative z-10 scale-110 transition-transform duration-300 sm:scale-120 ${
          isCrafting ? 'animate-simmer' : ''
        }`}
      >
        <HearthCookingPotSvg simmering={simmering} />
      </div>
    </div>
  );
}
