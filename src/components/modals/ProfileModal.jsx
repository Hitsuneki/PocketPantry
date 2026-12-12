import { Award, ChefHat, Compass, Sparkles, Sprout, Star, Users } from 'lucide-react';
import { useGame } from '../../context/useGame';
import { INGREDIENT_CATALOG } from '../../data/catalog';
import GameIcon from '../assets/GameIcon';
import CozyModal from '../ui/CozyModal';
import CozyGoldPill from '../ui/CozyGoldPill';

function getBakerRank(level) {
  if (level >= 15) return 'Grand Hearth Keeper';
  if (level >= 10) return 'Master Patissier';
  if (level >= 6) return 'Golden Whisk Artisan';
  if (level >= 3) return 'Rising Woodland Baker';
  return 'Apprentice Baker';
}

function StatLine({ label, value }) {
  return (
    <div className="cozy-ruled flex items-baseline justify-between gap-4 py-2.5 text-sm last:border-b-0">
      <span className="font-bold text-taupe">{label}</span>
      <span className="font-extrabold tabular-nums text-espresso">{value}</span>
    </div>
  );
}

export default function ProfileModal({ open, onClose, avatar }) {
  const { state, isAdmin, seating, bonuses, spatialBonuses, storageInfo } = useGame();
  const { player, stats = {} } = state;

  const xpToNext = Math.max(1, player.xpToNext || 100);
  const xpPct = Math.min(100, Math.round((player.xp / xpToNext) * 100));
  const xpRemaining = Math.max(0, xpToNext - player.xp);

  const totalRecipes = (state.recipes || []).length;
  const discoveredCount = isAdmin
    ? totalRecipes
    : (state.recipes || []).filter((r) => Boolean(state.firstDiscoveries?.[r.id])).length;
  const discoveryPct = totalRecipes > 0 ? Math.round((discoveredCount / totalRecipes) * 100) : 0;

  const allIngredients = Object.values(INGREDIENT_CATALOG);
  const discoveredIngredients = isAdmin
    ? allIngredients.length
    : allIngredients.filter((ing) => {
        const owned = (state.inventory?.ingredients || []).find((i) => i.id === ing.id)?.qty || 0;
        return Boolean(state.firstDiscoveries?.[ing.id]) || owned > 0;
      }).length;

  const hiredStaffCount = (state.staffRoster || []).filter((m) => m.hired).length;
  const rankTitle = player.title || getBakerRank(player.level);
  const { usage, capacities } = storageInfo;

  return (
    <CozyModal
      open={open}
      onClose={onClose}
      pattern
      size="lg"
      title="Baker Passport"
      icon={<Award className="h-5 w-5 text-espresso" strokeWidth={2.3} />}
      bodyClassName="px-6 pb-7 sm:px-9 sm:pb-9"
    >
      <div className="space-y-6 pt-1">
        {/* Hero Identity Card */}
        <section className="rounded-[28px] bg-cream-light p-6 sm:p-7">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="relative shrink-0">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-cream">
                {avatar}
              </div>
              <GameIcon name="profile-frame" className="pointer-events-none absolute inset-0 h-20 w-20" />
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-honey px-3 py-0.5 text-xs font-black text-espresso ring-2 ring-cream-light">
                Lv.{player.level}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-taupe">
                {rankTitle}
              </p>
              <h3 className="mt-0.5 truncate font-display text-2xl font-bold text-espresso sm:text-[28px]">
                {player.name}
              </h3>

              {/* Calm XP Bar */}
              <div className="mt-3.5 max-w-md">
                <div className="flex items-baseline justify-between text-xs font-extrabold">
                  <span className="text-ink-soft">
                    Level {player.level} Progress
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums text-taupe">
                    <GameIcon name="xp" className="h-3 w-3" />
                    {player.xp} / {xpToNext} XP
                  </span>
                </div>
                <div className="cozy-track mt-1.5 h-2.5">
                  <span style={{ width: `${xpPct}%` }} />
                </div>
                <p className="mt-1.5 text-[11px] font-bold text-taupe">
                  {xpRemaining} XP until Level {player.level + 1}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-row gap-2 sm:flex-col sm:items-end">
              <CozyGoldPill amount={player.gold} className="px-3.5 py-1.5 text-sm" />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3.5 py-1.5 text-xs font-extrabold text-espresso">
                <GameIcon name="reputation" className="h-4 w-4" />
                <span className="tabular-nums">{player.reputation}</span>
                <span className="text-taupe">Rep</span>
              </span>
            </div>
          </div>
        </section>

        {/* Three Calm Highlight Tiles */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[24px] bg-cream-light p-5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-taupe">
              <ChefHat className="h-4 w-4 text-amber-ink" />
              <span>Guests Served</span>
            </div>
            <p className="mt-2.5 font-display text-3xl font-bold tabular-nums text-espresso">
              {stats.dishesServed || 0}
            </p>
            <p className="mt-1 text-xs font-bold text-taupe">
              {stats.unitsSold || 0} treats sold at counter
            </p>
          </div>

          <div className="rounded-[24px] bg-cream-light p-5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-taupe">
              <Sparkles className="h-4 w-4 text-amber-ink" />
              <span>Discoveries</span>
            </div>
            <p className="mt-2.5 font-display text-3xl font-bold tabular-nums text-espresso">
              {discoveredCount}
              <span className="text-lg text-taupe">/{totalRecipes}</span>
            </p>
            <p className="mt-1 text-xs font-bold text-taupe">
              {discoveryPct}% of Grimoire discovered
            </p>
          </div>

          <div className="rounded-[24px] bg-cream-light p-5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-taupe">
              <Users className="h-4 w-4 text-sage-deep" />
              <span>Café Floor</span>
            </div>
            <p className="mt-2.5 font-display text-3xl font-bold tabular-nums text-espresso">
              {seating.activeSeats}
              <span className="ml-1.5 text-base font-bold text-taupe">seats</span>
            </p>
            <p className="mt-1 text-xs font-bold text-taupe">
              {hiredStaffCount} hired staff · {usage.totalUsed}/{capacities.total} pantry
            </p>
          </div>
        </section>

        {/* Airy Two-Column Activity Ledger */}
        <section className="grid grid-cols-1 gap-6 rounded-[28px] bg-cream-light p-6 sm:grid-cols-2 sm:gap-10 sm:p-7">
          <div>
            <h4 className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-taupe">
              <Star className="h-3.5 w-3.5 text-amber-ink" />
              <span>Kitchen &amp; Café</span>
            </h4>
            <StatLine label="Batches Started" value={stats.jobsStarted || 0} />
            <StatLine label="Dishes Stocked" value={stats.dishesStocked || 0} />
            <StatLine label="Appliances Upgraded" value={stats.appliancesUpgraded || 0} />
            <StatLine label="Floor Stains Tidied" value={stats.sparklesCleaned || 0} />
          </div>

          <div>
            <h4 className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-taupe">
              <Sprout className="h-3.5 w-3.5 text-sage-deep" />
              <span>Garden &amp; Alchemy</span>
            </h4>
            <StatLine label="Garden Harvests" value={stats.gardenHarvests || 0} />
            <StatLine label="Wild Forages" value={stats.wildForages || 0} />
            <StatLine label="Cauldron Syntheses" value={stats.syntheses || 0} />
            <StatLine
              label="Ingredients Found"
              value={`${discoveredIngredients}/${allIngredients.length}`}
            />
          </div>
        </section>

        {/* Quiet Active Auras Footer (only when bonuses are active) */}
        {(bonuses.equippedPet || spatialBonuses.themeHarmony.active) && (
          <div className="flex flex-wrap items-center gap-2.5 px-1 text-xs font-extrabold">
            <span className="inline-flex items-center gap-1.5 text-taupe">
              <Compass className="h-3.5 w-3.5" />
              Active Blessings:
            </span>
            {bonuses.equippedPet && (
              <span className="rounded-full bg-sage-soft px-3.5 py-1 text-sage-deep">
                {bonuses.equippedPet.name} · {bonuses.equippedPet.bonusLabel}
              </span>
            )}
            {spatialBonuses.themeHarmony.active && (
              <span className="rounded-full bg-honey-soft px-3.5 py-1 text-espresso">
                {spatialBonuses.themeHarmony.themeName} Harmony (+15% Rep)
              </span>
            )}
          </div>
        )}
      </div>
    </CozyModal>
  );
}
