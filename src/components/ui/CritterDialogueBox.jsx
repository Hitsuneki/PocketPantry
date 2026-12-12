import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

/**
 * Rounded critter dialogue card, bottom-center.
 * - Text types out; click / Space / Enter completes the line, then advances.
 * - Esc skips the whole conversation.
 *
 * lines: string[] | { speaker?: string, text: string }[]
 */
export default function CritterDialogueBox({ speaker, portrait, lines = [], onFinish, typingSpeed = 22 }) {
  const normalized = lines.map((line) => (typeof line === 'string' ? { text: line } : line));
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(0);

  const current = normalized[index];
  const fullText = current?.text || '';
  const done = shown >= fullText.length;
  const isLast = index >= normalized.length - 1;

  useEffect(() => {
    if (done) return undefined;
    const timer = setTimeout(() => setShown((s) => Math.min(fullText.length, s + 2)), typingSpeed);
    return () => clearTimeout(timer);
  }, [done, fullText.length, shown, typingSpeed]);

  const advance = () => {
    if (!done) {
      setShown(fullText.length);
      return;
    }
    if (isLast) {
      onFinish?.();
      return;
    }
    setIndex((i) => i + 1);
    setShown(0);
  };

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        onFinish?.();
      } else if (event.key === 'Enter' || event.key === ' ') {
        const tag = event.target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
        event.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!current) return null;
  const name = current.speaker || speaker;

  return (
    <div className="pointer-events-auto fixed inset-x-0 bottom-24 z-[45] flex animate-rise-in justify-center px-4 sm:bottom-28">
      <div
        role="dialog"
        aria-live="polite"
        aria-label={`${name} says`}
        onClick={advance}
        className="relative w-full max-w-[680px] cursor-pointer rounded-[32px] bg-speech px-7 pb-8 pt-7 shadow-[0_18px_40px_-20px_rgb(62_49_38/0.55)]"
      >
        {/* Speaker nameplate */}
        <div className="absolute -top-4 left-7 flex items-center gap-2 rounded-full bg-tan py-1.5 pl-1.5 pr-4">
          {portrait && (
            <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-cream-light text-base">
              {portrait}
            </span>
          )}
          <span className="font-display text-sm font-bold text-ink-soft">{name}</span>
        </div>

        {/* Quote watermark */}
        <span
          aria-hidden
          className="pointer-events-none absolute right-8 top-1 font-display text-[88px] font-bold leading-none text-[#E9E1CE]"
        >
          &rdquo;
        </span>

        <button
          type="button"
          aria-label="Skip dialogue"
          title="Skip (Esc)"
          onClick={(event) => {
            event.stopPropagation();
            onFinish?.();
          }}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-taupe transition hover:bg-slot hover:text-espresso"
        >
          <X className="h-4 w-4" strokeWidth={3} />
        </button>

        <p className="relative min-h-[84px] text-lg font-semibold leading-[28px] text-ink-soft">
          {fullText.slice(0, shown)}
          <span className="invisible">{fullText.slice(shown)}</span>
        </p>

        <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-2">
          {done && (
            <span
              aria-hidden
              className="block h-2.5 w-2.5 animate-soft-bounce rounded-[3px] bg-tan"
            />
          )}
        </div>
        <span className="absolute bottom-2.5 right-6 text-[10px] font-extrabold uppercase tracking-wider text-taupe">
          {index + 1}/{normalized.length} · {isLast && done ? 'Close' : 'Next'}
        </span>
      </div>
    </div>
  );
}
