import { useState } from 'react';
import { Paintbrush } from 'lucide-react';
import { GameProvider } from './context/GameContext';
import { useGame } from './context/useGame';
import ProfileCard from './components/hud/ProfileCard';
import TopRightBar from './components/hud/TopRightBar';
import TasksDrawer from './components/hud/TasksDrawer';
import BottomLeft from './components/hud/BottomLeft';
import ModeBar from './components/hud/ModeBar';
import CafeViewport from './components/cafe/CafeViewport';
import CustomizeDrawer from './components/cafe/CustomizeDrawer';
import ForageView from './components/stations/ForageView';
import CookView from './components/stations/CookView';
import ApothecaryView from './components/stations/ApothecaryView';
import StaffModal from './components/hud/StaffModal';
import MarketModal from './components/hud/MarketModal';

function MasterGameShell() {
  const { state, toast, toggleCustomize } = useGame();
  const [utilityModal, setUtilityModal] = useState(null); // 'market' | 'staff' | null

  const isCafeMode = state.activeMode === 'Cafe';

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#FEF3C7] text-[#4A3525]">
      {/* Main Viewport Layer */}
      <main className="h-full w-full overflow-hidden">
        {state.activeMode === 'Cafe' && <CafeViewport />}
        {state.activeMode === 'Forage' && <ForageView />}
        {state.activeMode === 'Cook' && <CookView />}
        {state.activeMode === 'Apothecary' && <ApothecaryView />}
      </main>

      {/* Persistent Master HUD Shell */}
      <div className="pointer-events-none fixed inset-0 z-30">
        {/* Top-Left: Profile Card */}
        <div className="absolute left-4 top-4">
          <ProfileCard />
        </div>

        {/* Top-Right: Market, Staff, Mail, Settings */}
        <div className="absolute right-4 top-4">
          <TopRightBar
            onOpenMarket={() => setUtilityModal('market')}
            onOpenStaff={() => setUtilityModal('staff')}
          />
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

        {/* Bottom-Right: Customize Button — ONLY visible in Café Mode */}
        {isCafeMode && (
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
              <Paintbrush className="h-5 w-5" />
              <span className="font-display">Customize</span>
            </button>
          </div>
        )}

        {/* Customize Drawer */}
        {isCafeMode && (
          <CustomizeDrawer
            onOpenStaffModal={() => setUtilityModal('staff')}
          />
        )}

        {/* Market & Staff Modals */}
        {utilityModal === 'market' && (
          <MarketModal onClose={() => setUtilityModal(null)} />
        )}
        {utilityModal === 'staff' && (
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
  return (
    <GameProvider>
      <MasterGameShell />
    </GameProvider>
  );
}
