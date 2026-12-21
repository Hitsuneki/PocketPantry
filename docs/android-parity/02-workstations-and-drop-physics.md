# 02 — Unified 1-Viewport Workspace, Drop Physics & Cleanliness

> **Reference Web Files**: `src/components/workstations/WorkstationLayout.jsx`, `src/hooks/useWorkstation.js`, `src/data/stationThemes.js`, `src/components/workstations/stages/{Bake,Cook,Cauldron,RuneAltar}Stage.jsx`, `src/index.css` (lines 768–1026).  
> **Android Architecture Upgrade**: Collapses Kitchen (`Bake` / `Cook`) and Alchemy (`Brew` / `Rune`) into **one persistent Workspace Viewport** with an **In-Place Station Rail** and **Integrated Cleanliness State (0–100%)**.

---

## 1. Unified 1-Viewport Workspace Architecture

**Delete the current modal-box Workstation UI AND remove separate Kitchen/Alchemy scene transitions and edge-switch arrows (`COOK >`, `RUNES >`).**  
All 4 crafting stations live inside **one persistent `WorkspaceViewport`** accessed from a single **`Workspace`** tab in `ModeBar`:

```
┌─────────────────────────────────────────────────────────────────────────┐
│ [ProfileCard]   [ Bake | Cook 🔒 | Brew 🔒 | Rune 🔒 ]       [TopRight] │
│                  [Cleanliness 84% 🧽]  [Backdrop Picker]                │
│                         [Live RecipePreviewCard]                        │
│                                                                         │
│     [Slot 1]          ┌──────────────────────┐         [Slot 3]  ┌────┐ │
│                       │  DYNAMIC VESSEL      │                   │S   │ │
│                       │  (Stand + Vessel +   │                   │C P │ │
│                       │   Grime Overlay +    │                   │A A │ │
│     [Slot 2]          │   Gravity-Dropped    │         [Slot 4]  │L N │ │
│                       │   Ingredients + Lid) │                   │L T │ │
│                       └──────────────────────┘                   │O R │ │
│             [×N] [▶ Bake] [Clear] [Batch] [Recipe Book]          │P Y │ │
│ [Index][Pantry]        [ Garden | Workspace | Café ]             └────┘ │
└─────────────────────────────────────────────────────────────────────────┘
```

### 1.1 In-Place Station Rail (`Bake | Cook | Brew | Rune`)
- **Segmented Pill Rail** anchored at the top-center of Zone A (`height: 34dp`, `creamLight` capsule, `padding: 3dp`).
- **Hot-Swap Behavior**: Tapping any unlocked station tab (`!isBusy`) immediately swaps in-place with **zero scene transition**:
  1. Central vessel layers (`Stand`, `Vessel`, `Lid`/`Crystal`, `DropZone` clip & landing spots)
  2. Dynamic orbital slot ring (`4` vs `6` slots)
  3. Station accent palette & radial glow
  4. Per-station saved background (`stationBackgrounds[stationId]`)
  5. Filtered right-hand scalloped pantry/reagent drawer & category tabs
  6. Station's live **Cleanliness Meter (0–100%)**
- **Locked Tabs**: Stations above `player.level` (when `!devUnlocksActive`) remain visible in the rail with a muted `slot` tint and compact padlock pill (`Lv.3 🔒`, `Lv.5 🔒`, `Lv.7 🔒`). Tapping shows an amber toast (`"Brew unlocks at Lv. 3"`).

### 1.2 Mobile-Landscape Drawer Ergonomics (Zero Overflow Guarantee)
- **Zone A (Left/Center Stage)**: Occupies `width = screenWidth - drawerWidth`. Uses `LayoutBuilder` to scale the vessel stage proportionally to available height (`stageHeight = (availableHeight * 0.50).clamp(144, 250)`).
- **Zone B (Right-Hand Scalloped Pantry Drawer)**:
  - Width: `min(260dp, screenWidth * 0.34)` on phones (`< 900dp`), `360dp` on tablets.
  - Docked `top: safeTop + 48dp`, `bottom: safeBottom + 8dp`, `right: safeRight`.
  - Contains a `Column` with fixed header (`drawerTitle` + `slotted/max` count + search toggle), optional search field, **`Expanded(child: GridView.builder(crossAxisCount: 3))`** for ingredient cards, and a `32dp` right-edge vertical strip of circular category tabs (`All`, `Crops`, `Pantry`, `Spices/Runes`).
  - Because the grid lives inside `Expanded` + `GridView`, **RenderFlex overflow is structurally impossible**.

---

## 2. Config-Driven Dynamic Stage Table (`StationConfig`)

Keep **one reusable `DynamicWorkstationStage` widget** that reads slot count, unlock level, vessel PNG paths, landing coordinates, and accent tokens from a single `STATION_CONFIGS` map:

| Station ID | Rail Label | Title / Subtitle | Slots (Min) | Unlock | Accent Primary / Secondary | Material Wing |
|---|---|---|---|---|---|---|
| `bake` | `Bake` | Patisserie Bakery Hearth / `Oven` | `4` (min `2`) | Lv.1 | `#C86D51` (Terracotta) / `#F5C754` (Honey) | `kitchen` |
| `cook` | `Cook` | Hearthcraft Savory Range / `Stove` | `4` (min `2`) | Lv.5 | `#6E9464` (Sage) / `#D98245` (Copper) | `kitchen` |
| `cauldron` | `Brew` | Enchanted Cauldron / `Brews & Alchemy` | `6` (min `2`) | Lv.3 | `#5E7E62` (Moss) / `#8C6BB1` (Plum) | `alchemy` |
| `rune` | `Rune` | Arcane Rune Altar / `Sigil Inscription` | `4` (min `4`) | Lv.7 | `#B89B72` (Sandstone) / `#E6B84C` (Gold) | `alchemy` |

- **Slot Labels**:
  - `bake`: `['Core 1', 'Core 2', 'Extra 3', 'Extra 4']`
  - `cook`: `['Base 1', 'Base 2', 'Season 3', 'Finish 4']`
  - `cauldron`: `['Reagent 1' .. 'Reagent 6']`
  - `rune`: `['Sigil 1' .. 'Sigil 4']`

---

## 2.5 Integrated Cleanliness State (`0–100%` Per Workstation)

Each workstation instance (`bake`, `cook`, `cauldron`, `rune` — and each placed Café appliance mapped to its station type) persists a `cleanliness` integer (`0..100`, default `100`) in `PlayerSave`.

### Grime Accumulation & Tiered Penalties
- **Accumulation**: Every completed craft/batch reduces that workstation's `cleanliness` by **`-8%` per batch** (capped at `0%`; multi-batch `×N` deducts `min(40, 8 * N)`).
- **Cleanliness Tiers**:

| Cleanliness | State | Craft / Appliance Speed | Visual Residue (Vessel & Café Floor Sprite) |
|---|---|---|---|
| **`70–100%`** | Clean (`sageDeep`) | `1.0×` normal speed | None |
| **`30–69%`** | Grimy (`amberInk`) | **`1.25×` duration** (+25% slower) | Subtle translucent smudge/soot overlay (`opacity 0.45`) on vessel & isometric appliance sprite |
| **`1–29%`** | Filthy (`coral`) | **`1.50×` duration** (+50% slower) | Heavy grime/residue overlay (`opacity 0.85`) + rising stink/soot motes + pulsing `Scrub!` badge |
| **`0%`** | Clogged (`coral`) | **Crafting LOCKED** | Thick grime overlay + primary CTA replaced by **`🧽 Scrub Workstation`** button |

### Scrubbing Mechanics (Player & Staff)
- **Workspace HUD Meter**: Compact pill beside the `Backdrop Picker` showing a `cleanliness` progress bar + percentage (`84%`). When `< 100%`, displays a quick **`🧽 Scrub`** action pill (or tapping the dirty vessel directly scrubs it).
- **Manual Scrub**: Tapping `Scrub` (in Workspace or on the dirty isometric Café appliance) plays `clean-sweep` SFX + soap-sparkle burst, restores `cleanliness = 100`, and awards **`+5 XP`**.
- **Staff Auto-Scrub (Waiter / Maid)**: During Café `1500ms` ticks, when an active **Waiter** (or **Maid**) has no higher-priority customer delivery/stain job and a workstation/appliance is `< 50%` cleanliness, they walk via BFS to that appliance's stand tile, scrub for **`2` ticks**, restore `cleanliness = 100`, and earn a standard staff tip incentive.

---

## 3. Full-Bleed Changeable Backgrounds (`BackgroundPicker`)

Each workstation independently persists its chosen `backgroundId` in `UiPreferences` / `PlayerSave.settings.stationBackgrounds[stationId]`.

### 3.1 All 8 Selectable Backdrops (Copy from `public/workstation/bg/`)
| ID | Display Name | Subtitle | Asset Filename | Fallback Swatch | Default For |
|---|---|---|---|---|---|
| `default` | Classic Oat Cream | Soft signature canvas | `null` (use `#F2EDE0` + station radial `stageGlow`) | `#F2EDE0` | `bake`, `cauldron`, `rune` |
| `tea_garden` | Tea Garden Terrace | Terracotta stone & ginkgo | `bg - oriental 2.jpeg` | `#E5B293` | `cook` |
| `dim_sum_hearth` | Steamed Bun Hearth | Lanterns & cozy patchwork | `bg - cozy cartoon.webp` | `#EBD3B5` | — |
| `sakura_tatami` | Sakura Tatami | Woven mats & cherry blossoms | `bg - japanese.jpeg` | `#DFD2AE` | — |
| `persimmon_hanok` | Persimmon Hanok | Warm timber & autumn leaves | `bg - korean.jpeg` | `#D8B78E` | — |
| `starlit_bazaar` | Starlit Bazaar | Spiced mosaic & brass pots | `bg - middle east.jpeg` | `#DF9F73` | — |
| `sunlit_courtyard` | Sunlit Courtyard | Lavender tiles & café cups | `bg - middle east 2.jpeg` | `#D99E76` | — |
| `cloud_pavilion` | Cloud Pavilion | Auspicious clouds & silk knots | `bg - oriental.jpeg` | `#F0DFBE` | — |

### 3.2 Rendering Rule
- Render the selected backdrop **full-bleed (`Positioned.fill`)** behind the entire workstation screen with `BoxFit.cover`, centered, and subtle soft vignette so the centerpiece vessel pops.
- When `hasCustomFloor == true`, wrap the bottom hint text in a `creamLight` (`92%` opacity) pill so text stays high-contrast over patterned floors.
- **Picker UI**: Compact pill beside the Station Title (`Palette` icon + current backdrop name). Tapping opens a `312dp`-wide popover with a 2-column grid of rounded `56dp`-tall zoomed preview swatches + active accent ring.

---

## 4. Centerpiece Vessel Layers & Gravity/Rigid-Body Ingredient Drop Animation

### 4.1 Required Vessel Assets (Pre-rendered PNGs in `mobile_assets/workstations/`)
| Station | Aspect Ratio | Layer 1: Stand / Base | Layer 2: Vessel Body | Layer 3: Lid / Focus |
|---|---|---|---|---|
| `bake` | `500 / 360` | `bake/base_tray.png` (`w: 74.6%`, `bottom: 0%`) | `bake/basket.png` (`w: 83.2%`, `bottom: 8.5%`) | `bake/lid.png` (`w: 74.6%`, `bottom: 34.5%`) |
| `cook` | `500 / 360` | `cook/stand.png` (`w: 59.8%`, `bottom: 0%`) | `cook/pot.png` (`w: 88.0%`, `bottom: 13.0%`) | `cook/lid.png` (`w: 65.6%`, `bottom: 33.5%`) |
| `cauldron` | `500 / 370` | `cauldron/stand.png` (`w: 64.5%`, `bottom: 0%`) | `cauldron/cauldron.png` (`w: 83.0%`, `bottom: 10.5%`) | `cauldron/lid.png` (`w: 73.2%`, `bottom: 49.0%`) |
| `rune` | `500 / 380` | `rune/altar_base.png` (`w: 87.0%`, `bottom: 0%`) | *(altar basin)* + `rune/effects.png` (`w: 42%`, `bottom: 48%`) | `rune/floating_crystal.png` (`w: 22.8%`, `bottom: 57%`) |

### 4.2 Z-Order Stack Inside Each Stage
1. **Ground Shadow**: Soft radial elliptical shadow at `bottom: 1%`.
2. **Atmospheric Aura**: Radial gradient glow (`opacity: 0.45` when `canCraft`, pulsing `0.55 → 0.95` during `isCrafting` / `isRevealing`).
3. **Stand / Base Tray** (`z = 1`).
4. **Simmer Group** (`z = 2`, oscillates with `simmer` keyframe during `isCrafting` after `220ms` delay):
   - **Vessel Body** (`Basket` / `Pot` / `Cauldron`).
   - **Clipped Inner-Rim Drop Zone**: Positioned over the open mouth of the vessel with a curved bottom clip (`borderBottomLeftRadius` / `borderBottomRightRadius` elliptical arc matching the pot rim) so ingredients fall cleanly *into* the vessel and rest nestled behind the front lip! Fades to `opacity: 0` (`duration: 300ms`, `delay: 200ms`) once the lid closes during `isCrafting`.
   - **Animated Lid / Floating Crystal** (`z = 3`):
     - **Idle / Slotting (Open)**: Lid is lifted & tilted aside:
       - `bake`: `translate(+22%, -42%) rotate(+14°)`
       - `cook`: `translate(+24%, -40%) rotate(+15°)`
       - `cauldron`: `translate(+22%, -38%) rotate(+15°)`
       - `rune`: crystal gently bobs (`translateY: 0 → -8dp`, `rotate: 0 → 2.5°`, `3.0s` loop).
     - **Crafting (Closed)**: Smooth `450ms` spring (`Cubic(0.22, 1.2, 0.36, 1)`) glides lid to `translate(0, 0) rotate(0°)`; after `360ms`, plays `lidRattle` loop (`650ms`: `translateY: 0 → -2.5 → 0 → -3 → 0`, `rotate: 0 → -1.4° → +0.6° → +1.5° → 0`). On `rune`, crystal descends `translateY(+32%) scale(1.05)` and rattles while `Effects.svg` scales to `1.10`.
     - **Revealing (Opening)**: Lid swings back open (or crystal surges `translateY(-14%) scale(1.12)`) triggering celebratory particles.
5. **Steam / Bubble / Burst Particles** (`z = 4`):
   - `bake`/`cook`: 3 rising steam motes (`steamRise`, `2.2s` idle, `1.3s` crafting).
   - `cauldron`: 3 rising plum/moss/gold froth bubbles (`cauldronBubble`, `2.1s` idle, `1.15s` crafting).
   - `isRevealing`: 4-particle upward `steamBurst` (`550ms`, `Cubic(0.22, 1, 0.36, 1)`).

### 4.3 Exact Organic Landing Coordinates (Inside Drop Zone)
Each slot index `idx` maps to a fixed resting spot inside the vessel mouth so items cluster naturally without stacking on top of each other:

```dart
// Bake (Basket) — DropZone: left 13%, bottom 36%, width 74%, top -20%
const basketSpots = [
  (left: 0.29, bottom: 0.08, rotDeg: -9.0, z: 1),
  (left: 0.71, bottom: 0.09, rotDeg: 10.0, z: 1),
  (left: 0.46, bottom: 0.04, rotDeg: -3.0, z: 2),
  (left: 0.58, bottom: 0.13, rotDeg: 11.0, z: 3),
];

// Cook (Pot) — DropZone: left 19.5%, bottom 35.5%, width 61%, top -20%
const potSpots = [
  (left: 0.30, bottom: 0.08, rotDeg: -10.0, z: 1),
  (left: 0.70, bottom: 0.09, rotDeg: 9.0, z: 1),
  (left: 0.46, bottom: 0.04, rotDeg: -4.0, z: 2),
  (left: 0.57, bottom: 0.13, rotDeg: 12.0, z: 3),
];

// Cauldron (6 reagents) — DropZone: left 20.5%, bottom 52.5%, width 59%, top -22%
const cauldronSpots = [
  (left: 0.26, bottom: 0.08, rotDeg: -11.0, z: 1),
  (left: 0.74, bottom: 0.09, rotDeg: 10.0, z: 1),
  (left: 0.42, bottom: 0.12, rotDeg: -6.0, z: 2),
  (left: 0.60, bottom: 0.12, rotDeg: 8.0, z: 2),
  (left: 0.36, bottom: 0.03, rotDeg: 5.0, z: 3),
  (left: 0.54, bottom: 0.04, rotDeg: -7.0, z: 3),
];

// Rune Altar — DropZone: left 17.5%, bottom 39.5%, width 65%, top -22%
const altarSpots = [
  (left: 0.28, bottom: 0.07, rotDeg: -8.0, z: 1),
  (left: 0.72, bottom: 0.08, rotDeg: 9.0, z: 1),
  (left: 0.46, bottom: 0.03, rotDeg: -3.0, z: 2),
  (left: 0.57, bottom: 0.11, rotDeg: 10.0, z: 3),
];
```

### 4.4 Exact Gravity & Squash-and-Stretch Rigid-Body Drop Keyframes
Whenever an ingredient is slotted into index `i`, increment `slotDropKeys[i]` to trigger a fresh `AnimationController` (`duration: 620ms`) with `Alignment.bottomCenter` transform pivot:

| Normalized `t` | `translateY` (px scaled) | `scaleX` | `scaleY` | `rotate` (offset from `restRot`) | `opacity` |
|---|---|---|---|---|---|
| `0.00` | `-142` | `0.84` | `1.18` | `-22°` | `0.0` |
| `0.10` | `-134` | `0.88` | `1.14` | `-18°` | `1.0` |
| `0.28` | `-96` | `0.92` | `1.10` | `-10°` | `1.0` |
| `0.48` | `-28` | `0.94` | `1.09` | `-2°` | `1.0` |
| `0.58` *(impact squash)* | `+4` | `1.18` | `0.80` | `+5°` | `1.0` |
| `0.73` *(rebound apex)* | `-15` | `0.94` | `1.08` | `-3°` | `1.0` |
| `0.86` *(settle squash)* | `+2` | `1.06` | `0.94` | `+1.5°` | `1.0` |
| `1.00` *(rest)* | `0` | `1.00` | `1.00` | `0°` | `1.0` |

**Paired Impact Effects** (spawned at the same landing spot):
- **Contact Shadow** (`620ms`): `t=0.0` (`scale 0.25, opacity 0`) → `t=0.55` (`scale 1.12, opacity 0.42`) → `t=0.73` (`scale 0.78, opacity 0.24`) → `t=1.0` (`scale 1.0, opacity 0.36`).
- **Impact Puff** (`680ms`, `Curves.easeOut`): `t=0.0..0.52` (`scale 0.4, opacity 0`) → `t=0.62` (`translateY -4, scale 1.0, opacity 0.72`) → `t=1.0` (`translateY -16, scale 1.55, opacity 0`). Color: `#FAF6EC` (bake/cook), `#8C6BB1` (cauldron), `#F5C754` (rune).

---

## 5. Orbital Slots, Live Preview & 3-Beat Crafting Choreography

### 5.1 Orbital `StationSlot` Layout
- Circular `56dp` buttons (with `48dp` minimum touch target) arranged symmetrically to the left and right of the centerpiece vessel:
  - **4-slot (`bake`/`cook`/`rune`)**: 2 slots stacked on left (`y: -36%, +36%`), 2 slots stacked on right (`y: -36%, +36%`).
  - **6-slot (`cauldron`)**: 3 slots arced on left (`y: -44%, 0%, +44%`), 3 slots arced on right.
- Filled slot: `creamLight` fill, `2.5dp` ring in `accent.secondary`, item art icon, top-right coral `-` badge to remove on tap, and `slotPop` (`300ms`, `Cubic(0.34, 1.56, 0.64, 1)`) bounce animation.

### 5.2 Live `RecipePreviewCard` & Action Cluster
- Above the vessel: when `slottedCount >= 2`, show `RecipePreviewCard`:
  - Known discovered match → Dish art icon + recipe name + `Ready to Bake/Cook/Brew/Inscribe`.
  - Unknown combo → `?` medallion + `Mystery Creation` + `N/Max Slotted`.
- Below the vessel:
  - When idle: `[Batch ×N stepper (if known & maxBatch > 1)]` + Primary `[▶ Bake/Cook/Brew/Inscribe]` + `[Clear]` + `[Batch (K)]` (opens `DiscoveredBatchModal`) + `[Recipe Book]`.
  - When busy: Replace action cluster with `CraftingLoader` (station `progressGradient` bar + rotating cozy `loadingMessages` every `600ms`).

### 5.3 Exact 3-Beat Crafting State Machine
1. **Beat 0 — Batch Pre-Drop (`dropping`, `520ms`, only when launched from `DiscoveredBatchModal`)**: Populate slots & play `potIngredientDrop` + `item-click` SFX so players see ingredients fall into the open pot before the lid closes.
2. **Beat 1 — Processing (`crafting`, `2400ms`, or `260ms` in reduced motion)**: Play `workstation-click` SFX. Lid closes (`450ms`), vessel simmers (`1.35s` loop), lid rattles (`650ms` loop), progress animates `0% → 100%`, loading message cycles every `600ms`.
3. **Beat 2 — Pre-Reveal Surge (`revealing`, `520ms`, or `120ms` in reduced motion)**: Lid swings open / Rune crystal surges upward + 4-particle `steamBurst`.
4. **Beat 3 — Result Modal (`ResultRevealCard`)**: Execute domain craft mutation, clear slots, display `CozyModal` with `dishReveal` pop-in, status ribbon (`First Discovery Bonus!` / `Fresh Batch Ready!` / `No Match`), 4–5 gold stars, hero dish medallion flanked by companion pet & critter sprites, and `Collect & Continue` CTA.
