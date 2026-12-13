import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import useEscapeKey from '../../ui/useEscapeKey';

/**
 * Pure presentational per-workstation background picker popover.
 * Lets players pick a floor backdrop independently for each station.
 */
export default function BackgroundPicker({
  backgrounds = [],
  selectedId = 'default',
  stationTitle = 'Station',
  accent,
  onSelect,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEscapeKey(() => setOpen(false), open);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const current =
    backgrounds.find((bg) => bg.id === selectedId) || backgrounds[0];

  return (
    <div ref={containerRef} className="relative z-40">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Choose backdrop for ${stationTitle}`}
        title={`Backdrop: ${current?.name || 'Classic Oat Cream'}`}
        className="inline-flex items-center gap-2 rounded-full bg-[#FAF6EC]/95 px-3.5 py-2 text-xs font-extrabold text-[#3E3126] shadow-[0_10px_24px_-14px_rgb(62_49_38/0.35)] backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-[#FFFDF7] active:scale-95"
      >
        <span
          className="flex h-6 w-6 items-center justify-center rounded-full"
          style={{
            backgroundColor: accent?.primarySoft || 'rgba(110, 148, 100, 0.16)',
            color: accent?.primary || '#6E9464',
          }}
        >
          <Palette className="h-3.5 w-3.5" />
        </span>
        <span className="hidden max-w-[118px] truncate sm:inline">
          {current?.name || 'Backdrop'}
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={`${stationTitle} backdrops`}
          className="absolute left-1/2 top-[calc(100%+10px)] z-50 w-[312px] -translate-x-1/2 animate-pop-in rounded-3xl bg-[#FAF6EC] p-3.5 shadow-[0_18px_42px_-16px_rgb(62_49_38/0.45)] sm:w-[348px]"
        >
          <div className="mb-2.5 flex items-center justify-between px-1">
            <div>
              <p className="font-display text-sm font-bold text-[#3E3126]">
                Station Backdrop
              </p>
              <p className="text-[11px] font-bold text-[#8C7D6B]">
                Saved separately for {stationTitle}
              </p>
            </div>
            <span
              className="rounded-full px-2.5 py-0.5 text-[10px] font-black"
              style={{
                backgroundColor: accent?.chipBg || '#E4EEDB',
                color: accent?.chipText || '#3E3126',
              }}
            >
              {backgrounds.length} Styles
            </span>
          </div>

          <div className="cozy-scroll grid max-h-[304px] grid-cols-2 gap-2 overflow-y-auto pr-0.5">
            {backgrounds.map((bg) => {
              const active = bg.id === selectedId;
              return (
                <button
                  key={bg.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onSelect?.(bg.id);
                    setOpen(false);
                  }}
                  className={`group flex flex-col overflow-hidden rounded-2xl bg-[#F2EDE0] p-1.5 text-left transition hover:-translate-y-0.5 ${
                    active ? 'bg-[#FFFDF7]' : 'hover:bg-[#FAF6EC]'
                  }`}
                  style={
                    active
                      ? {
                          boxShadow: `0 0 0 2px ${accent?.primary || '#6E9464'}, 0 8px 16px -12px rgba(62,49,38,0.35)`,
                        }
                      : {
                          boxShadow: '0 4px 12px -10px rgba(62, 49, 38, 0.25)',
                        }
                  }
                >
                  {/* Zoomed tile swatch preview */}
                  <div
                    className="relative h-14 w-full overflow-hidden rounded-xl"
                    style={
                      bg.imageUrl
                        ? {
                            backgroundColor: bg.swatch,
                            backgroundImage: `url('${bg.imageUrl}')`,
                            backgroundPosition: 'center center',
                            backgroundSize: '280% auto',
                            backgroundRepeat: 'no-repeat',
                          }
                        : {
                            backgroundColor: bg.swatch,
                          }
                    }
                  >
                    {!bg.imageUrl && (
                      <div className="bg-cozy-kitchen h-full w-full opacity-95" />
                    )}

                    {active && (
                      <span
                        className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full shadow-sm"
                        style={{
                          backgroundColor: accent?.primary || '#6E9464',
                          color: '#FAF6EC',
                        }}
                      >
                        <Check className="h-3 w-3" strokeWidth={3.2} />
                      </span>
                    )}
                  </div>

                  <div className="px-1 pt-1.5">
                    <p className="truncate font-display text-xs font-bold leading-tight text-[#3E3126]">
                      {bg.name}
                    </p>
                    <p className="truncate text-[10px] font-bold text-[#8C7D6B]">
                      {bg.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
