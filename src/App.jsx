import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { GameProvider, clearLegacyGameState, mergeServerGardenData, migrateSavedState } from './context/GameContext';
import { useGame } from './context/useGame';
import ProfileCard from './components/hud/ProfileCard';
import TopRightBar from './components/hud/TopRightBar';
import TasksWidget from './components/hud/TasksWidget';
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
import CritterDialogueBox from './components/ui/CritterDialogueBox';
import { TutorialProvider } from './context/TutorialContext';
import { useTutorial } from './context/useTutorial';
import TutorialOverlay from './components/tutorial/TutorialOverlay';

const MODE_SHORTCUTS = {
  '1': 'Garden',
  '2': 'Bake',
  '3': 'Cafe',
  '4': 'Cauldron',
};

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
    <div className="cozy-float pointer-events-auto absolute left-1/2 top-4 hidden -translate-x-1/2 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold xl:inline-flex">
      <span className="flex items-center gap-1 font-display font-bold text-amber-ink">
        <Sparkles className="h-3.5 w-3.5" />
        Chef&apos;s Whim
      </span>
      {picks.map((pick) => (
        <span
          key={pick.key}
          title={`${pick.label}: ${pick.recipe.name}`}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
            pick.done ? 'bg-sage-soft text-sage-deep line-through' : 'bg-slot text-ink-soft'
          }`}
        >
          <span>{pick.recipe.emoji}</span>
          <span className="max-w-[96px] truncate">{pick.recipe.name}</span>
          {pick.done && <span>✔</span>}
        </span>
      ))}
      {whim.bonusClaimed && (
        <span className="rounded-full bg-honey px-2.5 py-0.5 text-[10px] font-black text-espresso">
          +25 Rep!
        </span>
      )}
    </div>
  );
}

function MasterGameShell({ onLogout, isAdmin = false }) {
  const {
    state,
    toast,
    activeDialogue,
    closeDialogue,
    toggleCustomize,
    setActiveMode,
  } = useGame();
  const { notifyAction } = useTutorial();
  const [utilityModal, setUtilityModal] = useState(null); // 'market' | 'staff' | null
  const [selectedCafeTile, setSelectedCafeTile] = useState(null);

  const isCafeMode = state.activeMode === 'Cafe';
  const isCustomizing = isCafeMode && state.customizeOpen;

  // Notify tutorial when the player switches modes, sub-views, or opens Customize
  useEffect(() => {
    notifyAction(`mode:${state.activeMode}`);
  }, [state.activeMode, notifyAction]);

  useEffect(() => {
    if (state.activeMode === 'Bake' && state.kitchenSubView === 'cook') {
      notifyAction('kitchen:cook');
    }
  }, [state.activeMode, state.kitchenSubView, notifyAction]);

  useEffect(() => {
    if (state.activeMode === 'Cauldron' && state.alchemySubView === 'runes') {
      notifyAction('alchemy:runes');
    }
  }, [state.activeMode, state.alchemySubView, notifyAction]);

  useEffect(() => {
    if (isCustomizing) {
      notifyAction('cafe:customize_opened');
    }
  }, [isCustomizing, notifyAction]);

  // Number-key mode switching (1-4) when not typing in an input or customizing
  useEffect(() => {
    const onKeyDown = (event) => {
      if (isCustomizing || utilityModal || activeDialogue) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const targetMode = MODE_SHORTCUTS[event.key];
      if (targetMode) {
        setActiveMode(targetMode);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCustomizing, utilityModal, activeDialogue, setActiveMode]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-cream text-espresso">
      {/* Main Viewport Layer */}
      <main className="h-full w-full overflow-hidden">
        {state.activeMode === 'Cafe' && (
          <CafeViewport selectedTile={selectedCafeTile} setSelectedTile={setSelectedCafeTile} />
        )}
        {state.activeMode === 'Garden' && <ForageView />}
        {state.activeMode === 'Bake' &&
          (state.kitchenSubView === 'cook' ? <CookView /> : <BakeView />)}
        {state.activeMode === 'Cauldron' &&
          (state.alchemySubView === 'runes' ? <RuneAltarView /> : <CauldronView />)}
      </main>

      {/* Persistent Master HUD Shell */}
      <div className="pointer-events-none fixed inset-0 z-30">
        {isAdmin && <DevCheatPanel />}

        {/* Top-Left: Profile Card */}
        {!isCustomizing && (
          <div className="absolute left-4 top-4">
            <ProfileCard />
          </div>
        )}

        {/* Top-Center: Daily Chef's Whim Cozy Trio */}
        {!isCustomizing && isCafeMode && <ChefsWhimBanner />}

        {/* Top Bar: top-right normally, slides to top-left while right-hand Customize drawer is open */}
        <div className={`absolute top-4 ${isCustomizing ? 'left-4' : 'right-4'}`}>
          <TopRightBar
            onOpenMarket={() => setUtilityModal('market')}
            onOpenStaff={() => setUtilityModal('staff')}
            onLogout={onLogout}
            customizationMode={isCustomizing}
          />
        </div>

        {/* Middle-Left: Minimalist Floating Memo / Tasks Tracker */}
        {!isCustomizing && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2">
            <TasksWidget />
          </div>
        )}

        {/* Bottom-Left: Stacked Index & Pantry Drawer Trigger */}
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

        {/* Bottom-Right: Customize Pill Button — ONLY visible in Café Mode */}
        {isCafeMode && !isCustomizing && (
          <div className="pointer-events-auto absolute bottom-4 right-4">
            <button
              type="button"
              data-tutorial="hud-customize"
              onClick={() => toggleCustomize()}
              className="cozy-pill cozy-pill-dark h-12 px-5 shadow-[0_10px_24px_-12px_rgb(62_49_38/0.6)]"
            >
              <GameIcon name="hud-customize" className="h-5 w-5 brightness-200" />
              <span className="font-display text-sm">Customize</span>
            </button>
          </div>
        )}

        {/* Right-Hand Scalloped Customize Drawer */}
        {isCustomizing && (
          <CustomizeDrawer onItemSelected={() => setSelectedCafeTile(null)} />
        )}

        {/* Market & Staff Modals */}
        {!isCustomizing && utilityModal === 'market' && (
          <MarketModal onClose={() => setUtilityModal(null)} />
        )}
        {!isCustomizing && utilityModal === 'staff' && (
          <StaffModal onClose={() => setUtilityModal(null)} />
        )}

        {/* Rounded Critter Dialogue Card */}
        {activeDialogue && (
          <CritterDialogueBox
            key={activeDialogue.id}
            speaker={activeDialogue.speaker}
            portrait={activeDialogue.portrait}
            lines={activeDialogue.lines}
            onFinish={closeDialogue}
          />
        )}

        {/* Floating Feedback Toast */}
        {toast && (
          <div
            key={toast.id}
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute bottom-20 left-1/2 z-50 -translate-x-1/2 animate-rise-in"
          >
            <div
              className={`rounded-full px-5 py-2.5 text-xs font-extrabold shadow-[0_10px_28px_-12px_rgb(62_49_38/0.55)] ${
                toast.tone === 'rose'
                  ? 'bg-coral text-white'
                  : toast.tone === 'emerald'
                    ? 'bg-sage-deep text-cream-light'
                    : toast.tone === 'violet'
                      ? 'bg-cocoa text-honey'
                      : 'bg-honey text-espresso'
              }`}
            >
              {toast.message}
            </div>
          </div>
        )}
        {/* Onboarding Tutorial Spotlight & Dialogue Overlay */}
        <TutorialOverlay />
      </div>
    </div>
  );
}

export default function App() {
  const [authState, setAuthState] = useState('checking');
  const [authUser, setAuthUser] = useState(null);
  const [initialGameState, setInitialGameState] = useState(null);
  const [initialTutorial, setInitialTutorial] = useState(null);

  const checkSession = async () => {
    setAuthState('checking');
    try {
      const meResponse = await api.get('/auth/me.php');
      setAuthUser(meResponse?.user || null);
      const response = await api.get('/state/load_game.php');
      const tutorialMeta = response?.game?.tutorial || {
        tutorial_completed:
          response?.tutorial_completed ?? meResponse?.user?.tutorial_completed ?? true,
        tutorial_skipped:
          response?.tutorial_skipped ?? meResponse?.user?.tutorial_skipped ?? false,
        tutorial_step:
          response?.tutorial_step ?? meResponse?.user?.tutorial_step ?? 'welcome_macro',
      };
      setInitialTutorial(tutorialMeta);
      if (response.game?.stateSnapshot) {
        const migrated = migrateSavedState(response.game.stateSnapshot);
        const serverGarden = mergeServerGardenData(response.game.garden);
        const serverStains = (Array.isArray(response.game.stains) && response.game.stains.length > 0
          ? response.game.stains.map((s) => ({
              id: s.stain_key,
              row: Number(s.row_idx),
              col: Number(s.col_idx),
              stainVariant: Number(s.stain_variant ?? 0),
            }))
          : migrated.sparkles).filter((stain) => !['sp_1', 'sp_2'].includes(stain.id));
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
        // Brand-new or snapshot-less server account: ALWAYS boot from a clean starter state
        // (never pull another account's localStorage state into a fresh café).
        const starter = createInitialGameState();
        const serverTiles = Array.isArray(response.game.tiles) ? response.game.tiles : [];
        const tiles =
          serverTiles.length > 0
            ? Array.from({ length: starter.grid.length }, (_, r) =>
                Array.from({ length: starter.grid[r].length }, (__, c) => ({
                  floorSwatch: 'honey_oak',
                  objectType: null,
                  facing: 'S',
                  applianceState: null,
                }))
              )
            : starter.grid.map((row) => row.map((cell) => ({ ...cell })));
        for (const tile of serverTiles) {
          const row = Number(tile.row_index);
          const col = Number(tile.col_index);
          if (tiles[row]?.[col]) {
            tiles[row][col] = {
              ...tiles[row][col],
              floorSwatch: tile.floor_swatch || 'honey_oak',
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
          if (entry.category === 'seed') {
            const seed = inventory.seeds.find((candidate) => candidate.id === entry.item_id);
            if (seed) seed.qty = Number(entry.quantity) || 0;
            continue;
          }
          const item = inventory.ingredients.find((candidate) => candidate.id === entry.item_id);
          if (item) {
            item.qty = Number(entry.quantity) || 0;
            item.storage =
              entry.storage_type === 'refrigerator'
                ? 'fridge'
                : entry.storage_type === 'pantry_crate'
                  ? 'pantry'
                  : entry.storage_type || 'satchel';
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
            level: Number(response.game.profile.level) || 1,
            xp: Number(response.game.profile.xp) || 0,
            xpToNext: Number(response.game.profile.xp_to_next) || 100,
            gold: Number(response.game.profile.gold) || 0,
            reputation: Number(response.game.profile.reputation) || 0,
          },
        });
      } else {
        setInitialGameState(response.state || null);
      }
      setAuthState('authenticated');
    } catch {
      setAuthUser(null);
      setAuthState('unauthenticated');
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const isAdmin = authUser?.role === 'admin';

  if (authState === 'checking') {
    return (
      <main className="bg-cozy-stars flex h-screen w-screen items-center justify-center">
        <div className="cozy-card flex items-center gap-3 px-6 py-4 font-display text-base font-bold text-espresso">
          <span className="h-3 w-3 animate-pulse rounded-full bg-honey" />
          <span>Opening Pocket Pantry…</span>
        </div>
      </main>
    );
  }
  if (authState === 'unauthenticated') {
    return <AuthScreen onAuthenticated={checkSession} />;
  }
  return (
    <GameProvider key={authUser?.id || 'guest'} initialState={initialGameState} isAdmin={isAdmin}>
      <TutorialProvider initialTutorial={initialTutorial}>
        <MasterGameShell
          isAdmin={isAdmin}
          onLogout={() => {
            clearLegacyGameState();
            setAuthUser(null);
            setInitialTutorial(null);
            setInitialGameState(null);
            setAuthState('unauthenticated');
          }}
        />
      </TutorialProvider>
    </GameProvider>
  );
}
