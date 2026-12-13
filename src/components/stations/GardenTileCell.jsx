import { memo } from 'react';
import {
  DECAY_WINDOWS_MS,
  LAWN_TEXTURES,
  OVERLAY_TEXTURES,
  SOIL_TEXTURES,
  getDeterministicGrassVariant,
} from '../../data/gardenCatalog';
import { TILE_H, TILE_W } from '../assets/IsometricSprites';

function getBevelClipPath(showLeftBevel, showRightBevel) {
  if (showLeftBevel && showRightBevel) return 'M42 0 84 21 84 27 42 48 0 27 0 21Z';
  if (showLeftBevel) return 'M42 0 84 21 42 42 42 48 0 27 0 21Z';
  if (showRightBevel) return 'M42 0 84 21 84 27 42 48 42 42 0 21Z';
  return 'M42 0 84 21 42 42 0 21Z';
}

const GardenTileCell = memo(function GardenTileCell({
  row,
  col,
  x,
  y,
  tile,
  userId,
  now,
  inTotemAura,
  activeTotemRune,
  isAoEHighlighted,
  onPointerDown,
  onPointerEnter,
  showLeftBevel,
  showRightBevel,
  tutorialTarget,
}) {
  const soilState = tile?.soilState || 'grassland';
  const grassVariant =
    tile?.grassVariant ?? getDeterministicGrassVariant(userId, row, col);
  const textureUrl =
    soilState === 'grassland'
      ? LAWN_TEXTURES[grassVariant % LAWN_TEXTURES.length]
      : SOIL_TEXTURES[soilState] || SOIL_TEXTURES.raw_soil;

  const isWatered = Boolean(tile?.isWatered || (inTotemAura && soilState === 'planted'));

  let showWeedWarning = false;
  const decayWindow = DECAY_WINDOWS_MS[soilState];
  if (decayWindow && tile?.untendedSince) {
    const remaining = decayWindow - (now - tile.untendedSince);
    if (remaining <= decayWindow * 0.25) {
      showWeedWarning = true;
    }
  }

  const clipId = `garden-clip-${row}-${col}`;
  const divClip =
    showLeftBevel && showRightBevel
      ? 'polygon(50% 0%, 100% 42%, 100% 54%, 50% 96%, 0% 54%, 0% 42%)'
      : showLeftBevel
        ? 'polygon(50% 0%, 100% 42%, 50% 84%, 50% 96%, 0% 54%, 0% 42%)'
        : showRightBevel
          ? 'polygon(50% 0%, 100% 42%, 100% 54%, 50% 96%, 50% 84%, 0% 42%)'
          : 'polygon(50% 0%, 100% 42%, 50% 84%, 0% 42%)';

  return (
    <div
      data-tutorial={tutorialTarget}
      onPointerDown={(e) => onPointerDown(e, row, col)}
      onPointerEnter={() => onPointerEnter(row, col)}
      className="absolute cursor-pointer select-none"
      style={{
        left: `${x - TILE_W / 2}px`,
        top: `${y}px`,
        width: `${TILE_W}px`,
        height: `${TILE_H + 8}px`,
        zIndex: 1 + row + col,
        clipPath: divClip,
      }}
    >
      <svg
        width={TILE_W}
        height={TILE_H + 8}
        viewBox="0 0 84 50"
        className={`block overflow-visible ${isWatered ? 'brightness-80 saturate-110' : ''}`}
      >
        <defs>
          <clipPath id={clipId}>
            <path d={getBevelClipPath(showLeftBevel, showRightBevel)} />
          </clipPath>
        </defs>

        <image
          href={textureUrl}
          x="0"
          y="0"
          width="84"
          height="50"
          preserveAspectRatio="none"
          clipPath={`url(#${clipId})`}
        />

        {/* Untended Overgrowth Final 25% Warning Tuft */}
        {showWeedWarning && (
          <image
            href={OVERLAY_TEXTURES.weed_tuft}
            x="0"
            y="0"
            width="84"
            height="50"
            className="animate-pulse opacity-90"
            clipPath={`url(#${clipId})`}
          />
        )}

        {/* Active 3x3 Rune Totem Aura */}
        {inTotemAura && activeTotemRune && (
          <polygon
            points="42,2 82,21 42,40 2,21"
            fill="#DBE7EA"
            fillOpacity="0.32"
            stroke="#4F7480"
            strokeWidth="1.4"
            strokeDasharray="3 2"
            strokeLinejoin="round"
          />
        )}

        {/* Tool AoE Hover Highlight */}
        {isAoEHighlighted && (
          <polygon
            points="42,1.5 82.5,21 42,40.5 1.5,21"
            fill="#F5C754"
            fillOpacity="0.28"
            stroke="#F2BD41"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </div>
  );
});

export default GardenTileCell;
