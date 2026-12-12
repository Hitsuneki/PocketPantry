import { useState } from 'react';
import { Minus } from 'lucide-react';
import GameIcon from '../assets/GameIcon';
import CozyCloseButton from './CozyCloseButton';
import CozyGoldPill from './CozyGoldPill';
import useEscapeKey from './useEscapeKey';

/* ──────────────────────────────────────────────────────────────
   CozyScallopedDrawer
   Right-docked cream drawer with a scalloped (cloud-edge) left
   silhouette, a vertical strip of circular category tabs on its
   right edge, and an optional circular Spotlight Bubble that
   extends out to the left to showcase the selected item.
   Used for Inventory, Pantry Storage and Customization.
   ────────────────────────────────────────────────────────────── */
export default function CozyScallopedDrawer({
  title,
  subtitle,
  gold,
  onClose,
  closeLabel = 'Close',
  headerExtra,
  tabs,
  activeTab,
  onTabChange,
  spotlight,
  toolbar,
  footer,
  children,
  ariaLabel,
  width = 400,
  escToClose = true,
  backdrop = false,
}) {
  useEscapeKey(() => onClose?.(), escToClose && Boolean(onClose));

  return (
    <>
      {backdrop && (
        <div
          aria-hidden
          onMouseDown={() => onClose?.()}
          className="pointer-events-auto fixed inset-0 z-[42] animate-fade-in bg-espresso/22 backdrop-blur-[1.5px]"
        />
      )}
      <aside
        aria-label={ariaLabel || title}
        className={`pointer-events-auto fixed inset-y-0 right-0 flex max-w-[100vw] animate-drawer-in ${
          backdrop ? 'z-[45]' : 'z-40'
        }`}
        style={{ width }}
      >
      {/* Left-extending spotlight bubble (desktop) */}
      {spotlight && (
        <div className="pointer-events-none absolute right-[calc(100%-46px)] top-1/2 hidden -translate-y-1/2 md:block">
          <CozySpotlight key={spotlight.id} {...spotlight} />
        </div>
      )}

      {/* Scalloped surface */}
      <div className="cozy-drawer-shadow pointer-events-none absolute inset-0">
        <div className="cozy-scallop-left h-full w-full" />
      </div>

      <div className="relative flex h-full w-full gap-2.5 py-4 pl-9 pr-3">
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header */}
          <div className="flex items-center gap-2 pb-3">
            <div className="min-w-0 flex-1">
              <h2 className="flex items-center gap-2 truncate font-display text-lg font-bold text-espresso">
                <span className="h-2 w-2 shrink-0 rounded-full bg-honey" aria-hidden />
                <span className="truncate">{title}</span>
              </h2>
              {subtitle && <p className="truncate pl-4 text-[11px] font-bold text-taupe">{subtitle}</p>}
            </div>
            {headerExtra}
            {gold !== undefined && <CozyGoldPill amount={gold} />}
            {onClose && <CozyCloseButton onClick={onClose} label={closeLabel} />}
          </div>

          {toolbar}

          <div className="cozy-scroll -mr-1 min-h-0 flex-1 overflow-y-auto pb-2 pr-1 pt-1">{children}</div>

          {/* Compact spotlight for narrow screens */}
          {spotlight && (
            <div className="md:hidden">
              <CozySpotlight key={`c-${spotlight.id}`} {...spotlight} compact />
            </div>
          )}

          {footer && <div className="pt-2.5">{footer}</div>}
        </div>

        {tabs && tabs.length > 0 && (
          <nav aria-label="Categories" className="flex flex-col items-center gap-3 pt-14">
            {tabs.map((tab) => {
              const active = tab.id === activeTab;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-active={active}
                  aria-pressed={active}
                  aria-label={tab.label}
                  title={tab.label}
                  onClick={() => onTabChange?.(tab.id)}
                  className="cozy-tab-circle group"
                >
                  {typeof Icon === 'function' || typeof Icon === 'object' ? (
                    <Icon className="h-5 w-5" strokeWidth={2.4} />
                  ) : (
                    tab.glyph
                  )}
                  {tab.isNew && (
                    <span className="cozy-badge-new">
                      NEW<span className="text-[8px]">✦</span>
                    </span>
                  )}
                  {!tab.isNew && tab.count > 0 && <span className="cozy-badge-count">{tab.count}</span>}
                  <span className="pointer-events-none absolute right-full mr-2 hidden whitespace-nowrap rounded-full bg-cocoa px-2.5 py-1 text-[10px] font-extrabold text-cream-light group-hover:block">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </aside>
    </>
  );
}

/* ──────────────────────────────────────────────────────────────
   Circular slot grid
   ────────────────────────────────────────────────────────────── */
export function CozySlotGrid({ children, count = 0, minSlots = 16, columns = 4 }) {
  const total = Math.max(minSlots, Math.ceil(Math.max(count, 1) / columns) * columns);
  const empties = Math.max(0, total - count);
  return (
    <div className="grid gap-x-3 gap-y-3.5 p-1" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {children}
      {Array.from({ length: empties }, (_, i) => (
        <div key={`empty-${i}`} className="cozy-slot cozy-slot-empty" aria-hidden />
      ))}
    </div>
  );
}

export function CozySlot({
  selected = false,
  onClick,
  children,
  qty,
  onRemove,
  removeLabel = 'Remove',
  label,
  tone,
  dim = false,
  corner,
}) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-pressed={selected}
        title={label}
        data-filled="true"
        data-selected={selected}
        className={`cozy-slot ${dim ? 'opacity-55 grayscale-[0.4]' : ''}`}
        style={tone ? { background: tone } : undefined}
      >
        <span className="flex h-[62%] w-[62%] items-center justify-center text-[26px] leading-none">{children}</span>
      </button>
      {qty !== undefined && qty !== null && (
        <span className="pointer-events-none absolute -left-1 -top-1 min-w-[22px] rounded-full bg-cocoa px-1.5 py-0.5 text-center text-[10px] font-black leading-none text-cream-light">
          {qty}
        </span>
      )}
      {selected && onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel}
          title={removeLabel}
          className="absolute -left-1 top-4 flex h-[18px] w-[26px] items-center justify-center rounded-full bg-coral text-white transition hover:scale-110"
        >
          <Minus className="h-3 w-3" strokeWidth={4} />
        </button>
      )}
      {corner && <span className="pointer-events-none absolute -right-1 -top-1">{corner}</span>}
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   Spotlight bubble
   ────────────────────────────────────────────────────────────── */
export function CozySpotlight({
  art,
  title,
  subtitle,
  accentColor = 'var(--color-honey)',
  accentLabel,
  chips = [],
  details,
  actions = [],
  compact = false,
}) {
  const [showDetails, setShowDetails] = useState(false);

  const actionButtons = actions.length > 0 && (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          disabled={action.disabled}
          onClick={action.onClick}
          title={action.title}
          className={`cozy-pill pointer-events-auto ${
            action.variant === 'honey'
              ? 'cozy-pill-honey'
              : action.variant === 'soft'
                ? 'cozy-pill-soft'
                : action.variant === 'coral'
                  ? 'cozy-pill-coral'
                  : 'cozy-pill-dark'
          } ${compact ? 'px-3.5 py-2 text-xs' : ''}`}
        >
          {action.icon}
          {action.label}
        </button>
      ))}
    </div>
  );

  const detailsToggle = details && (
    <button
      type="button"
      onClick={() => setShowDetails((v) => !v)}
      aria-expanded={showDetails}
      className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-extrabold text-taupe transition hover:bg-slot hover:text-espresso"
    >
      Details
      <GameIcon name="topbar-arrow-right" className={`h-3.5 w-3.5 transition-transform ${showDetails ? 'rotate-90' : ''}`} />
    </button>
  );

  if (compact) {
    return (
      <div className="cozy-card mt-2 animate-rise-in p-3">
        <div className="flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-cream text-3xl">{art}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-bold text-espresso">{title}</p>
            <span className="mt-1 block h-1.5 w-12 rounded-full" style={{ background: accentColor }} />
            {subtitle && <p className="mt-1 truncate text-[11px] font-bold text-taupe">{subtitle}</p>}
          </div>
          {detailsToggle}
        </div>
        {showDetails && <div className="mt-2 text-xs">{details}</div>}
        {actionButtons && <div className="mt-2.5">{actionButtons}</div>}
      </div>
    );
  }

  return (
    <div className="relative flex animate-pop-in flex-col items-center">
      <div className="relative flex h-[312px] w-[312px] flex-col items-center justify-center rounded-full bg-cream pb-8 pl-6 pr-14 pt-5 text-center">
        <span className="flex h-24 w-24 items-center justify-center rounded-full bg-cream-light text-[56px] leading-none">
          {art}
        </span>
        <p className="mt-2.5 max-w-[205px] font-display text-lg font-bold leading-tight text-espresso">{title}</p>
        <span className="mt-1.5 block h-1.5 w-16 rounded-full" style={{ background: accentColor }} />
        {accentLabel && <p className="mt-1 text-[10px] font-black uppercase tracking-wider text-taupe">{accentLabel}</p>}
        {subtitle && <p className="mt-1 max-w-[205px] text-[11px] font-bold leading-snug text-taupe">{subtitle}</p>}
        {chips.length > 0 && (
          <div className="mt-1.5 flex max-w-[215px] flex-wrap justify-center gap-1">
            {chips.map((chip) => (
              <span key={chip.label} className="cozy-chip" style={chip.style}>
                {chip.label}
              </span>
            ))}
          </div>
        )}
        <div className="mt-1.5">{detailsToggle}</div>
      </div>

      {actionButtons && (
        <div className="relative z-10 -mt-5 max-w-[272px] -translate-x-5">{actionButtons}</div>
      )}

      {showDetails && details && (
        <div className="pointer-events-auto mt-3 w-[270px] -translate-x-5 animate-rise-in rounded-3xl bg-cream-light p-4 text-xs shadow-[0_12px_30px_-18px_rgb(62_49_38/0.5)]">
          {details}
        </div>
      )}
    </div>
  );
}

/** Dotted label/value row used inside spotlight details. */
export function CozyDetailRow({ label, value, tone }) {
  return (
    <div className="cozy-ruled flex items-center justify-between gap-3 py-1.5 last:border-b-0">
      <span className="font-bold text-taupe">{label}</span>
      <span className="text-right font-extrabold" style={tone ? { color: tone } : undefined}>
        {value}
      </span>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   Drawer footer controls: filter • sort pill • search
   ────────────────────────────────────────────────────────────── */
export function CozyDrawerControls({
  sortOptions = [],
  sort,
  onSortChange,
  search = '',
  onSearchChange,
  filterActive = false,
  onFilterClick,
  filterLabel = 'Filter',
}) {
  const [searchOpen, setSearchOpen] = useState(Boolean(search));
  const current = sortOptions.find((o) => o.id === sort) || sortOptions[0];

  const cycleSort = () => {
    if (!sortOptions.length) return;
    const index = sortOptions.findIndex((o) => o.id === sort);
    onSortChange?.(sortOptions[(index + 1) % sortOptions.length].id);
  };

  return (
    <div className="flex items-center gap-2">
      {onFilterClick && (
        <button
          type="button"
          onClick={onFilterClick}
          aria-pressed={filterActive}
          aria-label={filterLabel}
          title={filterLabel}
          className={`cozy-icon-btn ${filterActive ? '!bg-cocoa-soft !text-cream-light' : ''}`}
        >
          <GameIcon name="utility-filter" className="h-4 w-4" />
        </button>
      )}

      {searchOpen ? (
        <div className="relative min-w-0 flex-1 animate-fade-in">
          <GameIcon name="utility-search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
          <input
            autoFocus
            type="text"
            value={search}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search…"
            className="cozy-input h-10 pl-9 pr-9"
          />
          <button
            type="button"
            aria-label="Close search"
            onClick={() => {
              onSearchChange?.('');
              setSearchOpen(false);
            }}
            className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-taupe hover:bg-slot"
          >
            <GameIcon name="utility-back" className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <>
          {sortOptions.length > 0 && (
            <button
              type="button"
              onClick={cycleSort}
              title="Change sort order"
              className="cozy-pill cozy-pill-soft h-10 flex-1 justify-between px-4"
            >
              <span className="text-taupe">Sort</span>
              <span>{current?.label}</span>
            </button>
          )}
          {onSearchChange && (
            <button
              type="button"
              aria-label="Search"
              title="Search"
              onClick={() => setSearchOpen(true)}
              className="cozy-icon-btn"
            >
              <GameIcon name="utility-search" className="h-4 w-4" />
            </button>
          )}
        </>
      )}
    </div>
  );
}
