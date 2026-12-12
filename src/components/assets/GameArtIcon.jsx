import { getGameArtAssetUrl } from '../../data/cafeAssetManifest';

export default function GameArtIcon({
  type,
  id,
  className = 'h-8 w-8',
  alt = '',
}) {
  const src = getGameArtAssetUrl(type, id);
  if (!src) {
    console.error(`Missing game artwork for ${type}:${id}`);
    return null;
  }

  return (
    <img
      src={src}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      draggable="false"
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
