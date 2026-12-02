import {
  Archive,
  Armchair,
  Check,
  Eraser,
  Flame,
  Grid,
  Layers,
  PawPrint,
  RotateCw,
  Users,
  X,
} from 'lucide-react';
import {
  FLOOR_SWATCHES,
  PLACEABLE_CATALOG,
  WALL_SWATCHES,
} from '../../data/seedData';
import { useGame } from '../../context/useGame';

const TABS = [
  { id: 'floors', label: 'Floors', icon: Grid },
  { id: 'walls', label: 'Walls', icon: Layers },
  { id: 'furniture', label: 'Furniture', icon: Armchair },
  { id: 'appliances', label: 'Appliances', icon: Flame },
  { id: 'stash', label: 'Stash', icon: Archive },
  { id: 'pets', label: 'Pets', icon: PawPrint },
  { id: 'staff', label: 'Staff', icon: Users },
];

export default function CustomizeDrawer({ onOpenStaffModal }) {
  const {
    state,
    toggleCustomize,
    setSelectedTool,
    setWallSwatch,
    rotateBrushFacing,
    equipPet,
  } = useGame();

  if (!state.customizeOpen) return null;

  const { tab, itemId, stashId, facing } = state.selectedTool;
  const furnitureItems = Object.values(PLACEABLE_CATALOG).filter(
    (c) => c.category === 'furniture'
  );
  const applianceItems = Object.values(PLACEABLE_CATALOG).filter(
    (c) => c.category === 'appliance'
  );
  const stashItems = state.stash || [];

  return (
    <aside className="pointer-events-auto fixed bottom-20 right-4 z-40 w-[400px] max-w-[calc(100vw-2rem)] rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 p-4 shadow-2xl backdrop-blur-sm">
      <div className="flex items-center justify-between border-b-2 border-[#4A3525]/15 pb-2.5">
        <div>
          <h2 className="font-display text-lg font-bold text-[#4A3525]">Café Decorator</h2>
          <p className="text-[11px] font-bold text-amber-800">
            Click tiles to place or paint • Press{' '}
            <kbd className="rounded border border-[#4A3525]/40 bg-[#F3EAD8] px-1">R</kbd> to rotate
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={rotateBrushFacing}
            title="Rotate Brush (R)"
            className="flex cursor-pointer items-center gap-1 rounded-xl border-2 border-[#4A3525] bg-[#FDE68A] px-2 py-1 text-xs font-extrabold text-[#4A3525] hover:bg-[#D99B52]"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>{facing}</span>
          </button>
          <button
            type="button"
            onClick={() => toggleCustomize(false)}
            className="cursor-pointer rounded-xl border-2 border-[#4A3525] bg-[#F3EAD8] p-1 text-[#4A3525] hover:bg-[#FDE68A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 7 Drawer Tabs */}
      <div className="mt-3 grid grid-cols-4 gap-1 rounded-2xl border-2 border-[#4A3525]/25 bg-[#F3EAD8] p-1">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (id === 'floors') {
                  setSelectedTool({ tab: id, itemId: FLOOR_SWATCHES[0].id });
                } else if (id === 'furniture') {
                  setSelectedTool({ tab: id, itemId: 'chair' });
                } else if (id === 'appliances') {
                  setSelectedTool({ tab: id, itemId: 'oven' });
                } else if (id === 'stash') {
                  setSelectedTool({ tab: id, stashId: stashItems[0]?.stashId || null });
                } else {
                  setSelectedTool({ tab: id });
                }
              }}
              className={`flex cursor-pointer items-center justify-center gap-1 rounded-xl px-1.5 py-1.5 text-[11px] font-extrabold transition ${
                active
                  ? 'border-2 border-[#4A3525] bg-[#4F6D4E] text-white shadow-sm'
                  : 'text-[#4A3525] hover:bg-[#FFFBEB]/70'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="cozy-scroll mt-3 max-h-[250px] space-y-2.5 overflow-y-auto pr-1">
        {tab === 'floors' &&
          FLOOR_SWATCHES.map((swatch) => {
            const active = itemId === swatch.id;
            return (
              <button
                key={swatch.id}
                type="button"
                onClick={() => setSelectedTool({ tab: 'floors', itemId: swatch.id })}
                className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border-2 p-2.5 text-left transition ${
                  active
                    ? 'border-[#4A3525] bg-[#FDE68A]'
                    : 'border-[#4A3525]/35 bg-[#F3EAD8]/70 hover:bg-[#F3EAD8]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="h-8 w-8 rounded-xl border-2 border-[#4A3525]"
                    style={{
                      background: `linear-gradient(135deg, ${swatch.light} 50%, ${swatch.mid} 50%)`,
                    }}
                  />
                  <div>
                    <div className="font-display text-sm font-bold text-[#4A3525]">
                      {swatch.name}
                    </div>
                    <div className="text-[11px] font-semibold text-amber-800">
                      Click any floor tile to paint
                    </div>
                  </div>
                </div>
                {active && <Check className="h-4 w-4 text-emerald-700" />}
              </button>
            );
          })}

        {tab === 'walls' &&
          WALL_SWATCHES.map((swatch) => {
            const active = state.wallSwatch === swatch.id;
            return (
              <button
                key={swatch.id}
                type="button"
                onClick={() => setWallSwatch(swatch.id)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border-2 p-2.5 text-left transition ${
                  active
                    ? 'border-[#4A3525] bg-[#FDE68A]'
                    : 'border-[#4A3525]/35 bg-[#F3EAD8]/70 hover:bg-[#F3EAD8]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="h-8 w-8 rounded-xl border-2 border-[#4A3525]"
                    style={{
                      background: `linear-gradient(180deg, ${swatch.top} 55%, ${swatch.bottom} 55%)`,
                    }}
                  />
                  <div className="font-display text-sm font-bold text-[#4A3525]">
                    {swatch.name}
                  </div>
                </div>
                {active && (
                  <span className="rounded-lg bg-[#4F6D4E] px-2 py-0.5 text-[10px] font-extrabold text-white">
                    Active
                  </span>
                )}
              </button>
            );
          })}

        {(tab === 'furniture' || tab === 'appliances') && (
          <>
            {(tab === 'furniture' ? furnitureItems : applianceItems).map((item) => {
              const active = itemId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedTool({ tab, itemId: item.id })}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border-2 p-2.5 text-left transition ${
                    active
                      ? 'border-[#4A3525] bg-[#FDE68A]'
                      : 'border-[#4A3525]/35 bg-[#F3EAD8]/70 hover:bg-[#F3EAD8]'
                  }`}
                >
                  <div>
                    <div className="font-display text-sm font-bold text-[#4A3525]">
                      {item.name}
                    </div>
                    <p className="text-[11px] text-[#4A3525]/80">{item.description}</p>
                  </div>
                  <span className="shrink-0 rounded-xl border border-[#4A3525] bg-[#FFFBEB] px-2 py-1 text-xs font-extrabold text-[#4A3525]">
                    {item.cost}G
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSelectedTool({ tab, itemId: 'eraser' })}
              className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border-2 p-2.5 text-left transition ${
                itemId === 'eraser'
                  ? 'border-rose-900 bg-rose-100'
                  : 'border-[#4A3525]/35 bg-[#FFFBEB] hover:bg-rose-50'
              }`}
            >
              <div className="flex items-center gap-2">
                <Eraser className="h-4 w-4 text-[#F43F5E]" />
                <div>
                  <div className="font-display text-sm font-bold text-[#4A3525]">
                    Move Item to Stash
                  </div>
                  <p className="text-[11px] text-[#4A3525]/80">
                    Stores placed furniture & upgraded appliances safely in Stash
                  </p>
                </div>
              </div>
            </button>
          </>
        )}

        {tab === 'stash' && (
          <>
            {stashItems.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-[#4A3525]/30 bg-[#F3EAD8]/60 p-5 text-center">
                <Archive className="mx-auto h-6 w-6 text-[#4A3525]/60" />
                <p className="mt-1 font-display text-sm font-bold text-[#4A3525]">
                  Your Stash is empty
                </p>
                <p className="mt-0.5 text-[11px] text-[#4A3525]/75">
                  Use &quot;Move Item to Stash&quot; in Furniture or Appliances to store items while keeping their upgrades.
                </p>
              </div>
            ) : (
              stashItems.map((entry) => {
                const catalog = PLACEABLE_CATALOG[entry.objectType];
                const active = stashId === entry.stashId;
                const appState = entry.applianceState;
                return (
                  <button
                    key={entry.stashId}
                    type="button"
                    onClick={() =>
                      setSelectedTool({
                        tab: 'stash',
                        stashId: entry.stashId,
                        facing: entry.facing || 'S',
                      })
                    }
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border-2 p-2.5 text-left transition ${
                      active
                        ? 'border-[#4A3525] bg-[#FDE68A]'
                        : 'border-[#4A3525]/35 bg-[#F3EAD8]/75 hover:bg-[#F3EAD8]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#4A3525]">
                          {catalog?.name || entry.objectType}
                        </span>
                        {appState && (
                          <span className="rounded-full border border-[#4A3525] bg-[#8EA276] px-2 py-0.5 text-[10px] font-extrabold text-white">
                            Lv.{appState.level} · {appState.slots.length} Slots
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#4A3525]/80">
                        Click an empty floor tile to place for free
                      </p>
                    </div>
                    {active && (
                      <span className="rounded-lg bg-[#4F6D4E] px-2 py-0.5 text-[10px] font-extrabold text-white">
                        Selected
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </>
        )}

        {tab === 'pets' &&
          state.pets.map((pet) => {
            const isEquipped = state.equippedPetId === pet.id;
            return (
              <div
                key={pet.id}
                className={`flex items-center justify-between gap-2 rounded-2xl border-2 p-3 ${
                  isEquipped
                    ? 'border-emerald-700 bg-emerald-50'
                    : 'border-[#4A3525]/35 bg-[#F3EAD8]/75'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-[#4A3525]">
                      {pet.name}
                    </span>
                    <span className="rounded-full bg-[#FDE68A] px-2 py-0.5 text-[10px] font-extrabold text-[#4A3525]">
                      {pet.bonusLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#4A3525]/85">{pet.bio}</p>
                </div>

                <button
                  type="button"
                  disabled={isEquipped}
                  onClick={() => equipPet(pet.id)}
                  className={`shrink-0 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                    isEquipped
                      ? 'cursor-default border-emerald-700/30 bg-emerald-200 text-emerald-950'
                      : 'cursor-pointer border-b-4 border-[#4A3525] bg-[#4F6D4E] text-white hover:bg-emerald-700'
                  }`}
                >
                  {isEquipped ? 'Active' : pet.unlocked ? 'Equip' : `Adopt (${pet.cost}G)`}
                </button>
              </div>
            );
          })}

        {tab === 'staff' && (
          <div className="space-y-2.5">
            <div className="rounded-2xl border-2 border-[#4A3525]/30 bg-[#F3EAD8] p-3">
              <div className="font-display text-sm font-bold text-[#4A3525]">
                Shift Board & Roster
              </div>
              <p className="mt-0.5 text-[11px] text-[#4A3525]/80">
                Assign your Maid, Cashier, and Waiter on the dedicated Staff Management Clipboard.
              </p>
              {onOpenStaffModal && (
                <button
                  type="button"
                  onClick={onOpenStaffModal}
                  className="mt-2.5 w-full cursor-pointer rounded-xl border-2 border-b-4 border-[#4A3525] bg-[#D99B52] px-3 py-2 text-xs font-extrabold text-[#4A3525] hover:bg-amber-400"
                >
                  Open Staff Management Board
                </button>
              )}
            </div>

            {(state.staffRoster || []).slice(0, 3).map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between rounded-2xl border-2 border-[#4A3525]/30 bg-[#FFFBEB] px-3 py-2"
              >
                <div>
                  <span className="font-display text-xs font-bold text-[#4A3525]">
                    {member.name}
                  </span>
                  <span className="ml-2 rounded-md bg-[#F3EAD8] px-1.5 py-0.5 text-[10px] font-bold text-[#4A3525]">
                    {member.role} • {member.hired ? member.status : 'Unhired'}
                  </span>
                </div>
                <span className="text-[11px] font-extrabold text-[#4F6D4E]">
                  Lv.{member.level}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
