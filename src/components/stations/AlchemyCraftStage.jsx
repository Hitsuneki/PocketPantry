import { useMemo, useState } from 'react';
import { LayoutGrid, Package, Sparkles, Sprout, Star } from 'lucide-react';
import { CAULDRON_FORMULAS, RUNE_ALTAR_FORMULAS } from '../../data/apothecary';
import { COOK_RECIPES, sortItemIds } from '../../data/recipes';
import { useGame } from '../../context/useGame';
import GameArtIcon from '../assets/GameArtIcon';
import GameIcon from '../assets/GameIcon';
import { CustomerCritterSprite, PetSprite } from '../assets/IsometricSprites';
import CozyModal from '../ui/CozyModal';
import CozyStationLayout from './CozyStationLayout';

const ALCHEMY_TABS = [
  { id: 'all', label: 'All Reagents', icon: LayoutGrid },
  { id: 'crops', label: 'Flora & Herbs', icon: Sprout },
  { id: 'pantry', label: 'Pantry & Beans', icon: Package },
  { id: 'runes', label: 'Arcane Runes', icon: Sparkles },
];

export default function AlchemyCraftStage({
  mode, // 'cauldron' | 'runes'
  slotCount,
  minRequired,
  slotLabel,
  title,
  badgeIcon,
  actionLabel,
  renderVessel,
  edgeArrow,
}) {
  const { state, synthesizeApothecary, inscribeRune, clearApothecaryResult } = useGame();
  const [slots, setSlots] = useState(() => Array(slotCount).fill(null));

  const slottedItems = slots.filter(Boolean);
  const counts = slottedItems.reduce((acc, id) => {
    acc[id] = (acc[id] || 0) + 1;
    return acc;
  }, {});

  const materials = useMemo(
    () =>
      [
        ...(state.inventory?.ingredients || []).map((item) => ({
          ...item,
          drawerCategory: item.fantasyType === 'botanica' || item.harvested ? 'crops' : 'pantry',
          categoryLabel: item.fantasyCategory || (item.harvested ? 'Flora' : 'Pantry'),
        })),
        ...(state.inventory?.runes || []).map((item) => ({
          ...item,
          drawerCategory: 'runes',
          categoryLabel: 'Arcane Rune',
        })),
      ].filter((item) => (item.qty || 0) > 0),
    [state.inventory?.ingredients, state.inventory?.runes]
  );

  const addItem = (itemId) => {
    const item = materials.find((entry) => entry.id === itemId);
    if (!item || (counts[itemId] || 0) >= item.qty) return;
    const openIndex = slots.findIndex((slot) => slot === null);
    if (openIndex < 0) return;
    setSlots((current) => current.map((slot, idx) => (idx === openIndex ? itemId : slot)));
  };

  const removeItem = (index) => {
    setSlots((current) => current.map((slot, slotIdx) => (slotIdx === index ? null : slot)));
  };

  const sortedInput = sortItemIds(slottedItems);
  const brewMatch =
    mode === 'cauldron'
      ? COOK_RECIPES.find(
          (r) => r.fantasyType === 'cauldron_brews' && sortItemIds(r.ingredients) === sortedInput
        )
      : null;
  const formulaMatch =
    mode === 'cauldron'
      ? CAULDRON_FORMULAS.find((f) => sortItemIds(f.inputs) === sortedInput)
      : RUNE_ALTAR_FORMULAS.find((f) => sortItemIds(f.inputs) === sortedInput);

  const brewKnown = Boolean(brewMatch && state.firstDiscoveries?.[brewMatch.id]);
  const formulaKnown = Boolean(
    formulaMatch &&
      (state.firstDiscoveries?.[formulaMatch.id] ||
        state.firstDiscoveries?.[formulaMatch.output?.id])
  );

  const outcomePreview =
    slottedItems.length >= 2
      ? brewKnown
        ? {
            known: true,
            name: brewMatch.name,
            artType: 'recipe',
            artId: brewMatch.id,
            caption: 'Ready to Brew!',
          }
        : formulaKnown
          ? {
              known: true,
              name: formulaMatch.output.name,
              artType: formulaMatch.output.type === 'rune' ? 'rune' : 'ingredient',
              artId: formulaMatch.output.id,
              caption: mode === 'runes' ? 'Ready to Inscribe!' : 'Ready to Craft!',
            }
          : { known: false }
      : null;

  const slotLabels = useMemo(
    () => Array.from({ length: slotCount }, (_, idx) => `${slotLabel} ${idx + 1}`),
    [slotCount, slotLabel]
  );

  const result = state.lastApothecaryResult;
  const isNoDiscovery = result?.type === 'no_discovery';

  return (
    <CozyStationLayout
      theme={mode}
      title={title}
      badgeIcon={badgeIcon}
      badgeToneClass="text-lilac"
      drawerTitle="Reagents & Flora"
      slotCount={slotCount}
      minRequired={minRequired}
      slots={slots}
      slotLabels={slotLabels}
      materials={materials}
      categoryTabs={ALCHEMY_TABS}
      onAddMaterial={addItem}
      onRemoveSlot={removeItem}
      onClearSlots={() => setSlots(Array(slotCount).fill(null))}
      onCraft={() => {
        if (mode === 'runes') inscribeRune(slottedItems);
        else synthesizeApothecary(slottedItems);
        setSlots(Array(slotCount).fill(null));
      }}
      actionLabel={actionLabel}
      outcomePreview={outcomePreview}
      renderVessel={renderVessel}
      edgeArrow={edgeArrow}
    >
      {/* Discovery / Craft Result Modal */}
      <CozyModal
        open={Boolean(result)}
        onClose={clearApothecaryResult}
        size="sm"
        pattern
        bodyClassName="pt-2 text-center"
      >
        {result && (
          <div className="flex flex-col items-center">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold ${
                result.isNewDiscovery
                  ? 'bg-honey text-espresso'
                  : isNoDiscovery
                    ? 'bg-slot text-taupe'
                    : 'bg-lilac-soft text-espresso'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {result.isNewDiscovery
                  ? 'First Discovery Bonus!'
                  : isNoDiscovery
                    ? 'No Match'
                    : 'Craft Complete!'}
              </span>
            </div>

            {!isNoDiscovery && (
              <div className="mt-3 flex items-center justify-center gap-1 text-honey-ring">
                {Array.from({ length: result.stars || 4 }).map((_, idx) => (
                  <Star key={idx} className="h-5 w-5 fill-honey stroke-amber-ink" />
                ))}
              </div>
            )}

            <div className="mt-4 flex items-center justify-center gap-4">
              {!isNoDiscovery && (
                <div className="pointer-events-none hidden sm:block">
                  <PetSprite petId="cinnamon_bun" />
                </div>
              )}

              <div
                className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-full text-5xl ${
                  isNoDiscovery
                    ? 'bg-slot text-taupe'
                    : 'bg-cream-light ring-2 ring-lilac'
                }`}
              >
                {isNoDiscovery ? (
                  <span className="font-display text-3xl font-bold text-taupe">?</span>
                ) : result.artType === 'effect' ? (
                  <GameIcon name="effect-sparkle" className="h-14 w-14" />
                ) : (
                  <GameArtIcon type={result.artType} id={result.artId} className="h-16 w-16" />
                )}
              </div>

              {!isNoDiscovery && (
                <div className="pointer-events-none hidden sm:block">
                  <CustomerCritterSprite critterId="owl" />
                </div>
              )}
            </div>

            {!isNoDiscovery && (
              <span className="mt-3 inline-block rounded-full bg-lilac-soft px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-espresso">
                {result.badge}
              </span>
            )}

            <h2 className="mt-3 font-display text-2xl font-bold text-espresso">
              {result.name}
            </h2>
            <p className="cozy-ruled mt-2 w-full pb-3 text-xs font-bold text-taupe">
              {result.message}
            </p>

            <button
              type="button"
              onClick={clearApothecaryResult}
              className={`cozy-pill mt-5 px-7 py-2.5 font-display text-sm ${
                result.isNewDiscovery
                  ? 'cozy-pill-honey'
                  : isNoDiscovery
                    ? 'cozy-pill-soft'
                    : 'cozy-pill-dark'
              }`}
            >
              {isNoDiscovery ? 'Try Again' : 'Claim & Continue'}
            </button>
          </div>
        )}
      </CozyModal>
    </CozyStationLayout>
  );
}
