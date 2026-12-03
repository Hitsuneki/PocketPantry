import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Move,
  RotateCcw,
  RotateCw,
  ShoppingBasket,
  Sparkles,
  Undo2,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  APPLIANCE_TYPES,
  FLOOR_SWATCHES,
  GRID_SIZE,
  WALL_HEIGHT,
  WALL_SWATCHES,
} from '../../data/seedData';
import { CUSTOMIZATION_THEMES, THEMED_PLACEABLE_ITEMS } from '../../data/cafeCustomizationCatalog';
import { getApplianceAssetUrl, getFurnitureAssetUrl } from '../../data/cafeAssetManifest';
import { useGame } from '../../context/useGame';
import GameIcon from '../assets/GameIcon';
import { getAdjacentTile } from '../../utils/seatingValidator';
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
    storageInfo,
    pushToast,
    applyCafeTheme,
    placeTileObject,
    placeStashedItem,
    moveTileObject,
    removeTileObject,
    rotateObject,
    setFloorSwatch,
    setWallSwatch,
    restoreCafeLayout,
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
  const [autoCutaway, setAutoCutaway] = useState(true);
  const [moveSource, setMoveSource] = useState(null);
  const [undoCount, setUndoCount] = useState(0);
  const isPaintingRef = useRef(false);
  const strokeSnapshotRef = useRef(null);
  const strokeChangedRef = useRef(false);
  const undoHistoryRef = useRef([]);
  const wasCustomizingRef = useRef(state.customizeOpen);

  const captureLayout = useCallback(() => ({
    grid: structuredClone(state.grid),
    wallSwatch: state.wallSwatch,
    wallSegments: structuredClone(state.wallSegments || {}),
    stash: structuredClone(state.stash || []),
    gold: state.player.gold,
  }), [state.grid, state.wallSwatch, state.wallSegments, state.stash, state.player.gold]);

  const pushUndoSnapshot = useCallback((snapshot) => {
    undoHistoryRef.current = [...undoHistoryRef.current.slice(-39), snapshot || captureLayout()];
    setUndoCount(undoHistoryRef.current.length);
  }, [captureLayout]);

  const finishPaintStroke = useCallback(() => {
    if (!isPaintingRef.current) return;
    isPaintingRef.current = false;
    if (strokeChangedRef.current && strokeSnapshotRef.current) {
      pushUndoSnapshot(strokeSnapshotRef.current);
    }
    strokeSnapshotRef.current = null;
    strokeChangedRef.current = false;
  }, [pushUndoSnapshot]);

  const undoLastAction = useCallback(() => {
    const snapshot = undoHistoryRef.current.pop();
    if (!snapshot) return;
    restoreCafeLayout(snapshot);
    setUndoCount(undoHistoryRef.current.length);
    setSelectedTile(null);
    setMoveSource(null);
  }, [restoreCafeLayout]);

  useEffect(() => {
    window.addEventListener('pointerup', finishPaintStroke);
    return () => window.removeEventListener('pointerup', finishPaintStroke);
  }, [finishPaintStroke]);

  useEffect(() => {
    if (!state.customizeOpen && wasCustomizingRef.current) {
      finishPaintStroke();
      undoHistoryRef.current = [];
      setUndoCount(0);
      setMoveSource(null);
    }
    wasCustomizingRef.current = state.customizeOpen;
  }, [state.customizeOpen, finishPaintStroke]);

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
      const hScale = (el.clientHeight - (state.customizeOpen ? 340 : 130)) / SCENE_H;
      const next = Math.max(0.5, Math.min(1.12, Math.min(wScale, hScale)));
      setFitScale(next);
    };
    updateScale();
    const obs = new ResizeObserver(updateScale);
    obs.observe(el);
    return () => obs.disconnect();
  }, [state.customizeOpen]);

  // Spacebar Pan + Strict Customization-Only 'R' Rotation
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && state.customizeOpen) {
        e.preventDefault();
        undoLastAction();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setIsSpacePressed(true);
        return;
      }

      if ((e.key === 'r' || e.key === 'R') && state.customizeOpen) {
        const target = hoveredTile || selectedTile;
        if (target && state.grid?.[target.row]?.[target.col]?.objectType) {
          pushUndoSnapshot();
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
  }, [
    hoveredTile,
    selectedTile,
    state.grid,
    state.customizeOpen,
    rotateObject,
    rotateBrushFacing,
    pushUndoSnapshot,
    undoLastAction,
  ]);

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

  const selectedThemeAsset = THEMED_PLACEABLE_ITEMS.find(
    (item) => item.id === state.selectedTool.itemId
  );
  const selectedBaseType =
    selectedThemeAsset?.baseType ||
    state.selectedTool.baseType ||
    state.selectedTool.itemId;

  const markUndoBeforeChange = () => {
    if (isPaintingRef.current) {
      strokeChangedRef.current = true;
    } else {
      pushUndoSnapshot();
    }
  };

  const handleTileClick = (row, col) => {
    if (isSpacePressed || isPanning) return;
    const cell = state.grid[row][col];

    if (state.customizeOpen) {
      const { tab, itemId, stashId, facing, toolMode = 'place' } = state.selectedTool;

      if (toolMode === 'move') {
        if (moveSource) {
          if (!cell.objectType && (moveSource.row !== row || moveSource.col !== col)) {
            markUndoBeforeChange();
            moveTileObject(moveSource.row, moveSource.col, row, col);
            setMoveSource(null);
            setSelectedTile({ row, col });
          } else if (cell.objectType) {
            setMoveSource({ row, col });
            setSelectedTile({ row, col });
          }
        } else if (cell.objectType) {
          setMoveSource({ row, col });
          setSelectedTile({ row, col });
        }
        return;
      }

      if (toolMode === 'stash' || itemId === 'eraser') {
        if (cell.objectType) {
          markUndoBeforeChange();
          removeTileObject(row, col);
          if (selectedTile?.row === row && selectedTile?.col === col) setSelectedTile(null);
        }
        return;
      }

      if (tab === 'floors') {
        if (itemId && cell.floorSwatch !== itemId) {
          markUndoBeforeChange();
          setFloorSwatch(row, col, itemId);
        }
        return;
      }

      if (tab === 'walls') {
        return;
      }

      if (tab === 'stash') {
        if (cell.objectType) {
          setSelectedTile({ row, col });
          return;
        }
        if (stashId) {
          markUndoBeforeChange();
          placeStashedItem(row, col, stashId, facing);
          setSelectedTile({ row, col });
        }
        return;
      }

      if (['tables', 'chairs', 'counters_storage', 'appliances', 'furniture'].includes(tab)) {
        if (cell.objectType) {
          setSelectedTile({ row, col });
          return;
        }

        if (!selectedBaseType) return;
        markUndoBeforeChange();
        placeTileObject(row, col, selectedBaseType, facing, {
          theme_id: selectedThemeAsset?.theme_id || state.selectedTool.theme_id,
          variant_id: selectedThemeAsset?.variant_id || state.selectedTool.variant_id,
        });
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

  const handleTilePointerDown = (event, row, col) => {
    if (!state.customizeOpen || event.button !== 0) return;
    event.preventDefault();
    if (
      state.selectedTool.toolMode !== 'move' &&
      state.selectedTool.toolMode !== 'stash' &&
      ['floors', 'walls'].includes(state.selectedTool.tab)
    ) {
      isPaintingRef.current = true;
      strokeSnapshotRef.current = captureLayout();
      strokeChangedRef.current = false;
    }
    handleTileClick(row, col);
  };

  const handleWallPointerDown = (event, side, index) => {
    if (!state.customizeOpen || state.selectedTool.tab !== 'walls' || event.button !== 0) return;
    event.preventDefault();
    isPaintingRef.current = true;
    strokeSnapshotRef.current = captureLayout();
    strokeChangedRef.current = false;
    const key = `${side}-${index}`;
    if ((state.wallSegments || {})[key] !== state.selectedTool.itemId) {
      strokeChangedRef.current = true;
      setWallSwatch(state.selectedTool.itemId, key);
    }
  };

  const handleWallPointerEnter = (side, index) => {
    if (!isPaintingRef.current || state.selectedTool.tab !== 'walls') return;
    const key = `${side}-${index}`;
    if ((state.wallSegments || {})[key] !== state.selectedTool.itemId) {
      strokeChangedRef.current = true;
      setWallSwatch(state.selectedTool.itemId, key);
    }
  };

  const handleRotateAction = () => {
    if (!state.customizeOpen) return;
    const target = selectedTile || hoveredTile;
    if (target && state.grid?.[target.row]?.[target.col]?.objectType) {
      pushUndoSnapshot();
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
  const floorCutaway = state.customizeOpen && autoCutaway && state.selectedTool?.tab === 'floors';
  const counterCount = (state.grid || []).flat().filter((cell) => cell.objectType === 'counter').length;
  const storageCapacity = storageInfo?.capacities?.total || 0;
  const selectedTab = state.selectedTool?.tab;
  const selectedBaseObject =
    selectedThemeAsset?.baseType || state.selectedTool?.baseType || state.selectedTool?.itemId;
  const quickApplyTheme = CUSTOMIZATION_THEMES.find(
    (theme) => theme.id === state.selectedTool?.activeThemeId
  );

  const shouldCutObject = (cell, row, col) => {
    if (!state.customizeOpen || !autoCutaway) return false;
    if (['move', 'stash'].includes(state.selectedTool?.toolMode)) return false;
    if (selectedTab === 'floors') return true;
    if (selectedTab === 'walls') return row < 2 || col < 2;
    if (selectedTab === 'tables' || selectedTab === 'chairs') {
      return !['table', 'chair'].includes(cell.objectType);
    }
    if (selectedTab === 'appliances') return cell.objectType !== selectedBaseObject;
    if (selectedTab === 'counters_storage') {
      return !['counter', 'refrigerator', 'woven_basket', 'pantry_crate', 'decor'].includes(cell.objectType);
    }
    if (selectedTab === 'stash') return true;
    return false;
  };

  const stashSelection =
    state.customizeOpen && state.selectedTool.tab === 'stash' && state.selectedTool.stashId
      ? (state.stash || []).find((s) => s.stashId === state.selectedTool.stashId)
      : null;
  const previewObjectType = stashSelection
    ? stashSelection.objectType
    : state.customizeOpen &&
        ['tables', 'chairs', 'counters_storage', 'appliances', 'furniture'].includes(state.selectedTool.tab) &&
        state.selectedTool.itemId !== 'eraser'
      ? selectedBaseObject
      : null;
  const previewThemeId = stashSelection?.theme_id || selectedThemeAsset?.theme_id || state.selectedTool.theme_id;
  const previewVariantId =
    stashSelection?.variant_id || selectedThemeAsset?.variant_id || state.selectedTool.variant_id;
  const previewThemeFilter = CUSTOMIZATION_THEMES.find((theme) => theme.id === previewThemeId)?.filter;
  const previewAssetUrl = APPLIANCE_TYPES.includes(previewObjectType) || previewObjectType === 'refrigerator'
    ? getApplianceAssetUrl(
        previewObjectType,
        previewThemeId || state.selectedTool.activeThemeId || 'cozy_cartoon',
        state.selectedTool.facing,
        previewVariantId
      )
    : getFurnitureAssetUrl(
        previewObjectType,
        previewThemeId || state.selectedTool.activeThemeId || 'cozy_cartoon',
        state.selectedTool.facing,
        previewVariantId
      );
  const previewCell = hoveredTile ? state.grid[hoveredTile.row]?.[hoveredTile.col] : null;
  const previewSeatTarget = previewObjectType === 'chair' && hoveredTile
    ? getAdjacentTile(hoveredTile.row, hoveredTile.col, state.selectedTool.facing)
    : null;
  const previewPairedWithTable = Boolean(
    previewSeatTarget &&
    state.grid[previewSeatTarget.row]?.[previewSeatTarget.col]?.objectType === 'table'
  );
  const previewValid = Boolean(
    previewCell &&
    !previewCell.objectType &&
    (previewObjectType !== 'chair' || previewPairedWithTable)
  );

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
      {state.customizeOpen ? (
        <div className="pointer-events-auto absolute left-3 right-[190px] top-3 z-30 flex flex-col items-center gap-1.5">
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB]/95 p-1.5 shadow-md backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setAutoCutaway((enabled) => !enabled)}
              aria-pressed={autoCutaway}
              className={`rounded-xl border-2 border-[#4A3525] px-2.5 py-1.5 text-xs font-extrabold ${
                autoCutaway ? 'bg-[#8EA276] text-white' : 'bg-[#F3EAD8] text-[#4A3525]'
              }`}
            >
              Auto Cutaway: {autoCutaway ? 'ON' : 'OFF'}
            </button>
            {[
              { id: 'place', label: 'Place / Paint', Icon: 'customize' },
              { id: 'move', label: 'Move', Icon: Move },
              { id: 'stash', label: 'Stash', Icon: 'stash' },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMoveSource(null);
                  setSelectedTool({ toolMode: id });
                }}
                aria-pressed={(state.selectedTool.toolMode || 'place') === id}
                className={`flex cursor-pointer items-center gap-1 rounded-xl border-2 border-[#4A3525] px-2.5 py-1.5 text-xs font-extrabold ${
                  (state.selectedTool.toolMode || 'place') === id
                    ? 'bg-[#FDE68A] text-[#4A3525]'
                    : 'bg-[#F3EAD8] text-[#4A3525]'
                }`}
              >
                {typeof Icon === 'string' ? (
                  <GameIcon name={Icon} className="h-3.5 w-3.5" />
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}{' '}
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleRotateAction}
              title="Rotate selected or hovered item (R)"
              className="flex cursor-pointer items-center gap-1 rounded-xl border-2 border-[#4A3525] bg-[#F3EAD8] px-2.5 py-1.5 text-xs font-extrabold text-[#4A3525]"
            >
              <RotateCw className="h-3.5 w-3.5" /> Rotate (R)
            </button>
            <span className="rounded-xl bg-[#F3EAD8] px-2 py-1.5 text-[10px] font-extrabold text-[#4A3525]">
              Facing {state.selectedTool.facing}
            </span>
            <button
              type="button"
              onClick={undoLastAction}
              disabled={undoCount === 0}
              className="flex cursor-pointer items-center gap-1 rounded-xl border-2 border-[#4A3525] bg-[#F3EAD8] px-2.5 py-1.5 text-xs font-extrabold text-[#4A3525] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </button>
            {quickApplyTheme && (
              <button
                type="button"
                onClick={() => {
                  pushUndoSnapshot();
                  applyCafeTheme(quickApplyTheme.id);
                  pushToast(`${quickApplyTheme.name} theme applied to your Café.`, 'emerald');
                }}
                className="cursor-pointer rounded-xl border-2 border-[#4A3525] bg-[#D99B52] px-2.5 py-1.5 text-xs font-extrabold text-[#4A3525]"
              >
                Apply {quickApplyTheme.name}
              </button>
            )}
            <div className="flex items-center gap-1 rounded-xl border border-[#4A3525]/30 bg-[#F3EAD8] px-1.5 py-1">
              <button
                type="button"
                onClick={() => setUserZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))}
                className="cursor-pointer rounded-full p-0.5 text-[#4A3525]"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setUserZoom((z) => Math.min(1.65, +(z + 0.1).toFixed(2)))}
                className="cursor-pointer rounded-full p-0.5 text-[#4A3525]"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span className="rounded-full border border-[#4A3525]/40 bg-[#FFFBEB]/95 px-2.5 py-1 text-[10px] font-extrabold text-[#4A3525]">
              Valid Seats: {seating.activeSeats}
            </span>
            <span className={`rounded-full border border-[#4A3525]/40 px-2.5 py-1 text-[10px] font-extrabold ${
              counterCount === 0 ? 'bg-amber-200 text-amber-950' : 'bg-[#FFFBEB]/95 text-[#4A3525]'
            }`}>
              Counters: {counterCount}
            </span>
            <span className="rounded-full border border-[#4A3525]/40 bg-[#FFFBEB]/95 px-2.5 py-1 text-[10px] font-extrabold text-[#4A3525]">
              Storage Cap: {storageCapacity}
            </span>
            {moveSource && (
              <span className="rounded-full bg-[#FDE68A] px-2.5 py-1 text-[10px] font-extrabold text-[#4A3525]">
                Picked up item · choose an empty tile
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="pointer-events-none absolute left-1/2 top-4 z-30 flex -translate-x-1/2 flex-col items-center gap-1.5">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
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
        </div>
      )}

      {/* Isometric Café Stage */}
      <div
        className={`relative shrink-0 origin-center transition-transform ${
          isPanning ? 'duration-0' : 'duration-150'
        }`}
        style={{
          width: `${SCENE_W}px`,
          height: `${SCENE_H}px`,
          transform: `translate(${panOffset.x}px, ${panOffset.y + (state.customizeOpen ? -72 : 0)}px) scale(${effectiveScale})`,
        }}
      >
        {/* 1. 7x12 Back Walls */}
        <div
          className={`transition-opacity duration-200 ${
            (state.wallCutaway && !state.customizeOpen) ||
            (state.customizeOpen && autoCutaway && selectedTab === 'floors')
              ? 'opacity-20'
              : 'opacity-100'
          }`}
        >
          {Array.from({ length: GRID_SIZE }).map((_, idx) => {
            const leftTilePos = getTileScreenPos(idx, 0);
            const rightTilePos = getTileScreenPos(0, idx);
            const leftSwatch =
              WALL_SWATCHES.find((swatch) => swatch.id === state.wallSegments?.[`left-${idx}`]) ||
              wallSwatch;
            const rightSwatch =
              WALL_SWATCHES.find((swatch) => swatch.id === state.wallSegments?.[`right-${idx}`]) ||
              wallSwatch;
            const canPaintWalls = state.customizeOpen && state.selectedTool.tab === 'walls';
            return (
              <div key={`walls-${idx}`}>
                <div
                  onPointerDown={(event) => handleWallPointerDown(event, 'left', idx)}
                  onPointerEnter={() => handleWallPointerEnter('left', idx)}
                  className={`absolute ${canPaintWalls ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'}`}
                  style={{
                    left: `${leftTilePos.x - TILE_W / 2}px`,
                    top: `${leftTilePos.y - WALL_TOTAL_H}px`,
                    zIndex: idx,
                    filter: canPaintWalls ? 'drop-shadow(0 0 4px #8EA276)' : undefined,
                  }}
                >
                  {leftSwatch?.assetUrl ? (
                    <img
                      src={leftSwatch.assetUrl}
                      alt=""
                      draggable="false"
                      className="pointer-events-none block h-[176px] w-[44px]"
                    />
                  ) : (
                    <IsoWallSegment side="left" index={idx} swatch={leftSwatch} />
                  )}
                </div>
                <div
                  onPointerDown={(event) => handleWallPointerDown(event, 'right', idx)}
                  onPointerEnter={() => handleWallPointerEnter('right', idx)}
                  className={`absolute ${canPaintWalls ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'}`}
                  style={{
                    left: `${rightTilePos.x}px`,
                    top: `${rightTilePos.y - WALL_TOTAL_H}px`,
                    zIndex: idx,
                    filter: canPaintWalls ? 'drop-shadow(0 0 4px #8EA276)' : undefined,
                  }}
                >
                  {rightSwatch?.assetUrl ? (
                    <img
                      src={rightSwatch.assetUrl}
                      alt=""
                      draggable="false"
                      className="pointer-events-none block h-[176px] w-[44px]"
                      style={{ transform: 'scaleX(-1)' }}
                    />
                  ) : (
                    <IsoWallSegment side="right" index={idx} swatch={rightSwatch} />
                  )}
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
                onPointerEnter={() => {
                  setHoveredTile({ row, col });
                  if (isPaintingRef.current && state.selectedTool.tab === 'floors') {
                    handleTileClick(row, col);
                  }
                }}
                onPointerLeave={() =>
                  setHoveredTile((prev) =>
                    prev?.row === row && prev?.col === col ? null : prev
                  )
                }
                onPointerDown={(event) => handleTilePointerDown(event, row, col)}
                onClick={() => !state.customizeOpen && handleTileClick(row, col)}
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
                  assetKey={`${row}-${col}`}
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
        {previewObjectType && hoveredTile && state.selectedTool.toolMode !== 'move' && state.selectedTool.toolMode !== 'stash' && (
          <>
            <svg
              className="pointer-events-none absolute"
              width={TILE_W}
              height={TILE_H}
              viewBox="0 0 84 42"
              style={{
                left: `${getTileScreenPos(hoveredTile.row, hoveredTile.col).x - TILE_W / 2}px`,
                top: `${getTileScreenPos(hoveredTile.row, hoveredTile.col).y}px`,
                zIndex: 499 + hoveredTile.row + hoveredTile.col,
              }}
            >
              <polygon
                points="42,1 83,21 42,41 1,21"
                fill={previewValid ? '#8EA276' : '#C86D51'}
                fillOpacity="0.35"
                stroke={previewValid ? '#4F6D4E' : '#9A3412'}
                strokeWidth="3"
              />
            </svg>
            <div
              className="pointer-events-none absolute opacity-60"
              style={{
                left: `${getTileScreenPos(hoveredTile.row, hoveredTile.col).x}px`,
                top: `${getTileScreenPos(hoveredTile.row, hoveredTile.col).y + TILE_H / 2}px`,
                transform: 'translate(-50%, -66px)',
                zIndex: 500 + hoveredTile.row + hoveredTile.col,
              }}
            >
              <div style={{ filter: previewAssetUrl ? undefined : previewThemeFilter || undefined }}>
                <IsoObjectSprite
                  type={previewObjectType}
                  facing={state.selectedTool.facing}
                  assetUrl={previewAssetUrl}
                />
              </div>
              <div className="absolute left-1/2 top-[44px] -translate-x-1/2">
                <FacingBadgeArrow facing={state.selectedTool.facing} type={previewObjectType} />
              </div>
              {previewPairedWithTable && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#4A3525] bg-[#8EA276] px-2 py-0.5 text-[9px] font-extrabold text-white shadow">
                  <Check className="mr-0.5 inline h-3 w-3" /> Paired with Table!
                </span>
              )}
            </div>
          </>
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
            const usesApplianceArt = isAppliance || cell.objectType === 'refrigerator';
            const isChair = cell.objectType === 'chair';
            const chairValid = isChair ? seating.chairStatus[`${row},${col}`] : true;
            const isSelected =
              state.customizeOpen && selectedTile?.row === row && selectedTile?.col === col;
            const isHovered =
              state.customizeOpen && hoveredTile?.row === row && hoveredTile?.col === col;
            const cutAway = shouldCutObject(cell, row, col);
            const objectThemeFilter =
              CUSTOMIZATION_THEMES.find((theme) => theme.id === cell.theme_id)?.filter;
            const objectAssetUrl = usesApplianceArt
              ? getApplianceAssetUrl(
                  cell.objectType,
                  cell.theme_id || 'cozy_cartoon',
                  cell.facing,
                  cell.variant_id
                )
              : getFurnitureAssetUrl(
                  cell.objectType,
                  cell.theme_id || 'cozy_cartoon',
                  cell.facing,
                  cell.variant_id
                );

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
                  cutAway ? 'pointer-events-none opacity-20' : 'cursor-pointer'
                } ${isSelected ? 'scale-105' : ''}`}
                style={{
                  left: `${x}px`,
                  top: `${y + TILE_H / 2}px`,
                  transform: 'translate(-50%, -66px)',
                  zIndex: 100 + (row + col) * 10 + 4,
                }}
              >
                <div style={{ filter: objectAssetUrl ? undefined : objectThemeFilter || undefined }}>
                  <IsoObjectSprite
                    type={cell.objectType}
                    facing={cell.facing}
                    isCooking={cookingSlots.length > 0}
                    isReady={readyCount > 0}
                    assetUrl={objectAssetUrl}
                  />
                </div>

                {/* Facing Arrow Hint ONLY in Customize Mode */}
                {state.customizeOpen && (isSelected || isHovered) && (
                  <div className="pointer-events-none absolute left-1/2 top-[44px] -translate-x-1/2">
                    <FacingBadgeArrow facing={cell.facing} type={cell.objectType} />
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
        {!state.customizeOpen && (state.customers || []).map((cust) => {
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
                  <GameIcon name="gold" className="h-3 w-3" />
                  <span>{bonuses.hasActiveCashier ? 'Checking Out...' : 'Collect!'}</span>
                </button>
              )}
            </div>
          );
        })}

        {/* 7. Active Pet */}
        {!state.customizeOpen && equippedPet && petTile && (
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
        {!state.customizeOpen && activeShiftStaff.map((member) => {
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
        {!state.customizeOpen && (state.floatingPopups || [])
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

      {!state.customizeOpen && <aside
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
      </aside>}

      {/* Appliance Cooking & Upgrade Modal */}
      {openAppliance && (
        <ApplianceModal target={openAppliance} onClose={() => setOpenAppliance(null)} />
      )}
    </div>
  );
}
