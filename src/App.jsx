import { useEffect, useState } from 'react';
import { GameProvider, getLegacyGameState, mergeServerGardenData, migrateSavedState } from './context/GameContext';
import { useGame } from './context/useGame';
import ProfileCard from './components/hud/ProfileCard';
import TopRightBar from './components/hud/TopRightBar';
import TasksDrawer from './components/hud/TasksDrawer';
import BottomLeft from './components/hud/BottomLeft';
import ModeBar from './components/hud/ModeBar';
import CafeViewport from './components/cafe/CafeViewport';
import CustomizeDrawer from './components/cafe/CustomizeDrawer';
import ForageView from './components/stations/ForageView';
import BakeView from './components/stations/BakeView';
import CookView from './components/stations/CookView';
import CauldronView from './components/stations/CauldronView';
import RuneAltarView from './components/stations/RuneAltarView';
import StaffModal from './components/hud/StaffModal';
import MarketModal from './components/hud/MarketModal';
import AuthScreen from './components/auth/AuthScreen';
import { api } from './services/api';
import { createInitialGameState } from './data/seedData';
import DevCheatPanel from './components/dev/DevCheatPanel';
import GameIcon from './components/assets/GameIcon';

function ChefsWhimBanner() {
  const { state } = useGame();
  const whim = state.chefsWhim;
  if (!whim) return null;

  const findRecipe = (id) => state.recipes.find((r) => r.id === id);
  const picks = [
    { key: 'patisserie', label: 'Patisserie', recipe: findRecipe(whim.patisserieId), done: whim.served?.patisserie },
    { key: 'hearthcraft', label: 'Hearthcraft', recipe: findRecipe(whim.hearthcraftId), done: whim.served?.hearthcraft },
    { key: 'cauldron', label: 'Brew', recipe: findRecipe(whim.cauldronBrewId), done: whim.served?.cauldron },
  ].filter((p) => p.recipe);

  if (picks.length === 0) return null;

  return (
    <div className="pointer-events-auto absolute left-1/2 top-4 hidden -translate-x-1/2 items-center gap-2 rounded-full border-2 border-b-4 border-amber-900 bg-[#FFFBEB]/95 px-3 py-1 text-[11px] font-bold text-[#4A3525] shadow-md xl:inline-flex">
      <span className="font-display font-extrabold text-[#C86D51]">✨ Chef&apos;s Whim:</span>
      {picks.map((pick) => (
        <span
          key={pick.key}
          title={`${pick.label}: ${pick.recipe.name}`}
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
            pick.done ? 'bg-emerald-100 text-[#4F6D4E] line-through' : 'bg-[#F3EAD8] text-[#4A3525]'
          }`}
        >
          <span>{pick.recipe.emoji}</span>
          <span className="max-w-[95px] truncate">{pick.recipe.name}</span>
          {pick.done && <span>✔</span>}
        </span>
      ))}
      {whim.bonusClaimed && (
        <span className="rounded-full bg-[#7C3AED] px-2 py-0.5 text-[10px] font-extrabold text-white">
          +25 Rep!
        </span>
      )}
    </div>
  );
}

function MasterGameShell({ onLogout }) {
  const { state, toast, toggleCustomize } = useGame();
  const [utilityModal, setUtilityModal] = useState(null); // 'market' | 'staff' | null

  const isCafeMode = state.activeMode === 'Cafe';
  const isCustomizing = isCafeMode && state.customizeOpen;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#FEF3C7] text-[#4A3525]">
      {/* Main Viewport Layer */}
      <main className="h-full w-full overflow-hidden">
        {state.activeMode === 'Cafe' && <CafeViewport />}
        {state.activeMode === 'Garden' && <ForageView />}
        {state.activeMode === 'Bake' &&
          (state.kitchenSubView === 'cook' ? <CookView /> : <BakeView />)}
        {state.activeMode === 'Cauldron' &&
          (state.alchemySubView === 'runes' ? <RuneAltarView /> : <CauldronView />)}
      </main>

      {/* Persistent Master HUD Shell */}
      <div className="pointer-events-none fixed inset-0 z-30">
        {import.meta.env.DEV && <DevCheatPanel />}

        {/* Top-Left: Profile Card */}
        {!isCustomizing && (
          <div className="absolute left-4 top-4">
            <ProfileCard />
          </div>
        )}

        {/* Top-Center: Daily Chef's Whim Cozy Trio */}
        {!isCustomizing && isCafeMode && <ChefsWhimBanner />}

        {/* Top-Right: Mail and Settings remain available while customizing */}
        <div className="absolute right-4 top-4">
          <TopRightBar
            onOpenMarket={() => setUtilityModal('market')}
            onOpenStaff={() => setUtilityModal('staff')}
            onLogout={onLogout}
            customizationMode={isCustomizing}
          />
        </div>

        {/* Middle-Left: Tasks Drawer */}
        {!isCustomizing && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2">
            <TasksDrawer />
          </div>
        )}

        {/* Bottom-Left: Stacked Index & Inventory */}
        {!isCustomizing && (
          <div className="absolute bottom-4 left-4">
            <BottomLeft />
          </div>
        )}

        {/* Bottom-Center: Mode Switcher */}
        {!isCustomizing && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
            <ModeBar />
          </div>
        )}

        {/* Bottom-Right: Customize Button — ONLY visible in Café Mode */}
        {isCafeMode && !isCustomizing && (
          <div className="pointer-events-auto absolute bottom-4 right-4">
            <button
              type="button"
              onClick={() => toggleCustomize()}
              className={`flex cursor-pointer items-center gap-2 rounded-3xl border-2 border-b-4 border-[#4A3525] px-5 py-3 text-sm font-extrabold text-white shadow-xl transition hover:-translate-y-0.5 ${
                state.customizeOpen
                  ? 'bg-[#4F6D4E] ring-4 ring-emerald-300/60'
                  : 'bg-[#8EA276] hover:bg-[#4F6D4E]'
              }`}
            >
              <GameIcon name="customize" className="h-5 w-5" />
              <span className="font-display">Customize</span>
            </button>
          </div>
        )}

        {/* Customize Drawer */}
        {isCustomizing && <CustomizeDrawer />}

        {/* Market & Staff Modals */}
        {!isCustomizing && utilityModal === 'market' && (
          <MarketModal onClose={() => setUtilityModal(null)} />
        )}
        {!isCustomizing && utilityModal === 'staff' && (
          <StaffModal onClose={() => setUtilityModal(null)} />
        )}

        {/* Floating Feedback Toast */}
        {toast && (
          <div className="pointer-events-none absolute bottom-20 left-1/2 z-50 -translate-x-1/2">
            <div
              className={`rounded-full border-2 border-b-4 border-[#4A3525] px-4 py-2 text-xs font-extrabold shadow-xl ${
                toast.tone === 'rose'
                  ? 'bg-[#F43F5E] text-white'
                  : toast.tone === 'emerald'
                    ? 'bg-[#4F6D4E] text-white'
                    : toast.tone === 'violet'
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-[#FDE68A] text-[#4A3525]'
              }`}
            >
              {toast.message}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [authState, setAuthState] = useState('checking');
  const [initialGameState, setInitialGameState] = useState(null);

  const checkSession = async () => {
    setAuthState('checking');
    try {
      await api.get('/auth/me.php');
      const response = await api.get('/state/load_game.php');
      if (response.game?.stateSnapshot) {
        const migrated = migrateSavedState(response.game.stateSnapshot);
        const serverGarden = mergeServerGardenData(response.game.garden);
        const serverStains = Array.isArray(response.game.stains) && response.game.stains.length > 0
          ? response.game.stains.map((s) => ({
              id: s.stain_key,
              row: Number(s.row_idx),
              col: Number(s.col_idx),
              stainVariant: Number(s.stain_variant ?? 0),
            }))
          : migrated.sparkles;
        setInitialGameState({
          ...migrated,
          ...(serverGarden
            ? {
                ...serverGarden,
                gardenTiles:
                  Object.keys(serverGarden.gardenTiles).length > 0
                    ? serverGarden.gardenTiles
                    : migrated.gardenTiles,
              }
            : {}),
          entrancePos:
            response.game.entrancePos !== undefined
              ? response.game.entrancePos
              : migrated.entrancePos,
          exitPos:
            response.game.exitPos !== undefined
              ? response.game.exitPos
              : migrated.exitPos,
          sparkles: serverStains,
        });
      } else if (response.game) {
        const legacyState = getLegacyGameState();
        const starter = legacyState || createInitialGameState();
        const tiles = starter.grid.map((row) => row.map((cell) => ({ ...cell })));
        for (const tile of response.game.tiles || []) {
          const row = Number(tile.row_index);
          const col = Number(tile.col_index);
          if (tiles[row]?.[col]) {
            tiles[row][col] = {
              ...tiles[row][col],
              floorSwatch: tile.floor_swatch || tiles[row][col].floorSwatch,
              objectType: tile.object_type || null,
              facing: tile.facing || 'S',
            };
          }
        }
        const stock = { ...(starter.cafeStock || {}) };
        for (const entry of response.game.shelfStock || []) {
          const recipe = starter.recipes.find((item) => item.id === entry.recipe_id);
          if (recipe) stock[entry.recipe_id] = Number(entry.quantity) || 0;
        }
        const inventory = structuredClone(starter.inventory);
        for (const entry of response.game.inventoryItems || []) {
          const item = inventory.ingredients.find((candidate) => candidate.id === entry.item_id);
          if (item) {
            item.qty = Number(entry.quantity) || 0;
            item.storage = entry.storage_type === 'refrigerator' ? 'fridge' : entry.storage_type || 'satchel';
            item.requiresCold = Boolean(entry.requires_cold);
            item.freshness = Number(entry.freshness ?? 100);
            item.expiresAt = entry.expires_at ? new Date(entry.expires_at).getTime() : null;
          }
        }
        const staffRoster = starter.staffRoster.map((member) => {
          const saved = (response.game.staff || []).find((entry) => entry.staff_id === member.id.replace('staff_', '') || entry.staff_id === member.id);
          if (!saved) return member;
          const level = Math.min(30, Math.max(1, Number(saved.level) || 1));
          return {
            ...member,
            level,
            hired: Boolean(Number(saved.hired)),
            status: saved.status || member.status,
            stamina: Number(saved.stamina) || 100,
            maxStamina: Number(saved.max_stamina) || 100,
          };
        });
        const applianceGroups = new Map();
        for (const row of response.game.appliances || []) {
          const key = `${row.row_index},${row.col_index}`;
          if (!applianceGroups.has(key)) {
            applianceGroups.set(key, {
              level: Number(row.level) || 1,
              slots: Array.from({ length: Math.max(2, Number(row.level) + 1) }, () => ({
                recipeId: null,
                startedAt: null,
                completesAt: null,
              })),
            });
          }
          if (row.slot_index !== null && row.slot_index !== undefined) {
            const slots = applianceGroups.get(key).slots;
            const slotIndex = Number(row.slot_index);
            while (slots.length <= slotIndex) {
              slots.push({ recipeId: null, startedAt: null, completesAt: null });
            }
            slots[slotIndex] = {
              recipeId: row.recipe_id || null,
              startedAt: row.started_at ? new Date(`${row.started_at.replace(' ', 'T')}Z`).getTime() : null,
              completesAt: row.completes_at ? new Date(`${row.completes_at.replace(' ', 'T')}Z`).getTime() : null,
            };
          }
        }
        for (const [key, applianceState] of applianceGroups) {
          const [row, col] = key.split(',').map(Number);
          if (tiles[row]?.[col]) {
            tiles[row][col] = {
              ...tiles[row][col],
              objectType: (response.game.appliances || []).find(
                (item) => Number(item.row_index) === row && Number(item.col_index) === col
              )?.appliance_type || tiles[row][col].objectType,
              applianceState,
            };
          }
        }
        setInitialGameState({
          ...starter,
          grid: tiles,
          wallSwatch: response.game.wallSwatch || starter.wallSwatch,
          inventory,
          cafeStock: stock,
          staffRoster,
          player: {
            ...starter.player,
            name: response.game.profile.display_name || starter.player.name,
            level: legacyState?.player.level ?? (Number(response.game.profile.level) || 1),
            xp: legacyState?.player.xp ?? (Number(response.game.profile.xp) || 0),
            xpToNext: Number(response.game.profile.xp_to_next) || 100,
            gold: legacyState?.player.gold ?? (Number(response.game.profile.gold) || 0),
            reputation: legacyState?.player.reputation ?? (Number(response.game.profile.reputation) || 0),
          },
        });
      } else {
        setInitialGameState(response.state || null);
      }
      setAuthState('authenticated');
    } catch (error) {
      setAuthState('unauthenticated');
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  if (authState === 'checking') {
    return <main className="flex h-screen w-screen items-center justify-center bg-[#F3EAD8] text-sm font-extrabold text-[#4A3525]">Opening Pocket Pantry...</main>;
  }
  if (authState === 'unauthenticated') {
    return <AuthScreen onAuthenticated={checkSession} />;
  }
  return (
    <GameProvider initialState={initialGameState}>
      <MasterGameShell onLogout={() => setAuthState('unauthenticated')} />
    </GameProvider>
  );
}
