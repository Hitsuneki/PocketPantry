import { RuneAltarVesselSvg } from '../../assets/IsometricSprites';

/**
 * Isolated centerpiece visual for the Rune Altar workstation.
 * Accent palette: Warm Sandstone (#B89B72) & Starlight Gold (#E6B84C).
 */
export default function RuneAltarStage({ isActive = false, isCrafting = false }) {
  const attuned = isActive || isCrafting;

  return (
    <div className="relative flex h-[236px] w-[236px] items-center justify-center rounded-full bg-[#FAF6EC]/95 shadow-[0_18px_44px_-24px_rgb(111_85_48/0.34)] sm:h-[264px] sm:w-[264px]">
      {/* Outer rotating starlight inscription circle */}
      <div
        aria-hidden
        className="animate-slow-spin pointer-events-none absolute -inset-5 rounded-full border-2 border-dashed border-[#B89B72]/45"
        style={isCrafting ? { animationDuration: '9s' } : undefined}
      />

      {/* Inner warm sandstone ring */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-3 rounded-full border-2 border-dashed border-[#E6B84C]/45"
      />

      {/* Starlight gold aura */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-5 rounded-full transition-opacity duration-300 ${
          isCrafting ? 'animate-hearth-pulse opacity-95' : attuned ? 'opacity-65' : 'opacity-30'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(230, 184, 76, 0.34) 0%, rgba(184, 155, 114, 0.16) 56%, transparent 76%)',
        }}
      />

      {/* Floating Starlight Motes */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-visible">
        <span
          className="animate-steam-rise absolute left-[38%] top-[14%] h-2.5 w-2.5 rounded-full bg-[#E6B84C]/80"
          style={{ animationDuration: isCrafting ? '1.2s' : '2.4s' }}
        />
        <span
          className="animate-steam-rise absolute left-[58%] top-[12%] h-3 w-3 rounded-full bg-[#FAF6EC]"
          style={{
            boxShadow: '0 0 10px rgba(230, 184, 76, 0.75)',
            animationDelay: '0.5s',
            animationDuration: isCrafting ? '1.3s' : '2.5s',
          }}
        />
        <span
          className="animate-steam-rise absolute left-[48%] top-[8%] h-2 w-2 rounded-full bg-[#B89B72]/75"
          style={{
            animationDelay: '1s',
            animationDuration: isCrafting ? '1.15s' : '2.3s',
          }}
        />
      </div>

      {/* Rune Altar Centerpiece */}
      <div
        className={`relative z-10 scale-110 transition-transform duration-300 sm:scale-120 ${
          isCrafting ? 'animate-rune-float' : ''
        }`}
      >
        <RuneAltarVesselSvg active={attuned} />
      </div>
    </div>
  );
}
