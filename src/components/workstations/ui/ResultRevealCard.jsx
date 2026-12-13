import { Sparkles, Star } from 'lucide-react';
import GameArtIcon from '../../assets/GameArtIcon';
import GameIcon from '../../assets/GameIcon';
import { CustomerCritterSprite, PetSprite } from '../../assets/IsometricSprites';
import CozyModal from '../../ui/CozyModal';

/**
 * Pure presentational completion reveal card shown inside a warm cozy modal.
 * Transitions in with a gentle pop-in (`animate-dish-reveal`) and sparkle accents.
 */
export default function ResultRevealCard({ result, accent, onClose }) {
  const isNoDiscovery = result?.status === 'no_discovery';
  const isDiscovery = result?.status === 'discovery';

  return (
    <CozyModal
      open={Boolean(result)}
      onClose={onClose}
      size="sm"
      pattern
      bodyClassName="pt-2 text-center"
    >
      {result && (
        <div className="animate-dish-reveal flex flex-col items-center">
          {/* Status Ribbon Pill */}
          <div
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold"
            style={
              isDiscovery
                ? {
                    backgroundColor: accent?.secondary || '#F5C754',
                    color: '#3E3126',
                  }
                : isNoDiscovery
                  ? {
                      backgroundColor: '#E6DFCE',
                      color: '#8C7D6B',
                    }
                  : {
                      backgroundColor: accent?.chipBg || '#E4EEDB',
                      color: accent?.chipText || '#3E3126',
                    }
            }
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{result.badgeLabel}</span>
          </div>

          {/* Star Rating */}
          {!isNoDiscovery && result.stars > 0 && (
            <div className="mt-3 flex items-center justify-center gap-1">
              {Array.from({ length: result.stars }).map((_, idx) => (
                <Star
                  key={idx}
                  className="h-5 w-5 fill-[#F5C754] stroke-[#C27C1E]"
                  style={{ animationDelay: `${idx * 60}ms` }}
                />
              ))}
            </div>
          )}

          {/* Hero Medallion + Sparkle Accents + Companion Critters */}
          <div className="mt-4 flex items-center justify-center gap-4">
            {!isNoDiscovery && result.leftPetId && (
              <div className="pointer-events-none hidden sm:block">
                <PetSprite petId={result.leftPetId} />
              </div>
            )}

            <div className="relative">
              {!isNoDiscovery && (
                <>
                  <Sparkles
                    aria-hidden
                    className="animate-sparkle pointer-events-none absolute -left-3 -top-2 h-5 w-5"
                    style={{ color: accent?.secondary || '#F5C754' }}
                  />
                  <Sparkles
                    aria-hidden
                    className="animate-sparkle pointer-events-none absolute -bottom-1 -right-3 h-4 w-4"
                    style={{
                      color: accent?.primary || '#C86D51',
                      animationDelay: '0.6s',
                    }}
                  />
                </>
              )}

              <div
                className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full text-5xl shadow-[0_12px_26px_-14px_rgb(62_49_38/0.35)]"
                style={
                  isNoDiscovery
                    ? { backgroundColor: '#E6DFCE', color: '#8C7D6B' }
                    : {
                        backgroundColor: '#FAF6EC',
                        boxShadow: `0 0 0 3px ${accent?.secondary || '#F5C754'}, 0 12px 26px -14px ${accent?.shadowTint || 'rgba(62,49,38,0.35)'}`,
                      }
                }
              >
                {isNoDiscovery ? (
                  <span className="font-display text-3xl font-bold text-[#8C7D6B]">?</span>
                ) : result.artType === 'effect' ? (
                  <GameIcon name="effect-sparkle" className="h-14 w-14" />
                ) : result.artType !== 'none' && result.artId ? (
                  <GameArtIcon type={result.artType} id={result.artId} className="h-16 w-16" />
                ) : (
                  <span className="font-display text-3xl font-bold text-[#8C7D6B]">✦</span>
                )}
              </div>
            </div>

            {!isNoDiscovery && result.rightCritterId && (
              <div className="pointer-events-none hidden sm:block">
                <CustomerCritterSprite critterId={result.rightCritterId} />
              </div>
            )}
          </div>

          {result.categoryBadge && !isNoDiscovery && (
            <span
              className="mt-3 inline-block rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
              style={{
                backgroundColor: accent?.primarySoft || 'rgba(200, 109, 81, 0.14)',
                color: accent?.chipText || '#3E3126',
              }}
            >
              {result.categoryBadge}
            </span>
          )}

          <h2 className="mt-3 font-display text-2xl font-bold text-[#3E3126]">
            {result.name}
          </h2>
          <p className="cozy-ruled mt-2 w-full pb-3 text-xs font-bold leading-relaxed text-[#8C7D6B]">
            {result.message}
          </p>

          <button
            type="button"
            onClick={onClose}
            className="mt-5 inline-flex items-center justify-center rounded-full px-7 py-2.5 font-display text-sm font-bold shadow-[0_8px_20px_-12px_rgb(62_49_38/0.4)] transition hover:-translate-y-0.5 active:scale-95"
            style={
              isDiscovery
                ? { backgroundColor: accent?.secondary || '#F5C754', color: '#3E3126' }
                : isNoDiscovery
                  ? { backgroundColor: '#E6DFCE', color: '#3E3126' }
                  : {
                      backgroundColor: accent?.buttonBg || '#3E3126',
                      color: accent?.buttonText || '#FAF6EC',
                    }
            }
          >
            {result.ctaLabel}
          </button>
        </div>
      )}
    </CozyModal>
  );
}
