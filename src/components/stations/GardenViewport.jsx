import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Droplets,
  Hammer,
  Leaf,
  Minus,
  Plus,
  Recycle,
  RotateCcw,
  Sparkles,
  Trees,
  Wand2,
} from 'lucide-react';
import { EXTRA_SEEDS_CATALOG, INGREDIENT_CATALOG, getBotanicaClass } from '../../data/catalog';
import {
  DECAY_WINDOWS_MS,
  FERTILIZER_CATALOG,
  GARDEN_GRID_SIZE,
  GARDEN_TOOLS,
  GARDEN_TOTEM_COL,
  GARDEN_TOTEM_ROW,
  TOOL_UPGRADE_TIERS,
  getAoETiles,
  getDeterministicGrassVariant,
} from '../../data/gardenCatalog';
import { getGardenEcosystemStatus } from '../../context/GameContext';
import { useGame } from '../../context/useGame';
import { useTutorial } from '../../context/useTutorial';
import { TILE_H, TILE_W } from '../assets/IsometricSprites';
import GameArtIcon from '../assets/GameArtIcon';
import GameIcon from '../assets/GameIcon';
import { GardenCropSprite, PollinatorSwarmOverlay, RuneTotemPedestal } from './GardenCropSprite';
import GardenTileCell from './GardenTileCell';
import CozyGoldPill from '../ui/CozyGoldPill';
import CozyModal from '../ui/CozyModal';

const ORIGIN_X = GARDEN_GRID_SIZE * (TILE_W / 2) + 80;
const ORIGIN_Y = 80;

function getIsoPos(row, col) {
  return {
    x: ORIGIN_X + (col - row) * (TILE_W / 2),
    y: ORIGIN_Y + (col + row) * (TILE_H / 2),
  };
}

function formatClock(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function GardenViewport() {
  const {
    state,
    now,
    performGardenSweep,
    harvestAllRipeGarden,
    craftCompost,
    upgradeGardenTool,
    socketTotemRune,
    setGardenPref,
    forageWildThicket,
  } = useGame();
  const { isActive: tutorialActive, currentStep: tutorialStep, notifyAction } = useTutorial();

  const [zoom, setZoom] = useState(0.75);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [spaceDown, setSpaceDown] = useState(false);
  const [hoveredTile, setHoveredTile] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(null); // 'seeds' | 'fertilizer' | null
  const [utilityModal, setUtilityModal] = useState(null); // 'compost' | 'toolshed' | 'totem' | null

  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const isSweepingRef = useRef(false);
  const sweptKeysRef = useRef(new Set());

  const viewportRef = useRef(null);

  const gardenTiles = useMemo(() => state.gardenTiles || {}, [state.gardenTiles]);
  const tiers = useMemo(
    () => state.gardenToolTiers || { scythe: 1, rake: 1, hoe: 1, watering_can: 1 },
    [state.gardenToolTiers]
  );
  const activeTool = state.gardenActiveTool || 'smart';
  const aoeChoice = state.gardenAoeChoice ?? null; // null = max unlocked tier, 1 = 1x1, 2 = 1x3, 3 = 3x3
  const selectedSeedId = state.gardenSelectedSeedId || 'seed_honeyberry';
  const selectedFertId = state.gardenSelectedFertilizerId || 'rich_loam_fertilizer';
  const activeTotemRune = state.activeTotemRune || null;
  const compostPoints = state.compostPoints || 0;

  const seedMap = useMemo(
    () => ({
      ...EXTRA_SEEDS_CATALOG,
      ...Object.fromEntries((state.inventory?.seeds || []).map((s) => [s.id, s])),
    }),
    [state.inventory?.seeds]
  );

  const ownedSeeds = useMemo(
    () => (state.inventory?.seeds || []).filter((s) => (s.qty || 0) > 0),
    [state.inventory?.seeds]
  );

  const ownedFertilizers = useMemo(
    () =>
      FERTILIZER_CATALOG.map((f) => {
        const inv = (state.inventory?.ingredients || []).find((i) => i.id === f.id);
        return { ...f, qty: inv?.qty || 0 };
      }).filter((f) => f.qty > 0),
    [state.inventory?.ingredients]
  );

  const ecoStatus = useMemo(
    () => getGardenEcosystemStatus(gardenTiles, state.inventory?.seeds, now),
    [gardenTiles, state.inventory?.seeds, now]
  );

  const ripeCount = useMemo(
    () =>
      Object.values(gardenTiles).filter(
        (t) => t?.soilState === 'planted' && t.harvestAt && t.harvestAt <= now
      ).length,
    [gardenTiles, now]
  );

  const wildCooldown = Math.max(0, (state.wildForageReadyAt || 0) - now);
  const grassClipQty =
    (state.inventory?.ingredients || []).find((i) => i.id === 'grass_clippings')?.qty || 0;
  const spoiledQty = (state.inventory?.spoiled || []).reduce((acc, s) => acc + (s.qty || 0), 0);

  // Keyboard hotkeys 1-7 + Space pan
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setSpaceDown(true);
        return;
      }
      if (e.key >= '1' && e.key <= '7') {
        const tool = GARDEN_TOOLS[Number(e.key) - 1];
        if (!tool) return;
        if (tool.id === 'seeds') {
          setDrawerOpen((prev) => (prev === 'seeds' ? null : 'seeds'));
          setGardenPref({ gardenActiveTool: 'seeds' });
        } else if (tool.id === 'fertilizer') {
          setDrawerOpen((prev) => (prev === 'fertilizer' ? null : 'fertilizer'));
          setGardenPref({ gardenActiveTool: 'fertilizer' });
        } else {
          setDrawerOpen(null);
          setGardenPref({ gardenActiveTool: tool.id });
        }
      } else if (e.key === '0' || e.key.toLowerCase() === 'q') {
        setDrawerOpen(null);
        setGardenPref({ gardenActiveTool: 'smart' });
      }
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space') setSpaceDown(false);
    };
    const onGlobalPointerUp = () => {
      isPanningRef.current = false;
      isSweepingRef.current = false;
      sweptKeysRef.current.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', onGlobalPointerUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onGlobalPointerUp);
    };
  }, [setGardenPref]);

  const resolveToolForTile = useCallback(
    (tile) => {
      const soil = tile?.soilState || 'grassland';
      if (activeTool !== 'smart') return activeTool;
      if (soil === 'grassland') return 'scythe';
      if (soil === 'pebbly_soil') return 'rake';
      if (soil === 'raw_soil') return 'hoe';
      if (soil === 'tilled_soil') return 'seeds';
      if (soil === 'planted') {
        if (tile.harvestAt && tile.harvestAt <= now) return 'harvest';
        if (!tile.isWatered) return 'watering_can';
        if (!tile.fertilizerType && ownedFertilizers.length > 0) return 'fertilizer';
      }
      return null;
    },
    [activeTool, now, ownedFertilizers.length]
  );

  const getEffectivePlotTier = useCallback(
    (toolId) => {
      if (!toolId) return 1;
      const isUnlockedMulti = toolId === 'seeds' || toolId === 'fertilizer' || toolId === 'harvest';
      const maxUnlocked = isUnlockedMulti ? 3 : tiers[toolId] || 1;
      if (aoeChoice === 1 || aoeChoice === 2 || aoeChoice === 3) {
        return Math.min(maxUnlocked, aoeChoice);
      }
      return isUnlockedMulti ? 1 : maxUnlocked;
    },
    [aoeChoice, tiers]
  );

  const executeOnCoord = useCallback(
    (row, col) => {
      if (row === GARDEN_TOTEM_ROW && col === GARDEN_TOTEM_COL) {
        setUtilityModal('totem');
        return;
      }
      const key = `${row},${col}`;
      const tile = gardenTiles[key] || { row, col, soilState: 'grassland' };
      const chosenTool = resolveToolForTile(tile);
      if (!chosenTool) return;

      const tier = getEffectivePlotTier(chosenTool);
      const targets = getAoETiles(row, col, tier).filter(
        (pt) => !(pt.row === GARDEN_TOTEM_ROW && pt.col === GARDEN_TOTEM_COL)
      );

      const actionMap = {
        scythe: 'mow',
        rake: 'clear_pebbles',
        hoe: 'till',
        watering_can: 'water',
        harvest: 'harvest',
        seeds: 'plant',
        fertilizer: 'fertilize',
      };
      const apiAction = actionMap[chosenTool];
      if (!apiAction) return;

      const fertType =
        selectedFertId === 'star_dust_fertilizer' ? 'star_dust' : 'rich_loam';

      const isTutorialPlantWater = tutorialActive && tutorialStep?.id === 'garden_plant_water';

      performGardenSweep(apiAction, targets, {
        seedId: selectedSeedId,
        fertilizerType: fertType,
        tutorialFastGrow: isTutorialPlantWater,
      });

      if (apiAction === 'water') {
        notifyAction('garden:plant_water');
      } else if (
        apiAction === 'plant' &&
        activeTotemRune &&
        Math.abs(row - GARDEN_TOTEM_ROW) <= 1 &&
        Math.abs(col - GARDEN_TOTEM_COL) <= 1
      ) {
        notifyAction('garden:plant_water');
      } else if (apiAction === 'harvest') {
        notifyAction('garden:harvest');
      }
    },
    [
      activeTotemRune,
      gardenTiles,
      getEffectivePlotTier,
      notifyAction,
      performGardenSweep,
      resolveToolForTile,
      selectedFertId,
      selectedSeedId,
      tutorialActive,
      tutorialStep?.id,
    ]
  );

  const handleTilePointerDown = useCallback(
    (e, row, col) => {
      if (e.button === 1 || spaceDown) return;
      e.stopPropagation();
      isSweepingRef.current = true;
      sweptKeysRef.current = new Set([`${row},${col}`]);
      executeOnCoord(row, col);
    },
    [executeOnCoord, spaceDown]
  );

  const handleTilePointerEnter = useCallback(
    (row, col) => {
      setHoveredTile({ row, col });
      if (!isSweepingRef.current || isPanningRef.current || spaceDown) return;
      const key = `${row},${col}`;
      if (sweptKeysRef.current.has(key)) return;
      sweptKeysRef.current.add(key);
      executeOnCoord(row, col);
    },
    [executeOnCoord, spaceDown]
  );

  const handleViewportPointerDown = (e) => {
    if (e.button === 1 || spaceDown) {
      e.preventDefault();
      isPanningRef.current = true;
      panStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
    }
  };

  const handleViewportPointerMove = (e) => {
    if (!isPanningRef.current) return;
    setPan({
      x: e.clientX - panStartRef.current.x,
      y: e.clientY - panStartRef.current.y,
    });
  };

  const handleWheel = (e) => {
    setZoom((z) => {
      const next = e.deltaY > 0 ? z - 0.08 : z + 0.08;
      return Math.min(1.85, Math.max(0.52, Number(next.toFixed(2))));
    });
  };

  const aoeHighlightKeys = useMemo(() => {
    if (!hoveredTile) return new Set();
    const hoveredKey = `${hoveredTile.row},${hoveredTile.col}`;
    const resolved =
      activeTool === 'smart' ? resolveToolForTile(gardenTiles[hoveredKey]) : activeTool;
    const tier = getEffectivePlotTier(resolved);
    return new Set(getAoETiles(hoveredTile.row, hoveredTile.col, tier).map((c) => `${c.row},${c.col}`));
  }, [activeTool, gardenTiles, getEffectivePlotTier, hoveredTile, resolveToolForTile]);

  // Hover status summary
  const hoverSummary = useMemo(() => {
    if (!hoveredTile) return null;
    const { row, col } = hoveredTile;
    if (row === GARDEN_TOTEM_ROW && col === GARDEN_TOTEM_COL) {
      return {
        title: `Central Rune Totem (${row + 1}, ${col + 1})`,
        hint: activeTotemRune
          ? '3×3 Auto-Water + 15% Growth Active · Click to manage'
          : 'Click to socket a Flora/Harvest Rune for 3×3 Irrigation',
      };
    }
    const tile = gardenTiles[`${row},${col}`];
    const soil = tile?.soilState || 'grassland';
    const gv = tile?.grassVariant ?? getDeterministicGrassVariant(1, row, col);
    const pendingTool = resolveToolForTile(tile);
    const pendingTier = getEffectivePlotTier(pendingTool);
    const tierFootprint = pendingTier >= 3 ? ' (3×3)' : pendingTier === 2 ? ' (1×3)' : ' (1×1)';

    if (soil === 'grassland') {
      return {
        title: `Wild Lawn #${gv + 1} (${row + 1}, ${col + 1})`,
        hint: pendingTool === 'scythe' ? `Click/Drag to Mow${tierFootprint}` : 'Switch to [1] Scythe to clear grass',
      };
    }
    if (soil === 'planted' && tile?.harvestAt) {
      const seed = seedMap[tile.seedId];
      const ing = INGREDIENT_CATALOG[seed?.ingredientId];
      const span = Math.max(1, tile.harvestAt - tile.plantedAt);
      const pct = Math.min(100, Math.round(((now - tile.plantedAt) / span) * 100));
      const stageLabel = pct >= 100 ? 'Stage 3 (Ripe!)' : pct > 33 ? `Stage 2 (${pct}%)` : `Stage 1 (${pct}%)`;
      return {
        title: `${ing?.name || seed?.name || 'Crop'} · ${stageLabel}`,
        hint:
          pct >= 100
            ? `Click/Drag to Harvest!${tierFootprint}`
            : !tile.isWatered
              ? `Water (-25% time)${tierFootprint}${tile.fertilizerType ? ' · Fertilized' : ''}`
              : `${formatClock(tile.harvestAt - now)} left${tile.fertilizerType ? ' · Fertilized' : ''}`,
      };
    }
    const decWin = DECAY_WINDOWS_MS[soil] || 600_000;
    const remMin = tile?.untendedSince
      ? Math.max(0, Math.ceil((decWin - (now - tile.untendedSince)) / 60_000))
      : Math.round(decWin / 60_000);
    const soilLabel =
      soil === 'pebbly_soil'
        ? 'Pebbly Soil'
        : soil === 'raw_soil'
          ? 'Raw Earth'
          : 'Tilled Loam';
    const actionHint =
      soil === 'pebbly_soil'
        ? `Click/Drag to Rake Pebbles${tierFootprint}`
        : soil === 'raw_soil'
          ? `Click/Drag to Till Row${tierFootprint}`
          : `Click/Drag to Plant Owned Seed${tierFootprint}`;
    return {
      title: `${soilLabel} · Regrows in ${remMin}m`,
      hint: actionHint,
    };
  }, [activeTotemRune, gardenTiles, getEffectivePlotTier, hoveredTile, now, resolveToolForTile, seedMap]);

  const boardW = GARDEN_GRID_SIZE * TILE_W + 180;
  const boardH = GARDEN_GRID_SIZE * TILE_H + 180;

  return (
    <section
      ref={viewportRef}
      onWheel={handleWheel}
      onPointerDown={handleViewportPointerDown}
      onPointerMove={handleViewportPointerMove}
      className={`relative h-full w-full select-none overflow-hidden bg-[radial-gradient(circle_at_center,#ecfccb_0%,#bef264_42%,#86efac_100%)] ${
        spaceDown ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
    >
      {/* Floating Contextual Tile Hover Pill */}
      <div className="pointer-events-none fixed left-1/2 top-4 z-30 -translate-x-1/2">
        <div className="cozy-float flex items-center gap-2.5 rounded-full py-1.5 pl-2 pr-4 text-xs font-extrabold text-espresso">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage-deep">
            <Trees className="h-3.5 w-3.5" />
          </span>
          {hoverSummary ? (
            <>
              <span className="font-display font-bold text-espresso">{hoverSummary.title}</span>
              <span className="font-bold text-sage-deep">• {hoverSummary.hint}</span>
            </>
          ) : (
            <span className="font-display font-bold text-ink-soft">
              21×21 Whispering Meadow • Wheel to Zoom · Space+Drag to Pan
            </span>
          )}
        </div>
      </div>

      {/* Isometric 21×21 Meadow Canvas */}
      <div
        className="flex h-full w-full items-center justify-center"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
      >
        <div className="relative shrink-0" style={{ width: `${boardW}px`, height: `${boardH}px` }}>
          {/* Layer 1: Ground / Land Tiles (strictly below all plants, totem & pollinators) */}
          <div className="absolute inset-0 z-10">
            {Array.from({ length: GARDEN_GRID_SIZE }).map((_, row) =>
              Array.from({ length: GARDEN_GRID_SIZE }).map((__, col) => {
                const key = `${row},${col}`;
                const tile = gardenTiles[key];
                const { x, y } = getIsoPos(row, col);
                const inTotemAura =
                  Math.abs(row - GARDEN_TOTEM_ROW) <= 1 && Math.abs(col - GARDEN_TOTEM_COL) <= 1;

                return (
                  <GardenTileCell
                    key={key}
                    row={row}
                    col={col}
                    x={x}
                    y={y}
                    tile={tile}
                    userId={1}
                    now={Math.floor(now / 15000) * 15000}
                    inTotemAura={inTotemAura}
                    activeTotemRune={activeTotemRune}
                    isAoEHighlighted={aoeHighlightKeys.has(key)}
                    onPointerDown={handleTilePointerDown}
                    onPointerEnter={handleTilePointerEnter}
                    showLeftBevel={row === GARDEN_GRID_SIZE - 1}
                    showRightBevel={col === GARDEN_GRID_SIZE - 1}
                    tutorialTarget={row === 10 && col === 9 ? 'garden-plot-0' : undefined}
                  />
                );
              })
            )}
          </div>

          {/* Layer 2: Unclipped Plants, Crops & Rune Totem (depth-sorted above all land tiles) */}
          <div className="pointer-events-none absolute inset-0 z-20">
            {(() => {
              const totemPos = getIsoPos(GARDEN_TOTEM_ROW, GARDEN_TOTEM_COL);
              return (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-4"
                  style={{
                    left: `${totemPos.x}px`,
                    top: `${totemPos.y}px`,
                    zIndex: 100 + GARDEN_TOTEM_ROW + GARDEN_TOTEM_COL,
                  }}
                >
                  <RuneTotemPedestal activeRune={activeTotemRune} />
                </div>
              );
            })()}

            {Object.entries(gardenTiles).map(([key, tile]) => {
              if (!tile || tile.soilState !== 'planted' || !tile.plantedAt || !tile.harvestAt) {
                return null;
              }
              const [row, col] = key.split(',').map(Number);
              if (row === GARDEN_TOTEM_ROW && col === GARDEN_TOTEM_COL) return null;
              const span = Math.max(1, tile.harvestAt - tile.plantedAt);
              const pct = Math.min(1, Math.max(0, (now - tile.plantedAt) / span));
              const stage = pct >= 1 ? 3 : pct > 0.33 ? 2 : 1;
              const { x, y } = getIsoPos(row, col);
              const seedMeta = tile.seedId ? seedMap[tile.seedId] : null;
              const inTotemAura =
                Math.abs(row - GARDEN_TOTEM_ROW) <= 1 && Math.abs(col - GARDEN_TOTEM_COL) <= 1;
              const isWatered = Boolean(tile.isWatered || inTotemAura);

              return (
                <div
                  key={`crop-${key}`}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-4"
                  style={{
                    left: `${x}px`,
                    top: `${y + 4}px`,
                    zIndex: 100 + row + col,
                  }}
                >
                  <GardenCropSprite
                    stage={stage}
                    botanicaClass={getBotanicaClass(seedMeta?.ingredientId)}
                    cropId={seedMeta?.ingredientId}
                    isWatered={isWatered}
                    fertilizerType={tile.fertilizerType}
                  />
                </div>
              );
            })}
          </div>

          {/* Layer 3: Flying Pollinators (Bees & Butterflies above everything) */}
          <PollinatorSwarmOverlay active={ecoStatus.active} />
        </div>
      </div>

      {/* Middle-Right Field Utilities Cluster (Law of Common Region) */}
      <div className="pointer-events-auto fixed right-4 top-1/2 z-30 flex -translate-y-1/2 flex-col gap-2">
        <div className="cozy-float flex flex-col gap-1.5 rounded-[26px] p-2">
          <button
            type="button"
            onClick={() => setUtilityModal('compost')}
            className="flex cursor-pointer items-center gap-2.5 rounded-2xl bg-card px-2.5 py-2 text-left text-xs font-extrabold text-espresso transition hover:bg-cream-deep active:scale-[0.98]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage-deep">
              <Recycle className="h-4 w-4" />
            </span>
            <div>
              <div className="font-display font-bold leading-tight text-espresso">Compost Bin</div>
              <div className="text-[11px] font-bold text-sage-deep">{compostPoints}/100 pts</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setUtilityModal('toolshed')}
            className="flex cursor-pointer items-center gap-2.5 rounded-2xl bg-card px-2.5 py-2 text-left text-xs font-extrabold text-espresso transition hover:bg-cream-deep active:scale-[0.98]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-honey-soft text-amber-ink">
              <Hammer className="h-4 w-4" />
            </span>
            <div>
              <div className="font-display font-bold leading-tight text-espresso">Tool Shed</div>
              <div className="text-[11px] font-bold text-amber-ink">AoE Upgrades</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setUtilityModal('totem')}
            className="flex cursor-pointer items-center gap-2.5 rounded-2xl bg-card px-2.5 py-2 text-left text-xs font-extrabold text-espresso transition hover:bg-cream-deep active:scale-[0.98]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-soft text-sky-ink">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <div className="font-display font-bold leading-tight text-espresso">Rune Totem</div>
              <div className={`text-[11px] font-bold ${activeTotemRune ? 'text-sky-ink' : 'text-taupe'}`}>
                {activeTotemRune ? '3×3 Irrigating' : 'Empty Socket'}
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={wildCooldown > 0}
            onClick={forageWildThicket}
            title={
              wildCooldown > 0
                ? `Wild Thicket regrowing (${formatClock(wildCooldown)} remaining)`
                : 'Forage Wild Thicket for a free woodland gift'
            }
            className={`flex items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left text-xs font-extrabold transition ${
              wildCooldown > 0
                ? 'cursor-not-allowed bg-slot text-taupe opacity-75'
                : 'cursor-pointer bg-sage-deep text-cream-light hover:bg-[#536d44] active:scale-[0.98]'
            }`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                wildCooldown > 0 ? 'bg-cream-deep text-taupe' : 'bg-cream-light/20 text-cream-light'
              }`}
            >
              <Leaf className="h-4 w-4" />
            </span>
            <div>
              <div className="font-display font-bold leading-tight">Wild Thicket</div>
              <div className={`text-[11px] font-bold ${wildCooldown > 0 ? 'text-taupe' : 'text-cream-light/90'}`}>
                {wildCooldown > 0 ? formatClock(wildCooldown) : 'Forage Gift'}
              </div>
            </div>
          </button>

          {/* Pollinator Ecosystem Badge */}
          <div
            className={`rounded-2xl px-3 py-2 text-[11px] font-extrabold ${
              ecoStatus.active
                ? 'bg-sage-soft text-sage-deep'
                : 'bg-cream-deep text-taupe'
            }`}
          >
            <div className="font-display font-bold">
              <span className="inline-flex items-center gap-1">
                <GameIcon name="effect-pollinator-bee" className="h-4 w-4" />
                {ecoStatus.active ? 'Pollinators Active!' : 'Pollinators Resting'}
              </span>
            </div>
            <div className="mt-0.5 text-[10px] font-bold leading-snug">
              {ecoStatus.active
                ? 'Auto-water 1/min · +1★ Café Rep'
                : `Keep 15+ lawn (${ecoStatus.grasslandCount}) or nectar bloom`}
            </div>
          </div>
        </div>

        {/* Camera Zoom Pill */}
        <div className="cozy-float flex items-center justify-center gap-1 rounded-full p-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.52, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            title="Zoom out"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-ink-soft transition hover:bg-slot hover:text-espresso active:scale-95"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[38px] text-center text-[11px] font-extrabold tabular-nums text-espresso">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.85, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            title="Zoom in"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-ink-soft transition hover:bg-slot hover:text-espresso active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(0.75);
              setPan({ x: 0, y: 0 });
            }}
            aria-label="Reset camera"
            title="Reset camera view"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-ink-soft transition hover:bg-slot hover:text-espresso active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom-Center "Gardener's Workbench" Dock (Fitts's Law & Law of Proximity) */}
      <div className="pointer-events-auto fixed bottom-20 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-2">
        {/* Progressive Disclosure Single-Row Consumable Ribbon */}
        {drawerOpen === 'seeds' && (
          <div className="cozy-float cozy-scroll flex max-w-[90vw] animate-rise-in items-center gap-2 overflow-x-auto rounded-full px-3 py-2">
            {ownedSeeds.length === 0 ? (
              <span className="px-3 py-1 text-xs font-bold text-taupe">
                No seeds owned — mow grass, forage Wild Thicket, or visit Market!
              </span>
            ) : (
              ownedSeeds.map((seed) => {
                const ing = INGREDIENT_CATALOG[seed.ingredientId];
                const selected = selectedSeedId === seed.id;
                return (
                  <button
                    key={seed.id}
                    type="button"
                    onClick={() => setGardenPref({ gardenSelectedSeedId: seed.id, gardenActiveTool: 'seeds' })}
                    className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-full py-1 pl-1.5 pr-3 text-left transition ${
                      selected
                        ? 'cozy-ring bg-cream-light'
                        : 'bg-card hover:bg-cream-deep'
                    }`}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sage-soft text-base">
                      <GameArtIcon type="seed" id={seed.id} className="h-7 w-7" />
                    </span>
                    <div>
                      <div className="font-display text-xs font-bold leading-tight text-espresso">
                        {seed.name}
                      </div>
                      <div className="text-[10px] font-extrabold text-sage-deep">
                        ×{seed.qty} • {seed.growSeconds}s {ing?.requiresCold && <GameIcon name="effect-cold" className="inline h-3 w-3" />}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}

        {drawerOpen === 'fertilizer' && (
          <div className="cozy-float cozy-scroll flex max-w-[90vw] animate-rise-in items-center gap-2 overflow-x-auto rounded-full px-3 py-2">
            {ownedFertilizers.length === 0 ? (
              <span className="px-3 py-1 text-xs font-bold text-taupe">
                No fertilizers — craft Rich Loam in Compost Bin or Star-Dust in Cauldron!
              </span>
            ) : (
              ownedFertilizers.map((fert) => {
                const selected = selectedFertId === fert.id;
                return (
                  <button
                    key={fert.id}
                    type="button"
                    onClick={() =>
                      setGardenPref({ gardenSelectedFertilizerId: fert.id, gardenActiveTool: 'fertilizer' })
                    }
                    className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-left transition ${
                      selected
                        ? 'cozy-ring bg-cream-light'
                        : 'bg-card hover:bg-cream-deep'
                    }`}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lilac-soft text-base">
                      <GameArtIcon type="ingredient" id={fert.id} className="h-7 w-7" />
                    </span>
                    <div>
                      <div className="font-display text-xs font-bold leading-tight text-espresso">
                        {fert.name}
                      </div>
                      <div className="text-[10px] font-extrabold text-lilac">
                        ×{fert.qty} • {fert.bonusText}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* Workbench Primary Dock */}
        <div className="cozy-float flex items-center gap-1.5 rounded-full px-2.5 py-2">
          {/* Smart Auto-Tool Toggle */}
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(null);
              setGardenPref({ gardenActiveTool: activeTool === 'smart' ? 'scythe' : 'smart' });
            }}
            aria-pressed={activeTool === 'smart'}
            title="Smart Auto-Tool automatically selects the matching tool for any tile"
            className={`flex h-[54px] cursor-pointer flex-col items-center justify-center rounded-full px-3.5 text-[10px] font-extrabold transition active:scale-95 ${
              activeTool === 'smart'
                ? 'cozy-ring bg-sage-deep text-cream-light'
                : 'bg-slot text-espresso hover:bg-slot-ring'
            }`}
          >
            <Wand2 className="h-4 w-4" />
            <span className="mt-0.5 font-display font-bold leading-none">Auto</span>
          </button>

          {/* Plot Footprint Selector: 1×1 vs 1×3 (and 3×3 when unlocked) */}
          <div
            className="flex h-[54px] flex-col justify-center gap-0.5 rounded-2xl bg-slot px-1.5 py-1"
            title="Choose plot size: 1×1 single tile or 1×3 row sweep (upgraded Iron tools, Seeds, Harvest & Fertilizer)"
          >
            {[
              { tier: 1, label: '1×1' },
              { tier: 2, label: '1×3' },
              ...(Object.values(tiers).some((t) => t >= 3) ? [{ tier: 3, label: '3×3' }] : []),
            ].map((opt) => {
              const currentToolMax =
                activeTool === 'seeds' || activeTool === 'fertilizer' || activeTool === 'harvest'
                  ? 3
                  : activeTool === 'smart'
                    ? 2
                    : tiers[activeTool] || 1;
              const lockedForTool = opt.tier > currentToolMax;
              const selectedTier = aoeChoice ?? getEffectivePlotTier(activeTool);
              const isSelected = selectedTier === opt.tier;
              return (
                <button
                  key={opt.tier}
                  type="button"
                  onClick={() => setGardenPref({ gardenAoeChoice: opt.tier })}
                  title={
                    lockedForTool
                      ? `Selected tool is Starter Tier (1×1) — upgrade in Tool Shed for ${opt.label}, or works now on Seeds/Harvest/Fertilizer`
                      : `Use ${opt.label} plot footprint`
                  }
                  className={`cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-extrabold leading-none transition ${
                    isSelected
                      ? 'bg-cocoa text-cream-light'
                      : lockedForTool
                        ? 'text-taupe/60 hover:bg-cream-light/60'
                        : 'text-espresso hover:bg-cream-light'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="h-8 border-l-2 border-dotted border-dotted-line" />

          {/* Tools [1]-[7] */}
          {GARDEN_TOOLS.map((tool) => {
            const active = activeTool === tool.id;
            const effectiveTier = getEffectivePlotTier(tool.id);
            const showHarvestAll = tool.id === 'harvest' && ripeCount > 0;
            const badgeText =
              tool.id === 'seeds'
                ? `×${ownedSeeds.reduce((sum, s) => sum + (s.qty || 0), 0)}`
                : tool.id === 'fertilizer'
                  ? `×${ownedFertilizers.reduce((sum, f) => sum + (f.qty || 0), 0)}`
                  : effectiveTier > 1
                    ? effectiveTier === 3
                      ? '3×3'
                      : '1×3'
                    : null;

            return (
              <div key={tool.id} className="relative">
                {showHarvestAll && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      harvestAllRipeGarden();
                      notifyAction('garden:harvest');
                    }}
                    className="cozy-pill cozy-pill-honey absolute -top-9 left-1/2 z-10 -translate-x-1/2 px-3 py-1.5 text-[11px] shadow-md"
                  >
                    Harvest All ({ripeCount})
                  </button>
                )}

                <button
                  type="button"
                  aria-pressed={active}
                  title={`${tool.label} (${tool.hotkey}): ${tool.desc}`}
                  onClick={() => {
                    if (tool.id === 'seeds' || tool.id === 'fertilizer') {
                      setDrawerOpen((d) => (d === tool.id ? null : tool.id));
                      setGardenPref({ gardenActiveTool: tool.id });
                    } else {
                      setDrawerOpen(null);
                      setGardenPref({ gardenActiveTool: tool.id });
                    }
                  }}
                  className={`relative flex h-[54px] min-w-[56px] cursor-pointer flex-col items-center justify-center rounded-[22px] px-1.5 transition active:scale-95 ${
                    active
                      ? 'cozy-ring -translate-y-0.5 bg-honey-soft text-espresso'
                      : 'bg-slot text-espresso hover:bg-slot-ring'
                  }`}
                >
                  <span className="absolute left-1.5 top-1 text-[10px] font-extrabold leading-none text-taupe">
                    {tool.hotkey}
                  </span>
                  <GameArtIcon type="tool" id={tool.id} className="h-7 w-7" />
                  <span className="mt-1 font-display text-[10px] font-bold leading-none text-espresso">
                    {tool.label}
                  </span>
                  {badgeText && (
                    <span className="absolute -right-1 -top-1.5 rounded-full bg-cocoa px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-cream-light ring-2 ring-cream-light">
                      {badgeText}
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Compost Bin Modal */}
      <CozyModal
        open={utilityModal === 'compost'}
        onClose={() => setUtilityModal(null)}
        title="Garden Compost Bin"
        subtitle="Turn garden scraps into Rich Loam"
        icon={<Recycle className="h-5 w-5 text-sage-deep" />}
        size="sm"
        footer={
          <button
            type="button"
            onClick={() => craftCompost(true)}
            className="cozy-pill cozy-pill-sage w-full py-3 font-display text-sm font-bold"
          >
            Compost All & Craft Fertilizer
          </button>
        }
      >
        <div className="cozy-well p-4">
          <div className="flex items-center justify-between text-xs font-extrabold text-espresso">
            <span>Compost Progress</span>
            <span className="tabular-nums text-sage-deep">{compostPoints} / 100 pts</span>
          </div>
          <div className="cozy-track mt-2">
            <span
              style={{
                width: `${Math.min(100, compostPoints % 100)}%`,
                background: 'var(--color-sage)',
              }}
            />
          </div>
          <p className="mt-2.5 text-xs font-semibold text-taupe">
            100 points crafts <strong className="text-espresso">Rich Loam Fertilizer</strong> (+50% crop harvest yield).
          </p>
        </div>

        <div className="mt-3 space-y-2 text-xs font-bold text-espresso">
          <div className="flex items-center justify-between rounded-2xl bg-card px-4 py-3">
            <span className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-coral-soft">
                <GameIcon name="effect-leaf" className="h-4 w-4" />
              </span>
              Spoiled Food (+35 pts ea)
            </span>
            <span className="cozy-chip tabular-nums">×{spoiledQty}</span>
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-card px-4 py-3">
            <span className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sage-soft text-sm">
                🌿
              </span>
              Wild Grass Clippings (+20 pts ea)
            </span>
            <span className="cozy-chip tabular-nums">×{grassClipQty}</span>
          </div>
        </div>
      </CozyModal>

      {/* Tool Shed Upgrade Modal */}
      <CozyModal
        open={utilityModal === 'toolshed'}
        onClose={() => setUtilityModal(null)}
        title="Tool Shed Upgrades"
        subtitle="Expand your garden sweep footprint"
        icon={<Hammer className="h-5 w-5 text-amber-ink" />}
        headerRight={<CozyGoldPill amount={state.player?.gold} />}
        size="sm"
      >
        <div className="space-y-2.5">
          {GARDEN_TOOLS.filter((t) => t.upgradeKey).map((tool) => {
            const currTier = tiers[tool.upgradeKey] || 1;
            const currMeta = TOOL_UPGRADE_TIERS.find((t) => t.tier === currTier);
            const nextMeta = TOOL_UPGRADE_TIERS.find((t) => t.tier === currTier + 1);
            const canAfford = nextMeta ? (state.player?.gold || 0) >= nextMeta.cost : false;
            return (
              <div
                key={tool.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-card p-3.5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slot text-2xl">
                    <GameArtIcon type="tool" id={tool.id} className="h-8 w-8" />
                  </span>
                  <div>
                    <div className="font-display text-sm font-bold text-espresso">
                      {tool.label} · {currMeta?.name} ({currMeta?.footprint})
                    </div>
                    <div className="text-xs font-semibold text-taupe">
                      {nextMeta
                        ? `Next: ${nextMeta.name} (${nextMeta.footprint} AoE sweep)`
                        : 'Max Starlight Mastery!'}
                    </div>
                  </div>
                </div>

                {nextMeta ? (
                  <button
                    type="button"
                    onClick={() => upgradeGardenTool(tool.upgradeKey)}
                    title={
                      canAfford
                        ? `Upgrade ${tool.label} for ${nextMeta.cost} Gold`
                        : `Need ${nextMeta.cost - (state.player?.gold || 0)} more Gold`
                    }
                    className={`cozy-pill shrink-0 px-3.5 py-2 text-xs ${
                      canAfford ? 'cozy-pill-honey' : 'cozy-pill-soft opacity-70'
                    }`}
                  >
                    {nextMeta.cost}G
                  </button>
                ) : (
                  <span className="shrink-0 rounded-full bg-sage-soft px-3 py-1 text-[11px] font-extrabold text-sage-deep">
                    MAX
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </CozyModal>

      {/* Rune Totem (10,10) Modal */}
      <CozyModal
        open={utilityModal === 'totem'}
        onClose={() => setUtilityModal(null)}
        title="Central 3×3 Rune Totem (11, 11)"
        subtitle="Permanent irrigation & growth aura"
        icon={<Droplets className="h-5 w-5 text-sky-ink" />}
        size="sm"
      >
        <p className="cozy-ruled pb-3 text-xs font-semibold text-taupe">
          Socketing a Rune keeps the 3×3 garden ring around the totem permanently watered and
          accelerates crop growth by <strong className="text-espresso">+15%</strong>.
        </p>

        {activeTotemRune && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-sky-soft px-4 py-2.5 text-xs font-extrabold text-sky-ink">
            <span className="inline-flex items-center gap-1">
              <GameIcon name="effect-sparkle" className="h-4 w-4" />
              <GameArtIcon type="rune" id={activeTotemRune} className="h-5 w-5" />
              Active: {activeTotemRune.replace(/_/g, ' ')}
            </span>
            <button
              type="button"
              onClick={() => socketTotemRune('')}
              className="cozy-pill cozy-pill-soft px-3 py-1 text-[11px]"
            >
              Unsocket
            </button>
          </div>
        )}

        <div className="cozy-scroll mt-3 max-h-60 space-y-2 overflow-y-auto pr-0.5">
          {(state.inventory?.runes || []).length === 0 ? (
            <div className="cozy-well px-4 py-6 text-center text-xs font-bold text-taupe">
              No runes in your pouch yet — brew Flora or Harvest Runes in the Cauldron.
            </div>
          ) : (
            (state.inventory?.runes || []).map((rune) => (
              <div
                key={rune.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-card px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lilac-soft text-xl">
                    <GameArtIcon type="rune" id={rune.id} className="h-8 w-8" />
                  </span>
                  <div>
                    <div className="font-display text-xs font-bold text-espresso">
                      {rune.name} (×{rune.qty || 0})
                    </div>
                    <div className="text-[11px] font-semibold text-taupe">{rune.note}</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={(rune.qty || 0) < 1}
                  onClick={() => socketTotemRune(rune.id)}
                  title={(rune.qty || 0) < 1 ? 'No runes of this type available' : `Socket ${rune.name}`}
                  className="cozy-pill cozy-pill-dark shrink-0 px-3.5 py-1.5 text-xs"
                >
                  Socket
                </button>
              </div>
            ))
          )}
        </div>
      </CozyModal>
    </section>
  );
}
