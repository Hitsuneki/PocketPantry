import { AlchemyAnvilCauldronSvg } from '../../assets/IsometricSprites';

/**
 * Isolated centerpiece visual for the Cauldron workstation.
 * Accent palette: Herbal Moss (#5E7E62) & Soft Plum (#8C6BB1).
 */
export default function CauldronStage({ isActive = false, isCrafting = false }) {
  const brewing = isActive || isCrafting;

  return (
    <div className="relative flex h-[236px] w-[236px] items-center justify-center rounded-full bg-[#FAF6EC]/95 shadow-[0_18px_44px_-24px_rgb(86_61_115/0.32)] sm:h-[264px] sm:w-[264px]">
      {/* Dashed herbal-plum alchemy ring */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-3 rounded-full border-2 border-dashed border-[#8C6BB1]/30"
      />

      {/* Soft plum & moss mist aura */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-5 rounded-full transition-opacity duration-300 ${
          isCrafting ? 'animate-hearth-pulse opacity-95' : brewing ? 'opacity-65' : 'opacity-30'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(140, 107, 177, 0.3) 0%, rgba(94, 126, 98, 0.16) 56%, transparent 76%)',
        }}
      />

      {/* Bubbling Cauldron Froth */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-visible">
        <span
          className="animate-cauldron-bubble absolute left-[41%] top-[16%] h-3.5 w-3.5 rounded-full bg-[#8C6BB1]/65"
          style={{ animationDuration: isCrafting ? '1.15s' : '2.1s' }}
        />
        <span
          className="animate-cauldron-bubble absolute left-[55%] top-[12%] h-2.5 w-2.5 rounded-full bg-[#5E7E62]/65"
          style={{
            animationDelay: '0.45s',
            animationDuration: isCrafting ? '1.25s' : '2.3s',
          }}
        />
        <span
          className="animate-cauldron-bubble absolute left-[48%] top-[19%] h-3 w-3 rounded-full bg-[#F5C754]/70"
          style={{
            animationDelay: '0.9s',
            animationDuration: isCrafting ? '1.1s' : '2.0s',
          }}
        />
        {isCrafting && (
          <span
            className="animate-cauldron-bubble absolute left-[36%] top-[22%] h-2.5 w-2.5 rounded-full bg-[#8C6BB1]/75"
            style={{ animationDelay: '0.25s', animationDuration: '1.05s' }}
          />
        )}
      </div>

      {/* Cauldron Centerpiece */}
      <div
        className={`relative z-10 scale-110 transition-transform duration-300 sm:scale-120 ${
          isCrafting ? 'animate-simmer' : ''
        }`}
      >
        <AlchemyAnvilCauldronSvg brewing={brewing} />
      </div>
    </div>
  );
}
