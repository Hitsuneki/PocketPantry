import { ArrowLeft, Flame, FlaskConical, Leaf, Sparkles } from 'lucide-react';
import { useGame } from '../../context/useGame';

const STATION_META = {
  Forage: {
    title: 'Whispering Foraging Glade',
    subtitle: 'Harvest wild Honeyberries, Starlight Mint, and Clover Seeds.',
    icon: Leaf,
    badgeColor: 'bg-[#10B981] text-white',
    highlights: ['Interactive Herb & Berry Gathering Nodes', 'Seed Planting & Seasonal Weather Blooms', 'Critter Encounters & Satchel Drops'],
  },
  Cook: {
    title: 'Storybook Prep Hearth',
    subtitle: 'Hand-craft doughs, jams, and gourmet dishes before plating.',
    icon: Flame,
    badgeColor: 'bg-[#EA580C] text-white',
    highlights: ['Cozy Chopping & Whisking Minigames', 'Recipe Discovery & Flavor Combos', 'Batch Ingredient Prep for Café Rush'],
  },
  Apothecary: {
    title: 'Twilight Moonlit Apothecary',
    subtitle: 'Distill woodland runes into charms, elixirs, and café boosts.',
    icon: FlaskConical,
    badgeColor: 'bg-[#7C3AED] text-white',
    highlights: ['Cauldron Brewing with Runes & Dew', 'Speed & Reputation Enchantments', 'Gift Elixirs for Townspeople'],
  },
};

export default function PlaceholderStation({ mode }) {
  const { setActiveMode } = useGame();
  const meta = STATION_META[mode] || STATION_META.Forage;
  const Icon = meta.icon;

  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#FEF3C7] via-[#FDE68A]/55 to-[#FEF3C7] p-6">
      <div className="w-full max-w-lg rounded-3xl border-2 border-b-4 border-amber-900 bg-[#FFFBEB] p-7 text-center shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-b-4 border-amber-900 bg-[#FEF3C7]">
          <Icon className="h-8 w-8 text-amber-900" />
        </div>

        <span
          className={`mt-4 inline-flex items-center gap-1.5 rounded-full border-2 border-amber-950 px-3 py-1 text-xs font-extrabold ${meta.badgeColor}`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Milestone 2 Station Ready
        </span>

        <h1 className="font-display mt-3 text-2xl font-bold text-amber-950">{meta.title}</h1>
        <p className="mt-1.5 text-sm font-semibold text-amber-900/80">{meta.subtitle}</p>

        <div className="mt-5 space-y-2 rounded-2xl border-2 border-amber-900/30 bg-[#FEF3C7] p-4 text-left">
          {meta.highlights.map((line) => (
            <div key={line} className="flex items-center gap-2 text-xs font-bold text-amber-950">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              <span>{line}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setActiveMode('Cafe')}
          className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-b-4 border-amber-900 bg-[#F59E0B] px-5 py-2.5 text-sm font-extrabold text-amber-950 transition hover:-translate-y-0.5 hover:bg-amber-400"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Café</span>
        </button>
      </div>
    </div>
  );
}
