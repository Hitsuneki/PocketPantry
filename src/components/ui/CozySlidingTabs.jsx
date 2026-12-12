import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Tab switcher with an animated sliding indicator.
 *  - variant="underline": cocoa rail + sliding bar with a circular thumb dot (Postbox style)
 *  - variant="pill": soft slot track + sliding cocoa capsule (segmented control)
 */
export default function CozySlidingTabs({
  tabs,
  value,
  onChange,
  variant = 'underline',
  size = 'md',
  className = '',
  ariaLabel = 'Tabs',
}) {
  const listRef = useRef(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const measure = () => {
      const active = list.querySelector('[data-active="true"]');
      if (!active) return;
      setIndicator({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [value, tabs.length]);

  const isPill = variant === 'pill';
  const pad = size === 'sm' ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-sm';

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative flex items-center ${
        isPill ? 'gap-0.5 rounded-full bg-slot p-1' : 'gap-1 pb-2.5'
      } ${className}`}
    >
      {isPill ? (
        <span
          aria-hidden
          className="absolute bottom-1 top-1 rounded-full bg-cocoa transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ left: indicator.left, width: indicator.width, opacity: indicator.ready ? 1 : 0 }}
        />
      ) : (
        <>
          <span aria-hidden className="absolute inset-x-0 bottom-[3px] h-[3px] rounded-full bg-slot-ring" />
          <span
            aria-hidden
            className="absolute bottom-0 flex h-[9px] items-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ left: indicator.left, width: indicator.width, opacity: indicator.ready ? 1 : 0 }}
          >
            <span className="h-[3px] flex-1 rounded-full bg-cocoa-soft" />
            <span className="-ml-1 h-[9px] w-[9px] rounded-full bg-cocoa-soft ring-2 ring-cream" />
          </span>
        </>
      )}

      {tabs.map((tab) => {
        const active = tab.id === value;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            data-active={active}
            onClick={() => onChange(tab.id)}
            className={`relative z-10 flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-extrabold transition-colors duration-200 ${pad} ${
              isPill
                ? active
                  ? 'text-cream-light'
                  : 'text-ink-soft hover:text-espresso'
                : active
                  ? 'text-espresso'
                  : 'text-taupe hover:text-espresso'
            } ${isPill ? 'flex-1' : ''}`}
          >
            {Icon && (typeof Icon === 'function' || typeof Icon === 'object') ? (
              <Icon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} strokeWidth={2.5} />
            ) : null}
            <span>{tab.label}</span>
            {tab.badge ? (
              <span
                className={`ml-0.5 inline-flex min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-black ${
                  isPill && active ? 'bg-honey text-espresso' : 'bg-coral text-white'
                }`}
              >
                {tab.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
