import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, RotateCw, Sparkles, Users, ZoomIn, ZoomOut } from 'lucide-react';
import {
  APPLIANCE_TYPES,
  FLOOR_SWATCHES,
  GRID_SIZE,
  PLACEABLE_CATALOG,
  WALL_HEIGHT,
  WALL_SWATCHES,
} from '../../data/seedData';
import { useGame } from '../../context/useGame';
import {
  FacingBadgeArrow,
  IsoFloorTile,
  IsoObjectSprite,
  IsoWallSegment,
  PetSprite,
  StaffSprite,
  TILE_H,
  TILE_W,
  WALL_UNIT_H,
} from '../assets/IsometricSprites';
import ApplianceModal from './ApplianceModal';

const SCENE_W = 1040;
const SCENE_H = 690;
const ORIGIN_X = SCENE_W / 2;
const ORIGIN_Y = 165;
const WALL_TOTAL_H = WALL_HEIGHT * WALL_UNIT_H;

function getTileScreenPos(row, col) {
  return {
    x: ORIGIN_X + (col - row) * (TILE_W / 2),
    y: ORIGIN_Y + (col + row) * (TILE_H / 2),
  };
}

export default function CafeViewport() {
  const {
    state,
    now,
    seating,
    placeTileObject,
    removeTileObject,
    rotateObject,
    setFloorSwatch,
    cleanSparkle,
    toggleWallCutaway,
    rotateBrushFacing,
    toggleCustomize,
  } = useGame();

  const containerRef = useRef(null);
  const [fitScale, setFitScale] = useState(0.9);
  const [userZoom, setUserZoom] = useState(1);
  const [hoveredTile, setHoveredTile] = useState(null);
  const [selectedTile, setSelectedTile] = useState(null);
  const [openAppliance, setOpenAppliance] = useState(null);

  const floorSwatchMap = useMemo(
    () => Object.fromEntries(FLOOR_SWATCHES.map((s) => [s.id, s])),
    []
  );
  const wallSwatch = useMemo(
    () => WALL_SWATCHES.find((w) => w.id === state.wallSwatch) || WALL_SWATCHES[0],
    [state.wallSwatch]
  );

  // Responsive scene scaling
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const updateScale = () => {
      const wScale = (el.clientWidth - 110) / SCENE_W;
      const hScale = (el.clientHeight - 130) / SCENE_H;
      const next = Math.max(0.5, Math.min(1.12, Math.min(wScale, hScale)));
      setFitScale(next);
    };
    updateScale();
    const obs = new ResizeObserver(updateScale);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Keyboard 'R' shortcut to rotate hovered/selected object or placement brush
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'r' && e.key !== 'R') return;
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

      const target = hoveredTile || selectedTile;
      if (target && state.grid?.[target.row]?.[target.col]?.objectType) {
        rotateObject(target.row, target.col);
      } else if (state.customizeOpen) {
        rotateBrushFacing();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hoveredTile, selectedTile, state.grid, state.customizeOpen, rotateObject, rotateBrushFacing]);

  const handleTileClick = (row, col) => {
    const cell = state.grid[row][col];

    if (state.customizeOpen) {
      const { tab, itemId, facing } = state.selectedTool;

      if (tab === 'floors') {
        setFloorSwatch(row, col, itemId);
        return;
      }

      if (tab === 'furniture' || tab === 'appliances') {
        if (itemId === 'eraser') {
          removeTileObject(row, col);
          if (selectedTile?.row === row && selectedTile?.col === col) {
            setSelectedTile(null);
          }
          return;
        }

        if (cell.objectType) {
          // Select existing object so player can rotate/inspect it
          setSelectedTile({ row, col });
          return;
        }

        placeTileObject(row, col, itemId, facing);
        setSelectedTile({ row, col });
        return;
      }

      // On walls/pets/staff tabs, clicking an object selects it for rotation
      if (cell.objectType) {
        setSelectedTile({ row, col });
      }
      return;
    }

    // Play mode interactions
    const sparkle = state.sparkles.find((s) => s.row === row && s.col === col);
    if (sparkle && !cell.objectType) {
      cleanSparkle(sparkle.id);
      return;
    }

    if (cell.objectType && APPLIANCE_TYPES.includes(cell.objectType)) {
      setOpenAppliance({ row, col });
      return;
    }

    if (cell.objectType) {
      setSelectedTile((prev) =>
        prev?.row === row && prev?.col === col ? null : { row, col }
      );
    } else {
      setSelectedTile(null);
    }
  };

  const handleRotateAction = () => {
    const target = selectedTile || hoveredTile;
    if (target && state.grid?.[target.row]?.[target.col]?.objectType) {
      rotateObject(target.row, target.col);
    } else {
      rotateBrushFacing();
    }
  };

  const equippedPet = state.pets.find((p) => p.id === state.equippedPetId);
  let petTile = null;
  if (equippedPet) {
    const pref = equippedPet.tile;
    if (state.grid?.[pref.row]?.[pref.col]?.objectType === null) {
      petTile = pref;
    } else {
      for (let r = 2; r < GRID_SIZE && !petTile; r++) {
        for (let c = 2; c < GRID_SIZE && !petTile; c++) {
          if (state.grid[r][c].objectType === null) petTile = { row: r, col: c };
        }
      }
    }
  }

  const effectiveScale = Math.max(0.45, Math.min(1.4, fitScale * userZoom));

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#FEF3C7] via-[#FDE68A]/55 to-[#FDE68A]/85"
    >
      {/* Top-Center Café Status Bar (Active Seats, Wall Cutaway, Rotate Pill, Zoom) */}
      <div className="pointer-events-auto absolute left-1/2 top-4 z-30 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2">
        {/* Active Seats Pill */}
        <div className="flex items-center gap-2 rounded-full border-2 border-b-4 border-amber-900 bg-[#FFFBEB]/95 px-3.5 py-1.5 shadow-md backdrop-blur-sm">
          <Users className="h-4 w-4 text-[#10B981]" />
          <span className="font-display text-xs font-bold text-amber-950 sm:text-sm">
            Active Seats: {seating.activeSeats}
          </span>
          {seating.invalidSeats > 0 && (
            <span className="rounded-full bg-[#F43F5E] px-2 py-0.5 text-[10px] font-extrabold text-white">
              {seating.invalidSeats} Needs Table
            </span>
          )}
        </div>

        {/* Wall Cutaway Toggle */}
        <button
          type="button"
          onClick={toggleWallCutaway}
          className={`flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-b-4 border-amber-900 px-3 py-1.5 text-xs font-extrabold shadow-md transition ${
            state.wallCutaway
              ? 'bg-[#7C3AED] text-white'
              : 'bg-[#FFFBEB]/95 text-amber-950 hover:bg-[#FEF3C7]'
          }`}
        >
          {state.wallCutaway ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>Wall Cutaway</span>
        </button>

        {/* Rotate Pill */}
        <button
          type="button"
          onClick={handleRotateAction}
          title="Rotate selected or hovered item (R)"
          className="flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-b-4 border-amber-900 bg-[#FDE68A] px-3 py-1.5 text-xs font-extrabold text-amber-950 shadow-md transition hover:bg-[#F59E0B]"
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span>Rotate (R)</span>
        </button>

        {/* Zoom Controls */}
        <div className="hidden items-center gap-1 rounded-full border-2 border-b-4 border-amber-900 bg-[#FFFBEB]/95 px-2 py-1 shadow-md sm:flex">
          <button
            type="button"
            onClick={() => setUserZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))}
            className="cursor-pointer rounded-full p-0.5 text-amber-900 hover:bg-[#FEF3C7]"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setUserZoom((z) => Math.min(1.35, +(z + 0.1).toFixed(2)))}
            className="cursor-pointer rounded-full p-0.5 text-amber-900 hover:bg-[#FEF3C7]"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Customize Helper Banner */}
      {state.customizeOpen && (
        <div className="pointer-events-none absolute left-1/2 top-16 z-20 -translate-x-1/2 rounded-full border-2 border-emerald-800 bg-emerald-100/95 px-4 py-1 text-xs font-extrabold text-emerald-950 shadow-sm">
          Customize Mode •{' '}
          {state.selectedTool.tab === 'floors'
            ? 'Click floor tiles to paint'
            : state.selectedTool.itemId === 'eraser'
              ? 'Click any item to store it'
              : `Placing ${PLACEABLE_CATALOG[state.selectedTool.itemId]?.name || 'Item'} (Facing ${state.selectedTool.facing})`}
        </div>
      )}

      {/* Isometric Café Stage */}
      <div
        className="relative shrink-0 origin-center transition-transform duration-200"
        style={{
          width: `${SCENE_W}px`,
          height: `${SCENE_H}px`,
          transform: `scale(${effectiveScale})`,
        }}
      >
        {/* 1. 7x12 Back Walls along Top-Left (col=0) and Top-Right (row=0) */}
        <div
          className={`pointer-events-none transition-opacity duration-200 ${
            state.wallCutaway ? 'opacity-25' : 'opacity-100'
          }`}
        >
          {Array.from({ length: GRID_SIZE }).map((_, idx) => {
            const leftTilePos = getTileScreenPos(idx, 0);
            const rightTilePos = getTileScreenPos(0, idx);
            return (
              <div key={`walls-${idx}`}>
                <div
                  className="absolute"
                  style={{
                    left: `${leftTilePos.x - TILE_W / 2}px`,
                    top: `${leftTilePos.y - WALL_TOTAL_H}px`,
                    zIndex: idx,
                  }}
                >
                  <IsoWallSegment side="left" index={idx} swatch={wallSwatch} />
                </div>
                <div
                  className="absolute"
                  style={{
                    left: `${rightTilePos.x}px`,
                    top: `${rightTilePos.y - WALL_TOTAL_H}px`,
                    zIndex: idx,
                  }}
                >
                  <IsoWallSegment side="right" index={idx} swatch={wallSwatch} />
                </div>
              </div>
            );
          })}
        </div>

        {/* 2. 12x12 Isometric Floor Grid */}
        {state.grid.map((rowCells, row) =>
          rowCells.map((cell, col) => {
            const { x, y } = getTileScreenPos(row, col);
            const isHovered = hoveredTile?.row === row && hoveredTile?.col === col;
            const isSelected = selectedTile?.row === row && selectedTile?.col === col;
            const isChair = cell.objectType === 'chair';
            const chairValid = isChair ? seating.chairStatus[`${row},${col}`] : false;

            return (
              <div
                key={`tile-${row}-${col}`}
                onMouseEnter={() => setHoveredTile({ row, col })}
                onMouseLeave={() =>
                  setHoveredTile((prev) =>
                    prev?.row === row && prev?.col === col ? null : prev
                  )
                }
                onClick={() => handleTileClick(row, col)}
                className="absolute cursor-pointer"
                style={{
                  left: `${x - TILE_W / 2}px`,
                  top: `${y}px`,
                  width: `${TILE_W}px`,
                  height: `${TILE_H + 8}px`,
                  zIndex: 20 + row + col,
                  clipPath: 'polygon(50% 0%, 100% 42%, 50% 84%, 0% 42%)',
                }}
              >
                <IsoFloorTile
                  swatch={floorSwatchMap[cell.floorSwatch]}
                  isHovered={isHovered}
                  isSelected={isSelected}
                  validChair={isChair && chairValid}
                  invalidChair={isChair && !chairValid}
                  customizeMode={state.customizeOpen}
                />
              </div>
            );
          })
        )}

        {/* 3. Ghost Placement Preview in Customize Mode */}
        {state.customizeOpen &&
          hoveredTile &&
          (state.selectedTool.tab === 'furniture' || state.selectedTool.tab === 'appliances') &&
          state.selectedTool.itemId !== 'eraser' &&
          !state.grid[hoveredTile.row][hoveredTile.col].objectType && (
            <div
              className="pointer-events-none absolute opacity-65"
              style={{
                left: `${getTileScreenPos(hoveredTile.row, hoveredTile.col).x}px`,
                top: `${getTileScreenPos(hoveredTile.row, hoveredTile.col).y + TILE_H / 2}px`,
                transform: 'translate(-50%, -66px)',
                zIndex: 500 + hoveredTile.row + hoveredTile.col,
              }}
            >
              <IsoObjectSprite
                type={state.selectedTool.itemId}
                facing={state.selectedTool.facing}
              />
              <div className="absolute left-1/2 top-[44px] -translate-x-1/2">
                <FacingBadgeArrow facing={state.selectedTool.facing} />
              </div>
            </div>
          )}

        {/* 4. Cozy Floor Sparkles */}
        {state.sparkles.map((sp) => {
          const { x, y } = getTileScreenPos(sp.row, sp.col);
          return (
            <button
              key={sp.id}
              type="button"
              onClick={() => cleanSparkle(sp.id)}
              title="Click to sweep cozy sparkle (+Reputation)"
              className="animate-sparkle absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-amber-700/40 bg-[#FFFBEB]/85 text-[#F59E0B] shadow-md hover:scale-110"
              style={{
                left: `${x}px`,
                top: `${y + TILE_H / 2}px`,
                zIndex: 100 + (sp.row + sp.col) * 10,
              }}
            >
              <Sparkles className="h-4 w-4" />
            </button>
          );
        })}

        {/* 5. Placed Furniture & Appliances */}
        {state.grid.map((rowCells, row) =>
          rowCells.map((cell, col) => {
            if (!cell.objectType) return null;
            const { x, y } = getTileScreenPos(row, col);
            const isAppliance = APPLIANCE_TYPES.includes(cell.objectType);
            const isChair = cell.objectType === 'chair';
            const chairValid = isChair ? seating.chairStatus[`${row},${col}`] : true;
            const isSelected = selectedTile?.row === row && selectedTile?.col === col;
            const isHovered = hoveredTile?.row === row && hoveredTile?.col === col;

            // Appliance status flags
            const slots = cell.applianceState?.slots || [];
            const readyCount = slots.filter(
              (s) => s.recipeId && s.completesAt && now >= s.completesAt
            ).length;
            const cookingSlots = slots.filter(
              (s) => s.recipeId && s.completesAt && now < s.completesAt
            );
            const soonestMs =
              cookingSlots.length > 0
                ? Math.min(...cookingSlots.map((s) => Math.max(0, s.completesAt - now)))
                : null;

            return (
              <div
                key={`obj-${row}-${col}`}
                onClick={() => handleTileClick(row, col)}
                className={`absolute cursor-pointer transition-transform ${
                  isSelected ? 'scale-105' : ''
                }`}
                style={{
                  left: `${x}px`,
                  top: `${y + TILE_H / 2}px`,
                  transform: 'translate(-50%, -66px)',
                  zIndex: 100 + (row + col) * 10 + 4,
                }}
              >
                <IsoObjectSprite
                  type={cell.objectType}
                  facing={cell.facing}
                  isCooking={cookingSlots.length > 0}
                  isReady={readyCount > 0}
                />

                {/* Facing Arrow Hint when selected or in Customize Mode */}
                {(isSelected || (state.customizeOpen && isHovered)) && (
                  <div className="pointer-events-none absolute left-1/2 top-[44px] -translate-x-1/2">
                    <FacingBadgeArrow facing={cell.facing} />
                  </div>
                )}

                {/* Invalid Chair "Needs Table" Coral Badge */}
                {isChair && !chairValid && (
                  <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-amber-950 bg-[#F43F5E] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md">
                    Needs Table
                  </div>
                )}

                {/* Appliance Live Status Pill */}
                {isAppliance && readyCount > 0 && (
                  <div className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 animate-bounce whitespace-nowrap rounded-full border-2 border-amber-950 bg-[#10B981] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md">
                    Serve ({readyCount})!
                  </div>
                )}
                {isAppliance && readyCount === 0 && soonestMs !== null && (
                  <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-amber-900 bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-extrabold text-[#EA580C] shadow-sm">
                    {Math.ceil(soonestMs / 1000)}s
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* 6. Active Pet Rendered on Open Café Tile */}
        {equippedPet && petTile && (
          <div
            className="pointer-events-none absolute"
            style={{
              left: `${getTileScreenPos(petTile.row, petTile.col).x}px`,
              top: `${getTileScreenPos(petTile.row, petTile.col).y + TILE_H / 2}px`,
              transform: 'translate(-50%, -44px)',
              zIndex: 100 + (petTile.row + petTile.col) * 10 + 6,
            }}
          >
            <PetSprite petId={equippedPet.id} />
          </div>
        )}

        {/* 7. Hired Staff Sprites */}
        {Object.values(state.staff)
          .filter((s) => s.hired)
          .map((member) => {
            const pos = getTileScreenPos(member.tile.row, member.tile.col);
            return (
              <div
                key={member.id}
                className="pointer-events-none absolute"
                style={{
                  left: `${pos.x}px`,
                  top: `${pos.y + TILE_H / 2}px`,
                  transform: 'translate(-50%, -60px)',
                  zIndex: 100 + (member.tile.row + member.tile.col) * 10 + 5,
                }}
              >
                <StaffSprite role={member.role} />
                <div className="-mt-1 rounded-full border border-amber-900 bg-[#FFFBEB]/90 px-1.5 py-0.2 text-center text-[9px] font-extrabold text-amber-950 shadow-sm">
                  {member.role} Lv.{member.level}
                </div>
              </div>
            );
          })}
      </div>

      {/* Quick Customize Hint if user hasn't opened Customize yet */}
      {!state.customizeOpen && (
        <button
          type="button"
          onClick={() => toggleCustomize(true)}
          className="pointer-events-auto absolute bottom-20 left-1/2 -translate-x-1/2 cursor-pointer rounded-full border border-amber-900/35 bg-[#FFFBEB]/85 px-3 py-1 text-[11px] font-bold text-amber-900 shadow-sm transition hover:bg-[#FEF3C7] sm:hidden"
        >
          Tap Appliances to Cook • Customize to Decorate
        </button>
      )}

      {/* Appliance Cooking & Upgrade Modal */}
      {openAppliance && (
        <ApplianceModal target={openAppliance} onClose={() => setOpenAppliance(null)} />
      )}
    </div>
  );
}
