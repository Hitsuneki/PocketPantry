import { X } from 'lucide-react';

export default function CozyCloseButton({ onClick, label = 'Close', className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={`${label} (Esc)`}
      className={`cozy-icon-btn h-10 w-10 text-ink-soft ${className}`}
    >
      <X className="h-5 w-5" strokeWidth={3} />
    </button>
  );
}
