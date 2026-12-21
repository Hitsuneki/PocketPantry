import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  DoorClosed,
  DoorOpen,
  MousePointer,
  Move,
  RotateCcw,
  RotateCw,
  ShoppingBasket,
  Trash2,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  APPLIANCE_TYPES,
  FACING_ORDER,
  FLOOR_SWATCHES,
  GRID_SIZE,
  WALL_HEIGHT,
  WALL_SWATCHES,
} from '../../data/seedData';
import {
  CAFE_BACKGROUND,
  CUSTOMIZATION_THEMES,
  THEMED_PLACEABLE_ITEMS,
} from '../../data/cafeCustomizationCatalog';
import { getApplianceAssetUrl, getFurnitureAssetUrl, getStainAssetUrl } from '../../data/cafeAssetManifest';
import { useGame } from '../../context/useGame';
import GameArtIcon from '../assets/GameArtIcon';
import GameIcon from '../assets/GameIcon';
import { getAdjacentTile } from '../../utils/seatingValidator';
import {
  APPLIANCE_WORKSTATION,
  getCleanlinessTone,
  getGrimeOpacity,
  getStationCleanliness,
} from '../../utils/workstationCleanliness';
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

export default function CafeViewport({ selectedTile, setSelectedTile }) {
  const {
    state,
    now,
    seating,
    bonuses,
    spatialBonuses,
    storageInfo,
    pushToast,
    placeTileObject,
    placeStashedItem,
    moveTileObject,
    removeTileObject,
    rotateObject,
    setFloorSwatch,
    setWallSwatch,
    setEntranceMarker,
    setExitMarker,
    restoreCafeLayout,
    cleanSparkle,
    cleanDirtyTable,
    checkoutCustomer,
    toggleCafeOpen,
    toggleWallCutaway,
    rotateBrushFacing,
    setSelectedTool,
    openDialogue,
  } = useGame();

  const containerRef = useRef(null);
  const [viewportSize, setViewportSize] = useState({ width: 1280, height: 720 });
  const [fitScale, setFitScale] = useState(0.9);
  const [userZoom, setUserZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef(null);
  const pinchStartRef = useRef(null);
  const MAX_USER_ZOOM = 1.8;

  // Never allow zooming out past the background image's edges
  const minEffectiveScale = useMemo(() => {
    const coverW = viewportSize.width / CAFE_BACKGROUND.width;
    const coverH = viewportSize.height / CAFE_BACKGROUND.height;
    return Math.max(0.35, coverW, coverH);
  }, [viewportSize.width, viewportSize.height]);

  const minUserZoom = useMemo(
    () => +(minEffectiveScale / Math.max(0.1, fitScale)).toFixed(3),
    [minEffectiveScale, fitScale]
  );

  const effectiveScale = Math.max(
    minEffectiveScale,
    Math.min(Math.max(minEffectiveScale * 2.2, 1.8), fitScale * userZoom)
  );

  const clampCameraTranslate = useCallback(
    (tx, ty, scale = effectiveScale) => {
      const bgRelLeft = CAFE_BACKGROUND.left - SCENE_W / 2;
      const bgRelRight = CAFE_BACKGROUND.left + CAFE_BACKGROUND.width - SCENE_W / 2;
      const bgRelTop = CAFE_BACKGROUND.top - SCENE_H / 2;
      const bgRelBottom = CAFE_BACKGROUND.top + CAFE_BACKGROUND.height - SCENE_H / 2;

      const minTx = viewportSize.width / 2 - bgRelRight * scale;
      const maxTx = -viewportSize.width / 2 - bgRelLeft * scale;
      const minTy = viewportSize.height / 2 - bgRelBottom * scale;
      const maxTy = -viewportSize.height / 2 - bgRelTop * scale;

      const clampedX =
        minTx <= maxTx ? Math.max(minTx, Math.min(maxTx, tx)) : (minTx + maxTx) / 2;
      const clampedY =
        minTy <= maxTy ? Math.max(minTy, Math.min(maxTy, ty)) : (minTy + maxTy) / 2;

      return { x: clampedX, y: clampedY };
    },
    [effectiveScale, viewportSize.height, viewportSize.width]
  );

  const customizeShiftX = state.customizeOpen ? -185 : 0;
  const customizeShiftY = state.customizeOpen ? 18 : 0;

  const clampPan = useCallback(
    (panX, panY, scale = effectiveScale) => {
      const clamped = clampCameraTranslate(
        panX + customizeShiftX,
        panY + customizeShiftY,
        scale
      );
      return {
        x: clamped.x - customizeShiftX,
        y: clamped.y - customizeShiftY,
      };
    },
    [clampCameraTranslate, customizeShiftX, customizeShiftY, effectiveScale]
  );

  const clampedCamera = clampCameraTranslate(
    panOffset.x + customizeShiftX,
    panOffset.y + customizeShiftY,
    effectiveScale
  );
  const clampedUserZoom = Math.max(minUserZoom, Math.min(MAX_USER_ZOOM, userZoom));

  const [hoveredTile, setHoveredTile] = useState(null);
  const [openAppliance, setOpenAppliance] = useState(null);
  const [autoCutaway, setAutoCutaway] = useState(true);
  const [moveSource, setMoveSource] = useState(null);
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);
  const isPaintingRef = useRef(false);
  const strokeSnapshotRef = useRef(null);
  const strokeChangedRef = useRef(false);
  const undoHistoryRef = useRef([]);
  const redoHistoryRef = useRef([]);
  const wasCustomizingRef = useRef(state.customizeOpen);

  const captureLayout = useCallback(() => ({
    grid: structuredClone(state.grid),
    wallSwatch: state.wallSwatch,
    wallSegments: structuredClone(state.wallSegments || {}),
    entrancePos: structuredClone(state.entrancePos || null),
    exitPos: structuredClone(state.exitPos || null),
    stash: structuredClone(state.stash || []),
    gold: state.player.gold,
  }), [state.grid, state.wallSwatch, state.wallSegments, state.entrancePos, state.exitPos, state.stash, state.player.gold]);

  const pushUndoSnapshot = useCallback((snapshot) => {
    undoHistoryRef.current = [...undoHistoryRef.current.slice(-39), snapshot || captureLayout()];
    redoHistoryRef.current = [];
    setUndoCount(undoHistoryRef.current.length);
    setRedoCount(0);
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
    redoHistoryRef.current = [...redoHistoryRef.current.slice(-39), captureLayout()];
    restoreCafeLayout(snapshot);
    setUndoCount(undoHistoryRef.current.length);
    setRedoCount(redoHistoryRef.current.length);
    setSelectedTile(null);
    setMoveSource(null);
  }, [captureLayout, restoreCafeLayout]);

  const redoLastAction = useCallback(() => {
    const snapshot = redoHistoryRef.current.pop();
    if (!snapshot) return;
    undoHistoryRef.current = [...undoHistoryRef.current.slice(-39), captureLayout()];
    restoreCafeLayout(snapshot);
    setUndoCount(undoHistoryRef.current.length);
    setRedoCount(redoHistoryRef.current.length);
    setSelectedTile(null);
    setMoveSource(null);
  }, [captureLayout, restoreCafeLayout]);

  useEffect(() => {
    window.addEventListener('pointerup', finishPaintStroke);
    return () => window.removeEventListener('pointerup', finishPaintStroke);
  }, [finishPaintStroke]);

  useEffect(() => {
    if (!state.customizeOpen && wasCustomizingRef.current) {
      finishPaintStroke();
      undoHistoryRef.current = [];
      redoHistoryRef.current = [];
      setUndoCount(0);
      setRedoCount(0);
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

  // Responsive scene scaling (reserves space for 340px left drawer when customizing)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const updateScale = () => {
      setViewportSize({ width: el.clientWidth || 1280, height: el.clientHeight || 720 });
      const availW = state.customizeOpen ? el.clientWidth - 380 : el.clientWidth - 110;
      const availH = el.clientHeight - (state.customizeOpen ? 190 : 130);
      const wScale = Math.max(0.35, availW / SCENE_W);
      const hScale = Math.max(0.35, availH / SCENE_H);
      const next = Math.max(0.48, Math.min(1.12, Math.min(wScale, hScale)));
      setFitScale(next);
    };
    updateScale();
    const obs = new ResizeObserver(updateScale);
    obs.observe(el);
    return () => obs.disconnect();
  }, [state.customizeOpen]);

  const handleRotateAction = useCallback(() => {
    if (!state.customizeOpen) return;
    const target = selectedTile || hoveredTile;
    if (target) {
      const isEntrance =
        state.entrancePos &&
        state.entrancePos.row === target.row &&
        state.entrancePos.col === target.col;
      const isExit =
        state.exitPos &&
        state.exitPos.row === target.row &&
        state.exitPos.col === target.col;
      if (state.grid?.[target.row]?.[target.col]?.objectType) {
        pushUndoSnapshot();
        rotateObject(target.row, target.col);
        return;
      }
      if (isEntrance) {
        pushUndoSnapshot();
        const nextFacing =
          FACING_ORDER[(FACING_ORDER.indexOf(state.entrancePos.facing || 'S') + 1) % FACING_ORDER.length];
        setEntranceMarker({ ...state.entrancePos, facing: nextFacing });
        return;
      }
      if (isExit) {
        pushUndoSnapshot();
        const nextFacing =
          FACING_ORDER[(FACING_ORDER.indexOf(state.exitPos.facing || 'S') + 1) % FACING_ORDER.length];
        setExitMarker({ ...state.exitPos, facing: nextFacing });
        return;
      }
    }
    rotateBrushFacing();
  }, [
    hoveredTile,
    pushUndoSnapshot,
    rotateBrushFacing,
    rotateObject,
    selectedTile,
    setEntranceMarker,
    setExitMarker,
    state.customizeOpen,
    state.entrancePos,
    state.exitPos,
    state.grid,
  ]);

  // Spacebar Pan + Customization Hotkeys (Esc, M, X, R, Ctrl+Z, Ctrl+Y)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

      if ((e.ctrlKey || e.metaKey) && state.customizeOpen) {
        const k = e.key.toLowerCase();
        if (k === 'z' && e.shiftKey) {
          e.preventDefault();
          redoLastAction();
          return;
        }
        if (k === 'z') {
          e.preventDefault();
          undoLastAction();
          return;
        }
        if (k === 'y') {
          e.preventDefault();
          redoLastAction();
          return;
        }
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setIsSpacePressed(true);
        return;
      }

      if (!state.customizeOpen) return;
      if (e.key === 'Escape') {
        setMoveSource(null);
        setSelectedTile(null);
        setSelectedTool({
          toolMode: 'select',
          tab: null,
          itemId: null,
          baseType: null,
          stashId: null,
          theme_id: null,
          variant_id: null,
        });
      } else if (e.key.toLowerCase() === 'm') {
        setMoveSource(null);
        setSelectedTool({ toolMode: 'move' });
      } else if (e.key.toLowerCase() === 'x') {
        setMoveSource(null);
        setSelectedTool({ toolMode: 'stash' });
      } else if (e.key.toLowerCase() === 'r') {
        handleRotateAction();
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
    state.customizeOpen,
    handleRotateAction,
    undoLastAction,
    redoLastAction,
    setSelectedTool,
  ]);

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setUserZoom((z) => {
      const nextZ = Math.max(minUserZoom, Math.min(MAX_USER_ZOOM, +(Math.max(minUserZoom, z) + delta).toFixed(2)));
      const nextScale = Math.max(minEffectiveScale, fitScale * nextZ);
      setPanOffset((p) => clampPan(p.x, p.y, nextScale));
      return nextZ;
    });
  };

  const handlePointerDown = (e) => {
    const interactiveTarget = e.target?.closest?.('button, a, input, select, textarea, [data-no-pan]');
    const isMiddleDrag = e.button === 1;
    const isSpaceDrag = isSpacePressed && e.button === 0;
    const isPlayCanvasDrag = !state.customizeOpen && e.button === 0 && !interactiveTarget;

    if (isMiddleDrag || isSpaceDrag || isPlayCanvasDrag) {
      e.preventDefault();
      setIsPanning(true);
      panStartRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: clampedCamera.x - customizeShiftX,
        origY: clampedCamera.y - customizeShiftY,
      };
    }
  };

  const handlePointerMove = (e) => {
    if (!isPanning || !panStartRef.current) return;
    const dx = e.clientX - panStartRef.current.startX;
    const dy = e.clientY - panStartRef.current.startY;
    setPanOffset(clampPan(panStartRef.current.origX + dx, panStartRef.current.origY + dy));
  };

  const handlePointerUp = () => {
    if (isPanning) {
      setIsPanning(false);
      panStartRef.current = null;
    }
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      const [t1, t2] = e.touches;
      pinchStartRef.current = {
        dist: Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY),
        origZoom: userZoom,
      };
      setIsPanning(false);
      panStartRef.current = null;
      return;
    }
    if (e.touches.length === 1 && !state.customizeOpen) {
      const interactiveTarget = e.target?.closest?.('button, a, input, select, textarea, [data-no-pan]');
      if (interactiveTarget) return;
      const t = e.touches[0];
      setIsPanning(true);
      panStartRef.current = {
        startX: t.clientX,
        startY: t.clientY,
        origX: clampedCamera.x - customizeShiftX,
        origY: clampedCamera.y - customizeShiftY,
      };
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const [t1, t2] = e.touches;
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      if (pinchStartRef.current.dist > 0) {
        const nextZoom = Math.max(
          minUserZoom,
          Math.min(
            MAX_USER_ZOOM,
            +(pinchStartRef.current.origZoom * (dist / pinchStartRef.current.dist)).toFixed(2)
          )
        );
        setUserZoom(nextZoom);
        setPanOffset((p) => clampPan(p.x, p.y, Math.max(minEffectiveScale, fitScale * nextZoom)));
      }
      return;
    }
    if (e.touches.length === 1 && isPanning && panStartRef.current) {
      const t = e.touches[0];
      const dx = t.clientX - panStartRef.current.startX;
      const dy = t.clientY - panStartRef.current.startY;
      setPanOffset(clampPan(panStartRef.current.origX + dx, panStartRef.current.origY + dy));
    }
  };

  const handleTouchEnd = () => {
    pinchStartRef.current = null;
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

      if (toolMode === 'select') {
        const hasMarker =
          (state.entrancePos?.row === row && state.entrancePos?.col === col) ||
          (state.exitPos?.row === row && state.exitPos?.col === col);
        setSelectedTile(cell.objectType || hasMarker ? { row, col } : null);
        return;
      }

      if (toolMode === 'move') {
        const hasEntrance =
          state.entrancePos && state.entrancePos.row === row && state.entrancePos.col === col;
        const hasExit = state.exitPos && state.exitPos.row === row && state.exitPos.col === col;

        if (moveSource) {
          if (moveSource.kind === 'entrance') {
            if (!cell.objectType) {
              markUndoBeforeChange();
              setEntranceMarker({ row, col, facing: moveSource.facing || 'S' });
              setMoveSource(null);
              setSelectedTile({ row, col });
            }
            return;
          }
          if (moveSource.kind === 'exit') {
            if (!cell.objectType) {
              markUndoBeforeChange();
              setExitMarker({ row, col, facing: moveSource.facing || 'S' });
              setMoveSource(null);
              setSelectedTile({ row, col });
            }
            return;
          }
          if (!cell.objectType && (moveSource.row !== row || moveSource.col !== col)) {
            markUndoBeforeChange();
            moveTileObject(moveSource.row, moveSource.col, row, col);
            setMoveSource(null);
            setSelectedTile({ row, col });
          } else if (cell.objectType) {
            setMoveSource({ kind: 'object', row, col });
            setSelectedTile({ row, col });
          }
        } else if (cell.objectType) {
          setMoveSource({ kind: 'object', row, col });
          setSelectedTile({ row, col });
        } else if (hasEntrance) {
          setMoveSource({ kind: 'entrance', row, col, facing: state.entrancePos.facing });
          setSelectedTile({ row, col });
        } else if (hasExit) {
          setMoveSource({ kind: 'exit', row, col, facing: state.exitPos.facing });
          setSelectedTile({ row, col });
        }
        return;
      }

      if (toolMode === 'stash' || itemId === 'eraser') {
        const hasEntrance =
          state.entrancePos && state.entrancePos.row === row && state.entrancePos.col === col;
        const hasExit = state.exitPos && state.exitPos.row === row && state.exitPos.col === col;
        if (cell.objectType) {
          markUndoBeforeChange();
          removeTileObject(row, col);
          if (selectedTile?.row === row && selectedTile?.col === col) setSelectedTile(null);
        } else if (hasEntrance) {
          markUndoBeforeChange();
          setEntranceMarker(null);
        } else if (hasExit) {
          markUndoBeforeChange();
          setExitMarker(null);
        }
        return;
      }

      if (tab === 'markers') {
        if (cell.objectType) {
          pushToast('Choose an open floor tile for Entrance / Exit!', 'rose');
          return;
        }
        markUndoBeforeChange();
        if (itemId === 'entrance_tile') {
          setEntranceMarker({ row, col, facing });
        } else if (itemId === 'exit_tile') {
          setExitMarker({ row, col, facing });
        }
        setSelectedTile({ row, col });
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

  const floorCutaway = state.customizeOpen && autoCutaway && state.selectedTool?.tab === 'floors';
  const counterCount = (state.grid || []).flat().filter((cell) => cell.objectType === 'counter').length;
  const counterStock = useMemo(() => {
    const stock = {};
    for (const row of state.grid || []) {
      for (const cell of row || []) {
        if (cell.objectType !== 'counter') continue;
        for (const slot of cell.counterState?.foodSlots || []) {
          stock[slot.recipeId] = (stock[slot.recipeId] || 0) + slot.quantity;
        }
      }
    }
    return stock;
  }, [state.grid]);
  const workspaceAppliances = useMemo(
    () =>
      (state.grid || []).flatMap((cells, row) =>
        (cells || [])
          .map((cell, col) =>
            APPLIANCE_TYPES.includes(cell.objectType) && cell.applianceState
              ? { cell, row, col }
              : null
          )
          .filter(Boolean)
      ),
    [state.grid]
  );
  const storageUsed = storageInfo?.usage?.totalUsed || 0;
  const storageCapacity = storageInfo?.capacities?.total || 0;
  const selectedTab = state.selectedTool?.tab;
  const selectedBaseObject =
    selectedThemeAsset?.baseType || state.selectedTool?.baseType || state.selectedTool?.itemId;
  const liveFacingTarget = useMemo(() => {
    const t = hoveredTile || selectedTile;
    if (t) {
      const objCell = state.grid?.[t.row]?.[t.col];
      if (objCell?.objectType) return objCell.facing;
      if (state.entrancePos?.row === t.row && state.entrancePos?.col === t.col) {
        return state.entrancePos.facing || 'S';
      }
      if (state.exitPos?.row === t.row && state.exitPos?.col === t.col) {
        return state.exitPos.facing || 'S';
      }
    }
    return state.selectedTool?.facing || 'S';
  }, [hoveredTile, selectedTile, state.grid, state.entrancePos, state.exitPos, state.selectedTool?.facing]);

  const stashSelection =
    state.customizeOpen && state.selectedTool.tab === 'stash' && state.selectedTool.stashId
      ? (state.stash || []).find((s) => s.stashId === state.selectedTool.stashId)
      : null;

  const shouldCutObject = (cell, row, col) => {
    if (!state.customizeOpen || !autoCutaway) return false;
    if (['move', 'stash'].includes(state.selectedTool?.toolMode)) return false;
    if (state.selectedTool?.itemId === 'eraser') return false;
    if (selectedTab === 'floors') return true;
    if (selectedTab === 'walls') return row < 2 || col < 2;
    if (selectedTab === 'stash') {
      return stashSelection?.objectType ? cell.objectType !== stashSelection.objectType : true;
    }
    if (['tables', 'chairs', 'counters_storage', 'appliances', 'furniture'].includes(selectedTab)) {
      return selectedBaseObject ? cell.objectType !== selectedBaseObject : false;
    }
    return false;
  };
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
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`relative flex h-full w-full touch-none items-center justify-center overflow-hidden bg-[#EAE1CD] select-none ${
        isPanning ? 'cursor-grabbing' : !state.customizeOpen || isSpacePressed ? 'cursor-grab' : ''
      }`}
    >
      {state.customizeOpen ? (
        <div className="pointer-events-none absolute left-4 right-[416px] top-[72px] z-30 flex flex-col items-center gap-2">
          {/* Live Telemetry & Utility Controls */}
          <div className="cozy-float pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-full px-3.5 py-2">
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                seating.activeSeats >= 1
                  ? 'bg-sage-soft text-sage-deep'
                  : 'bg-honey-soft text-espresso'
              }`}
            >
              Valid Seats: {seating.activeSeats}
            </span>
            <span className="cozy-chip">Facing: {liveFacingTarget}</span>
            <span className="cozy-chip">
              Storage: {storageUsed}/{storageCapacity}
            </span>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                spatialBonuses.entranceReady
                  ? 'bg-sage-soft text-sage-deep'
                  : 'bg-coral-soft text-coral'
              }`}
            >
              Door: {spatialBonuses.entranceReady ? 'Ready' : 'Missing'}
            </span>

            <div className="mx-1 h-4 w-px bg-dotted-line" />

            <button
              type="button"
              onClick={() => setAutoCutaway((enabled) => !enabled)}
              aria-pressed={autoCutaway}
              className={`cozy-pill px-3 py-1 text-[11px] ${
                autoCutaway ? 'cozy-pill-sage' : 'cozy-pill-soft'
              }`}
            >
              <GameIcon name="utility-visibility" className="h-3.5 w-3.5" />
              Cutaway: {autoCutaway ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={undoLastAction}
              disabled={undoCount === 0}
              title="Undo (Ctrl+Z)"
              className="cozy-pill cozy-pill-soft px-2.5 py-1 text-[11px]"
            >
              <GameIcon name="utility-back" className="h-3.5 w-3.5" /> Undo
            </button>
            <button
              type="button"
              onClick={redoLastAction}
              disabled={redoCount === 0}
              title="Redo (Ctrl+Y)"
              className="cozy-pill cozy-pill-soft px-2.5 py-1 text-[11px]"
            >
              <GameIcon name="topbar-arrow-right" className="h-3.5 w-3.5" /> Redo
            </button>
            <div className="flex items-center gap-1 rounded-full bg-slot px-2 py-0.5">
              <button
                type="button"
                disabled={clampedUserZoom <= minUserZoom + 0.005}
                onClick={() => {
                  const nextZ = Math.max(minUserZoom, +(clampedUserZoom - 0.1).toFixed(2));
                  setUserZoom(nextZ);
                  setPanOffset((p) => clampPan(p.x, p.y, Math.max(minEffectiveScale, fitScale * nextZ)));
                }}
                className="rounded-full p-1 text-ink-soft hover:bg-slot-ring disabled:opacity-40"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="text-[11px] font-extrabold tabular-nums text-espresso">
                {Math.round(clampedUserZoom * 100)}%
              </span>
              <button
                type="button"
                disabled={clampedUserZoom >= MAX_USER_ZOOM - 0.005}
                onClick={() => {
                  const nextZ = Math.min(MAX_USER_ZOOM, +(clampedUserZoom + 0.1).toFixed(2));
                  setUserZoom(nextZ);
                }}
                className="rounded-full p-1 text-ink-soft hover:bg-slot-ring disabled:opacity-40"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Spatial Aura & Action Hints */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {spatialBonuses.themeHarmony.active && (
              <span className="rounded-full bg-cocoa px-3 py-1 text-[11px] font-extrabold text-honey">
                <span className="inline-flex items-center gap-1">
                  <GameIcon name="effect-sparkle" className="h-3.5 w-3.5" />
                  {spatialBonuses.themeHarmony.themeName} Harmony: +15% Reputation Tips
                </span>
              </span>
            )}
            {spatialBonuses.oneWayFlow && (
              <span className="rounded-full bg-sage-soft px-3 py-1 text-[11px] font-extrabold text-sage-deep">
                One-Way Flow: +10% Service Speed
              </span>
            )}
            {spatialBonuses.isBottleneck && (
              <span className="rounded-full bg-honey-soft px-3 py-1 text-[11px] font-extrabold text-espresso">
                1-Tile Door Bottleneck (-20% Speed)
              </span>
            )}
            {spatialBonuses.hasWelcomeMat && (
              <span className="rounded-full bg-sage-soft px-3 py-1 text-[11px] font-extrabold text-sage-deep">
                Welcome Mat: -30% Floor Stains
              </span>
            )}
            {moveSource && (
              <span className="rounded-full bg-honey px-3.5 py-1 text-[11px] font-extrabold text-espresso">
                Moving {moveSource.kind === 'entrance' ? 'Entrance Mat' : moveSource.kind === 'exit' ? 'Exit Mat' : 'item'} · click an open floor tile
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="pointer-events-none absolute left-1/2 top-4 z-30 flex -translate-x-1/2 flex-col items-center gap-1.5 xl:top-14">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={toggleCafeOpen}
              aria-pressed={state.cafeOpen !== false}
              title={
                state.cafeOpen !== false
                  ? 'Café is open — click to close so staff can rest or you can focus on other tasks'
                  : 'Café is closed — click to reopen for woodland guests'
              }
              className={`cozy-pill px-3.5 py-1.5 text-xs ${
                state.cafeOpen !== false ? 'cozy-pill-sage' : 'cozy-pill-dark'
              }`}
            >
              {state.cafeOpen !== false ? (
                <DoorOpen className="h-4 w-4" />
              ) : (
                <DoorClosed className="h-4 w-4" />
              )}
              <span>{state.cafeOpen !== false ? 'Café Open' : 'Café Closed'}</span>
            </button>
            <div className="cozy-float flex items-center gap-2 rounded-full px-3.5 py-1.5">
              <Users className="h-4 w-4 text-sage-deep" />
              <span className="font-display text-xs font-bold text-espresso sm:text-sm">
                Active Seats: {seating.activeSeats}
              </span>
              {seating.invalidSeats > 0 && (
                <span className="rounded-full bg-coral px-2 py-0.5 text-[10px] font-extrabold text-white">
                  {seating.invalidSeats} Needs Table
                </span>
              )}
            </div>
            {state.cafeOpen === false && (
              <div className="rounded-full bg-honey-soft px-3.5 py-1.5 text-xs font-extrabold text-espresso">
                Closed — Staff Can Rest
              </div>
            )}
            {counterCount === 0 && (
              <div className="rounded-full bg-coral px-3.5 py-1.5 text-xs font-extrabold text-white">
                Missing Counter — Checkout Disabled!
              </div>
            )}
            {!spatialBonuses.entranceReady && (
              <div className="rounded-full bg-honey px-3.5 py-1.5 text-xs font-extrabold text-espresso">
                Missing Entrance / Exit — Customers Cannot Enter!
              </div>
            )}
            {spatialBonuses.themeHarmony.active && (
              <div className="rounded-full bg-cocoa px-3.5 py-1.5 text-xs font-extrabold text-honey">
                <span className="inline-flex items-center gap-1">
                  <GameIcon name="effect-sparkle" className="h-3.5 w-3.5" />
                  {spatialBonuses.themeHarmony.themeName} Harmony (+15% Rep)
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={toggleWallCutaway}
              className={`cozy-pill px-3.5 py-2 text-xs ${
                state.wallCutaway ? 'cozy-pill-dark' : 'cozy-float hover:bg-cream-light'
              }`}
            >
              <GameIcon name="utility-visibility" className="h-3.5 w-3.5" />
              <span>Wall Cutaway</span>
            </button>
            <div className="cozy-float flex items-center gap-1 rounded-full px-2 py-1">
              <button
                type="button"
                disabled={clampedUserZoom <= minUserZoom + 0.005}
                onClick={() => {
                  const nextZ = Math.max(minUserZoom, +(clampedUserZoom - 0.1).toFixed(2));
                  setUserZoom(nextZ);
                  setPanOffset((p) => clampPan(p.x, p.y, Math.max(minEffectiveScale, fitScale * nextZ)));
                }}
                className="rounded-full p-1 text-ink-soft hover:bg-slot disabled:opacity-40"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="hidden text-[10px] font-extrabold tabular-nums text-espresso sm:inline">
                {Math.round(clampedUserZoom * 100)}%
              </span>
              <button
                type="button"
                disabled={clampedUserZoom >= MAX_USER_ZOOM - 0.005}
                onClick={() => {
                  const nextZ = Math.min(MAX_USER_ZOOM, +(clampedUserZoom + 0.1).toFixed(2));
                  setUserZoom(nextZ);
                }}
                className="rounded-full p-1 text-ink-soft hover:bg-slot disabled:opacity-40"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              {(Math.abs(clampedUserZoom - Math.max(minUserZoom, 1)) > 0.01 || panOffset.x !== 0 || panOffset.y !== 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setUserZoom(Math.max(minUserZoom, 1));
                    setPanOffset({ x: 0, y: 0 });
                  }}
                  title="Reset camera zoom & pan"
                  className="rounded-full p-1 text-coral hover:bg-coral-soft"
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
          transform: `translate(${clampedCamera.x}px, ${clampedCamera.y}px) scale(${effectiveScale})`,
        }}
      >
        {/* 0. Zoomable & Pannable Café Backdrop aligned to the 12x12 wooden platform */}
        <img
          src={CAFE_BACKGROUND.imageUrl}
          alt={CAFE_BACKGROUND.name}
          draggable="false"
          decoding="async"
          className="pointer-events-none absolute -z-10 max-w-none select-none"
          style={{
            left: `${CAFE_BACKGROUND.left}px`,
            top: `${CAFE_BACKGROUND.top}px`,
            width: `${CAFE_BACKGROUND.width}px`,
            height: `${CAFE_BACKGROUND.height}px`,
          }}
        />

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
            const showLeftBevel = row === GRID_SIZE - 1;
            const showRightBevel = col === GRID_SIZE - 1;
            const tileClipPath =
              showLeftBevel && showRightBevel
                ? 'polygon(50% 0%, 100% 42%, 100% 54%, 50% 96%, 0% 54%, 0% 42%)'
                : showLeftBevel
                  ? 'polygon(50% 0%, 100% 42%, 50% 84%, 50% 96%, 0% 54%, 0% 42%)'
                  : showRightBevel
                    ? 'polygon(50% 0%, 100% 42%, 100% 54%, 50% 96%, 50% 84%, 0% 42%)'
                    : 'polygon(50% 0%, 100% 42%, 50% 84%, 0% 42%)';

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
                  clipPath: tileClipPath,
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
                  showLeftBevel={showLeftBevel}
                  showRightBevel={showRightBevel}
                />
              </div>
            );
          })
        )}

        {/* 2b. Invisible Entrance & Exit Markers (Customize-Only Overlay) */}
        {state.entrancePos && (() => {
          const { x, y } = getTileScreenPos(state.entrancePos.row, state.entrancePos.col);
          return (
            <div
              className={`pointer-events-none absolute -translate-x-1/2 transition-opacity duration-200 ${
                state.customizeOpen ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                left: `${x}px`,
                top: `${y}px`,
                width: `${TILE_W}px`,
                height: `${TILE_H}px`,
                zIndex: 75,
              }}
            >
              <svg width={TILE_W} height={TILE_H} viewBox="0 0 84 42" className="overflow-visible">
                <polygon
                  points="42,2 80,21 42,40 4,21"
                  fill="#8EA276"
                  fillOpacity="0.65"
                  stroke="#4F6D4E"
                  strokeWidth="2.5"
                />
                <text x="42" y="20" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#FFFBEB">
                  ENTRANCE
                </text>
                <text x="42" y="30" textAnchor="middle" fontSize="8" fontWeight="800" fill="#4A3525">
                  {state.entrancePos.facing || 'N'} ↓
                </text>
              </svg>
            </div>
          );
        })()}
        {state.exitPos && (() => {
          const { x, y } = getTileScreenPos(state.exitPos.row, state.exitPos.col);
          return (
            <div
              className={`pointer-events-none absolute -translate-x-1/2 transition-opacity duration-200 ${
                state.customizeOpen ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                left: `${x}px`,
                top: `${y}px`,
                width: `${TILE_W}px`,
                height: `${TILE_H}px`,
                zIndex: 76,
              }}
            >
              <svg width={TILE_W} height={TILE_H} viewBox="0 0 84 42" className="overflow-visible">
                <polygon
                  points="42,2 80,21 42,40 4,21"
                  fill="#C86D51"
                  fillOpacity="0.65"
                  stroke="#9A3412"
                  strokeWidth="2.5"
                />
                <text x="42" y="20" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#FFFBEB">
                  EXIT
                </text>
                <text x="42" y="30" textAnchor="middle" fontSize="8" fontWeight="800" fill="#4A3525">
                  {state.exitPos.facing || 'S'} ↑
                </text>
              </svg>
            </div>
          );
        })()}

        {/* 3. Ghost Placement Preview in Customize Mode */}
        {state.customizeOpen &&
          state.selectedTool.tab === 'markers' &&
          hoveredTile &&
          state.selectedTool.toolMode !== 'move' &&
          state.selectedTool.toolMode !== 'stash' && (
            <svg
              className="pointer-events-none absolute opacity-75"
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
                points="42,2 80,21 42,40 4,21"
                fill={state.selectedTool.itemId === 'entrance_tile' ? '#8EA276' : '#C86D51'}
                fillOpacity="0.45"
                stroke="#4A3525"
                strokeWidth="2.5"
                strokeDasharray="4 2"
              />
              <text x="42" y="24" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#FFFBEB">
                {state.selectedTool.itemId === 'entrance_tile' ? 'ENTRANCE' : 'EXIT'}
              </text>
            </svg>
          )}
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
              className="pointer-events-none absolute w-max opacity-60"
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
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-sage-deep px-2.5 py-0.5 text-[10px] font-extrabold text-cream-light shadow-sm">
                  <Check className="mr-0.5 inline h-3 w-3" /> Paired with Table!
                </span>
              )}
            </div>
          </>
        )}

        {/* 4. RNG Floor Stain Textures (/public/cafe/stain/) */}
        {state.sparkles.map((sp) => {
          const { x, y } = getTileScreenPos(sp.row, sp.col);
          const stainUrl = getStainAssetUrl(sp.stainVariant ?? 0);
          return (
            <button
              key={sp.id}
              type="button"
              onClick={() => cleanSparkle(sp.id)}
              title="Tap to sweep floor stain (+10G & +3 Reputation)"
              className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
                floorCutaway ? 'pointer-events-none opacity-20' : 'cursor-pointer hover:scale-110'
              }`}
              style={{
                left: `${x}px`,
                top: `${y + TILE_H / 2}px`,
                width: `${TILE_W}px`,
                height: '46px',
                zIndex: 85 + sp.row + sp.col,
              }}
            >
              <img
                src={stainUrl}
                alt="Floor stain"
                draggable="false"
                className="pointer-events-none h-full w-full object-contain drop-shadow-sm"
              />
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
            const linkedStation = isAppliance ? APPLIANCE_WORKSTATION[cell.objectType] : null;
            const appCleanliness = linkedStation
              ? getStationCleanliness(state.workstationCleanliness, linkedStation)
              : 100;
            const appGrimeOpacity = linkedStation ? getGrimeOpacity(appCleanliness) : 0;
            const appCleanTone = linkedStation ? getCleanlinessTone(appCleanliness) : null;

            return (
              <div
                key={`obj-${row}-${col}`}
                className={`pointer-events-none absolute w-max transition-opacity duration-150 ${
                  cutAway ? 'opacity-50' : 'opacity-100'
                }`}
                style={{
                  left: `${x}px`,
                  top: `${y + TILE_H / 2}px`,
                  transform: 'translate(-50%, -66px)',
                  zIndex: 100 + (row + col) * 10 + 4,
                }}
              >
                <div
                  className={`relative transition-transform ${isSelected ? 'scale-105' : ''}`}
                  style={{ filter: objectAssetUrl ? undefined : objectThemeFilter || undefined }}
                >
                  <IsoObjectSprite
                    type={cell.objectType}
                    facing={cell.facing}
                    isCooking={cookingSlots.length > 0}
                    isReady={readyCount > 0}
                    assetUrl={objectAssetUrl}
                  />
                  {cell.objectType === 'table' && cell.isDirty && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 80 80"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      <ellipse cx="40" cy="40" rx="14" ry="7" fill="#654935" opacity="0.45" />
                      <circle cx="34" cy="38" r="3" fill="#E8DFCE" stroke="#5A402D" strokeWidth="1" />
                      <circle cx="46" cy="42" r="2.5" fill="#C86D51" opacity="0.8" />
                      <circle cx="41" cy="36" r="1.8" fill="#4A3525" opacity="0.7" />
                    </svg>
                  )}
                  {appGrimeOpacity > 0 && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 80 80"
                      className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-300"
                      style={{ opacity: appGrimeOpacity }}
                    >
                      <ellipse cx="32" cy="48" rx="14" ry="8" fill="#4A3525" opacity="0.65" />
                      <ellipse cx="50" cy="42" rx="11" ry="7" fill="#5A402D" opacity="0.58" />
                      <circle cx="40" cy="56" r="5" fill="#4A3525" opacity="0.62" />
                      <circle cx="28" cy="36" r="3.5" fill="#5A402D" opacity="0.5" />
                    </svg>
                  )}
                </div>

                {/* Compact non-overlapping base hitbox for Play Mode appliance interaction */}
                {!state.customizeOpen && isAppliance && (
                  <button
                    type="button"
                    aria-label={`Open ${cell.objectType} at row ${row + 1} col ${col + 1}`}
                    onClick={() => handleTileClick(row, col)}
                    className="pointer-events-auto absolute left-1/2 top-[34px] h-[44px] w-[62px] -translate-x-1/2 cursor-pointer bg-transparent"
                    style={{ clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' }}
                  />
                )}

                {/* Facing Arrow Hint ONLY in Customize Mode */}
                {state.customizeOpen && (isSelected || isHovered) && (
                  <div className="pointer-events-none absolute left-1/2 top-[44px] -translate-x-1/2">
                    <FacingBadgeArrow facing={cell.facing} type={cell.objectType} />
                  </div>
                )}

                {/* Dirty Table Indicator + Manual Wipe Fallback */}
                {!state.customizeOpen && cell.objectType === 'table' && cell.isDirty && (
                  <button
                    type="button"
                    onClick={() => cleanDirtyTable(row, col)}
                    title="Dirty table — Maid will wipe it, or tap to wipe now (+8G & +2 Rep)"
                    className="pointer-events-auto absolute -top-2 left-1/2 -translate-x-1/2 cursor-pointer whitespace-nowrap rounded-full bg-coral px-2.5 py-0.5 text-[9px] font-black text-white shadow-sm transition hover:scale-105"
                  >
                    Dirty Table · Wipe
                  </button>
                )}

                {/* Invalid Chair "Needs Table" Coral Badge */}
                {isChair && !chairValid && (
                  <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-coral px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
                    Needs Table
                  </div>
                )}

                {/* Counter food slots (one recipe per slot, grouped Coffee → Dish → Pantry) */}
                {!state.customizeOpen && cell.objectType === 'counter' && (cell.counterState?.foodSlots || []).length > 0 && (
                  <div className="pointer-events-none absolute -top-3 left-1/2 flex -translate-x-1/2 gap-0.5 whitespace-nowrap rounded-full bg-cream/90 px-1.5 py-0.5 shadow-sm">
                    {(cell.counterState.foodSlots || []).slice(0, 4).map((slot) => (
                      <span
                        key={`${slot.category}-${slot.recipeId}`}
                        className="flex items-center text-[9px] font-extrabold tabular-nums text-espresso"
                      >
                        <GameArtIcon type="recipe" id={slot.recipeId} className="h-3.5 w-3.5" />
                        {slot.quantity}
                      </span>
                    ))}
                    {(cell.counterState.foodSlots || []).length > 4 && (
                      <span className="text-[9px] font-extrabold text-espresso">
                        +{cell.counterState.foodSlots.length - 4}
                      </span>
                    )}
                  </div>
                )}

                {/* Appliance Live Status Pill */}
                {isAppliance && readyCount > 0 && (
                  <div className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 animate-bounce whitespace-nowrap rounded-full bg-honey px-2.5 py-0.5 text-[10px] font-extrabold text-espresso shadow-sm">
                    {bonuses.hasActiveChef ? `Chef pickup (${readyCount})` : `Collect Batch (${readyCount})!`}
                  </div>
                )}
                {isAppliance && readyCount === 0 && soonestMs !== null && (
                  <div className="cozy-float pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tabular-nums text-amber-ink">
                    {Math.ceil(soonestMs / 1000)}s
                  </div>
                )}
                {!state.customizeOpen && linkedStation && appCleanliness < 60 && readyCount === 0 && soonestMs === null && (
                  <div
                    className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-black text-white shadow-sm"
                    style={{ backgroundColor: appCleanTone }}
                  >
                    {appCleanliness <= 0 ? 'Filthy! Scrub' : `Grimy ${appCleanliness}%`}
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
            (entry) => entry.id === (cust.purchase?.items?.[0]?.recipeId || cust.orderRecipeId)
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
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  const critterNames = {
                    squirrel: 'Haru Urara',
                    bunny: 'Clover Bunny',
                    fox: 'Still In Love',
                    still_in_love: 'Still In Love',
                    hedgehog: 'Admire vega',
                    doe: 'Admire Vega',
                    oguri_cap: 'Oguri Cap',
                    owl: 'Oguri Cap',
                    bear: 'Bramble Bear',
                    cat: 'Mochi Cat',
                  };
                  const speaker = cust.name || critterNames[cust.critterId] || 'Woodland Guest';
                  const dishLine = recipe
                    ? `I heard your ${recipe.name} is fresh out of the kitchen today!`
                    : 'Everything in here smells like toasted honey and warm butter!';
                  const pickSet = (sets) => sets[Math.floor(Math.random() * sets.length)];
                  let dialogueLines;
                  if (cust.critterId === 'squirrel') {
                    dialogueLines = [
                      recipe
                        ? `I’m so excited to try your ${recipe.name}! It looks absolutely wonderful!`
                        : 'I’m so happy to be here! I know today is going to be wonderful!',
                      'Every day brings a new reason to smile. I can’t wait to see what lovely things happen!',
                    ];
                  } else if (cust.critterId === 'oguri_cap' || cust.critterId === 'owl') {
                    dialogueLines = pickSet([
                      [
                        recipe
                          ? `One serving of ${recipe.name}? …Do you happen to have five more? My stomach is still rumbling.`
                          : 'Everything smells so good in here… Could I order one of everything on the menu?',
                        'After a long run, nothing hits the spot like a mountain of warm pastries. Seconds—no, thirds—please!',
                      ],
                      [
                        recipe
                          ? `That ${recipe.name} vanished way too fast… Surely a growing appetite deserves another plate.`
                          : 'Wait—is that fresh baking I smell? My ears perked up before I even stepped inside.',
                        'People say I eat like a horse. Well, I really am hungry enough to clear out the whole pantry!',
                      ],
                      [
                        recipe
                          ? `Mmm… ${recipe.name} is incredible. Could you pack a dozen more for the road too?`
                          : 'My stomach just growled loud enough to echo off the walls. Please tell me the ovens are running!',
                        'A full stomach means stronger strides tomorrow—at least that’s my excuse for ordering extra.',
                      ],
                    ]);
                  } else if (cust.critterId === 'fox' || cust.critterId === 'still_in_love') {
                    dialogueLines = pickSet([
                      [
                        recipe
                          ? `Oh, my… You prepared this ${recipe.name} with your own hands, didn’t you? I’ll savor every single crumb.`
                          : 'Please forgive my staring… I just couldn’t bear to be away from this café—or from you—for too long.',
                        'It’s quite embarrassing to admit, really, but I remember every little detail of your café. I wouldn’t dream of going anywhere else.',
                      ],
                      [
                        recipe
                          ? `When I close my eyes and taste your ${recipe.name}, it feels like the whole world belongs only to us… Oh, pardon me.`
                          : 'You always greet everyone so warmly… Though I do hope you remember my visits just a tiny bit more fondly.',
                        'I’ll sit quietly in the corner and behave, I promise. Just let me watch you work a little longer…',
                      ],
                      [
                        recipe
                          ? `This ${recipe.name} is absolute perfection. I’d keep coming back every single day, forever, if you’d let me.`
                          : 'I walked past the window three times before coming in… I simply couldn’t resist seeing you again.',
                        'Hehe, how forward of me. Please pay no mind—just promise you won’t forget I was here, alright?',
                      ],
                    ]);
                  } else if (cust.critterId === 'doe' || cust.critterId === 'hedgehog') {
                    dialogueLines = pickSet([
                      [
                        recipe
                          ? `The balance of aroma and texture in this ${recipe.name} is surprisingly well-calculated. …Not that I’m here to socialize.`
                          : 'A quiet corner, steady lighting, minimal noise… Statistically, this is the most sensible place to sit alone.',
                        'Solitude makes it easier to think clearly. Still… I suppose your café isn’t an unpleasant place to spend an afternoon.',
                      ],
                      [
                        recipe
                          ? `I noticed your kitchen timing—this ${recipe.name} arrived at the ideal temperature. Sharp work.`
                          : 'Most people fill silence with chatter, but you can read a room far better when you simply observe.',
                        'I’m used to walking on my own. Though… knowing there’s a quiet seat waiting here isn’t entirely unwelcome.',
                      ],
                      [
                        recipe
                          ? `Every ingredient in this ${recipe.name} serves a clear purpose. I respect that kind of discipline.`
                          : 'The stars look brightest when the night is quiet. I prefer places that understand that.',
                        'Don’t worry about keeping me company. Just having a calm moment here is more than enough.',
                      ],
                    ]);
                  } else {
                    dialogueLines = [
                      cust.thought ? `${cust.thought} — what a lovely little corner café.` : dishLine,
                      dishLine,
                    ];
                  }
                  openDialogue({
                    speaker,
                    portrait: recipe ? (
                      <GameArtIcon type="recipe" id={recipe.id} className="h-5 w-5" />
                    ) : (
                      <GameIcon name="customize-pets" className="h-5 w-5" />
                    ),
                    lines: dialogueLines,
                  });
                }}
                aria-label={`Chat with ${cust.name || 'customer'}`}
                title="Click to chat"
                className="block cursor-pointer border-0 bg-transparent p-0 transition hover:scale-105"
              >
                <CustomerCritterSprite
                  critterId={cust.critterId}
                  isSeated={
                    cust.state === 'seated' ||
                    cust.state === 'waiting_to_order' ||
                    cust.state === 'awaiting_food' ||
                    cust.state === 'eating'
                  }
                />
              </button>

              {/* Order / Waiting Bubble */}
              {(cust.state === 'seated' ||
                cust.state === 'waiting_to_order' ||
                cust.state === 'awaiting_food') && (
                <div className="cozy-float pointer-events-none absolute -top-7 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-espresso">
                  {recipe && (
                    <GameArtIcon type="recipe" id={recipe.id} className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>
                    {cust.state === 'waiting_to_order'
                      ? `Order: ${recipe?.name || 'Menu'}`
                      : cust.state === 'awaiting_food'
                        ? `Waiting…`
                        : cust.thought || 'Browsing…'}
                  </span>
                </div>
              )}

              {/* Purchased Treat Bubble */}
              {cust.state === 'eating' && (
                <div className="pointer-events-none absolute -top-6 left-1/2 flex -translate-x-1/2 animate-bounce items-center gap-1 whitespace-nowrap rounded-full bg-sage-soft px-2.5 py-0.5 text-[11px] font-extrabold text-sage-deep">
                  <GameIcon name="effect-heart" className="h-3 w-3" />
                  {cust.thought || 'Yum! What a lovely little café!'}
                </div>
              )}

              {(() => {
                if (!isPaying) return null;
                const processingCashier = activeShiftStaff.find(
                  (m) => m.role === 'Cashier' && m.checkoutJob?.customerId === cust.id
                );
                if (processingCashier?.checkoutJob) {
                  const { ticks = 1, totalTicks = 3 } = processingCashier.checkoutJob;
                  return (
                    <div className="pointer-events-none absolute -top-8 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-sky-soft px-2.5 py-0.5 text-[10px] font-extrabold tabular-nums text-sky-ink shadow-sm">
                      <span>Processing… {ticks}/{totalTicks}</span>
                    </div>
                  );
                }
                return (
                  <button
                    type="button"
                    onClick={() => counterCount > 0 && checkoutCustomer(cust.id)}
                    disabled={counterCount === 0}
                    className={`absolute -top-8 left-1/2 flex -translate-x-1/2 animate-bounce items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-extrabold shadow-md ${
                      counterCount === 0 ? 'cursor-not-allowed bg-coral text-white' : 'bg-honey text-espresso hover:bg-honey-soft'
                    }`}
                  >
                    <GameIcon name="gold" className="h-3 w-3" />
                    <span>{counterCount === 0 ? 'No Counter!' : 'Collect!'}</span>
                  </button>
                );
              })()}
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
              className={`absolute transition-[left,top] ${member.overworked ? 'duration-[2200ms]' : 'duration-[1400ms]'} ease-linear ${floorCutaway ? 'pointer-events-none opacity-20' : 'opacity-100'}`}
              style={{
                left: `${pos.x}px`,
                top: `${pos.y + TILE_H / 2}px`,
                transform: 'translate(-50%, -62px)',
                zIndex: 100 + (member.tile.row + member.tile.col) * 10 + 8,
              }}
            >
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  openDialogue({
                    speaker: member.name || member.role,
                    portrait: <GameIcon name="customize-staff" className="h-5 w-5" />,
                    lines: [
                      member.overworked
                        ? `Whew… I'm overworked! My speed and bonuses are halved (${Math.round(member.stamina)}/${member.maxStamina} stamina). Could I rest soon?`
                        : `On ${member.role} duty! My stamina is at ${Math.round(member.stamina)}/${member.maxStamina}.`,
                      member.tipsEarned > 0
                        ? `By the way, I tucked ${member.tipsEarned} Gold in incentives into the Staff ledger for you!`
                        : 'Keeping the pastry trays warm and the tables tidy for our guests!',
                    ],
                  });
                }}
                aria-label={`Chat with ${member.name || member.role}`}
                title={`Chat with ${member.name || member.role}`}
                className="block cursor-pointer border-0 bg-transparent p-0 transition hover:scale-105"
              >
                <StaffSprite role={member.role} fur={member.fur} staffId={member.id} />
              </button>
              {(member.carrySlots || []).length > 0 && (
                <div className="pointer-events-none absolute -top-5 left-1/2 flex -translate-x-1/2 gap-0.5 whitespace-nowrap rounded-full bg-honey-soft px-1.5 py-0.5 shadow-sm">
                  {member.carrySlots.map((slot) => (
                    <span
                      key={`${slot.category}-${slot.recipeId}`}
                      className="flex items-center text-[9px] font-extrabold tabular-nums text-espresso"
                    >
                      <GameArtIcon type="recipe" id={slot.recipeId} className="h-3.5 w-3.5" />
                      {slot.quantity}
                    </span>
                  ))}
                </div>
              )}
              {!['Chef', 'Cashier'].includes(member.role) && (
                <div
                  className={`pointer-events-none -mt-1 whitespace-nowrap rounded-full px-2 py-0.5 text-center text-[9px] font-extrabold ${
                    member.overworked
                      ? 'bg-coral text-white shadow-sm'
                      : 'cozy-float text-espresso'
                  }`}
                >
                  {member.role} · {member.overworked ? 'Overworked' : member.status}
                </div>
              )}
            </div>
          );
        })}

        {!state.customizeOpen &&
          activeShiftStaff
            .filter((member) => member.role === 'Chef' || member.role === 'Cashier')
            .map((member) => {
              const pos = getTileScreenPos(member.tile.row, member.tile.col);
              const processingLabel =
                member.role === 'Cashier' && member.checkoutJob
                  ? `processing (${member.checkoutJob.ticks || 1}/${member.checkoutJob.totalTicks || 3})`
                  : (member.status || 'Working').toLowerCase();
              return (
                <div
                  key={`${member.id}-status`}
                  className={`pointer-events-none absolute whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-extrabold shadow-md ${
                    member.overworked
                      ? 'border-coral bg-coral text-white'
                      : 'border-[#D9C8A8] bg-[#FFF9EC] text-[#563D2D]'
                  }`}
                  style={{
                    left: `${pos.x}px`,
                    top: `${pos.y - 48}px`,
                    transform: 'translate(-50%, -100%)',
                    zIndex: 950,
                  }}
                >
                  {member.role} {processingLabel}
                  {member.overworked ? ' · Overworked' : ''}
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
                className="cozy-float pointer-events-none absolute -translate-x-1/2 -translate-y-14 animate-bounce whitespace-nowrap rounded-full px-3 py-1 text-xs font-extrabold text-sage-deep"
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

      {!state.customizeOpen && (
        <div className="pointer-events-none absolute right-4 top-20 z-30 flex max-h-[calc(100vh-190px)] w-[min(252px,calc(100vw-2rem))] flex-col gap-2.5">
          <aside
            data-tutorial="cafe-display-counter"
            aria-label="Display Counter Stock"
            className="cozy-float pointer-events-auto rounded-[26px] p-3.5"
          >
            <h2 className="cozy-ruled flex items-center gap-1.5 pb-2 font-display text-xs font-bold text-espresso">
              <ShoppingBasket className="h-4 w-4 text-sage-deep" />
              <span>Display Counter</span>
            </h2>
            <div className="cozy-scroll mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-0.5">
              {state.recipes.filter((recipe) => recipe.unlocked).length === 0 ? (
                <p className="rounded-2xl bg-slot px-3 py-2 text-[11px] font-bold text-taupe">
                  No café recipes unlocked yet.
                </p>
              ) : (
                state.recipes
                  .filter((recipe) => recipe.unlocked)
                  .map((recipe) => {
                    const quantity = counterStock[recipe.id] || state.cafeStock?.[recipe.id] || 0;
                    const category =
                      recipe.appliance === 'coffee_machine' || recipe.fantasyType === 'cauldron_brews'
                        ? 'Coffee'
                        : recipe.fantasyType === 'patisserie'
                          ? 'Pastry'
                          : recipe.fantasyType === 'hearthcraft'
                            ? 'Dish'
                            : 'Pantry';
                    return (
                      <div
                        key={recipe.id}
                        className="flex items-center justify-between gap-2 rounded-full bg-cream px-2.5 py-1"
                      >
                        <span className="min-w-0 truncate text-[11px] font-bold text-espresso">
                          <GameArtIcon type="recipe" id={recipe.id} className="inline h-4 w-4" /> {category} · {recipe.name}
                        </span>
                        {quantity > 0 ? (
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                              quantity <= 2
                                ? 'bg-honey text-espresso'
                                : 'bg-sage-soft text-sage-deep'
                            }`}
                          >
                            ×{quantity} · {recipe.unitPrice}g
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-coral-soft px-2 py-0.5 text-[10px] font-extrabold text-coral">
                            Sold Out
                          </span>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
          </aside>

          {workspaceAppliances.length > 0 && (
            <section
              aria-label="Cafe workspaces"
              className="cozy-float pointer-events-auto rounded-[24px] p-3"
            >
              <h2 className="cozy-ruled pb-1.5 font-display text-xs font-bold text-espresso">
                Workspaces
              </h2>
              <div className="cozy-scroll mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pr-0.5">
                {workspaceAppliances.map(({ cell, row, col }) => {
                  const slots = cell.applianceState.slots || [];
                  const readyCount = slots.filter(
                    (slot) => slot.recipeId && slot.completesAt && now >= slot.completesAt
                  ).length;
                  const cookingCount = slots.filter(
                    (slot) => slot.recipeId && slot.completesAt && now < slot.completesAt
                  ).length;
                  const label = cell.objectType === 'coffee_machine'
                    ? 'Brewer'
                    : cell.objectType.charAt(0).toUpperCase() + cell.objectType.slice(1);
                  const status = readyCount > 0
                    ? String(readyCount) + ' ready'
                    : cookingCount > 0
                      ? 'Cooking'
                      : 'Ready to use';
                  return (
                    <button
                      key={String(row) + '-' + String(col)}
                      type="button"
                      onClick={() => setOpenAppliance({ row, col })}
                      aria-label={'Open ' + label + ', ' + status}
                      title={label + ' · ' + status}
                      className="flex h-7 items-center gap-1.5 rounded-full bg-cream px-2.5 text-[11px] font-bold text-espresso transition hover:bg-honey-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9C7047]"
                    >
                      <span
                        aria-hidden="true"
                        className={'h-1.5 w-1.5 shrink-0 rounded-full ' + (readyCount ? 'bg-emerald-600' : cookingCount ? 'bg-amber-500' : 'bg-[#B9A58B]')}
                      />
                      <span>{label}</span>
                      {readyCount > 0 && (
                        <span className="rounded-full bg-emerald-100 px-1.5 text-[9px] leading-4 text-emerald-800">
                          {readyCount}
                        </span>
                      )}
                      {cookingCount > 0 && readyCount === 0 && (
                        <span className="sr-only">Cooking</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Bottom-Center 4-Tool Manipulation Bar during Customization (centered in left workspace) */}
      {state.customizeOpen && (
        <div className="cozy-float pointer-events-auto fixed bottom-4 left-[calc(50%-200px)] z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full p-1.5">
          <button
            type="button"
            onClick={() => {
              setMoveSource(null);
              setSelectedTool({
                toolMode: 'select',
                tab: null,
                itemId: null,
                baseType: null,
                stashId: null,
                theme_id: null,
                variant_id: null,
              });
            }}
            className={`cozy-pill px-4 py-2.5 text-xs ${
              state.selectedTool.toolMode === 'select'
                ? 'cozy-pill-dark'
                : 'cozy-pill-soft'
            }`}
          >
            <MousePointer className="h-3.5 w-3.5" />
            <span className="font-display">Select [Esc]</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedTile(null);
              setMoveSource(null);
              setSelectedTool({
                toolMode: 'select',
                tab: null,
                itemId: null,
                baseType: null,
                stashId: null,
                theme_id: null,
                variant_id: null,
              });
            }}
            aria-label="Deselect current item and return to selection mode"
            title="Deselect current item"
            className="cozy-pill cozy-pill-soft px-3 py-2.5 text-xs"
          >
            <X className="h-3.5 w-3.5" />
            <span className="font-display">Deselect</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMoveSource(null);
              setSelectedTool({ toolMode: 'move' });
            }}
            className={`cozy-pill px-4 py-2.5 text-xs ${
              state.selectedTool.toolMode === 'move' ? 'cozy-pill-honey' : 'cozy-pill-soft'
            }`}
          >
            <Move className="h-3.5 w-3.5" />
            <span className="font-display">Move [M]</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMoveSource(null);
              setSelectedTool({ toolMode: 'stash' });
            }}
            className={`cozy-pill px-4 py-2.5 text-xs ${
              state.selectedTool.toolMode === 'stash' ? 'cozy-pill-coral' : 'cozy-pill-soft'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="font-display">Stash [X]</span>
          </button>

          <button
            type="button"
            onClick={handleRotateAction}
            className="cozy-pill cozy-pill-honey px-4 py-2.5 text-xs"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span className="font-display">Rotate [R]</span>
          </button>
        </div>
      )}

      {/* Appliance Cooking & Upgrade Modal */}
      {openAppliance && (
        <ApplianceModal target={openAppliance} onClose={() => setOpenAppliance(null)} />
      )}
    </div>
  );
}
