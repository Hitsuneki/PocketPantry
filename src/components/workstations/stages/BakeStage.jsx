import { BakeOvenStationSvg } from '../../assets/IsometricSprites';

/**
 * Isolated centerpiece visual for the Bake (Oven) workstation.
 * Accent palette: Terracotta (#C86D51) & Honey (#F5C754).
 */
export default function BakeStage({ isActive = false, isCrafting = false }) {
  const warm = isActive || isCrafting;

  return (
    <div className="relative flex h-[236px] w-[236px] items-center justify-center rounded-full bg-[#FAF6EC]/95 shadow-[0_18px_44px_-24px_rgb(125_61_42/0.32)] sm:h-[264px] sm:w-[264px]">
      {/* Soft dashed tabletop ring */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-3 rounded-full border-2 border-dashed border-[#C86D51]/25"
      />

      {/* Warm hearth glow halo */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-6 rounded-full transition-opacity duration-300 ${
          isCrafting ? 'animate-hearth-pulse opacity-90' : warm ? 'opacity-60' : 'opacity-30'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(245, 199, 84, 0.36) 0%, rgba(200, 109, 81, 0.14) 55%, transparent 75%)',
        }}
      />

      {/* Rising Bakery Steam Motes */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-visible">
        <span
          className="animate-steam-rise absolute left-[42%] top-[10%] h-3.5 w-3.5 rounded-full bg-[#FAF6EC]"
          style={{
            boxShadow: '0 0 8px rgba(245, 199, 84, 0.55)',
            animationDuration: isCrafting ? '1.3s' : '2.4s',
          }}
        />
        <span
          className="animate-steam-rise absolute left-[55%] top-[6%] h-2.5 w-2.5 rounded-full bg-[#F5C754]/80"
          style={{
            animationDelay: '0.6s',
            animationDuration: isCrafting ? '1.4s' : '2.6s',
          }}
        />
        <span
          className="animate-steam-rise absolute left-[49%] top-[14%] h-2 w-2 rounded-full bg-[#C86D51]/45"
          style={{
            animationDelay: '1.2s',
            animationDuration: isCrafting ? '1.2s' : '2.3s',
          }}
        />
      </div>

      {/* Oven Centerpiece */}
      <div
        className={`relative z-10 scale-110 transition-transform duration-300 sm:scale-120 ${
          isCrafting ? 'animate-simmer' : ''
        }`}
      >
        <BakeOvenStationSvg warm={warm} />
      </div>
    </div>
  );
}
