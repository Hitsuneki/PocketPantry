# 03 — 21×21 Isometric Garden & Farming Mechanics

> **Reference Web Files**: `src/components/stations/GardenViewport.jsx`, `src/components/stations/GardenTileCell.jsx`, `src/components/stations/GardenCropSprite.jsx`, `src/data/gardenCatalog.js`, `src/context/GameContext.jsx` (`getGardenEcosystemStatus`, `performGardenSweep`).

---

## 1. Replacing the Flat 2×4 Card with the 21×21 Isometric Meadow

**Delete the flat 2×4 `Raw Soil` card grid.**  
The Garden is a **full-bleed 21×21 isometric meadow** (`441` tiles) rendered on a pannable, pinch-zoomable canvas (Flame `FlameGame` world or Flutter `InteractiveViewer` / `CustomPainter` + depth-sorted sprites) with floating cozy HUD controls.

### 1.1 Exact Isometric Projection Math
```dart
const int gardenGridSize = 21;
const int gardenTotemRow = 10;
const int gardenTotemCol = 10;
const double tileW = 84.0;
const double tileH = 42.0;
const double originX = gardenGridSize * (tileW / 2) + 80.0; // 962.0
const double originY = 80.0;

Offset getIsoPos(int row, int col) => Offset(
  originX + (col - row) * (tileW / 2),
  originY + (col + row) * (tileH / 2),
);

// Inverse projection (screen/world point -> (row, col)) for touch hit-testing:
(int row, int col) worldToGrid(Offset world) {
  final dx = world.dx - originX;
  final dy = world.dy - originY;
  final col = ((dx / (tileW / 2) + dy / (tileH / 2)) / 2).floor();
  final row = ((dy / (tileH / 2) - dx / (tileW / 2)) / 2).floor();
  return (row, col);
}
```
- **Initial Camera**: Centered on `(10, 10)` (the Central Rune Totem), `zoom = 0.75` (clamped `0.52` to `1.85`).

---

## 2. Three-Layer Depth-Sorted Rendering

### Layer 1: Isometric Land Tiles (`z = 1 + row + col`)
Use pre-rendered PNG tiles from `mobile_assets/garden/tiles/` (no SVGs on Android):
- **Grassland (`grassland`)**: 4 deterministic lush lawn variants so the meadow feels organic without storing per-tile variants:
  - `[soft_lawn.png, clover_lawn.png, daisy_lawn.png, meadow_tufts.png]`
  - Hash formula: `((uid * 73856093) ^ (row * 19349663) ^ (col * 83492791)) & 0x7fffffff % 4`
- **Soil Progression States**:
  - `pebbly_soil` → `pebbly_soil.png`
  - `raw_soil` → `packed_soil.png`
  - `tilled_soil` / `planted` → `tilled_garden_soil.png`
- **Beveled Outer Edges**: Tiles on `row == 20` show left `6px` soil bevel; tiles on `col == 20` show right `6px` soil bevel (`viewBox 0 0 84 50`).
- **Watered Visual State**: When `tile.isWatered || (inTotemAura && soilState == 'planted')`, apply darker moist tint (`brightness 0.80, saturate 1.10`).
- **Untended Decay Warning**: When `remainingDecay <= decayWindow * 0.25`, overlay pulsing `small_grass_tuft.png` (`opacity 0.90`).
- **Central 3×3 Rune Totem Aura**: For all 9 tiles where `|row - 10| <= 1 && |col - 10| <= 1` and `activeTotemRune != null`, draw a dashed isometric diamond overlay (`fill: #DBE7EA @ 32%`, `stroke: #4F7480`, `dash: [3, 2]`).
- **Tool AoE Preview Highlight**: Draw golden diamond outline (`fill: #F5C754 @ 28%`, `stroke: #F2BD41`, `2px`) on all tiles targeted by the current AoE footprint.

### Layer 2: Unclipped Crops & Central Rune Totem (`z = 100 + row + col`)
- **Central Rune Totem at `(10, 10)`**: Stone pedestal with a hovering crystal (slate `#94A3B8` when empty; glowing teal `#2DD4BF` + floating socketed Rune art icon when active). Tapping `(10, 10)` opens the **Rune Totem Modal**.
- **3-Stage Botanical Crop Sprites** (growth progress `pct = (now - plantedAt) / (harvestAt - plantedAt)`):
  - **Stage 1 (`pct <= 0.33`)**: Sprout with two green leaves + blue droplet dot if watered + purple (`star_dust`) or amber (`rich_loam`) fertilizer dot.
  - **Stage 2 (`0.33 < pct < 1.0`)**: Class-specific illustrated flora based on `botanicaClass`:
    - `Luminous Fungi` (purple spotted mushroom)
    - `Sun-Warm Roots & Grains` (golden wheat stalks)
    - `Blossom & Nectar Flora` (pink blossom with yellow center)
    - `Dew-Kissed Greens` (lush tri-leaf tuft)
  - **Stage 3 (`pct >= 1.0` — Ripe)**: Actual crop PNG artwork from `mobile_assets/garden/crops/<crop_id>.png` gently bouncing above leaf base with pulsing golden sparkles + optional fertilizer sparkle badge.

### Layer 3: Pollinator Swarm Overlay (`z = 500`)
- Active whenever `ecoStatus.active == true` (`grasslandCount >= 15` **OR** at least 1 `Blossom & Nectar Flora` crop is planted).
- Renders 4 roaming animated bees & butterflies fluttering across the meadow.
- **Gameplay Buff**: Auto-waters 1 unwatered crop per minute + grants **`+1★ Café Reputation`** bonus!

---

## 3. Core Farming Mechanics & Touch Ergonomics

### 3.1 Mobile Gesture Disambiguation (Crucial for Touch!)
- **1-Finger Tap or Drag**: **Tool Sweep Painting**! Maintain a `Set<String> sweptKeys` per gesture so dragging across tiles applies the active tool once per tile smoothly without double-spending seeds/fertilizer.
- **2-Finger Drag / Pinch**: **Camera Pan & Zoom** (`0.52×–1.85×`). Immediately cancels any active 1-finger sweep when a 2nd pointer touches down.
- Also provide a compact **`Pan Mode` toggle** (or Zoom `− / 75% / + / Reset` pill) for one-handed play.

### 3.2 Soil Lifecycle, Decay & Tools
| Step | From State | Tool | Action | To State | Drops / Effect |
|---|---|---|---|---|---|
| 1 | `grassland` | **Scythe** | `mow` | `pebbly_soil` | `1–2` grass clippings + random wild seed chance |
| 2 | `pebbly_soil` | **Rake** | `clear_pebbles` | `raw_soil` | `1–2` mossy pebbles |
| 3 | `raw_soil` | **Hoe** | `till` | `tilled_soil` | Furrowed soil ready for planting |
| 4 | `tilled_soil` | **Seeds** | `plant` | `planted` | Consumes 1 selected seed; starts grow timer |
| 5 | `planted` (unwatered) | **Water** | `water` | `planted` (watered) | `-25%` remaining grow time |
| 6 | `planted` (Stage 1–2) | **Fertilizer** | `fertilize` | `planted` (fert) | `Rich Loam`: `+50%` yield · `Star-Dust`: `2×` yield & `+15%` rune chance |
| 7 | `planted` (Stage 3 ripe) | **Harvest** | `harvest` | `tilled_soil` | Yields crop(s) + rare rune chance |

- **Smart Auto-Tool (`activeTool == 'smart'`)**: Automatically picks the right tool for whatever tile the player taps/sweeps (`grassland → scythe`, `pebbly_soil → rake`, `raw_soil → hoe`, `tilled_soil → seeds`, `planted & ripe → harvest`, `planted & unwatered → watering_can`, `planted & unfertilized & owns fert → fertilizer`).
- **Untended Soil Decay**:
  - `tilled_soil` → `raw_soil` after **10 min**
  - `raw_soil` → `pebbly_soil` after **20 min**
  - `pebbly_soil` → `grassland` after **30 min**
- **Tool Upgrade Tiers (Tool Shed)**:
  - Tier 1 **Starter** (`1×1`, `0g`) → Tier 2 **Iron** (`1×3` row sweep, `120g`) → Tier 3 **Starlight** (`3×3` area sweep, `280g`).
  - `Seeds`, `Fertilizer`, and `Harvest` can use up to `3×3` AoE immediately via the footprint selector (`1×1` / `1×3` / `3×3`).

---

## 4. Floating Garden HUD (Matching Web, Scaled for Phone Landscape)

1. **Middle-Right Compact Field Utilities Rail** (scrollable vertical pill stack, `width: 124dp` or collapsible icon-first pills on narrow phones):
   - **Compost Bin** (`compostPoints/100 pts` → craft `Rich Loam Fertilizer` from grass clippings & spoiled food)
   - **Tool Shed** (upgrade Scythe / Rake / Hoe / Watering Can tiers)
   - **Rune Totem** (`3×3 Irrigating` or `Empty Socket`)
   - **Wild Thicket** (green `Forage Gift` button with live `m:ss` cooldown timer)
   - **Pollinator Ecosystem Badge** (`Pollinators Active!` vs `Keep 15+ lawn`)
   - **Camera Zoom Pill** (`−`, `75%`, `+`, `Reset`)
2. **Bottom-Center "Gardener's Workbench" Dock** (sits cleanly `8dp` above `ModeBar`, compact `44dp` height):
   - **Expandable Consumable Ribbon** (pops upward when `Seeds` or `Fertilizer` is tapped): horizontal scroll of owned seed/fertilizer pills showing icon, name, `×qty`, grow time, and cold-storage snowflake indicator.
   - **Primary Tool Dock**:
     - `Auto` (Smart Tool wand toggle)
     - Footprint toggle (`1×1` / `1×3` / `3×3`)
     - 7 Tool buttons (`Scythe`, `Rake`, `Hoe`, `Water`, `Harvest`, `Seeds`, `Fertilizer`) using PNG artwork from `mobile_assets/garden/tools/` (`tool_*.png`)
     - Conditional **`Harvest All (N)`** honey pill when `ripeCount > 0`.
