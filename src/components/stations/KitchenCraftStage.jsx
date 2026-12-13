import { useEffect, useMemo, useState } from 'react';
import { Flame, LayoutGrid, Package, Sparkles, Sprout, Star } from 'lucide-react';
import { COOK_RECIPES, sortItemIds } from '../../data/recipes';
import { useGame } from '../../context/useGame';
import { useTutorial } from '../../context/useTutorial';
import GameArtIcon from '../assets/GameArtIcon';
import { CustomerCritterSprite, PetSprite } from '../assets/IsometricSprites';
import CozyModal from '../ui/CozyModal';
import CozyStationLayout from './CozyStationLayout';

const EMPTY_SLOTS = [null, null, null, null];
const SLOT_LABELS = ['Core 1', 'Core 2', 'Extra 3', 'Extra 4'];

const KITCHEN_TABS = [
  { id: 'all', label: 'All Goods', icon: LayoutGrid },
  { id: 'crops', label: 'Crops & Herbs', icon: Sprout },
  { id: 'pantry', label: 'Pantry Staples', icon: Package },
  { id: 'spices', label: 'Spices & Rare', icon: Flame },
];

function classifyKitchenItem(item) {
  if (item.fantasyType === 'botanica' || item.harvested) return 'crops';
  const cat = (item.fantasyCategory || '').toLowerCase();
  if (cat.includes('spice') || cat.includes('sweet') || cat.includes('essence')) return 'spices';
  return 'pantry';
}

export default function KitchenCraftStage({
  stationWing,
  title,
  badgeIcon,
  badgeToneClass,
  renderVessel,
  edgeArrow,
  leftPetId,
  rightCritterId,
}) {
  const { state, experimentCook, clearCookResult } = useGame();
  const { isActive: tutorialActive, currentStep: tutorialStep, setDynamicTarget, notifyAction } = useTutorial();
  const [slots, setSlots] = useState(EMPTY_SLOTS);

  // During tutorial Step 8 (bake_craft), highlight the Pantry drawer first so the player
  // can freely pick ingredients, then spotlight the Bake button once ready to bake.
  const hasReadyBakeMatch = useMemo(() => {
    const slotted = slots.filter(Boolean);
    if (slotted.length < 2) return false;
    const key = sortItemIds(slotted);
    return COOK_RECIPES.some(
      (r) => r.stationWing === 'bake' && sortItemIds(r.ingredients) === key
    );
  }, [slots]);

  useEffect(() => {
    if (!tutorialActive || tutorialStep?.id !== 'bake_craft' || stationWing !== 'bake') return undefined;

    if (hasReadyBakeMatch) {
      setDynamicTarget({
        target: 'station-bake-action',
        actionHint: 'Ingredients ready! Click Bake to craft your pastry',
      });
    } else {
      setDynamicTarget({
        target: 'station-bake-drawer',
        actionHint: 'Pick Cloud-Wheat + Dewdrop Butter (+ Honeyberry) from the drawer',
      });
    }
    return undefined;
  }, [tutorialActive, tutorialStep?.id, stationWing, hasReadyBakeMatch, setDynamicTarget]);

  const slottedItems = slots.filter(Boolean);
  const counts = slottedItems.reduce((result, id) => {
    result[id] = (result[id] || 0) + 1;
    return result;
  }, {});

  const materials = useMemo(
    () =>
      (state.inventory?.ingredients || [])
        .filter((item) => (item.qty || 0) > 0)
        .map((item) => ({
          ...item,
          drawerCategory: classifyKitchenItem(item),
          categoryLabel: item.fantasyCategory || item.category || 'Pantry',
        })),
    [state.inventory?.ingredients]
  );

  const addItem = (itemId) => {
    const item = materials.find((entry) => entry.id === itemId);
    if (!item || (counts[itemId] || 0) >= item.qty) return;
    const openIndex = slots.findIndex((slot) => slot === null);
    if (openIndex < 0) return;
    setSlots((current) => current.map((slot, index) => (index === openIndex ? itemId : slot)));
  };

  const removeItem = (index) => {
    setSlots((current) => current.map((slot, slotIndex) => (slotIndex === index ? null : slot)));
  };

  const wingRecipes = COOK_RECIPES.filter((r) => r.stationWing === stationWing);
  const matchingRecipe = wingRecipes.find(
    (r) => sortItemIds(r.ingredients) === sortItemIds(slottedItems)
  );
  const isKnownMatch = Boolean(matchingRecipe && state.firstDiscoveries?.[matchingRecipe.id]);

  const actionVerb = stationWing === 'bake' ? 'Bake' : 'Cook';
  const outcomePreview =
    slottedItems.length >= 2
      ? isKnownMatch
        ? {
            known: true,
            name: matchingRecipe.name,
            artType: 'recipe',
            artId: matchingRecipe.id,
            caption: `Ready to ${actionVerb}!`,
          }
        : { known: false }
      : null;

  const result = state.lastCookResult;
  const resultRecipe = result?.recipeId
    ? COOK_RECIPES.find((r) => r.id === result.recipeId)
    : null;
  const isNoDiscovery = result?.type === 'no_discovery';

  const handleCloseResult = () => {
    const succeeded = Boolean(result && result.type !== 'no_discovery');
    clearCookResult();
    if (succeeded && stationWing === 'bake') {
      notifyAction('bake:craft');
    }
  };

  return (
    <CozyStationLayout
      theme={stationWing}
      title={title}
      badgeIcon={badgeIcon}
      badgeToneClass={badgeToneClass}
      drawerTitle="Pantry & Crops"
      slotCount={4}
      minRequired={2}
      slots={slots}
      slotLabels={SLOT_LABELS}
      materials={materials}
      categoryTabs={KITCHEN_TABS}
      onAddMaterial={addItem}
      onRemoveSlot={removeItem}
      onClearSlots={() => setSlots(EMPTY_SLOTS)}
      onCraft={() => {
        experimentCook(slottedItems, stationWing);
        setSlots(EMPTY_SLOTS);
      }}
      actionLabel={actionVerb}
      outcomePreview={outcomePreview}
      renderVessel={renderVessel}
      edgeArrow={edgeArrow}
    >
      {/* Discovery / Craft Result Modal */}
      <CozyModal
        open={Boolean(result)}
        onClose={handleCloseResult}
        size="sm"
        pattern
        bodyClassName="pt-2 text-center"
      >
        {result && (
          <div className="flex flex-col items-center">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold ${
                result.type === 'discovery'
                  ? 'bg-honey text-espresso'
                  : result.type === 'sample'
                    ? 'bg-sage-soft text-sage-deep'
                    : 'bg-slot text-taupe'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {result.type === 'discovery'
                  ? 'First Discovery Bonus!'
                  : result.type === 'sample'
                    ? 'Fresh Batch Ready!'
                    : 'No Match'}
              </span>
            </div>

            {!isNoDiscovery && (
              <div className="mt-3 flex items-center justify-center gap-1 text-honey-ring">
                {Array.from({
                  length: result.type === 'discovery' ? 5 : 4,
                }).map((_, idx) => (
                  <Star key={idx} className="h-5 w-5 fill-honey stroke-amber-ink" />
                ))}
              </div>
            )}

            <div className="mt-4 flex items-center justify-center gap-4">
              {!isNoDiscovery && (
                <div className="pointer-events-none hidden sm:block">
                  <PetSprite petId={leftPetId} />
                </div>
              )}

              <div
                className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-full text-5xl ${
                  isNoDiscovery ? 'bg-slot text-taupe' : 'cozy-ring bg-cream-light'
                }`}
              >
                {resultRecipe ? (
                  <GameArtIcon type="recipe" id={resultRecipe.id} className="h-16 w-16" />
                ) : (
                  <span className="font-display text-3xl font-bold text-taupe">?</span>
                )}
              </div>

              {!isNoDiscovery && (
                <div className="pointer-events-none hidden sm:block">
                  <CustomerCritterSprite critterId={rightCritterId} />
                </div>
              )}
            </div>

            <h2 className="mt-4 font-display text-2xl font-bold text-espresso">
              {resultRecipe?.name || 'No Discovery'}
            </h2>
            <p className="cozy-ruled mt-2 w-full pb-3 text-xs font-bold text-taupe">
              {result.message}
            </p>

            <button
              type="button"
              onClick={handleCloseResult}
              className={`cozy-pill mt-5 px-7 py-2.5 font-display text-sm ${
                result.type === 'discovery'
                  ? 'cozy-pill-honey'
                  : isNoDiscovery
                    ? 'cozy-pill-soft'
                    : 'cozy-pill-sage'
              }`}
            >
              {isNoDiscovery ? 'Try Again' : 'Collect & Continue'}
            </button>
          </div>
        )}
      </CozyModal>
    </CozyStationLayout>
  );
}
