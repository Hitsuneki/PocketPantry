import { ArrowLeft, Flame, FlaskConical, Leaf, Sparkles } from 'lucide-react';
import { useGame } from '../../context/useGame';

const STATION_META = {
  Forage: {
    title: 'Whispering Foraging Glade',
    subtitle: 'Harvest wild Honeyberries, Starlight Mint, and Clover Seeds.',
    icon: Leaf,
    iconBg: 'bg-sage-soft text-sage-deep',
    badgeClass: 'bg-sage-soft text-sage-deep',
    dotClass: 'bg-sage',
    highlights: [
      'Interactive Herb & Berry Gathering Nodes',
      'Seed Planting & Seasonal Weather Blooms',
      'Critter Encounters & Satchel Drops',
    ],
  },
  Cook: {
    title: 'Storybook Prep Hearth',
    subtitle: 'Hand-craft doughs, jams, and gourmet dishes before plating.',
    icon: Flame,
    iconBg: 'bg-honey-soft text-amber-ink',
    badgeClass: 'bg-honey-soft text-espresso',
    dotClass: 'bg-honey-ring',
    highlights: [
      'Cozy Chopping & Whisking Minigames',
      'Recipe Discovery & Flavor Combos',
      'Batch Ingredient Prep for Café Rush',
    ],
  },
  Apothecary: {
    title: 'Twilight Moonlit Apothecary',
    subtitle: 'Distill woodland runes into charms, elixirs, and café boosts.',
    icon: FlaskConical,
    iconBg: 'bg-lilac-soft text-espresso',
    badgeClass: 'bg-lilac-soft text-espresso',
    dotClass: 'bg-lilac',
    highlights: [
      'Cauldron Brewing with Runes & Dew',
      'Speed & Reputation Enchantments',
      'Gift Elixirs for Townspeople',
    ],
  },
};

export default function PlaceholderStation({ mode }) {
  const { setActiveMode } = useGame();
  const meta = STATION_META[mode] || STATION_META.Forage;
  const Icon = meta.icon;

  return (
    <div className="bg-cozy-stars flex h-full w-full items-center justify-center p-6">
      <div className="cozy-sheet w-full max-w-lg animate-pop-in p-8 text-center">
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${meta.iconBg}`}
        >
          <Icon className="h-8 w-8" strokeWidth={2.25} />
        </div>

        <span
          className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold ${meta.badgeClass}`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Milestone 2 Station Ready
        </span>

        <h1 className="mt-3 font-display text-2xl font-bold text-espresso">{meta.title}</h1>
        <p className="mt-1.5 text-sm font-semibold text-taupe">{meta.subtitle}</p>

        <div className="cozy-card mt-6 px-5 py-3 text-left">
          {meta.highlights.map((line, idx) => (
            <div
              key={line}
              className={`flex items-center gap-2.5 py-2.5 text-xs font-bold text-ink-soft ${
                idx < meta.highlights.length - 1 ? 'cozy-ruled' : ''
              }`}
            >
              <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`} />
              <span>{line}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setActiveMode('Cafe')}
          className="cozy-pill cozy-pill-dark mt-6 px-6 py-3 text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Café</span>
        </button>
      </div>
    </div>
  );
}
