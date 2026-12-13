import { useId } from 'react';
import CozyCloseButton from './CozyCloseButton';
import useEscapeKey from './useEscapeKey';

const SIZES = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
  full: 'max-w-[1180px]',
};

/**
 * Centered cream sheet with a soft backdrop.
 * - Esc and backdrop clicks close it.
 * - `pattern` adds the star-and-sparkle watermark (Postbox, Index).
 */
export default function CozyModal({
  open = true,
  onClose,
  title,
  subtitle,
  icon,
  size = 'md',
  pattern = false,
  headerRight,
  footer,
  children,
  decoration = null,
  className = '',
  bodyClassName = '',
  closeOnBackdrop = true,
  zIndex = 'z-50',
}) {
  const titleId = useId();
  useEscapeKey(() => onClose?.(), open && Boolean(onClose));

  if (!open) return null;

  return (
    <div
      className={`cozy-backdrop pointer-events-auto fixed inset-0 ${zIndex} flex animate-fade-in items-center justify-center p-3 sm:p-5`}
      onMouseDown={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose?.();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={`cozy-sheet relative flex max-h-[92vh] w-full animate-pop-in flex-col ${decoration ? 'overflow-visible' : 'overflow-hidden'} ${
          pattern ? 'bg-cozy-stars' : ''
        } ${SIZES[size] || size} ${className}`}
      >
        {decoration}
        {(title || onClose) && (
          <header className="flex shrink-0 items-center gap-3 px-5 pb-3 pt-5 sm:px-6">
            {icon && (
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream-light text-ink-soft">
                {icon}
              </span>
            )}
            <div className="min-w-0 flex-1">
              {title && (
                <h2 id={titleId} className="truncate font-display text-xl font-bold text-espresso">
                  {title}
                </h2>
              )}
              {subtitle && <p className="truncate text-xs font-bold text-taupe">{subtitle}</p>}
            </div>
            {headerRight}
            {onClose && <CozyCloseButton onClick={onClose} />}
          </header>
        )}

        <div className={`cozy-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-6 ${bodyClassName}`}>
          {children}
        </div>

        {footer && <footer className="shrink-0 px-5 pb-5 pt-1 sm:px-6">{footer}</footer>}
      </section>
    </div>
  );
}
