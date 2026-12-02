import { Armchair, Check, Eraser, Flame, Grid, Layers, PawPrint, RotateCw, Users, X } from 'lucide-react';
import {
  FLOOR_SWATCHES,
  PLACEABLE_CATALOG,
  WALL_SWATCHES,
  getStaffUpgradeCost,
} from '../../data/seedData';
import { useGame } from '../../context/useGame';

const TABS = [
  { id: 'floors', label: 'Floors', icon: Grid },
  { id: 'walls', label: 'Walls', icon: Layers },
  { id: 'furniture', label: 'Furniture', icon: Armchair },
  { id: 'appliances', label: 'Appliances', icon: Flame },
  { id: 'pets', label: 'Pets', icon: PawPrint },
  { id: 'staff', label: 'Staff', icon: Users },
];

export default function CustomizeDrawer() {
  const {
    state,
    toggleCustomize,
    setSelectedTool,
    setWallSwatch,
    rotateBrushFacing,
    equipPet,
    upgradeStaff,
  } = useGame();

  if (!state.customizeOpen) return null;

  const { tab, itemId, facing } = state.selectedTool;
  const furnitureItems = Object.values(PLACEABLE_CATALOG).filter(
    (c) => c.category === 'furniture'
  );
  const applianceItems = Object.values(PLACEABLE_CATALOG).filter(
    (c) => c.category === 'appliance'
  );

  return (
    <aside className="pointer-events-auto fixed bottom-20 right-4 z-40 w-[390px] max-w-[calc(100vw-2rem)] rounded-3xl border-2 border-b-4 border-amber-900 bg-[#FFFBEB]/95 p-4 shadow-2xl backdrop-blur-sm">
      <div className="flex items-center justify-between border-b-2 border-amber-900/15 pb-2.5">
        <div>
          <h2 className="font-display text-lg font-bold text-amber-950">Café Decorator</h2>
          <p className="text-[11px] font-bold text-amber-800">
            Click tiles to place or paint • Press <kbd className="rounded border border-amber-900/40 bg-[#FEF3C7] px-1">R</kbd> to rotate
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={rotateBrushFacing}
            title="Rotate Brush (R)"
            className="flex cursor-pointer items-center gap-1 rounded-xl border-2 border-amber-900 bg-[#FDE68A] px-2 py-1 text-xs font-extrabold text-amber-950 hover:bg-[#F59E0B]"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>{facing}</span>
          </button>
          <button
            type="button"
            onClick={() => toggleCustomize(false)}
            className="cursor-pointer rounded-xl border-2 border-amber-900 bg-[#FEF3C7] p-1 text-amber-900 hover:bg-[#FDE68A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 6 Drawer Tabs */}
      <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl border-2 border-amber-900/25 bg-[#FEF3C7] p-1">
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
                } else {
                  setSelectedTool({ tab: id });
                }
              }}
              className={`flex cursor-pointer items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-xs font-extrabold transition ${
                active
                  ? 'border-2 border-amber-900 bg-[#10B981] text-white shadow-sm'
                  : 'text-amber-900 hover:bg-[#FFFBEB]/70'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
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
                    ? 'border-amber-900 bg-[#FDE68A]'
                    : 'border-amber-900/35 bg-[#FEF3C7]/70 hover:bg-[#FEF3C7]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="h-8 w-8 rounded-xl border-2 border-amber-900"
                    style={{
                      background: `linear-gradient(135deg, ${swatch.light} 50%, ${swatch.mid} 50%)`,
                    }}
                  />
                  <div>
                    <div className="font-display text-sm font-bold text-amber-950">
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
                    ? 'border-amber-900 bg-[#FDE68A]'
                    : 'border-amber-900/35 bg-[#FEF3C7]/70 hover:bg-[#FEF3C7]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="h-8 w-8 rounded-xl border-2 border-amber-900"
                    style={{
                      background: `linear-gradient(180deg, ${swatch.top} 55%, ${swatch.bottom} 55%)`,
                    }}
                  />
                  <div className="font-display text-sm font-bold text-amber-950">
                    {swatch.name}
                  </div>
                </div>
                {active && (
                  <span className="rounded-lg bg-[#10B981] px-2 py-0.5 text-[10px] font-extrabold text-white">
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
                      ? 'border-amber-900 bg-[#FDE68A]'
                      : 'border-amber-900/35 bg-[#FEF3C7]/70 hover:bg-[#FEF3C7]'
                  }`}
                >
                  <div>
                    <div className="font-display text-sm font-bold text-amber-950">
                      {item.name}
                    </div>
                    <p className="text-[11px] text-amber-900/80">{item.description}</p>
                  </div>
                  <span className="shrink-0 rounded-xl border border-amber-900 bg-[#FFFBEB] px-2 py-1 text-xs font-extrabold text-amber-950">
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
                  : 'border-amber-900/35 bg-[#FFFBEB] hover:bg-rose-50'
              }`}
            >
              <div className="flex items-center gap-2">
                <Eraser className="h-4 w-4 text-[#F43F5E]" />
                <div>
                  <div className="font-display text-sm font-bold text-amber-950">
                    Store / Remove Item
                  </div>
                  <p className="text-[11px] text-amber-900/80">
                    Click any placed item to store it (50% Gold refund)
                  </p>
                </div>
              </div>
            </button>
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
                    : 'border-amber-900/35 bg-[#FEF3C7]/75'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-amber-950">
                      {pet.name}
                    </span>
                    <span className="rounded-full bg-[#FDE68A] px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
                      {pet.bonusLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-amber-900/85">{pet.bio}</p>
                </div>

                <button
                  type="button"
                  disabled={isEquipped}
                  onClick={() => equipPet(pet.id)}
                  className={`shrink-0 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                    isEquipped
                      ? 'cursor-default border-emerald-700/30 bg-emerald-200 text-emerald-950'
                      : 'cursor-pointer border-b-4 border-amber-900 bg-[#10B981] text-white hover:bg-emerald-600'
                  }`}
                >
                  {isEquipped ? 'Active' : pet.unlocked ? 'Equip' : `Adopt (${pet.cost}G)`}
                </button>
              </div>
            );
          })}

        {tab === 'staff' &&
          Object.values(state.staff).map((member) => {
            const cost = getStaffUpgradeCost(member);
            const canAfford = state.player.gold >= cost;
            return (
              <div
                key={member.id}
                className="flex items-center justify-between gap-2 rounded-2xl border-2 border-amber-900/35 bg-[#FEF3C7]/80 p-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-amber-950">
                      {member.name}
                    </span>
                    <span className="rounded-full border border-amber-900/30 bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-extrabold text-[#7C3AED]">
                      {member.hired ? `${member.role} Lv.${member.level}` : `${member.role} (Unhired)`}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-amber-900/85">{member.description}</p>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => upgradeStaff(member.id)}
                  className={`shrink-0 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                    canAfford
                      ? 'cursor-pointer border-b-4 border-amber-900 bg-[#F59E0B] text-amber-950 hover:bg-amber-400'
                      : 'cursor-not-allowed border-amber-900/20 bg-[#FFFBEB] text-amber-800/50'
                  }`}
                >
                  {member.hired ? `Upgrade (${cost}G)` : `Hire (${cost}G)`}
                </button>
              </div>
            );
          })}
      </div>
    </aside>
  );
}
