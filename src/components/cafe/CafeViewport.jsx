import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Coins,
  Eye,
  EyeOff,
  RotateCcw,
  RotateCw,
  ShoppingBasket,
  Sparkles,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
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
  CustomerCritterSprite,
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
    bonuses,
    placeTileObject,
    placeStashedItem,
    removeTileObject,
    rotateObject,
    setFloorSwatch,
    cleanSparkle,
    checkoutCustomer,
    toggleWallCutaway,
    rotateBrushFacing,
    setSelectedTool,
  } = useGame();

  const containerRef = useRef(null);
  const [fitScale, setFitScale] = useState(0.9);
  const [userZoom, setUserZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef(null);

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

  // Spacebar Pan + Strict Customization-Only 'R' Rotation
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsSpacePressed(true);
        return;
      }

      if ((e.key === 'r' || e.key === 'R') && state.customizeOpen) {
        const target = hoveredTile || selectedTile;
        if (target && state.grid?.[target.row]?.[target.col]?.objectType) {
          rotateObject(target.row, target.col);
        } else {
          rotateBrushFacing();
        }
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
        setIsPanning(false);
        panStartRef.current = null;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [hoveredTile, selectedTile, state.grid, state.customizeOpen, rotateObject, rotateBrushFacing]);

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setUserZoom((z) => Math.max(0.6, Math.min(1.65, +(z + delta).toFixed(2))));
  };

  const handlePointerDown = (e) => {
    if (isSpacePressed || e.button === 1) {
      e.preventDefault();
      setIsPanning(true);
      panStartRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: panOffset.x,
        origY: panOffset.y,
      };
    }
  };

  const handlePointerMove = (e) => {
    if (!isPanning || !panStartRef.current) return;
    const dx = e.clientX - panStartRef.current.startX;
    const dy = e.clientY - panStartRef.current.startY;
    setPanOffset({
      x: Math.max(-380, Math.min(380, panStartRef.current.origX + dx)),
      y: Math.max(-240, Math.min(240, panStartRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    if (isPanning) {
      setIsPanning(false);
      panStartRef.current = null;
    }
  };

  const handleTileClick = (row, col) => {
    if (isSpacePressed || isPanning) return;
    const cell = state.grid[row][col];

    if (state.customizeOpen) {
      const { tab, itemId, stashId, facing } = state.selectedTool;

      if (tab === 'floors') {
        setFloorSwatch(row, col, itemId);
        return;
      }

      if (tab === 'stash') {
        if (cell.objectType) {
          setSelectedTile({ row, col });
          return;
        }
        if (stashId) {
          placeStashedItem(row, col, stashId, facing);
          setSelectedTile({ row, col });
        }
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
          setSelectedTile({ row, col });
          return;
        }

        placeTileObject(row, col, itemId, facing);
        setSelectedTile({ row, col });
        return;
      }

      if (cell.objectType) {
        setSelectedTile({ row, col });
      }
      return;
    }

    // Play Mode: Never rotate! Clicking appliance ONLY opens its cooking modal.
    const sparkle = state.sparkles.find((s) => s.row === row && s.col === col);
    if (sparkle && !cell.objectType) {
      cleanSparkle(sparkle.id);
      return;
    }

    if (cell.objectType && APPLIANCE_TYPES.includes(cell.objectType)) {
      setOpenAppliance({ row, col });
      return;
    }

    setSelectedTile(null);
  };

  const handleRotateAction = () => {
    if (!state.customizeOpen) return;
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

  // Active assigned staff sprites from Staff Roster & Slots
  const activeShiftStaff = useMemo(() => {
    const slots = state.staffSlots || {};
    const ids = [slots.maid, slots.cashier, slots.waiter, slots.chef, slots.bonusUnlocked ? slots.bonus : null].filter(Boolean);
    return (state.staffRoster || []).filter(
      (m) => m.hired && ids.includes(m.id) && m.status !== 'Resting'
    );
  }, [state.staffRoster, state.staffSlots]);

  const effectiveScale = Math.max(0.48, Math.min(1.5, fitScale * userZoom));
  const floorCutaway =
    state.customizeOpen && state.selectedTool?.tab === 'floors';
  const counterCount = (state.grid || []).flat().filter((cell) => cell.objectType === 'counter').length;
  const stashSelection =
    state.customizeOpen && state.selectedTool.tab === 'stash' && state.selectedTool.stashId
      ? (state.stash || []).find((s) => s.stashId === state.selectedTool.stashId)
      : null;
  const previewObjectType = stashSelection
    ? stashSelection.objectType
    : state.customizeOpen &&
        (state.selectedTool.tab === 'furniture' || state.selectedTool.tab === 'appliances') &&
        state.selectedTool.itemId !== 'eraser'
      ? state.selectedTool.itemId
      : null;

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onMouseDown={handlePointerDown}
      onMouseMove={handlePointerMove}
      onMouseUp={handlePointerUp}
      onMouseLeave={handlePointerUp}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#FEF3C7] via-[#F3EAD8] to-[#FDE68A]/85 ${
        isPanning ? 'cursor-grabbing' : isSpacePressed ? 'cursor-grab' : ''
      }`}
    >
      {/* Top-Center Café Status Bar + Customize Helper Banner */}
      <div className="pointer-events-none absolute left-1/2 top-4 z-30 flex -translate-x-1/2 flex-col items-center gap-1.5">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
          {/* Active Seats Pill */}
          <div className="flex items-center gap-2 rounded-full border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 px-3.5 py-1.5 shadow-md backdrop-blur-sm">
            <Users className="h-4 w-4 text-[#4F6D4E]" />
            <span className="font-display text-xs font-bold text-[#4A3525] sm:text-sm">
              Active Seats: {seating.activeSeats}
            </span>
            {seating.invalidSeats > 0 && (
              <span className="rounded-full bg-[#F43F5E] px-2 py-0.5 text-[10px] font-extrabold text-white">
                {seating.invalidSeats} Needs Table
              </span>
            )}
          </div>

          {counterCount === 0 && (
            <div className="rounded-full border-2 border-[#4A3525] bg-[#F43F5E] px-3 py-1.5 text-xs font-extrabold text-white shadow-md">
              Missing Counter — Checkout Disabled!
            </div>
          )}

          {/* Wall Cutaway Toggle */}
          <button
            type="button"
            onClick={toggleWallCutaway}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-b-4 border-[#4A3525] px-3 py-1.5 text-xs font-extrabold shadow-md transition ${
              state.wallCutaway
                ? 'bg-[#7C3AED] text-white'
                : 'bg-[#FFFBEB]/95 text-[#4A3525] hover:bg-[#FEF3C7]'
            }`}
          >
            {state.wallCutaway ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>Wall Cutaway</span>
          </button>

          {/* Rotate Pill & Stash Shortcut ONLY shown when Customize Mode is open */}
          {state.customizeOpen && (
            <>
              <button
                type="button"
                onClick={handleRotateAction}
                title="Rotate selected or hovered item (R)"
                className="flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-b-4 border-[#4A3525] bg-[#FDE68A] px-3 py-1.5 text-xs font-extrabold text-[#4A3525] shadow-md transition hover:bg-[#D99B52]"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Rotate (R)</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setSelectedTool({
                    tab: 'stash',
                    stashId: state.stash?.[0]?.stashId || null,
                  })
                }
                className={`flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-b-4 border-[#4A3525] px-3 py-1.5 text-xs font-extrabold shadow-md transition ${
                  state.selectedTool.tab === 'stash'
                    ? 'bg-[#8EA276] text-white'
                    : 'bg-[#FFFBEB] text-[#4A3525] hover:bg-[#FEF3C7]'
                }`}
              >
                <Archive className="h-3.5 w-3.5" />
                <span>Stash ({state.stash?.length || 0})</span>
              </button>
            </>
          )}

          {/* Zoom + Reset Camera Controls */}
          <div className="hidden items-center gap-1 rounded-full border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 px-2 py-1 shadow-md sm:flex">
            <button
              type="button"
              onClick={() => setUserZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))}
              className="cursor-pointer rounded-full p-0.5 text-[#4A3525] hover:bg-[#FEF3C7]"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setUserZoom((z) => Math.min(1.65, +(z + 0.1).toFixed(2)))}
              className="cursor-pointer rounded-full p-0.5 text-[#4A3525] hover:bg-[#FEF3C7]"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            {(userZoom !== 1 || panOffset.x !== 0 || panOffset.y !== 0) && (
              <button
                type="button"
                onClick={() => {
                  setUserZoom(1);
                  setPanOffset({ x: 0, y: 0 });
                }}
                title="Reset camera zoom & pan"
                className="cursor-pointer rounded-full p-0.5 text-[#C86D51] hover:bg-[#FEF3C7]"
                aria-label="Reset camera"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Customize Helper Banner — ONLY shown in Customize Mode */}
        {state.customizeOpen && (
          <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#4F6D4E] bg-emerald-100/95 px-4 py-1 text-xs font-extrabold text-emerald-950 shadow-sm">
            Customize Mode •{' '}
            {state.selectedTool.tab === 'floors'
              ? 'Click floor tiles to paint'
              : state.selectedTool.tab === 'stash'
                ? stashSelection
                  ? `Placing Stashed ${PLACEABLE_CATALOG[stashSelection.objectType]?.name || 'Item'} (Facing ${state.selectedTool.facing})`
                  : 'Select a stashed item in the drawer to place it'
                : state.selectedTool.itemId === 'eraser'
                  ? 'Click any item to move it to Stash'
                  : `Placing ${PLACEABLE_CATALOG[state.selectedTool.itemId]?.name || 'Item'} (Facing ${state.selectedTool.facing}) • Press R to rotate`}
          </div>
        )}
      </div>

      {/* Isometric Café Stage */}
      <div
        className={`relative shrink-0 origin-center transition-transform ${
          isPanning ? 'duration-0' : 'duration-150'
        }`}
        style={{
          width: `${SCENE_W}px`,
          height: `${SCENE_H}px`,
          transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${effectiveScale})`,
        }}
      >
        {/* 1. 7x12 Back Walls */}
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
            const isSelected =
              state.customizeOpen && selectedTile?.row === row && selectedTile?.col === col;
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
        {previewObjectType &&
          hoveredTile &&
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
                type={previewObjectType}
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
              title="Tap to sweep sparkle (+Gold & Reputation)"
              className={`animate-sparkle absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#4A3525]/40 bg-[#FFFBEB]/90 text-[#F59E0B] shadow-md ${
                floorCutaway ? 'pointer-events-none opacity-20' : 'cursor-pointer hover:scale-110'
              }`}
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
            const isSelected =
              state.customizeOpen && selectedTile?.row === row && selectedTile?.col === col;
            const isHovered =
              state.customizeOpen && hoveredTile?.row === row && hoveredTile?.col === col;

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
                className={`absolute transition-transform ${
                  floorCutaway ? 'pointer-events-none opacity-20' : 'cursor-pointer'
                } ${isSelected ? 'scale-105' : ''}`}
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

                {/* Facing Arrow Hint ONLY in Customize Mode */}
                {state.customizeOpen && (isSelected || isHovered) && (
                  <div className="pointer-events-none absolute left-1/2 top-[44px] -translate-x-1/2">
                    <FacingBadgeArrow facing={cell.facing} />
                  </div>
                )}

                {/* Invalid Chair "Needs Table" Coral Badge */}
                {isChair && !chairValid && (
                  <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#4A3525] bg-[#F43F5E] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md">
                    Needs Table
                  </div>
                )}

                {/* Appliance Live Status Pill */}
                {isAppliance && readyCount > 0 && (
                  <div className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 animate-bounce whitespace-nowrap rounded-full border-2 border-[#4A3525] bg-[#10B981] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md">
                    {bonuses.hasActiveWaiter ? `Auto-stock (${readyCount})` : `Collect Batch (${readyCount})!`}
                  </div>
                )}
                {isAppliance && readyCount === 0 && soonestMs !== null && (
                  <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#4A3525] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-extrabold text-[#C86D51] shadow-sm">
                    {Math.ceil(soonestMs / 1000)}s
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* 6. Forest Critter Customers */}
        {(state.customers || []).map((cust) => {
          const pos = getTileScreenPos(cust.row, cust.col);
          const recipe = state.recipes.find(
            (entry) => entry.id === cust.purchase?.items?.[0]?.recipeId
          );
          const isPaying = cust.state === 'paying';

          return (
            <div
              key={cust.id}
              className={`absolute transition-all duration-700 ${
                floorCutaway ? 'pointer-events-none opacity-20' : ''
              }`}
              style={{
                left: `${pos.x}px`,
                top: `${pos.y + TILE_H / 2}px`,
                transform: 'translate(-50%, -56px)',
                zIndex: 100 + (cust.row + cust.col) * 10 + 7,
              }}
            >
              <CustomerCritterSprite
                critterId={cust.critterId}
                isSeated={cust.state === 'seated' || cust.state === 'eating'}
              />

              {/* Browsing Bubble */}
              {cust.state === 'seated' && (
                <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#4A3525] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-extrabold text-[#4A3525] shadow-md">
                  {cust.thought || 'Browsing...'}
                </div>
              )}

              {/* Purchased Treat Bubble */}
              {cust.state === 'eating' && (
                <div className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 animate-bounce whitespace-nowrap rounded-full border-2 border-[#4A3525] bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-900 shadow-sm">
                  {cust.thought || `Yum! ${recipe?.emoji || '💚'}`}
                </div>
              )}

              {cust.state === 'paying' && (
                <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#4A3525] bg-[#FDE68A] px-2 py-0.5 text-[10px] font-extrabold text-[#4A3525] shadow-md">
                  {counterCount === 0
                    ? 'No Counter! Place a Counter'
                    : bonuses.hasActiveCashier
                      ? 'Checking out...'
                      : 'Ready to pay'}
                </div>
              )}

              {/* Manual Counter Checkout Fallback when no Cashier is on shift */}
              {isPaying && (
                <button
                  type="button"
                  onClick={() => counterCount > 0 && checkoutCustomer(cust.id)}
                  disabled={counterCount === 0}
                  className={`absolute -top-7 left-1/2 flex -translate-x-1/2 animate-bounce items-center gap-1 whitespace-nowrap rounded-full border-2 border-[#4A3525] px-2.5 py-0.5 text-[10px] font-extrabold text-[#4A3525] shadow-md ${
                    counterCount === 0 ? 'cursor-not-allowed bg-[#F43F5E] text-white' : 'cursor-pointer bg-[#F59E0B] hover:bg-amber-400'
                  }`}
                >
                  <Coins className="h-3 w-3" />
                  <span>{bonuses.hasActiveCashier ? 'Checking Out...' : 'Collect!'}</span>
                </button>
              )}
            </div>
          );
        })}

        {/* 7. Active Pet */}
        {equippedPet && petTile && (
          <div
            className={`pointer-events-none absolute ${floorCutaway ? 'opacity-20' : 'opacity-100'}`}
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

        {/* 8. Active Assigned Staff Sprites */}
        {activeShiftStaff.map((member) => {
          const pos = getTileScreenPos(member.tile.row, member.tile.col);
          return (
            <div
              key={member.id}
              className={`pointer-events-none absolute transition-all duration-700 ${floorCutaway ? 'opacity-20' : 'opacity-100'}`}
              style={{
                left: `${pos.x}px`,
                top: `${pos.y + TILE_H / 2}px`,
                transform: 'translate(-50%, -62px)',
                zIndex: 100 + (member.tile.row + member.tile.col) * 10 + 8,
              }}
            >
              <StaffSprite role={member.role} fur={member.fur} />
              <div className="-mt-1 whitespace-nowrap rounded-full border border-[#4A3525] bg-[#FFFBEB]/95 px-1.5 py-0.2 text-center text-[9px] font-extrabold text-[#4A3525] shadow-sm">
                {member.role} • {member.status}
              </div>
            </div>
          );
        })}

        {/* 9. Floating Incentive Popups (+Gold +Rep!) */}
        {(state.floatingPopups || [])
          .filter((p) => p.expiresAt > now)
          .map((popup) => {
            const pos = getTileScreenPos(popup.row, popup.col);
            return (
              <div
                key={popup.id}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-14 animate-bounce whitespace-nowrap rounded-full border-2 border-[#4A3525] bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-extrabold text-[#4F6D4E] shadow-lg"
                style={{
                  left: `${pos.x}px`,
                  top: `${pos.y + TILE_H / 2}px`,
                  zIndex: 900,
                }}
              >
                {popup.text}
              </div>
            );
          })}
      </div>

      <aside
        aria-label="Display Counter Stock"
        className="pointer-events-none absolute right-4 top-20 z-30 w-[min(260px,calc(100vw-2rem))] rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB]/95 p-2.5 shadow-lg backdrop-blur-sm"
      >
        <h2 className="flex items-center gap-1.5 font-display text-xs font-extrabold text-[#4A3525]">
          <ShoppingBasket className="h-4 w-4 text-[#4F6D4E]" />
          Display Counter Stock
        </h2>
        <div className="cozy-scroll mt-1.5 max-h-32 space-y-1 overflow-y-auto">
          {state.recipes.filter((recipe) => recipe.unlocked).length === 0 ? (
            <p className="rounded-lg bg-[#F3EAD8] px-2 py-1.5 text-[10px] font-bold text-[#4A3525]">No café recipes unlocked yet.</p>
          ) : state.recipes.filter((recipe) => recipe.unlocked).map((recipe) => {
            const quantity = state.cafeStock?.[recipe.id] || 0;
            return (
              <div
                key={recipe.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#F3EAD8]/80 px-2 py-1"
              >
                <span className="min-w-0 truncate text-[10px] font-bold text-[#4A3525]">
                  {recipe.emoji} {recipe.name}
                </span>
                {quantity > 0 ? (
                  <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-extrabold ${
                    quantity <= 2 ? 'bg-[#FDE68A] text-[#4A3525]' : 'bg-[#8EA276] text-white'
                  }`}>
                    ×{quantity} · {recipe.unitPrice}g
                  </span>
                ) : (
                  <span className="shrink-0 rounded-md bg-rose-100 px-1.5 py-0.5 text-[9px] font-extrabold text-rose-800">
                    Sold Out!
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Appliance Cooking & Upgrade Modal */}
      {openAppliance && (
        <ApplianceModal target={openAppliance} onClose={() => setOpenAppliance(null)} />
      )}
    </div>
  );
}
