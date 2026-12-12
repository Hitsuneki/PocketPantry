import { getIconAssetUrl } from '../../data/cafeAssetManifest';

export default function GameIcon({ name, className = 'h-4 w-4', alt = '' }) {
  const src = getIconAssetUrl(name);
  if (!src) return null;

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
