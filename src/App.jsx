import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { GameProvider, clearLegacyGameState, migrateSavedState } from './context/GameContext';
import { useGame } from './context/useGame';
import ProfileCard from './components/hud/ProfileCard';
import TopRightBar from './components/hud/TopRightBar';
import TasksWidget from './components/hud/TasksWidget';
import BottomLeft from './components/hud/BottomLeft';
import ModeBar from './components/hud/ModeBar';
import CafeViewport from './components/cafe/CafeViewport';
import AuthScreen from './components/auth/AuthScreen';
import { getCurrentSessionUser, loadGameData } from './services/gameApi';
import { isSupabaseConfigured, supabase } from './services/supabaseClient';
import { disableGuestMode, enableGuestMode, isGuestFlagSet, loadGuestTutorial } from './services/guestMode';
import { createInitialGameState } from './data/seedData';
import GameIcon from './components/assets/GameIcon';
import CritterDialogueBox from './components/ui/CritterDialogueBox';
import { TutorialProvider } from './context/TutorialContext';
import { useTutorial } from './context/useTutorial';
import TutorialOverlay from './components/tutorial/TutorialOverlay';
import { playSfx } from './utils/soundFx';

// Lazy-load secondary views & modals to keep initial JS heap small on 2 GB RAM devices
const CustomizeDrawer = lazy(() => import('./components/cafe/CustomizeDrawer'));
const ForageView = lazy(() => import('./components/stations/ForageView'));
const WorkstationLayout = lazy(() => import('./components/workstations/WorkstationLayout'));
const StaffModal = lazy(() => import('./components/hud/StaffModal'));
const MarketModal = lazy(() => import('./components/hud/MarketModal'));
const DevCheatPanel = lazy(() => import('./components/dev/DevCheatPanel'));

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

function LevelUpCongrats({ notice, onClose }) {
  if (!notice) return null;
  const milestoneText = (notice.milestones || []).map((level) => `Lv.${level}`).join(' · ');

  return (
    <div className="pointer-events-auto fixed inset-0 z-[80] flex items-center justify-center bg-espresso/35 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="level-up-title"
        className="cozy-sheet relative w-full max-w-sm animate-pop-in overflow-hidden p-6 text-center shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close level-up congratulations"
          className="absolute right-3 top-3 rounded-full p-2 text-ink-soft transition hover:bg-slot"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-honey-soft text-amber-ink">
          <Sparkles className="h-8 w-8" />
        </div>
        <p className="text-[11px] font-black uppercase tracking-[0.18em] text-sage-deep">
          Milestone reached
        </p>
        <h2 id="level-up-title" className="mt-1 font-display text-2xl font-black text-espresso">
          Congratulations!
        </h2>
        <p className="mt-2 text-sm font-bold text-ink-soft">You reached {milestoneText}.</p>
        <div className="cozy-well mt-5 flex items-center justify-center gap-2 px-4 py-3">
          <GameIcon name="gold" className="h-5 w-5" />
          <span className="font-display text-lg font-black text-espresso">
            +{Number(notice.rewardGold || 0).toLocaleString()} Gold
          </span>
        </div>
        <p className="mt-2 text-[11px] font-semibold text-taupe">Your milestone reward has been added.</p>
        <button type="button" onClick={onClose} className="cozy-pill cozy-pill-honey mt-5 w-full py-3 text-sm">
          Lovely!
        </button>
      </section>
    </div>
  );
}

function MasterGameShell({ onLogout, isAdmin = false, hasDevAccess = false }) {
  const {
    state,
    toast,
    activeDialogue,
    closeDialogue,
    toggleCustomize,
    setActiveMode,
    clearLevelUpNotice,
  } = useGame();
  const { notifyAction } = useTutorial();
  const [utilityModal, setUtilityModal] = useState(null); // 'market' | 'staff' | null
  const [selectedCafeTile, setSelectedCafeTile] = useState(null);
  const [levelCongrats, setLevelCongrats] = useState(null);
  const seenLevelNoticeRef = useRef(null);

  const isCafeMode = state.activeMode === 'Cafe';
  const isWorkspaceMode = state.activeMode === 'Bake' || state.activeMode === 'Cauldron';
  const activeWorkspaceStation =
    state.activeMode === 'Cauldron'
      ? state.alchemySubView === 'runes'
        ? 'rune'
        : 'cauldron'
      : state.kitchenSubView === 'cook'
        ? 'cook'
        : 'bake';
  const isCustomizing = isCafeMode && state.customizeOpen;

  // Sync Lite / Low-RAM Mode to <html> (auto-enables on <= 2 GB RAM devices unless toggled off)
  useEffect(() => {
    const autoLowRam =
      typeof navigator !== 'undefined' &&
      typeof navigator.deviceMemory === 'number' &&
      navigator.deviceMemory <= 2;
    const isLite =
      typeof state.settings?.lowRamMode === 'boolean'
        ? state.settings.lowRamMode
        : autoLowRam;
    document.documentElement.dataset.lite = isLite ? 'true' : 'false';
  }, [state.settings?.lowRamMode]);

  useEffect(() => {
    const notice = state.player.levelUpNotice;
    if (!notice?.id || notice.id === seenLevelNoticeRef.current) return;
    seenLevelNoticeRef.current = notice.id;
    setLevelCongrats(notice);
    playSfx('level-up', state.settings);
  }, [state.player.levelUpNotice, state.settings]);

  useEffect(() => {
    if (!levelCongrats) return undefined;
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      setLevelCongrats(null);
      clearLevelUpNotice();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [levelCongrats, clearLevelUpNotice]);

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
      if (isCustomizing || utilityModal || activeDialogue || levelCongrats) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const targetMode = MODE_SHORTCUTS[event.key];
      if (targetMode) {
        // Pressing 4 during the tutorial's Brew step: Cauldron is level-locked,
        // so count the attempt as the visit instead of soft-locking the step.
        if (
          targetMode === 'Cauldron' &&
          state.player.level < 3 &&
          !state.devUnlocksActive
        ) {
          notifyAction('mode:Cauldron');
        }
        setActiveMode(targetMode);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCustomizing, utilityModal, activeDialogue, levelCongrats, notifyAction, setActiveMode, state.devUnlocksActive, state.player.level]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-cream text-espresso">
      {/* Main Viewport Layer */}
      <main className="h-full w-full overflow-hidden">
        <Suspense fallback={null}>
          {state.activeMode === 'Cafe' && (
            <CafeViewport selectedTile={selectedCafeTile} setSelectedTile={setSelectedCafeTile} />
          )}
          {state.activeMode === 'Garden' && <ForageView />}
          {isWorkspaceMode && <WorkstationLayout stationId={activeWorkspaceStation} />}
        </Suspense>
      </main>

      {/* Persistent Master HUD Shell */}
      <div className="pointer-events-none fixed inset-0 z-30">
        {import.meta.env.DEV && (isAdmin || hasDevAccess) && (
          <Suspense fallback={null}>
            <DevCheatPanel />
          </Suspense>
        )}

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
          <Suspense fallback={null}>
            <CustomizeDrawer onItemSelected={() => setSelectedCafeTile(null)} />
          </Suspense>
        )}

        <LevelUpCongrats
          notice={levelCongrats}
          onClose={() => {
            setLevelCongrats(null);
            clearLevelUpNotice();
          }}
        />

        {/* Market & Staff Modals */}
        {!isCustomizing && utilityModal === 'market' && (
          <Suspense fallback={null}>
            <MarketModal onClose={() => setUtilityModal(null)} />
          </Suspense>
        )}
        {!isCustomizing && utilityModal === 'staff' && (
          <Suspense fallback={null}>
            <StaffModal onClose={() => setUtilityModal(null)} />
          </Suspense>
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
        {/* Recent café activity: explains background gold/XP gains in any mode */}
        {!isCustomizing && (state.activityLog?.length || 0) > 0 && (
          <div className="pointer-events-none absolute bottom-24 left-4 flex max-w-[280px] flex-col gap-1">
            {state.activityLog.slice(-3).map((entry) => (
              <div
                key={entry.id}
                className="rounded-full bg-espresso/70 px-3 py-1 text-[11px] font-bold text-cream-light shadow-[0_6px_16px_-10px_rgb(62_49_38/0.6)]"
              >
                {entry.text}
              </div>
            ))}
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
  const [authError, setAuthError] = useState('');

  const loadAuthenticatedSession = async ({ resetState = false } = {}) => {
    if (resetState) {
      setAuthState('checking');
      setAuthError('');
    }

    if (!isSupabaseConfigured) {
      setAuthUser(null);
      setInitialGameState(null);
      setInitialTutorial(null);
      setAuthState('unauthenticated');
      return;
    }

    let user;
    try {
      user = await getCurrentSessionUser();
    } catch {
      setAuthUser(null);
      setInitialGameState(null);
      setInitialTutorial(null);
      setAuthState('unauthenticated');
      return;
    }

    if (!user) {
      setAuthUser(null);
      setInitialGameState(null);
      setInitialTutorial(null);
      setAuthState('unauthenticated');
      return;
    }

    setAuthUser(user);
    try {
      const game = await loadGameData(user.id);
      setInitialTutorial(game.tutorial);

      const serverIsAdmin = user.role === 'admin' || Boolean(user.isAdmin);
      const serverHasDevAccess = serverIsAdmin || Number(user.is_dev ?? 0) === 1;
      const serverDevUnlocksActive =
        serverIsAdmin ||
        (serverHasDevAccess &&
          Boolean(game.profile?.dev_unlocks_active ?? Number(user.dev_unlocks_active ?? 0) === 1));

      if (game.stateSnapshot) {
        const migrated = migrateSavedState(game.stateSnapshot);
        setInitialGameState({
          ...migrated,
          player: {
            ...migrated.player,
            name: game.profile?.cafe_name || migrated.player.name,
            level: Number(game.profile?.level ?? migrated.player.level) || 1,
            xp: Number(game.profile?.xp ?? migrated.player.xp) || 0,
            gold: Number(game.profile?.gold ?? migrated.player.gold) || 0,
            platinumCoins: Number(game.profile?.platinum_coins ?? migrated.player.platinumCoins) || 0,
            reputation: Number(game.profile?.reputation ?? migrated.player.reputation) || 0,
          },
          unlockedThemes:
            Array.isArray(game.unlockedThemes) && game.unlockedThemes.length > 0
              ? game.unlockedThemes
              : migrated.unlockedThemes,
          taskBoardBonuses: Array.isArray(game.taskBoardBonuses)
            ? game.taskBoardBonuses
            : migrated.taskBoardBonuses,
          devUnlocksActive: serverDevUnlocksActive,
        });
      } else {
        const starter = createInitialGameState();
        setInitialGameState({
          ...starter,
          player: {
            ...starter.player,
            name: game.profile?.cafe_name || starter.player.name,
            level: Number(game.profile?.level) || 1,
            xp: Number(game.profile?.xp) || 0,
            gold: Number(game.profile?.gold) || 0,
            platinumCoins: Number(game.profile?.platinum_coins) || 0,
            reputation: Number(game.profile?.reputation) || 0,
          },
          unlockedThemes: game.unlockedThemes || ['cozy_cartoon'],
          taskBoardBonuses: game.taskBoardBonuses || [],
          devUnlocksActive: serverDevUnlocksActive,
        });
      }
      setAuthState('authenticated');
    } catch (caught) {
      setAuthError(caught.message || 'Unable to load café data.');
      setAuthState('load-error');
    }
  };

  const checkSession = () => loadAuthenticatedSession({ resetState: true });

  // Guest / demo mode: full game, progress saved only in this browser.
  const startGuestSession = () => {
    enableGuestMode();
    setAuthUser({ id: 'guest', username: 'Guest', cafeName: 'Guest Café' });
    setInitialGameState(null); // GameProvider loads/seeds the local save
    setInitialTutorial(loadGuestTutorial());
    setAuthError('');
    setAuthState('authenticated');
  };

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (isGuestFlagSet() || !isSupabaseConfigured) {
        startGuestSession();
      } else {
        loadAuthenticatedSession({ resetState: false });
      }
    });
    if (!supabase) {
      return () => {
        active = false;
      };
    }
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        clearLegacyGameState();
        setAuthUser(null);
        setInitialTutorial(null);
        setInitialGameState(null);
        setAuthState('unauthenticated');
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const isAdmin = authUser?.role === 'admin' || Boolean(authUser?.isAdmin);
  const hasDevAccess = isAdmin || Number(authUser?.is_dev) === 1;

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
    return <AuthScreen onAuthenticated={checkSession} onPlayAsGuest={startGuestSession} />;
  }
  if (authState === 'load-error') {
    return (
      <main className="bg-cozy-stars flex min-h-screen items-center justify-center p-4">
        <section className="cozy-sheet w-full max-w-md p-6 text-center">
          <h1 className="font-display text-2xl font-bold text-espresso">Your café could not load</h1>
          <p className="mt-3 text-sm font-semibold text-taupe">
            You are signed in as {authUser?.username}. Your account is still safe.
          </p>
          <p role="alert" className="mt-3 rounded-2xl bg-coral-soft px-4 py-3 text-sm font-bold text-espresso">
            {authError}
          </p>
          <button type="button" onClick={checkSession} className="cozy-pill cozy-pill-dark mt-5 w-full py-3 text-sm">
            Retry loading café
          </button>
        </section>
      </main>
    );
  }
  return (
    <GameProvider
      key={authUser?.id || 'guest'}
      initialState={initialGameState}
      isAdmin={isAdmin}
      hasDevAccess={hasDevAccess}
    >
      <TutorialProvider initialTutorial={initialTutorial}>
        <MasterGameShell
          isAdmin={isAdmin}
          hasDevAccess={hasDevAccess}
          onLogout={() => {
            if (authUser?.id === 'guest') {
              disableGuestMode(); // keep the local guest save on this device
            } else {
              clearLegacyGameState();
            }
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
