import { useState } from 'react';
import { Clock3, Droplets, Leaf, Sparkles, Sprout, Trees } from 'lucide-react';
import { useGame } from '../../context/useGame';

function formatTime(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function GrowthSprite({ stage, cropIcon }) {
  return (
    <svg viewBox="0 0 96 76" role="img" aria-label={`${stage} garden crop`} className="h-20 w-24">
      <path d="M12 63 Q48 52 84 63 L78 70 Q48 64 18 70Z" fill="#8B5E34" />
      {stage !== 'empty' && (
        <>
          <path d="M48 61 C47 49 48 39 48 28" fill="none" stroke="#166534" strokeWidth="5" strokeLinecap="round" />
          <path d="M48 44 C33 43 28 34 31 27 C41 27 48 33 48 44Z" fill="#34D399" stroke="#166534" strokeWidth="2" />
          <path d="M48 36 C62 34 68 26 65 19 C55 20 48 26 48 36Z" fill="#86EFAC" stroke="#166534" strokeWidth="2" />
        </>
      )}
      {stage === 'ready' && (
        <>
          <circle cx="37" cy="48" r="7" fill="#F472B6" stroke="#9D174D" strokeWidth="2" />
          <circle cx="59" cy="45" r="7" fill="#FBBF24" stroke="#92400E" strokeWidth="2" />
          <path d="M75 16 L78 22 L85 24 L79 28 L78 35 L74 29 L67 28 L73 24Z" fill="#FDE047" />
        </>
      )}
      {stage !== 'empty' && (
        <text x="48" y="58" textAnchor="middle" fontSize="16" dominantBaseline="middle">{cropIcon}</text>
      )}
    </svg>
  );
}

export default function ForageView() {
  const {
    state,
    now,
    plantSeed,
    tendPlot,
    harvestPlot,
    forageWildThicket,
  } = useGame();
  const [selectedSeedId, setSelectedSeedId] = useState(null);
  const selectedSeed = state.inventory.seeds.find((seed) => seed.id === selectedSeedId);
  const wildCooldown = Math.max(0, state.wildForageReadyAt - now);

  return (
    <section className="flex h-full w-full flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_top,#bbf7d0_0%,#dcfce7_42%,#fef3c7_100%)] px-6 pb-20 pt-16 sm:px-20 sm:pb-22 sm:pt-20">
      <div className="mx-auto flex h-full w-full max-w-5xl flex-col justify-between gap-2">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#4A3525] bg-[#FFFBEB] px-3 py-0.5 text-xs font-extrabold text-[#4F6D4E]">
              <Trees className="h-3.5 w-3.5" /> Whispering Foraging Glade
            </div>
            <h1 className="mt-1 font-display text-xl font-extrabold text-[#4A3525] sm:text-2xl">
              Forage Garden
            </h1>
          </div>
          <div className="rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB]/95 px-3 py-1.5 text-xs font-extrabold text-[#4A3525]">
            <Sprout className="mr-1 inline h-4 w-4 text-[#4F6D4E]" />
            {state.gardenPlots.filter((plot) => plot.seedId).length}/6 plots growing
          </div>
        </header>

        <div className="rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB]/95 px-3 py-2 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {state.inventory.seeds.map((seed) => (
                <button
                  key={seed.id}
                  type="button"
                  disabled={seed.qty < 1}
                  onClick={() => setSelectedSeedId(seed.id)}
                  className={`flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-1 text-left transition ${
                    selectedSeedId === seed.id
                      ? 'border-[#4F6D4E] bg-emerald-200 shadow-sm'
                      : 'border-[#4A3525]/35 bg-[#F3EAD8] hover:bg-emerald-50'
                  } ${seed.qty < 1 ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                >
                  <span className="text-lg">{seed.icon}</span>
                  <span>
                    <span className="block text-[11px] font-extrabold text-[#4A3525]">{seed.name}</span>
                    <span className="block text-[10px] font-bold text-amber-800">x{seed.qty}</span>
                  </span>
                </button>
              ))}
            </div>
            <span className="text-[11px] font-bold text-amber-800">
              {selectedSeed ? `Selected: ${selectedSeed.name}` : 'Select a seed'}
            </span>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-3">
          {state.gardenPlots.map((plot, index) => {
            const seed = state.inventory.seeds.find((item) => item.id === plot.seedId);
            const cropIcon = seed?.icon || '🌱';
            const remaining = plot.completesAt ? Math.max(0, plot.completesAt - now) : 0;
            const ready = Boolean(plot.seedId && remaining === 0);
            const progress = plot.seedId
              ? Math.min(100, Math.round(((plot.completesAt - plot.startedAt - remaining) /
                  (plot.completesAt - plot.startedAt || 1)) * 100))
              : 0;

            return (
              <article
                key={plot.id}
                className="flex flex-col justify-between rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB] p-2.5 shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-xs font-bold text-[#4A3525]">Plot {index + 1}</h3>
                    <p className="text-[10px] font-semibold text-amber-800">
                      {!plot.seedId ? 'Empty' : ready ? 'Ready!' : 'Growing'}
                    </p>
                  </div>
                  {ready && <Sparkles className="h-4 w-4 animate-pulse text-amber-500" />}
                </div>

                <div className={`my-1 flex h-16 items-center justify-center rounded-xl border border-emerald-900/20 ${
                  ready ? 'bg-emerald-100' : 'bg-gradient-to-b from-sky-100 to-emerald-100'
                }`}>
                  <GrowthSprite
                    stage={!plot.seedId ? 'empty' : ready ? 'ready' : progress > 45 ? 'growing' : 'sprout'}
                    cropIcon={cropIcon}
                  />
                </div>

                {!plot.seedId ? (
                  <button
                    type="button"
                    disabled={!selectedSeed || selectedSeed.qty < 1}
                    onClick={() => selectedSeed && plantSeed(plot.id, selectedSeed.id)}
                    className={`w-full rounded-xl border-2 px-2 py-1 text-[11px] font-extrabold ${
                      selectedSeed && selectedSeed.qty > 0
                        ? 'cursor-pointer border-[#4A3525] bg-[#8EA276] text-white hover:bg-[#4F6D4E]'
                        : 'cursor-not-allowed border-[#4A3525]/20 bg-emerald-50 text-emerald-900/50'
                    }`}
                  >
                    {selectedSeed ? `Plant` : 'Choose Seed'}
                  </button>
                ) : ready ? (
                  <button
                    type="button"
                    onClick={() => harvestPlot(plot.id)}
                    className="flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl border-2 border-b-4 border-[#4A3525] bg-[#D99B52] px-2 py-1 text-[11px] font-extrabold text-[#4A3525] hover:bg-amber-400"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Harvest
                  </button>
                ) : (
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-extrabold text-emerald-900">
                      <span className="flex items-center gap-1"><Clock3 className="h-3 w-3" />{formatTime(remaining)}</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-emerald-100">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
                    </div>
                    <button
                      type="button"
                      disabled={plot.tended}
                      onClick={() => tendPlot(plot.id)}
                      className={`mt-1 flex w-full items-center justify-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-extrabold ${
                        plot.tended
                          ? 'cursor-default border-emerald-900/20 bg-emerald-50 text-emerald-800/60'
                          : 'cursor-pointer border-emerald-900 bg-emerald-200 text-emerald-950 hover:bg-emerald-300'
                      }`}
                    >
                      <Droplets className="h-3 w-3" /> {plot.tended ? 'Watered' : 'Tend (-25%)'}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#4A3525] bg-[#F3EAD8] px-4 py-2.5 shadow-md">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#4A3525] bg-emerald-100 text-xl">🌳</span>
            <div>
              <h2 className="font-display text-sm font-bold text-[#4A3525]">Forage Wild Thicket</h2>
              <p className="text-[11px] font-semibold text-[#4A3525]/80">
                Gather a free seed pouch, wild herbs, and sometimes a base rune.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={wildCooldown > 0}
            onClick={forageWildThicket}
            className={`flex items-center gap-1.5 rounded-xl border-2 border-b-4 border-[#4A3525] px-3.5 py-1.5 text-xs font-extrabold ${
              wildCooldown > 0
                ? 'cursor-not-allowed bg-white/70 text-amber-800/60'
                : 'cursor-pointer bg-[#8EA276] text-white hover:bg-[#4F6D4E]'
            }`}
          >
            <Leaf className="h-3.5 w-3.5" />
            {wildCooldown > 0 ? `Regrows in ${formatTime(wildCooldown)}` : 'Forage Now'}
          </button>
        </section>
      </div>
    </section>
  );
}
