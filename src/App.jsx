import { Paintbrush } from 'lucide-react';
import { GameProvider } from './context/GameContext';
import { useGame } from './context/useGame';
import ProfileCard from './components/hud/ProfileCard';
import TopRightBar from './components/hud/TopRightBar';
import TasksDrawer from './components/hud/TasksDrawer';
import BottomLeft from './components/hud/BottomLeft';
import ModeBar from './components/hud/ModeBar';
import PlaceholderStation from './components/hud/PlaceholderStation';
import CafeViewport from './components/cafe/CafeViewport';
import CustomizeDrawer from './components/cafe/CustomizeDrawer';

function MasterGameShell() {
  const { state, toast, setActiveMode, toggleCustomize } = useGame();

  const handleCustomizeClick = () => {
    if (state.activeMode !== 'Cafe') {
      setActiveMode('Cafe');
      toggleCustomize(true);
    } else {
      toggleCustomize();
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#FEF3C7] text-amber-950">
      {/* Main Viewport Layer */}
      <main className="h-full w-full">
        {state.activeMode === 'Cafe' ? (
          <CafeViewport />
        ) : (
          <PlaceholderStation mode={state.activeMode} />
        )}
      </main>

      {/* Persistent Master HUD Shell */}
      <div className="pointer-events-none fixed inset-0 z-30">
        {/* Top-Left: Profile Card */}
        <div className="absolute left-4 top-4">
          <ProfileCard />
        </div>

        {/* Top-Right: Mail + Settings */}
        <div className="absolute right-4 top-4">
          <TopRightBar />
        </div>

        {/* Middle-Left: Tasks Drawer */}
        <div className="absolute left-4 top-1/2 -translate-y-1/2">
          <TasksDrawer />
        </div>

        {/* Bottom-Left: Stacked Index & Inventory */}
        <div className="absolute bottom-4 left-4">
          <BottomLeft />
        </div>

        {/* Bottom-Center: Mode Switcher */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
          <ModeBar />
        </div>

        {/* Bottom-Right: Prominent Emerald-Green Customize Trigger */}
        <div className="pointer-events-auto absolute bottom-4 right-4">
          <button
            type="button"
            onClick={handleCustomizeClick}
            className={`flex cursor-pointer items-center gap-2 rounded-3xl border-2 border-b-4 border-amber-950 px-5 py-3 text-sm font-extrabold text-white shadow-xl transition hover:-translate-y-0.5 ${
              state.customizeOpen && state.activeMode === 'Cafe'
                ? 'bg-emerald-700 ring-4 ring-emerald-300/60'
                : 'bg-[#10B981] hover:bg-emerald-600'
            }`}
          >
            <Paintbrush className="h-5 w-5" />
            <span className="font-display">Customize</span>
          </button>
        </div>

        {/* Customize Drawer */}
        {state.activeMode === 'Cafe' && <CustomizeDrawer />}

        {/* Floating Feedback Toast */}
        {toast && (
          <div className="pointer-events-none absolute bottom-20 left-1/2 z-50 -translate-x-1/2">
            <div
              className={`rounded-full border-2 border-b-4 border-amber-950 px-4 py-2 text-xs font-extrabold shadow-xl ${
                toast.tone === 'rose'
                  ? 'bg-[#F43F5E] text-white'
                  : toast.tone === 'emerald'
                    ? 'bg-[#10B981] text-white'
                    : toast.tone === 'violet'
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-[#FDE68A] text-amber-950'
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
  return (
    <GameProvider>
      <MasterGameShell />
    </GameProvider>
  );
}
