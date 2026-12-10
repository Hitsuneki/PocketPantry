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
  X,
} from 'lucide-react';
import { EXTRA_SEEDS_CATALOG, INGREDIENT_CATALOG } from '../../data/catalog';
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
import { TILE_H, TILE_W } from '../assets/IsometricSprites';
import { PollinatorSwarmOverlay } from './GardenCropSprite';
import GardenTileCell from './GardenTileCell';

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

      performGardenSweep(apiAction, targets, {
        seedId: selectedSeedId,
        fertilizerType: fertType,
      });
    },
    [gardenTiles, getEffectivePlotTier, performGardenSweep, resolveToolForTile, selectedFertId, selectedSeedId]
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
              : `${formatClock(tile.harvestAt - now)} left${tile.fertilizerType ? ' · Fertilized ✨' : ''}`,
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
        <div className="flex items-center gap-2 rounded-full border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 px-4 py-1.5 text-xs font-extrabold text-[#4A3525] shadow-lg">
          <Trees className="h-4 w-4 text-[#4F6D4E]" />
          {hoverSummary ? (
            <>
              <span className="font-display">{hoverSummary.title}</span>
              <span className="text-[#4F6D4E]">• {hoverSummary.hint}</span>
            </>
          ) : (
            <span className="font-display">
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
          {Array.from({ length: GARDEN_GRID_SIZE }).map((_, row) =>
            Array.from({ length: GARDEN_GRID_SIZE }).map((__, col) => {
              const key = `${row},${col}`;
              const tile = gardenTiles[key];
              const { x, y } = getIsoPos(row, col);
              const isTotemTile = row === GARDEN_TOTEM_ROW && col === GARDEN_TOTEM_COL;
              const inTotemAura =
                Math.abs(row - GARDEN_TOTEM_ROW) <= 1 && Math.abs(col - GARDEN_TOTEM_COL) <= 1;
              const seedMeta = tile?.seedId ? seedMap[tile.seedId] : null;

              return (
                <GardenTileCell
                  key={key}
                  row={row}
                  col={col}
                  x={x}
                  y={y}
                  tile={tile}
                  userId={1}
                  now={now}
                  isTotemTile={isTotemTile}
                  inTotemAura={inTotemAura}
                  activeTotemRune={activeTotemRune}
                  isAoEHighlighted={aoeHighlightKeys.has(key)}
                  seedMeta={seedMeta}
                  onPointerDown={handleTilePointerDown}
                  onPointerEnter={handleTilePointerEnter}
                  showLeftBevel={row === GARDEN_GRID_SIZE - 1}
                  showRightBevel={col === GARDEN_GRID_SIZE - 1}
                />
              );
            })
          )}
          <PollinatorSwarmOverlay active={ecoStatus.active} />
        </div>
      </div>

      {/* Middle-Right Field Utilities Cluster (Law of Common Region) */}
      <div className="pointer-events-auto fixed right-4 top-1/2 z-30 flex -translate-y-1/2 flex-col gap-2">
        <div className="flex flex-col gap-1.5 rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 p-2 shadow-xl">
          <button
            type="button"
            onClick={() => setUtilityModal('compost')}
            className="flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-[#4A3525]/30 bg-[#F3EAD8] px-3 py-2 text-left text-xs font-extrabold text-[#4A3525] transition hover:bg-[#FDE68A]"
          >
            <Recycle className="h-4 w-4 text-[#4F6D4E]" />
            <div>
              <div className="font-display leading-tight">Compost Bin</div>
              <div className="text-[10px] text-[#4F6D4E]">{compostPoints}/100 pts</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setUtilityModal('toolshed')}
            className="flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-[#4A3525]/30 bg-[#F3EAD8] px-3 py-2 text-left text-xs font-extrabold text-[#4A3525] transition hover:bg-[#FDE68A]"
          >
            <Hammer className="h-4 w-4 text-[#C86D51]" />
            <div>
              <div className="font-display leading-tight">Tool Shed</div>
              <div className="text-[10px] text-[#C86D51]">AoE Upgrades</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setUtilityModal('totem')}
            className="flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-[#4A3525]/30 bg-[#F3EAD8] px-3 py-2 text-left text-xs font-extrabold text-[#4A3525] transition hover:bg-teal-100"
          >
            <Sparkles className="h-4 w-4 text-teal-700" />
            <div>
              <div className="font-display leading-tight">Rune Totem</div>
              <div className="text-[10px] text-teal-800">
                {activeTotemRune ? '3×3 Irrigating' : 'Empty Socket'}
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={wildCooldown > 0}
            onClick={forageWildThicket}
            className={`flex items-center gap-2 rounded-2xl border-2 px-3 py-2 text-left text-xs font-extrabold transition ${
              wildCooldown > 0
                ? 'cursor-not-allowed border-[#4A3525]/15 bg-stone-100 text-[#4A3525]/55'
                : 'cursor-pointer border-[#4A3525]/35 bg-[#8EA276] text-white hover:bg-[#4F6D4E]'
            }`}
          >
            <Leaf className="h-4 w-4 shrink-0" />
            <div>
              <div className="font-display leading-tight">Wild Thicket</div>
              <div className="text-[10px]">
                {wildCooldown > 0 ? formatClock(wildCooldown) : 'Forage Gift'}
              </div>
            </div>
          </button>

          {/* Pollinator Ecosystem Badge */}
          <div
            className={`rounded-2xl border px-2.5 py-1.5 text-[10px] font-extrabold ${
              ecoStatus.active
                ? 'border-emerald-700/40 bg-emerald-100 text-[#4F6D4E]'
                : 'border-[#4A3525]/20 bg-[#F3EAD8] text-[#4A3525]/70'
            }`}
          >
            <div>
              {ecoStatus.active ? '🐝 Pollinators Active!' : '🐝 Pollinators Resting'}
            </div>
            <div className="font-bold">
              {ecoStatus.active
                ? 'Auto-water 1/min · +1★ Café Rep'
                : `Keep 15+ lawn (${ecoStatus.grasslandCount}) or nectar bloom`}
            </div>
          </div>
        </div>

        {/* Camera Zoom Pill */}
        <div className="flex items-center justify-center gap-1 rounded-2xl border-2 border-[#4A3525] bg-[#FFFBEB]/95 p-1 shadow-md">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.52, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="cursor-pointer rounded-xl p-1 text-[#4A3525] hover:bg-[#FDE68A]"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="px-1 text-[10px] font-extrabold text-[#4A3525]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.85, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="cursor-pointer rounded-xl p-1 text-[#4A3525] hover:bg-[#FDE68A]"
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
            className="cursor-pointer rounded-xl p-1 text-[#4A3525] hover:bg-[#FDE68A]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom-Center "Gardener's Workbench" Dock (Fitts's Law & Law of Proximity) */}
      <div className="pointer-events-auto fixed bottom-20 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-2">
        {/* Progressive Disclosure Single-Row Consumable Ribbon */}
        {drawerOpen === 'seeds' && (
          <div className="flex max-w-[90vw] items-center gap-1.5 overflow-x-auto rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 px-2.5 py-2 shadow-xl">
            {ownedSeeds.length === 0 ? (
              <span className="px-2 text-xs font-bold text-[#4A3525]/70">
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
                    className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border-2 px-2.5 py-1 text-left transition ${
                      selected
                        ? 'border-[#4A3525] bg-emerald-200 shadow-sm'
                        : 'border-[#4A3525]/25 bg-[#F3EAD8] hover:bg-emerald-50'
                    }`}
                  >
                    <span className="text-lg">{seed.icon}</span>
                    <div>
                      <div className="font-display text-[11px] font-bold leading-tight text-[#4A3525]">
                        {seed.name}
                      </div>
                      <div className="text-[10px] font-extrabold text-[#4F6D4E]">
                        ×{seed.qty} • {seed.growSeconds}s {ing?.requiresCold ? '❄️' : ''}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}

        {drawerOpen === 'fertilizer' && (
          <div className="flex max-w-[90vw] items-center gap-2 rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 px-3 py-2 shadow-xl">
            {ownedFertilizers.length === 0 ? (
              <span className="px-2 text-xs font-bold text-[#4A3525]/70">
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
                    className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-left transition ${
                      selected
                        ? 'border-[#4A3525] bg-violet-200 shadow-sm'
                        : 'border-[#4A3525]/25 bg-[#F3EAD8] hover:bg-violet-50'
                    }`}
                  >
                    <span className="text-lg">{fert.icon}</span>
                    <div>
                      <div className="font-display text-[11px] font-bold text-[#4A3525]">
                        {fert.name}
                      </div>
                      <div className="text-[10px] font-extrabold text-[#7C3AED]">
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
        <div className="flex items-center gap-1.5 rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB]/95 p-1.5 shadow-2xl">
          {/* Smart Auto-Tool Toggle */}
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(null);
              setGardenPref({ gardenActiveTool: activeTool === 'smart' ? 'scythe' : 'smart' });
            }}
            title="Smart Auto-Tool automatically selects the matching tool for any tile"
            className={`flex h-[52px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-b-4 px-2.5 text-[10px] font-extrabold transition ${
              activeTool === 'smart'
                ? 'border-[#4A3525] bg-[#8EA276] text-white'
                : 'border-[#4A3525]/35 bg-[#F3EAD8] text-[#4A3525] hover:bg-[#FDE68A]'
            }`}
          >
            <Wand2 className="h-4 w-4" />
            <span className="mt-0.5 font-display leading-none">Auto</span>
          </button>

          {/* Plot Footprint Selector: 1×1 vs 1×3 (and 3×3 when unlocked) */}
          <div
            className="flex h-[52px] flex-col justify-center gap-0.5 rounded-2xl border-2 border-[#4A3525]/30 bg-[#F3EAD8] px-1.5 py-1"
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
                  className={`cursor-pointer rounded-md px-1.5 py-0.5 text-[9px] font-extrabold leading-none transition ${
                    isSelected
                      ? 'bg-[#4A3525] text-[#FFFBEB] shadow-sm'
                      : lockedForTool
                        ? 'text-[#4A3525]/40 hover:bg-[#FFFBEB]/60'
                        : 'text-[#4A3525] hover:bg-[#FDE68A]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="h-9 w-0.5 bg-[#4A3525]/15" />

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
                    }}
                    className="absolute -top-6 left-1/2 z-10 -translate-x-1/2 cursor-pointer whitespace-nowrap rounded-full border border-[#4A3525] bg-[#D99B52] px-2 py-0.5 text-[9px] font-extrabold text-[#4A3525] shadow hover:bg-amber-300"
                  >
                    Harvest All ({ripeCount})
                  </button>
                )}

                <button
                  type="button"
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
                  className={`relative flex h-[52px] w-[52px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-b-4 transition ${
                    active
                      ? 'border-[#4A3525] bg-[#D99B52] text-[#4A3525] -translate-y-0.5 shadow-md'
                      : 'border-[#4A3525]/35 bg-[#F3EAD8] text-[#4A3525] hover:bg-[#FDE68A]'
                  }`}
                >
                  <span className="absolute left-1 top-0.5 text-[9px] font-extrabold opacity-60">
                    {tool.hotkey}
                  </span>
                  <span className="text-lg leading-none">{tool.icon}</span>
                  <span className="mt-0.5 font-display text-[9px] font-bold leading-none">
                    {tool.label}
                  </span>
                  {badgeText && (
                    <span className="absolute -right-1 -top-1.5 rounded-full border border-[#4A3525] bg-[#FFFBEB] px-1 text-[8px] font-extrabold text-[#4F6D4E]">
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
      {utilityModal === 'compost' && (
        <div
          onClick={() => setUtilityModal(null)}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#4A3525]/45 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b-2 border-[#4A3525]/15 pb-3">
              <div className="flex items-center gap-2">
                <Recycle className="h-5 w-5 text-[#4F6D4E]" />
                <h2 className="font-display text-lg font-extrabold text-[#4A3525]">
                  Garden Compost Bin
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUtilityModal(null)}
                className="cursor-pointer rounded-xl border border-[#4A3525] bg-[#FEF3C7] p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 rounded-2xl border-2 border-[#4A3525]/25 bg-[#F3EAD8] p-3">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#4A3525]">
                <span>Compost Progress</span>
                <span className="text-[#4F6D4E]">{compostPoints} / 100 pts</span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-stone-200">
                <div
                  className="h-full rounded-full bg-[#8EA276]"
                  style={{ width: `${Math.min(100, compostPoints % 100)}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] font-semibold text-[#4A3525]/80">
                100 points crafts <strong>Rich Loam Fertilizer</strong> (+50% crop harvest yield).
              </p>
            </div>

            <div className="mt-3 space-y-2 text-xs font-bold text-[#4A3525]">
              <div className="flex items-center justify-between rounded-xl bg-[#F3EAD8]/70 px-3 py-2">
                <span>🦠 Spoiled Food (+35 pts ea)</span>
                <span>×{spoiledQty}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#F3EAD8]/70 px-3 py-2">
                <span>🌿 Wild Grass Clippings (+20 pts ea)</span>
                <span>×{grassClipQty}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => craftCompost(true)}
              className="mt-4 w-full cursor-pointer rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#8EA276] py-2.5 font-display text-sm font-bold text-white hover:bg-[#4F6D4E]"
            >
              Compost All & Craft Fertilizer
            </button>
          </div>
        </div>
      )}

      {/* Tool Shed Upgrade Modal */}
      {utilityModal === 'toolshed' && (
        <div
          onClick={() => setUtilityModal(null)}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#4A3525]/45 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b-2 border-[#4A3525]/15 pb-3">
              <div className="flex items-center gap-2">
                <Hammer className="h-5 w-5 text-[#C86D51]" />
                <h2 className="font-display text-lg font-extrabold text-[#4A3525]">
                  Tool Shed Upgrades
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUtilityModal(null)}
                className="cursor-pointer rounded-xl border border-[#4A3525] bg-[#FEF3C7] p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {GARDEN_TOOLS.filter((t) => t.upgradeKey).map((tool) => {
                const currTier = tiers[tool.upgradeKey] || 1;
                const currMeta = TOOL_UPGRADE_TIERS.find((t) => t.tier === currTier);
                const nextMeta = TOOL_UPGRADE_TIERS.find((t) => t.tier === currTier + 1);
                return (
                  <div
                    key={tool.id}
                    className="flex items-center justify-between rounded-2xl border-2 border-[#4A3525]/25 bg-[#F3EAD8] p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{tool.icon}</span>
                      <div>
                        <div className="font-display text-sm font-extrabold text-[#4A3525]">
                          {tool.label} · {currMeta?.name} ({currMeta?.footprint})
                        </div>
                        <div className="text-[11px] font-semibold text-[#4A3525]/75">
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
                        className="cursor-pointer rounded-xl border-2 border-b-4 border-[#4A3525] bg-[#D99B52] px-3 py-1.5 text-xs font-extrabold text-[#4A3525] hover:bg-amber-400"
                      >
                        {nextMeta.cost}G
                      </button>
                    ) : (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-extrabold text-[#4F6D4E]">
                        MAX
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Rune Totem (10,10) Modal */}
      {utilityModal === 'totem' && (
        <div
          onClick={() => setUtilityModal(null)}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#4A3525]/45 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border-2 border-b-4 border-[#4A3525] bg-[#FFFBEB] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b-2 border-[#4A3525]/15 pb-3">
              <div className="flex items-center gap-2">
                <Droplets className="h-5 w-5 text-teal-600" />
                <h2 className="font-display text-lg font-extrabold text-[#4A3525]">
                  Central 3×3 Rune Totem (11, 11)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUtilityModal(null)}
                className="cursor-pointer rounded-xl border border-[#4A3525] bg-[#FEF3C7] p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-xs font-semibold text-[#4A3525]/80">
              Socketing a Rune keeps the 3×3 garden ring around the totem permanently watered and
              accelerates crop growth by <strong>+15%</strong>.
            </p>

            {activeTotemRune && (
              <div className="mt-3 flex items-center justify-between rounded-2xl border-2 border-teal-600/40 bg-teal-50 px-3 py-2 text-xs font-extrabold text-teal-900">
                <span>✨ Active: {activeTotemRune.replace(/_/g, ' ')}</span>
                <button
                  type="button"
                  onClick={() => socketTotemRune('')}
                  className="cursor-pointer rounded-lg border border-teal-700 px-2 py-0.5 text-[10px] hover:bg-teal-100"
                >
                  Unsocket
                </button>
              </div>
            )}

            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
              {(state.inventory?.runes || []).map((rune) => (
                <div
                  key={rune.id}
                  className="flex items-center justify-between rounded-2xl border-2 border-[#4A3525]/25 bg-[#F3EAD8] px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{rune.icon}</span>
                    <div>
                      <div className="font-display text-xs font-extrabold text-[#4A3525]">
                        {rune.name} (×{rune.qty || 0})
                      </div>
                      <div className="text-[10px] font-semibold text-[#4A3525]/70">{rune.note}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={(rune.qty || 0) < 1}
                    onClick={() => socketTotemRune(rune.id)}
                    className={`rounded-xl border-2 px-3 py-1 text-[11px] font-extrabold ${
                      (rune.qty || 0) > 0
                        ? 'cursor-pointer border-[#4A3525] bg-teal-600 text-white hover:bg-teal-700'
                        : 'cursor-not-allowed border-[#4A3525]/20 bg-stone-200 text-stone-500'
                    }`}
                  >
                    Socket
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
